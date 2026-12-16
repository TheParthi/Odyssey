import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with recursive walk (start_id, current_id, steps, total) as (
  select giver_id, receiver_id, 1, gift_value
  from secret_santa
  union all
  select w.start_id, s.receiver_id, w.steps + 1, w.total + s.gift_value
  from walk w
  join secret_santa s on s.giver_id = w.current_id
  where w.current_id <> w.start_id and w.steps < 40
),
chains as (
  select distinct steps as chain_length, total as total_gift_value
  from walk
  where current_id = start_id
)
select row_number() over (order by chain_length desc, total_gift_value desc) as chain_id,
       chain_length, total_gift_value
from chains
order by chain_length desc, total_gift_value desc;`;

export const secretSantaGiftLoops: SqlProblemDef = {
  id: 'secret-santa-gift-loops',
  title: 'Circular gift exchange chains',
  catalogueIds: ['lc3401'],
  interpreted: false,
  area: 11,
  concepts: [
    'a recursive CTE that follows giver to receiver one step at a time',
    'detecting a loop when the walk comes back to where it started',
    'DISTINCT to collapse one chain seen from each of its members',
    'ROW_NUMBER to number the answer rows in their output order',
  ],
  tables: [
    {
      name: 'secret_santa',
      meaning: 'An office Secret Santa draw: each row is one wrapped gift handed from one colleague to another.',
      columns: [
        { name: 'giver_id', type: 'integer', primaryKey: true, meaning: 'Badge number of the colleague who hands over the gift.' },
        { name: 'receiver_id', type: 'integer', primaryKey: true, meaning: 'Badge number of the colleague who receives the gift.' },
        { name: 'gift_value', type: 'integer', meaning: 'What the gift cost the giver, in whole rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three closed loops of lengths 4, 3 and 2, plus a gift 40 to 41 that never comes back. The open gift is not a chain and must be ignored.',
      rows: {
        secret_santa: [
          [11, 14, 15],
          [14, 12, 25],
          [12, 11, 30],
          [20, 23, 40],
          [23, 20, 45],
          [30, 31, 10],
          [31, 32, 10],
          [32, 33, 20],
          [33, 30, 20],
          [40, 41, 50],
        ],
      },
    },
    {
      id: 'repeated-combos',
      name: 'Two loops with the same size and value',
      why: 'Loops 1-2 and 5-6 both have length 2 and total 50, so that combination is listed once; 10-11 has length 2 but total 70, so it ranks above it.',
      rows: {
        secret_santa: [
          [1, 2, 30],
          [2, 1, 20],
          [5, 6, 25],
          [6, 5, 25],
          [7, 8, 10],
          [8, 9, 15],
          [9, 7, 25],
          [10, 11, 35],
          [11, 10, 35],
        ],
      },
    },
    {
      id: 'no-loops',
      name: 'Only open lines of gifts',
      why: 'Gifts run 1 to 2 to 3 and 4 to 5, but nobody ever hands a gift back to the start of a line, so there is no chain to report.',
      rows: {
        secret_santa: [
          [1, 2, 12],
          [2, 3, 18],
          [4, 5, 22],
        ],
      },
    },
  ],
  orderMatters: true,
  traceRefused: 'Window functions are outside the first-release curriculum',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['chain_id', 'chain_length', 'total_gift_value'],
      rows: [[1, 4, 60], [2, 3, 70], [3, 2, 85]],
    },
    'repeated-combos': {
      columns: ['chain_id', 'chain_length', 'total_gift_value'],
      rows: [[1, 3, 50], [2, 2, 70], [3, 2, 50]],
    },
    'no-loops': {
      columns: ['chain_id', 'chain_length', 'total_gift_value'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Opens a recursive helper called walk with four named columns: where a walk started, where it is now, how many gifts it has followed and their total value.',
      why: 'A loop can be any length, so no fixed number of self-joins can follow it; recursion keeps stepping until the walk stops.',
      how: 'In the sample a walk starting at badge 30 passes 31, 32 and 33 before it is back at 30 after four steps.',
      alternatives: 'With loops of a known maximum length you could chain that many self-joins instead, but the query breaks as soon as a longer loop appears.',
      tradeoff: 'Recursion handles any loop length but cannot be drawn by Odyssey’s trace and needs a stop condition.',
      when: 'Following links of unknown depth: reporting lines, routes, chains of referrals or gifts.',
    },
    {
      line: 2,
      what: 'The starting rows: every gift is the first step of a walk that begins at its giver.',
      why: 'Each colleague must be a possible start, so the loop is found whoever we begin with.',
      how: 'Gift 11 to 14 worth 15 starts a walk (11, 14, 1, 15); the sample makes ten such starting rows.',
      alternatives: 'Starting only from the smallest badge of each loop would save rows, but finding that badge already needs the loop.',
      tradeoff: 'Starting everywhere repeats each loop once per member; DISTINCT later removes the repeats.',
      when: 'Anchor rows of a recursive walk where any row could be a beginning.',
    },
    {
      line: 3,
      what: 'Reads those starting gifts from the secret_santa table.',
      why: 'The anchor of the recursion needs one row per gift in the draw.',
      how: 'All ten sample rows feed the anchor, including the open gift from 40 to 41.',
      alternatives: 'A WHERE here could skip gifts known not to loop, but nothing tells us that in advance.',
      tradeoff: 'Reading every gift is simple and the open ones simply die out later.',
      when: 'The anchor of a graph walk over an edge table.',
    },
    {
      line: 4,
      what: 'Adds every row the recursive step produces to the rows already found.',
      why: 'Recursive CTEs in PostgreSQL are written as an anchor UNION ALL a step that reads the CTE itself.',
      how: 'Each round appends one more step for every walk that has not stopped, for example (30, 32, 2, 20).',
      alternatives: 'UNION would also drop duplicate rows, which can stop cycles but costs a comparison each round.',
      tradeoff: 'UNION ALL is cheaper; the explicit WHERE below is what stops the walk.',
      when: 'Every recursive CTE, between its anchor and its step.',
    },
    {
      line: 5,
      what: 'Builds the next step: same start, the next receiver, one more step and the gift value added on.',
      why: 'The length and value of a loop are the count and sum of the gifts it passes through.',
      how: 'From (11, 14, 1, 15) the gift 14 to 12 worth 25 gives (11, 12, 2, 40).',
      alternatives: 'Carrying an array of visited badges would let you print the loop members as well.',
      tradeoff: 'Two running numbers are all the answer needs and keep the rows small.',
      when: 'Accumulating a count and a total along a path.',
    },
    {
      line: 6,
      what: 'Reads the walks found in the previous round, calling them w.',
      why: 'Each round extends only the newest steps, which is how PostgreSQL feeds a recursive CTE.',
      how: 'In round two w holds the ten one-step walks, such as (20, 23, 1, 40).',
      alternatives: 'There is no other way to refer to the recursion inside its own definition.',
      tradeoff: 'Only the latest round is visible, so the walk must carry everything it needs in its columns.',
      when: 'The recursive member of any WITH RECURSIVE.',
    },
    {
      line: 7,
      what: 'Finds the gift handed out by the colleague the walk is standing on.',
      why: 'The next step of the chain is the gift whose giver is the current receiver.',
      how: 'A walk standing on 23 picks up the gift 23 to 20 worth 45; a walk on 41 finds nothing and stops.',
      alternatives: 'A LEFT JOIN would keep dead ends but adds NULL rows that the loop test must then skip.',
      tradeoff: 'An inner join lets open lines end naturally when no further gift exists.',
      when: 'Following a parent or next pointer in an edge table.',
    },
    {
      line: 8,
      what: 'Stops a walk once it is back at its start, and as a safety net after 40 steps.',
      why: 'Without the first test a loop would be walked round and round forever.',
      how: 'Walk (20, 20, 2, 85) has returned to badge 20, so it is not extended; open walks end on their own.',
      alternatives: 'PostgreSQL 14 has a CYCLE clause that marks repeated rows, but it reads less plainly here.',
      tradeoff: 'The step cap costs nothing and guards against bad data such as one person giving twice.',
      when: 'Any recursive walk over data that may contain cycles.',
    },
    {
      line: 10,
      what: 'Opens a second helper, chains, that keeps only the completed loops.',
      why: 'Separating loop detection from the final numbering keeps each part readable.',
      how: 'In the sample it ends up with three rows: (4, 60), (3, 70) and (2, 85).',
      alternatives: 'The filter and DISTINCT could sit in a derived table inside the final FROM.',
      tradeoff: 'A named step is easier to inspect on its own than a nested subquery.',
      when: 'Multi-stage queries where each stage has a clear name.',
    },
    {
      line: 11,
      what: 'Keeps each loop’s length and total once, renamed to the output column names.',
      why: 'A loop of four members is found four times, once from each start, and the question lists each length and value combination once.',
      how: 'Walks starting at 30, 31, 32 and 33 all end with (4, 60); DISTINCT turns them into one row.',
      alternatives: 'GROUP BY steps, total would give the same set of rows.',
      tradeoff: 'DISTINCT says “once each” directly with no aggregate to explain.',
      when: 'Removing duplicates that come from seeing one object from several sides.',
    },
    {
      line: 12,
      what: 'Reads every step the recursive walk produced.',
      why: 'The completed loops are hidden among all the partial steps.',
      how: 'The sample walk table holds the starting gifts plus every extra step up to each return.',
      alternatives: 'There is no other source; the loops exist only in the walk.',
      tradeoff: 'The walk is larger than the answer, but every table here is small.',
      when: 'Filtering the output of a recursive CTE.',
    },
    {
      line: 13,
      what: 'Keeps only the walks that ended where they began.',
      why: 'A walk that returns to its start has gone round a closed loop; an open line never does.',
      how: 'Walk (40, 41, 1, 50) never gets back to 40, so the open gift is dropped here.',
      alternatives: 'Checking that every member gives once and receives once would also work but takes several more joins.',
      tradeoff: 'Returning to the start is the simplest test that the gifts form a loop.',
      when: 'Detecting cycles found by a recursive walk.',
    },
    {
      line: 15,
      what: 'Numbers the answer rows 1, 2, 3 in the same order they are listed, as chain_id.',
      why: 'The chain id follows the output order: the longest loop, then the more valuable one, gets the smaller number.',
      how: 'The sample gives chain 1 to (4, 60), chain 2 to (3, 70) and chain 3 to (2, 85).',
      alternatives: 'DENSE_RANK over the same order gives the same numbers because each combination appears once.',
      tradeoff: 'ROW_NUMBER never repeats a number, which suits rows that are already unique.',
      when: 'Numbering a result in its own display order.',
    },
    {
      line: 16,
      what: 'Returns the loop length and its total gift value next to the id.',
      why: 'These are the two facts the organisers asked for about each loop.',
      how: 'Chain 2 in the sample shows length 3 and total 15 + 25 + 30 = 70.',
      alternatives: 'Adding the starting badge would need it kept through the DISTINCT, which changes what counts as one row.',
      tradeoff: 'Keeping just the two numbers matches the “one row per combination” rule.',
      when: 'Final projection of a summary.',
    },
    {
      line: 17,
      what: 'Reads the de-duplicated loops from chains.',
      why: 'Numbering must happen after duplicates are removed, or the ids would have gaps.',
      how: 'Three rows come in from chains for the sample.',
      alternatives: 'Numbering directly over walk would number repeated rows.',
      tradeoff: 'One more stage, but the numbers are right.',
      when: 'Ranking a list that first needs de-duplicating.',
    },
    {
      line: 18,
      what: 'Lists the longest loops first and, at equal length, the more valuable first.',
      why: 'The question fixes this order, and it is the same order the chain ids follow.',
      how: 'Length 4 comes before 3 and 2; in the repeated-combos case the length-2 total 70 comes before total 50.',
      alternatives: 'ORDER BY chain_id gives the same order because the ids were assigned in it.',
      tradeoff: 'Spelling the order out makes it obvious without knowing how chain_id was made.',
      when: 'Any ranked report with a stated sort order.',
    },
  ],
  alternatives: [
    {
      name: 'DENSE_RANK after a DISTINCT',
      sql: `with recursive walk (start_id, current_id, steps, total) as (
  select giver_id, receiver_id, 1, gift_value
  from secret_santa
  union all
  select w.start_id, s.receiver_id, w.steps + 1, w.total + s.gift_value
  from walk w
  join secret_santa s on s.giver_id = w.current_id
  where w.current_id <> w.start_id and w.steps < 40
)
select distinct dense_rank() over (order by steps desc, total desc) as chain_id,
       steps as chain_length, total as total_gift_value
