import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with per_visit as (
  select v.user_id, v.visit_date, count(t.transaction_date) as cnt
  from visits v
  left join transactions t on t.user_id = v.user_id and t.transaction_date = v.visit_date
  group by v.user_id, v.visit_date
)
select g.n as transactions_count, count(p.user_id) as visits_count
from generate_series(0, (select max(cnt) from per_visit)) as g(n)
left join per_visit p on p.cnt = g.n
group by g.n
order by g.n;`;

export const transactionsPerVisitHistogram: SqlProblemDef = {
  id: 'transactions-per-visit-histogram',
  title: 'How many visits had 0, 1, 2 … transactions',
  catalogueIds: ['lc1336'],
  interpreted: false,
  area: 14,
  concepts: ['LEFT JOIN keeps visits with no transactions', 'count per visit, then count the counts', 'generate_series fills the missing buckets', 'COUNT(column) counts 0 for an unmatched bucket', 'a CTE names the intermediate result'],
  tables: [
    {
      name: 'visits',
      meaning: 'Days on which a customer walked into a credit union branch. A customer is recorded at most once per day.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The customer who visited.' },
        { name: 'visit_date', type: 'date', primaryKey: true, meaning: 'The day of the visit.' },
      ],
    },
    {
      name: 'transactions',
      meaning: 'Transactions made at the branch. Every transaction happened during a visit by the same customer on the same day, and identical rows can repeat.',
      columns: [
        { name: 'user_id', type: 'integer', meaning: 'The customer who made the transaction.' },
        { name: 'transaction_date', type: 'date', meaning: 'The day of the transaction, which is also the day of a visit by this customer.' },
        { name: 'amount', type: 'integer', meaning: 'Amount of the transaction in whole currency units.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three visits have no transactions, two have one, one has two and one has four (including a repeated identical row), so the bucket for 3 exists but is 0.',
      rows: {
        visits: [
          [1, '2025-06-02'],
          [1, '2025-06-09'],
          [2, '2025-06-02'],
          [3, '2025-06-03'],
          [3, '2025-06-10'],
          [4, '2025-06-05'],
          [5, '2025-06-11'],
        ],
        transactions: [
          [1, '2025-06-02', 40],
          [2, '2025-06-02', 120],
          [2, '2025-06-02', 65],
          [3, '2025-06-10', 300],
          [5, '2025-06-11', 15],
          [5, '2025-06-11', 15],
          [5, '2025-06-11', 80],
          [5, '2025-06-11', 22],
        ],
      },
    },
    {
      id: 'no-transactions',
      name: 'Visits but no transactions at all',
      why: 'Every visit has zero transactions, so the maximum is 0 and the answer is the single bucket 0 holding all three visits.',
      rows: {
        visits: [
          [7, '2025-09-30'],
          [7, '2025-10-01'],
          [8, '2025-10-01'],
        ],
        transactions: [],
      },
    },
    {
      id: 'no-visits',
      name: 'No visits recorded',
      why: 'With no visits there is no maximum to count up to, so there are no buckets and the answer is empty.',
      rows: { visits: [], transactions: [] },
    },
  ],
  orderMatters: true,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['transactions_count', 'visits_count'],
      rows: [[0, 3], [1, 2], [2, 1], [3, 0], [4, 1]],
    },
    'no-transactions': {
      columns: ['transactions_count', 'visits_count'],
      rows: [[0, 3]],
    },
    'no-visits': {
      columns: ['transactions_count', 'visits_count'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a named intermediate result, per_visit, with one row per visit.',
      why: 'The answer counts visits per transaction count, so each visit’s own count must exist first.',
      how: 'per_visit will hold seven rows for the sample’s seven visits, each with its transaction count.',
      alternatives: 'A subquery in FROM could hold the same rows, but it would have to be written twice (here and in max).',
      tradeoff: 'A CTE is used twice by name, which a derived table cannot be; the trace cannot draw either.',
      when: 'When an intermediate result is needed by more than one part of the final query.',
    },
    {
      line: 2,
      what: 'Returns each visit and the number of transactions matched to it.',
      why: 'COUNT of a transactions column is 0 for a visit with no matching transaction.',
      how: 'Visit (5, 2025-06-11) counts 4 rows, the repeated 15 included; visit (4, 2025-06-05) counts 0.',
      alternatives: 'count(*) would count the NULL row a LEFT JOIN produces and give 1 for an empty visit.',
      tradeoff: 'Counting a column from the joined table is the standard way to get true zeros after a LEFT JOIN.',
      when: 'Counting children per parent where some parents have none.',
    },
    {
      line: 3,
      what: 'Reads every visit, calling the table `v`.',
      why: 'Every visit must be counted, including visits where nothing was done.',
      how: 'Seven visits in the sample, three of them with no transactions.',
      alternatives: 'Starting from transactions would never see the visits with no transactions.',
      tradeoff: 'Start from the table that defines what is being counted: here, visits.',
      when: 'Whenever the zero bucket matters.',
    },
    {
      line: 4,
      what: 'Attaches each visit’s transactions: same customer, same day, keeping visits with none.',
      why: 'A transaction belongs to the visit by the same customer on the same day.',
      how: 'Visit (2, 2025-06-02) gets two rows (120 and 65); visit (1, 2025-06-09) gets one row of NULLs.',
      alternatives: 'An inner join would drop the three empty visits and the 0 bucket would be wrong.',
      tradeoff: 'The LEFT JOIN costs nothing extra and keeps the zero cases honest.',
      when: 'Matching events to sessions by owner and date.',
    },
    {
      line: 5,
      what: 'Makes one group per visit and closes the CTE.',
      why: 'Each visit, identified by customer and day, needs exactly one count.',
      how: 'User 1’s two visits form two separate groups because their dates differ.',
      alternatives: 'Grouping by user_id alone would merge different visits of the same customer.',
      tradeoff: 'Group by the full key of the thing being counted.',
      when: 'Per-entity counts where the entity has a composite key.',
    },
    {
      line: 7,
      what: 'Returns each bucket and how many visits fall into it.',
      why: 'The answer lists every transaction count with the number of visits that had exactly that many.',
      how: 'Bucket 0 matches three per_visit rows and bucket 3 matches none, so count(p.user_id) gives 3 and 0.',
      alternatives: 'count(*) would give 1 for an empty bucket because of the LEFT JOIN’s NULL row.',
      tradeoff: 'Counting a column from per_visit gives the true zero for empty buckets.',
      when: 'Histograms where empty bins must show 0.',
    },
    {
      line: 8,
      what: 'Generates the numbers 0, 1, 2 … up to the largest per-visit count.',
      why: 'Every count from 0 to the maximum must appear, even ones no visit had.',
      how: 'The largest count in the sample is 4, so the series is 0, 1, 2, 3, 4.',
      alternatives: 'A recursive CTE counting from 0 to the maximum builds the same list portably.',
      tradeoff: 'generate_series is short but PostgreSQL-specific; the recursive CTE works in MySQL 8 too.',
      when: 'Filling gaps in any histogram, calendar or numbered range.',
    },
    {
      line: 9,
      what: 'Matches each bucket number to the visits with exactly that many transactions.',
      why: 'A LEFT JOIN keeps buckets that no visit matches, such as 3 in the sample.',
      how: 'Bucket 1 matches visits (1, 2025-06-02) and (3, 2025-06-10); bucket 3 matches nothing.',
      alternatives: 'A correlated count in SELECT, (select count(*) from per_visit p where p.cnt = g.n), gives the same.',
      tradeoff: 'The join plus GROUP BY and the correlated count are equally clear at this size.',
      when: 'Attaching data to a generated scaffold of values.',
    },
    {
      line: 10,
      what: 'Makes one group per bucket number.',
      why: 'Each bucket must become a single output row with its visit count.',
      how: 'Bucket 0’s three joined rows collapse into one row with visits_count 3.',
      alternatives: 'Grouping by p.cnt instead would lose the empty buckets, whose p.cnt is NULL.',
      tradeoff: 'Group by the scaffold column, never the column from the optional side.',
      when: 'After a LEFT JOIN from a generated series.',
    },
    {
      line: 11,
      what: 'Lists buckets from 0 upward and ends the statement.',
      why: 'The source asks for the result ordered by transactions_count.',
      how: 'Rows come out as 0, 1, 2, 3, 4 in the sample.',
      alternatives: 'ORDER BY transactions_count, the output name, sorts the same way.',
      tradeoff: 'Bucket numbers are unique, so the order is fully determined.',
      when: 'Histograms read in their natural numeric order.',
    },
  ],
  alternatives: [
    {
      name: 'Recursive CTE for the range',
      sql: `with recursive per_visit as (
  select v.user_id, v.visit_date, count(t.transaction_date) as cnt
  from visits v
  left join transactions t on t.user_id = v.user_id and t.transaction_date = v.visit_date
  group by v.user_id, v.visit_date
),
nums as (
  select 0 as n from per_visit having count(*) > 0
  union all
  select n + 1 from nums where n < (select max(cnt) from per_visit)
)
select nums.n as transactions_count, count(p.user_id) as visits_count
from nums
left join per_visit p on p.cnt = nums.n
group by nums.n
order by nums.n;`,
      verdict: 'equivalent',
      explanation: 'The recursive part counts up from 0 to the maximum one step at a time; the HAVING stops it from starting when there are no visits.',
      readability: 'Longer, but uses only standard SQL that MySQL 8 also accepts.',
      performance: 'One step per bucket, which is tiny here.',
      prefer: 'This when generate_series is unavailable; the reference in PostgreSQL.',
    },
    {
      name: 'Only the buckets that occur',
      sql: `select p.cnt as transactions_count, count(*) as visits_count
