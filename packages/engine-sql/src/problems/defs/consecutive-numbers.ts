import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct l1.num as consecutive_nums
from logs l1
join logs l2 on l2.id = l1.id + 1
join logs l3 on l3.id = l1.id + 2
where l1.num = l2.num and l2.num = l3.num
order by consecutive_nums;`;

export const consecutiveNumbers: SqlProblemDef = {
  id: 'consecutive-numbers',
  title: 'Values seen three times in a row',
  catalogueIds: ['lc180'],
  interpreted: false,
  area: 12,
  concepts: ['self-join on the next id', 'three copies of one table', 'DISTINCT on the answer', 'LAG / LEAD as the window version'],
  tables: [
    {
      name: 'logs',
      meaning: 'A sensor log: each reading gets the next id, so id order is reading order. The value is stored as text.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Reading number; ids run 1, 2, 3, … with no gaps.' },
        { name: 'num', type: 'text', meaning: 'The value read, as text.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: '"4" appears at ids 2, 3 and 4 in a row; "7" appears three times too, but never three in a row, so only "4" qualifies.',
      rows: {
        logs: [
          [1, '7'],
          [2, '4'],
          [3, '4'],
          [4, '4'],
          [5, '7'],
          [6, '2'],
          [7, '7'],
        ],
      },
    },
    {
      id: 'long-run',
      name: 'A run of five, and two runs of the same value',
      why: '"9" runs five times (ids 1–5) — that is three overlapping triples but must be listed once — and "3" has two separate runs of three.',
      rows: {
        logs: [
          [1, '9'],
          [2, '9'],
          [3, '9'],
          [4, '9'],
          [5, '9'],
          [6, '3'],
          [7, '3'],
          [8, '3'],
          [9, '5'],
          [10, '3'],
          [11, '3'],
          [12, '3'],
        ],
      },
    },
    {
      id: 'only-pairs',
      name: 'Only pairs',
      why: 'Values repeat at most twice in a row, so no value qualifies and the answer is empty.',
      rows: {
        logs: [
          [1, '1'],
          [2, '1'],
          [3, '2'],
          [4, '2'],
          [5, '1'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['consecutive_nums'],
      rows: [['4']],
    },
    'long-run': {
      columns: ['consecutive_nums'],
      rows: [['3'], ['9']],
    },
    'only-pairs': {
      columns: ['consecutive_nums'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each value that passes the test, once, as consecutive_nums.',
      why: 'A long run contains several overlapping triples; DISTINCT reports the value once.',
      how: 'In the long-run dataset the “9” triples start at ids 1, 2 and 3: three rows collapse to one.',
      alternatives: 'GROUP BY l1.num does the same job as DISTINCT here.',
      tradeoff: 'DISTINCT is shortest when only the value is needed.',
      when: 'Any query whose matches can repeat the same answer.',
    },
    {
      line: 2,
      what: 'Reads the log as `l1`: the first reading of a possible triple.',
      why: 'Each reading is tried as the start of a run of three.',
      how: 'Seven readings in the sample, so seven possible starts.',
      alternatives: 'Treating each reading as the middle of the triple works too, with ids −1 and +1.',
      tradeoff: 'Starting at the first reading keeps the arithmetic positive.',
      when: 'Pattern matching over ordered rows.',
    },
    {
      line: 3,
      what: 'Attaches the reading right after it, as `l2`.',
      why: 'The next reading is the one whose id is one more.',
      how: 'The last reading has no next one and drops out of the inner join.',
      alternatives: '`lead(num) over (order by id)` reads the next value without a join.',
      tradeoff: 'The join needs ids without gaps; LEAD follows the order whatever the ids are.',
      when: 'Comparing a row with its neighbour in a numbered sequence.',
    },
    {
      line: 4,
      what: 'Attaches the reading two places later, as `l3`.',
      why: 'A run of three needs a third reading.',
      how: 'Only starts with two readings after them survive: ids 1 to 5 in the sample.',
      alternatives: '`lead(num, 2) over (order by id)`.',
      tradeoff: 'Each extra reading in the pattern is one more join.',
      when: 'Fixed-length patterns such as three or four in a row.',
    },
    {
      line: 5,
      what: 'Keeps the triples whose three values are equal.',
      why: 'Three in a row means the same value at ids n, n + 1 and n + 2.',
      how: 'Two equalities are enough: if l1 = l2 and l2 = l3 then all three match. Text is compared exactly.',
      alternatives: 'Writing `l1.num = l3.num` as well is redundant but harmless.',
      tradeoff: 'Fewer conditions, same meaning.',
      when: 'Checking several columns for equality.',
    },
    {
      line: 6,
      what: 'Sorts the values and ends the statement.',
      why: 'Any order is accepted; sorting makes the answer stable.',
      how: 'num is text, so “10” would sort before “9” — fine for reading, but worth knowing.',
      alternatives: 'Leave the ORDER BY out; any order is accepted.',
      tradeoff: 'A tiny sort for a predictable answer.',
      when: 'Presenting a short list of values.',
    },
  ],
  alternatives: [
    {
      name: 'LEAD window function',
      sql: `select distinct num as consecutive_nums