from walk
where current_id = start_id
order by chain_id;`,
      verdict: 'equivalent',
      explanation: 'DENSE_RANK gives every copy of a loop the same number, so DISTINCT afterwards leaves one row per combination with ids 1, 2, 3 and no gaps.',
      readability: 'One stage fewer, but the reader must know that DISTINCT runs after window functions.',
      performance: 'Ranks the repeated rows before removing them, slightly more work on large draws.',
      prefer: 'The reference: removing duplicates first and then numbering is easier to follow.',
    },
    {
      name: 'Smallest badge in the loop as the id',
      sql: `with recursive walk (start_id, current_id, steps, total) as (
  select giver_id, receiver_id, 1, gift_value
  from secret_santa
  union all
  select w.start_id, s.receiver_id, w.steps + 1, w.total + s.gift_value
  from walk w
  join secret_santa s on s.giver_id = w.current_id
  where w.current_id <> w.start_id and w.steps < 40
)
select min(start_id) as chain_id, steps as chain_length, total as total_gift_value
from walk
where current_id = start_id
group by steps, total
order by chain_length desc, total_gift_value desc;`,
      verdict: 'differs',
      differsOn: ['sample', 'repeated-combos'],
      explanation: 'Names each combination after the smallest badge found in it (30, 11, 20 in the sample) instead of numbering the rows 1, 2, 3 in output order.',
      readability: 'Ties the id to a real person, which some organisers might prefer.',
      performance: 'Same walk; a GROUP BY replaces the window.',
      prefer: 'The reference, because the expected ids are consecutive numbers in display order.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting RECURSIVE',
      sql: `with walk (start_id, current_id, steps, total) as (
  select giver_id, receiver_id, 1, gift_value
  from secret_santa
  union all
  select w.start_id, s.receiver_id, w.steps + 1, w.total + s.gift_value
  from walk w
  join secret_santa s on s.giver_id = w.current_id
  where w.current_id <> w.start_id and w.steps < 40
)
select steps as chain_length, total as total_gift_value
from walk
where current_id = start_id;`,
      errorPattern: 'relation "walk" does not exist',
      what: 'PostgreSQL refuses the statement because walk is not known yet inside its own definition.',
      where: 'The first line, `with walk …`, which lacks the word RECURSIVE.',
      why: 'Only WITH RECURSIVE lets a CTE refer to itself; a plain WITH looks for a real table called walk.',
      diagnose: 'An error saying the relation named after your own CTE does not exist.',
      fix: 'Write `with recursive walk …`.',
      prevent: 'Whenever a CTE reads its own name, start the WITH list with RECURSIVE.',
    },
    {
      name: 'Counting steps from zero',
      sql: `with recursive walk (start_id, current_id, steps, total) as (
  select giver_id, receiver_id, 0, gift_value
  from secret_santa
  union all
  select w.start_id, s.receiver_id, w.steps + 1, w.total + s.gift_value
  from walk w
  join secret_santa s on s.giver_id = w.current_id
  where w.current_id <> w.start_id and w.steps < 40
),
chains as (
  select distinct steps as chain_length, total as total_gift_value
  from walk
  where current_id = start_id
)
select row_number() over (order by chain_length desc, total_gift_value desc) as chain_id,
       chain_length, total_gift_value