from (
  select v.user_id, v.visit_date, count(t.transaction_date) as cnt
  from visits v
  left join transactions t on t.user_id = v.user_id and t.transaction_date = v.visit_date
  group by v.user_id, v.visit_date
) p
group by p.cnt
order by p.cnt;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Grouping the per-visit counts directly lists only counts that some visit had, so the empty bucket 3 is missing.',
      readability: 'Simpler, and correct whenever the counts happen to have no gaps.',
      performance: 'Slightly cheaper: no series and no second join.',
      prefer: 'The reference: the question asks for every value from 0 to the maximum.',
    },
  ],
  debugging: [
    {
      name: 'count(*) after the LEFT JOIN',
      sql: `with per_visit as (
  select v.user_id, v.visit_date, count(*) as cnt
  from visits v
  left join transactions t on t.user_id = v.user_id and t.transaction_date = v.visit_date
  group by v.user_id, v.visit_date
)
select g.n as transactions_count, count(p.user_id) as visits_count
from generate_series(0, (select max(cnt) from per_visit)) as g(n)
left join per_visit p on p.cnt = g.n
group by g.n
order by g.n;`,
      errorPattern: null,
      differsOn: ['sample', 'no-transactions'],
      what: 'No error, but visits with no transactions are counted as having one.',
      where: '`count(*)` inside per_visit.',
      why: 'The LEFT JOIN gives an empty visit one row of NULLs, and count(*) counts that row.',
      diagnose: 'Bucket 0 shows 0 visits even though some customers visited and did nothing.',
      fix: 'Count a column from transactions, such as count(t.transaction_date).',
      prevent: 'After a LEFT JOIN, count a column from the right-hand table.',
    },
    {
      name: 'Aggregate inside the series call',
      sql: `with per_visit as (
  select v.user_id, v.visit_date, count(t.transaction_date) as cnt
  from visits v
  left join transactions t on t.user_id = v.user_id and t.transaction_date = v.visit_date
  group by v.user_id, v.visit_date
)
select g.n as transactions_count, count(p.user_id) as visits_count
from per_visit p, generate_series(0, max(p.cnt)) as g(n)
group by g.n;`,
      errorPattern: 'aggregate functions are not allowed in functions in FROM',
      what: 'PostgreSQL refuses the statement.',
      where: '`generate_series(0, max(p.cnt))` in FROM.',
      why: 'FROM is evaluated before any grouping, so an aggregate cannot be used there; the maximum must come from a scalar subquery.',
      diagnose: 'An error saying aggregate functions are not allowed in functions in FROM.',
      fix: 'Write the bound as (select max(cnt) from per_visit).',
      prevent: 'Compute bounds for generated ranges in a scalar subquery, never directly in FROM.',
    },
  ],
  experiments: [
    {
      name: 'A record-breaking visit',
      hypothesis: 'A new visit with six transactions extends the buckets to 6: bucket 5 appears with 0 visits and bucket 6 with 1.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: [
        "insert into visits (user_id, visit_date) values (6, '2025-06-12')",
        "insert into transactions (user_id, transaction_date, amount) values (6, '2025-06-12', 10), (6, '2025-06-12', 20), (6, '2025-06-12', 30), (6, '2025-06-12', 40), (6, '2025-06-12', 50), (6, '2025-06-12', 60)",
      ],
      why: 'The maximum rises from 4 to 6, so the series grows, and bucket 5 appears with 0 visits.',
      conclusion: 'The range of the answer depends on the data’s maximum, not on a fixed list.',
      changesResult: true,
    },
    {
      name: 'A transaction on an existing busy visit day',
      hypothesis: 'Adding a fifth transaction to user 5’s visit moves that visit from bucket 4 to bucket 5.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into transactions (user_id, transaction_date, amount) values (5, '2025-06-11', 9)"],
      why: 'That visit now has 5 transactions, so bucket 4 drops to 0 visits and a new bucket 5 holds 1.',
      conclusion: 'A bucket can become empty and still be listed, because it is below the maximum.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A credit union branch wants to know how busy visits are: how many visits had no transactions, how many had one, two, and so on.',
    statement: 'Return transactions_count and visits_count, where visits_count is the number of visits (customer and day) that had exactly transactions_count transactions. List every transactions_count from 0 up to the largest count any visit had, ordered by transactions_count.',
    objective: 'Count per visit with a LEFT JOIN, then count those counts over a generated range so empty buckets show 0.',
    assumptions: ['Every transaction happened during a visit by the same customer on the same day.', 'Identical transaction rows are separate transactions and each one counts.', 'With no visits at all there is no maximum, so the answer is empty.'],
    intuition: 'First give every visit its number of transactions; then lay out the numbers 0 to the maximum and count how many visits landed on each.',
    construction: ['LEFT JOIN visits to transactions on customer and day.', 'Count transactions per visit with count(t.transaction_date).', 'Generate 0 … max of those counts.', 'LEFT JOIN the per-visit counts onto the series and count visits per number.', 'Order by the number.'],
    processing: 'CTE per_visit: FROM visits → LEFT JOIN transactions → GROUP BY visit → COUNT. Main: generate_series(0, max) → LEFT JOIN per_visit → GROUP BY n → COUNT → SELECT → ORDER BY n.',
    complexity: 'One join and grouping over visits and transactions, O(v + t), plus a series of max + 1 numbers.',
    mistakes: ['count(*) after a LEFT JOIN, which counts empty visits as 1.', 'Grouping the per-visit counts directly and losing empty buckets.', 'Matching transactions to visits by customer only, merging different days.'],
    hints: ['What count should a visit with no transactions get?', 'Which bucket numbers must appear even if no visit has them?', 'How do you produce the numbers 0 to N in PostgreSQL?'],
    edgeCases: ['Gaps in the counts: listed with 0.', 'Repeated identical transactions: each counts.', 'No transactions at all: a single bucket 0.', 'No visits: empty.'],
    postgresNotes: ['MySQL solutions often build the 0 … N range with user variables or a recursive CTE; PostgreSQL has generate_series built in.', 'PostgreSQL does not allow an aggregate directly in a FROM-clause function call; take the bound from a scalar subquery.'],
    practice: 'Change the report so it counts distinct customers per bucket instead of visits, and decide what to do with a customer in two buckets.',
  },
};