from (
  select num, lead(num) over (order by id) as next1, lead(num, 2) over (order by id) as next2
  from logs
) w
where num = next1 and num = next2
order by consecutive_nums;`,
      verdict: 'equivalent',
      explanation: 'LEAD reads the next and the one-after-next value in id order; the outer query keeps rows where all three match.',
      readability: 'Clear once window functions are known.',
      performance: 'One sort instead of two joins.',
      prefer: 'LEAD in real logs, where ids can have gaps. Odyssey’s trace cannot draw window functions, so the reference uses joins.',
    },
    {
      name: 'Without DISTINCT',
      sql: `select l1.num as consecutive_nums
from logs l1
join logs l2 on l2.id = l1.id + 1
join logs l3 on l3.id = l1.id + 2
where l1.num = l2.num and l2.num = l3.num
order by consecutive_nums;`,
      verdict: 'differs',
      differsOn: ['long-run'],
      explanation: 'Every triple becomes a row: the five “9”s give three rows and the two runs of “3” give two.',
      readability: 'Same.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Counting instead of checking the order',
      sql: `select num as consecutive_nums
from logs
group by num
having count(*) >= 3
order by consecutive_nums;`,
      errorPattern: null,
      differsOn: ['sample', 'only-pairs'],
      what: 'No error; values that appear three times anywhere are listed, in a row or not.',
      where: 'GROUP BY num with HAVING count(*) >= 3.',
      why: 'Grouping forgets the order of the readings, so “in a row” cannot be checked.',
      diagnose: 'Look for a listed value whose readings are separated by other values: “7” in the sample, “1” in the pairs-only dataset.',
      fix: 'Compare each reading with the next two, by id.',
      prevent: 'If order matters, the query must look at neighbours, not totals.',
    },
    {
      name: 'Ambiguous column',
      sql: `select distinct num
from logs l1
join logs l2 on l2.id = l1.id + 1
join logs l3 on l3.id = l1.id + 2
where l1.num = l2.num and l2.num = l3.num;`,
      errorPattern: 'column reference "num" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: '`select distinct num`.',
      why: 'Three copies of logs are joined, so there are three columns called num.',
      diagnose: 'The error names the column; look for the same table joined more than once.',
      fix: 'Write `l1.num`.',
      prevent: 'In a self-join, qualify every column with its alias.',
    },
  ],
  experiments: [
    {
      name: 'Break the run of 4s',
      hypothesis: 'Changing the middle “4” to “8” leaves no value three times in a row.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update logs set num = '8' where id = 3"],
      why: 'ids 2, 3, 4 now read 4, 8, 4 — no triple matches anywhere, so the answer becomes empty.',
      conclusion: 'One reading in the middle decides a whole run.',
      changesResult: true,
    },
    {
      name: 'Show every triple that matched',
      hypothesis: 'Listing the starting id shows why DISTINCT is needed.',
      caseId: 'long-run',
      before: REFERENCE,
      after: `select l1.id as starts_at, l1.num
from logs l1
join logs l2 on l2.id = l1.id + 1
join logs l3 on l3.id = l1.id + 2
where l1.num = l2.num and l2.num = l3.num
order by l1.id;`,
      why: 'Triples start at ids 1, 2, 3 (“9”), 6 and 10 (“3”): five matches for two values.',
      conclusion: 'A run longer than three, or two runs, produce repeated values without DISTINCT.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A sensor writes one reading after another. Engineers want to know which values were read at least three times in a row, which can mean a stuck sensor.',
    statement: 'Return each value of num that appears in at least three consecutive readings (by id), once, in a column named consecutive_nums. Any order is accepted.',
    objective: 'Match a pattern over ordered rows by joining a table to itself on the next id, and remove repeated answers with DISTINCT.',
    assumptions: ['ids are consecutive with no gaps.', 'num is text; equal means exactly the same text.'],
    intuition: 'Line each reading up with the next two. If all three say the same thing, that value counts.',
    construction: ['Read logs three times as l1, l2, l3.', 'Join l2 on id + 1 and l3 on id + 2.', 'Keep rows where the three values are equal.', 'Select the value with DISTINCT.'],
    processing: 'FROM logs l1 → JOIN l2 → JOIN l3 → WHERE all equal → SELECT l1.num → DISTINCT → ORDER BY.',
    complexity: 'Two joins on the key: about O(n) with an index or hash, giving at most n − 2 triples.',
    mistakes: ['GROUP BY with COUNT, which ignores order.', 'Forgetting DISTINCT for long or repeated runs.', 'Unqualified column names in a self-join.'],
    hints: ['How do you find the reading right after id 5?', 'How many times does a run of five contain a run of three?', 'Why can’t GROUP BY see order?'],
    edgeCases: ['A run longer than three is listed once.', 'Two separate runs of the same value are listed once.', 'Pairs only: empty answer.'],
    postgresNotes: [
      'The source names the output column ConsecutiveNums; in PostgreSQL a capitalised name must be double-quoted, so Odyssey uses consecutive_nums.',
      'If ids could have gaps, LEAD/LAG (in PostgreSQL and MySQL 8) is the safer tool.',
    ],
    practice: 'Return each run of three or more as one row: the value, the first id and the length of the run.',
  },
};