from chains
order by chain_length desc, total_gift_value desc;`,
      errorPattern: null,
      differsOn: ['sample', 'repeated-combos'],
      what: 'No error, but every loop is reported one shorter than it is: a two-person swap shows length 1.',
      where: 'The anchor’s `0` for steps.',
      why: 'The anchor row already holds one gift, so the count must start at 1, not 0.',
      diagnose: 'Check a swap of two people by hand: it has two gifts, so length 2.',
      fix: 'Start steps at 1 in the anchor.',
      prevent: 'Decide whether a counter counts nodes or edges and check it on the smallest loop.',
    },
  ],
  experiments: [
    {
      name: 'Break the four-person loop',
      hypothesis: 'Removing the gift from 32 to 33 leaves 30, 31, 32 as an open line, so the length-4 chain disappears.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['delete from secret_santa where giver_id = 32 and receiver_id = 33'],
      changesResult: true,
      why: 'No walk from 30, 31, 32 or 33 can return to its start any more, and the remaining loops are renumbered 1 and 2.',
      conclusion: 'A single missing gift turns a loop into a line, and chain ids follow whatever rows remain.',
    },
    {
      name: 'Add a second swap worth exactly 85',
      hypothesis: 'A new pair 50 and 51 with gifts 40 and 45 repeats the combination (2, 85), so the answer stays the same.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: [
        'insert into secret_santa (giver_id, receiver_id, gift_value) values (50, 51, 40)',
        'insert into secret_santa (giver_id, receiver_id, gift_value) values (51, 50, 45)',
      ],
      changesResult: false,
      why: 'The new loop has the same length and total as loop 20-23, and DISTINCT keeps each combination once.',
      conclusion: 'The report counts combinations, not loops: two identical loops look like one.',
    },
  ],
  teaching: {
    scenario: 'An office ran a Secret Santa draw. The organisers want to see the closed loops of gifts, where passing presents along eventually brings it back to the first giver.',
    statement: 'From secret_santa(giver_id, receiver_id, gift_value), find every closed loop in which each member gives one gift to the next and receives one from the previous. Return chain_id, chain_length (number of members) and total_gift_value. List each (length, value) combination once, sorted by chain_length descending then total_gift_value descending, and number the rows 1, 2, 3 in that order as chain_id.',
    objective: 'Walk a chain of unknown length with a recursive CTE, detect when it closes, de-duplicate, and number the result rows.',
    assumptions: [
      'Each colleague gives at most one gift and receives at most one, so gifts form separate lines and loops.',
      'Nobody gives a gift to themselves.',
      'chain_id is the row number in the output order; the loops are numbered 1, 2 in display order, not by badge.',
    ],
    intuition: 'Start a walk at every gift and keep following the next gift. If the walk ever lands back on the person it started from, it went round a loop; how many steps it took and what it added up are that loop’s length and value.',
    construction: [
      'Anchor: every gift is a one-step walk from its giver.',
      'Step: follow the gift handed out by the current receiver, adding 1 step and its value, until back at the start.',
      'Keep walks that returned to their start and take DISTINCT (length, total).',
      'Number the rows with ROW_NUMBER in the required order and sort the same way.',
    ],
    processing: 'Recursive CTE walk (anchor, then repeated steps until no walk can grow) → chains: WHERE current = start → DISTINCT → final SELECT with ROW_NUMBER → ORDER BY length desc, total desc.',
    complexity: 'Each start walks at most the length of its loop or line, so about O(n × L) rows for n gifts and longest chain L; tiny for a real draw.',
    mistakes: [
      'Forgetting RECURSIVE, so PostgreSQL cannot find the CTE inside itself.',
      'No stop condition, so a loop is walked forever.',
      'Counting steps from 0 and reporting every loop one too short.',
      'Numbering before removing duplicates, which leaves gaps or repeats in chain_id.',
    ],
    hints: [
      'How would you know a walk went all the way round?',
      'A loop of four people is found from four different starting points: how do you keep it once?',
      'Number the rows only after the list is final.',
    ],
    edgeCases: [
      'Open lines of gifts that never return: not chains.',
      'Two loops with the same length and total: reported once.',
      'A draw with no loop at all: empty answer.',
      'A two-person swap is the shortest possible loop.',
    ],
    postgresNotes: [
      'MySQL 8 and PostgreSQL both use WITH RECURSIVE; in both, a CTE that reads itself needs the word RECURSIVE.',
      'PostgreSQL can name the CTE columns in the header, walk (start_id, current_id, steps, total), which fixes their types from the anchor.',
      'PostgreSQL 14 and later also offer a CYCLE clause for loop detection; MySQL has no equivalent.',
    ],
    practice: 'Change the query to also list the smallest and largest single gift inside each loop, keeping the one-row-per-combination rule.',
  },
};
