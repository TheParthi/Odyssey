import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select id, count(*) as num
from (
  select requester_id as id from request_accepted
  union all
  select accepter_id from request_accepted
) ends
group by id
order by num desc, id
limit 1;`;

export const mostFriends: SqlProblemDef = {
  id: 'most-friends',
  title: 'The person with the most friends',
  catalogueIds: ['lc602'],
  interpreted: false,
  area: 14,
  concepts: ['a friendship counts for both people', 'UNION ALL to stack two columns into one', 'GROUP BY on a derived table', 'ORDER BY … LIMIT 1 with a tie-breaker'],
  tables: [
    {
      name: 'request_accepted',
      meaning: 'Accepted friend requests on a neighbourhood app. Each row is one friendship between the person who asked and the person who accepted.',
      columns: [
        { name: 'requester_id', type: 'integer', primaryKey: true, meaning: 'Who sent the request.' },
        { name: 'accepter_id', type: 'integer', primaryKey: true, meaning: 'Who accepted it.' },
        { name: 'accept_date', type: 'date', meaning: 'When it was accepted.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Person 3 sent one request and accepted two, so 3 friends — more than anyone else; counting only one side would miss that.',
      rows: {
        request_accepted: [
          [1, 2, '2026-02-10'],
          [1, 3, '2026-02-11'],
          [2, 3, '2026-02-15'],
          [3, 4, '2026-02-20'],
        ],
      },
    },
    {
      id: 'tie',
      name: 'A tie for the most',
      why: 'People 5 and 6 both have two friends. A tie is broken by the smaller id, so the answer is 5 with 2.',
      rows: {
        request_accepted: [
          [5, 6, '2026-03-01'],
          [6, 7, '2026-03-02'],
          [8, 5, '2026-03-03'],
        ],
      },
    },
    {
      id: 'no-friends',
      name: 'No accepted requests',
      why: 'Nobody has a friend yet, so there is no top person and the answer is empty.',
      rows: { request_accepted: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  traceRefused: 'This statement is not a single SELECT',
  expected: {
    sample: {
      columns: ['id', 'num'],
      rows: [[3, 3]],
    },
    tie: {
      columns: ['id', 'num'],
      rows: [[5, 2]],
    },
    'no-friends': {
      columns: ['id', 'num'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns a person’s id and how many friends they have, as num.',
      why: 'The question asks who has the most friends and how many.',
      how: 'After stacking, every row of `ends` is one friendship end, so count(*) per id is a friend count.',
      alternatives: 'count(distinct …) is not needed: each friendship appears once per side.',
      tradeoff: 'count(*) is enough because the key forbids repeated pairs.',
      when: 'Degree counts in a graph stored as an edge list.',
    },
    {
      line: 2,
      what: 'Starts a derived table: a query used as if it were a table.',
      why: 'The two id columns must first be turned into one column before grouping.',
      how: 'The brackets hold a whole query; its result gets the name `ends` on line 6.',
      alternatives: 'A CTE (`with ends as (…)`) does the same and reads top-down.',
      tradeoff: 'A derived table keeps it in one statement; a CTE is easier to read when it grows.',
      when: 'Reshaping data before aggregating.',
    },
    {
      line: 3,
      what: 'Takes every requester as one end of a friendship.',
      why: 'A friendship counts for the person who asked.',
      how: 'The column is renamed id so both halves share a name.',
      alternatives: 'Any name works as long as the outer query uses it.',
      tradeoff: 'Naming it in the first branch is enough for a UNION.',
      when: 'The first branch of any UNION stack.',
    },
    {
      line: 4,
      what: 'Stacks the second half under the first, keeping every row.',
      why: 'Each friendship must count once for each side, so nothing may be removed.',
      how: 'UNION ALL keeps duplicates; plain UNION would merge two friendships of the same person into one row.',
      alternatives: 'UNION — wrong here, because it removes repeated ids.',
      tradeoff: 'UNION ALL is both correct and cheaper.',
      when: 'Stacking rows that must all be counted.',
    },
    {
      line: 5,
      what: 'Takes every accepter as the other end of a friendship.',
      why: 'A friendship counts for the person who accepted too.',
      how: 'Four friendships give eight ends in the sample.',
      alternatives: 'Reading the table twice is the simplest way to see both columns as one.',
      tradeoff: 'Two reads of a small table are cheap.',
      when: 'The second branch of any UNION stack.',
    },
    {
      line: 6,
      what: 'Closes the derived table and names it `ends`.',
      why: 'Naming the subquery lets the outer query refer to it; PostgreSQL before version 16 and MySQL require the name.',
      how: 'The outer query reads ends.id.',
      alternatives: 'Any name; it is only used in this query.',
      tradeoff: 'A short descriptive name helps the reader.',
      when: 'Every derived table in a FROM clause.',
    },
    {
      line: 7,
      what: 'Makes one group per person.',
      why: 'The friend count is per person.',
      how: 'Person 3 appears three times in `ends`, so their group has three rows.',
      alternatives: 'Grouping the two columns separately would need adding the counts afterwards.',
      tradeoff: 'Stacking first makes one grouping enough.',
      when: 'Counting appearances in either of two columns.',
    },
    {
      line: 8,
      what: 'Puts the person with the most friends first; on a tie, the smaller id first.',
      why: 'The top row is the answer, and the tie-breaker makes it the same every time.',
      how: '`num desc` puts the largest count first; `id` orders ties.',
      alternatives: 'Without `id`, which tied person comes first is not defined.',
      tradeoff: 'A tie-breaker costs nothing and removes randomness.',
      when: 'Every top-1 query where ties can happen.',
    },
    {
      line: 9,
      what: 'Keeps only the first row and ends the statement.',
      why: 'The question asks for one person.',
      how: 'LIMIT 1 after sorting; with no rows at all, nothing is returned.',
      alternatives: '`fetch first 1 row only` is the standard spelling.',
      tradeoff: 'LIMIT is short and works in PostgreSQL and MySQL.',
      when: 'Top-1 answers after a sort.',
    },
  ],
  alternatives: [
    {
      name: 'CTE instead of a derived table',
      sql: `with ends as (
  select requester_id as id from request_accepted
  union all
  select accepter_id from request_accepted
)
select id, count(*) as num
from ends
group by id
order by num desc, id
limit 1;`,
      verdict: 'equivalent',
      explanation: 'Same steps; the stack is named first and then counted.',
      readability: 'Reads top to bottom.',
      performance: 'Same plan in PostgreSQL.',
      prefer: 'Either; a CTE helps when the query grows.',
    },
    {
      name: 'UNION instead of UNION ALL',
      sql: `select id, count(*) as num
from (
  select requester_id as id from request_accepted
  union
  select accepter_id from request_accepted
) ends
group by id
order by num desc, id
limit 1;`,
      verdict: 'differs',
      differsOn: ['sample', 'tie'],
      explanation: 'UNION removes duplicate ids, so everyone ends up with a count of 1.',
      readability: 'One word shorter, and wrong.',
      performance: 'Slower too: it has to remove duplicates.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Counting only accepted requests',
      sql: `select accepter_id as id, count(*) as num
from request_accepted
group by accepter_id
order by num desc, id
limit 1;`,
      errorPattern: null,
      differsOn: ['sample', 'tie'],
      what: 'No error; the counts are too small and the wrong person can win.',
      where: 'Only accepter_id is counted.',
      why: 'A friendship counts for both people; this counts only the person who accepted.',
      diagnose: 'Add up the counts: they should total twice the number of friendships.',
      fix: 'Stack requester_id and accepter_id with UNION ALL before counting.',
      prevent: 'For a two-sided relationship, ask whether both sides count.',
    },
    {
      name: 'MAX of a COUNT in one step',
      sql: `select id, max(count(*)) as num
from (
  select requester_id as id from request_accepted
  union all
  select accepter_id from request_accepted
) ends
group by id;`,
      errorPattern: 'aggregate function calls cannot be nested',
      what: 'PostgreSQL refuses the statement.',
      where: '`max(count(*))`.',
      why: 'One query level can aggregate once; MAX of the per-person counts needs a second level.',
      diagnose: 'The error says aggregate calls cannot be nested.',
      fix: 'Sort the counts and take the first row, or compute the counts in a subquery and take MAX outside.',
      prevent: 'One aggregate level per SELECT; nest queries, not aggregates.',
    },
  ],
  experiments: [
    {
      name: 'Person 4 makes two more friends',
      hypothesis: 'Two new friendships for person 4 create a four-way tie at three friends, and the smallest id wins.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into request_accepted (requester_id, accepter_id, accept_date) values (4, 1, '2026-03-01'), (2, 4, '2026-03-02')"],
      why: 'Person 4 now has 3 friends, as does person 3 — and persons 1 and 2 too; the smallest id among them, 1, wins.',
      conclusion: 'Tie-breaking rules decide the answer whenever counts are equal.',
      changesResult: true,
    },
    {
      name: 'Everyone’s friend count',
      hypothesis: 'Removing LIMIT shows the whole ranking.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select id, count(*) as num
from (
  select requester_id as id from request_accepted
  union all
  select accepter_id from request_accepted
) ends
group by id
order by num desc, id;`,
      why: 'Person 3 has 3, persons 1 and 2 have 2 each, person 4 has 1.',
      conclusion: 'Check the full ranking before trusting the top row.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A neighbourhood app wants to feature the member with the most friends. Each accepted request is a friendship for both the sender and the accepter.',
    statement: 'Return id and num for the person with the most friends, where every accepted request counts as one friend for each of its two people. If several people tie, return the one with the smallest id. With no friendships, return nothing.',
    objective: 'Count appearances across two columns by stacking them with UNION ALL, then pick the top row with a tie-breaker.',
    assumptions: ['A pair appears at most once.', 'Nobody befriends themselves.'],
    intuition: 'Write down both names of every friendship in one long list, then see whose name appears most often.',
    construction: ['Select requester_id as id.', 'UNION ALL accepter_id.', 'Group by id and count.', 'Order by count descending, then id; take one row.'],
    processing: 'The derived table runs first (two reads stacked). Then GROUP BY id → SELECT count → ORDER BY num DESC, id → LIMIT 1.',
    complexity: 'Two reads of the table and one grouping: O(n), plus sorting the people.',
    mistakes: ['Counting only one side of the friendship.', 'UNION instead of UNION ALL.', 'No tie-breaker, so the answer can change between runs.'],
    hints: ['How many friends does one accepted request create?', 'How do you turn two columns into one?', 'What should happen when two people tie?'],
    edgeCases: ['Ties: smallest id.', 'A person who only ever accepted requests.', 'No friendships: empty answer.'],
    postgresNotes: [
      'PostgreSQL before version 16 requires an alias for every subquery in FROM, and so does MySQL; PostgreSQL 16 and later accept a subquery without one.',
      'The source guarantees a single top person; Odyssey adds a tie-break by id so the answer is defined when there is a tie.',
    ],
    practice: 'Return everyone who ties for the most friends, not just one.',
  },
};
