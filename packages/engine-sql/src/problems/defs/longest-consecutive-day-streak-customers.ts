import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with runs as (
  select customer_id,
         transaction_date - (row_number() over (partition by customer_id order by transaction_date))::int as run_key
  from transactions
),
lengths as (
  select customer_id, run_key, count(*) as run_len
  from runs
  group by customer_id, run_key
)
select distinct customer_id
from lengths
where run_len = (select max(run_len) from lengths)
order by customer_id;`;

export const longestConsecutiveDayStreakCustomers: SqlProblemDef = {
  id: 'longest-consecutive-day-streak-customers',
  title: 'Customers with the longest streak of consecutive purchase days',
  catalogueIds: ['lc2752'],
  interpreted: false,
  area: 13,
  concepts: [
    'gaps and islands: date minus row number',
    'ROW_NUMBER() per customer',
    'GROUP BY the island key to measure each run',
    'keeping every customer tied at the overall maximum',
  ],
  tables: [
    {
      name: 'transactions',
      meaning: 'Purchases at a neighbourhood grocery’s loyalty programme, at most one per customer per day.',
      columns: [
        { name: 'transaction_id', type: 'integer', primaryKey: true, meaning: 'Purchase number.' },
        { name: 'customer_id', type: 'integer', meaning: 'The loyalty member who made the purchase.' },
        { name: 'transaction_date', type: 'date', meaning: 'The day of the purchase; a customer never has two purchases on the same day.' },
        { name: 'amount', type: 'integer', meaning: 'What the purchase cost, in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Customers 11 and 12 both reach a three-day streak (11 on 2–4 May, 12 on 5–7 May) and tie for the top; customer 13 never shops two days running.',
      rows: {
        transactions: [
          [1, 11, '2024-05-02', 640],
          [2, 12, '2024-05-01', 220],
          [3, 11, '2024-05-03', 180],
          [4, 13, '2024-05-03', 990],
          [5, 12, '2024-05-02', 310],
          [6, 11, '2024-05-04', 455],
          [7, 13, '2024-05-05', 120],
          [8, 12, '2024-05-05', 760],
          [9, 12, '2024-05-06', 85],
          [10, 11, '2024-05-08', 300],
          [11, 12, '2024-05-07', 410],
        ],
      },
    },
    {
      id: 'calendar-edges',
      name: 'Leap day, year end and two equal streaks',
      why: 'Customer 21’s streak crosses 29 Feb 2024 and they have a second three-day streak, yet must be listed once; customer 22’s crosses New Year; customer 23’s 28 Feb → 1 Mar 2023 is consecutive because 2023 has no 29 Feb.',
      rows: {
        transactions: [
          [31, 21, '2024-02-28', 150],
          [32, 21, '2024-02-29', 270],
          [33, 21, '2024-03-01', 90],
          [34, 21, '2024-03-10', 400],
          [35, 21, '2024-03-11', 125],
          [36, 21, '2024-03-12', 610],
          [37, 22, '2024-12-30', 330],
          [38, 22, '2024-12-31', 845],
          [39, 22, '2025-01-01', 260],
          [40, 23, '2023-02-28', 75],
          [41, 23, '2023-03-01', 515],
          [42, 24, '2024-06-15', 990],
        ],
      },
    },
    {
      id: 'only-single-days',
      name: 'Nobody shops two days in a row',
      why: 'Every streak has length 1, so the maximum is 1 and every customer who ever shopped ties for it.',
      rows: {
        transactions: [
          [51, 31, '2024-08-01', 200],
          [52, 31, '2024-08-03', 140],
          [53, 32, '2024-08-02', 380],
          [54, 33, '2024-08-10', 95],
        ],
      },
    },
    {
      id: 'no-transactions',
      name: 'No transactions',
      why: 'With no purchases there are no streaks and no maximum, so the answer is empty.',
      rows: { transactions: [] },
    },
  ],
  orderMatters: true,
  traceRefused: 'Window functions are outside the first-release curriculum',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer_id'],
      rows: [[11], [12]],
    },
    'calendar-edges': {
      columns: ['customer_id'],
      rows: [[21], [22]],
    },
    'only-single-days': {
      columns: ['customer_id'],
      rows: [[31], [32], [33]],
    },
    'no-transactions': {
      columns: ['customer_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a named step, runs, that tags every purchase with an island key.',
      why: 'The streak calculation needs an intermediate column that later steps group by.',
      how: 'runs will hold one row per sample purchase, eleven in all, each with its run_key.',
      alternatives: 'A derived table in FROM could hold the same rows without the WITH keyword.',
      tradeoff: 'A CTE names the step and lets the final query read it twice, here in FROM and in the subquery.',
      when: 'Multi-step calculations where a step is reused or deserves a name.',
    },
    {
      line: 2,
      what: 'Keeps the customer for each purchase.',
      why: 'Streaks belong to one customer, so the customer travels with every row.',
      how: 'Customer 11 contributes four rows, customer 12 five and customer 13 two in the sample.',
      alternatives: 'transaction_id could be kept as well for inspection, but nothing later uses it.',
      tradeoff: 'Carrying only the needed columns keeps the intermediate result small and readable.',
      when: 'Every window step that feeds a later GROUP BY.',
    },
    {
      line: 3,
      what: 'Subtracts the purchase’s position in the customer’s date order from its date.',
      why: 'Inside a run of consecutive days both date and position rise by one, so their difference stays fixed.',
      how: 'Customer 12: 1 May − 1 and 2 May − 2 both give 30 April; 5 May − 3, 6 May − 4 and 7 May − 5 all give 2 May.',
      alternatives: 'lag(transaction_date) can flag where a run starts, and a running sum of the flags numbers the runs.',
      tradeoff: 'The subtraction trick needs one window and no running sum, but relies on one purchase per day.',
      when: 'Gaps-and-islands over dates or integers with no duplicates per group.',
    },
    {
      line: 4,
      what: 'Reads every purchase from the transactions table.',
      why: 'Every day a customer shopped can be part of a streak.',
      how: 'All eleven sample purchases are read, in no particular order; the window sorts them itself.',
      alternatives: 'Filtering to a date range here would measure streaks within that range only.',
      tradeoff: 'No filter is needed because the question covers all time.',
      when: 'The base step of any per-customer streak report.',
    },
    {
      line: 6,
      what: 'Starts the second named step, lengths, one row per streak.',
      why: 'A streak is all purchases sharing a customer and a run_key, so they must be counted together.',
      how: 'The sample yields six streaks: customer 11 has lengths 3 and 1, customer 12 has 2 and 3, customer 13 has 1 and 1.',
      alternatives: 'The grouping could be written straight in the final query, but then the max would need it repeated.',
      tradeoff: 'Naming it once avoids copying the grouping into the subquery that finds the maximum.',
      when: 'When the same aggregate rows are compared against their own maximum.',
    },
    {
      line: 7,
      what: 'Outputs each streak’s customer, its key and its length in days.',
      why: 'The length is the number of purchases in the streak, one per day.',
      how: 'Customer 11 with key 1 May has three rows (2, 3, 4 May) so run_len is 3.',
      alternatives: 'max(transaction_date) - min(transaction_date) + 1 gives the same length in days.',
      tradeoff: 'count(*) is simplest and is correct because each day holds at most one purchase.',
      when: 'Measuring island sizes after the key is built.',
    },
    {
      line: 8,
      what: 'Reads the tagged purchases from the runs step.',
      why: 'The island keys only exist in runs, not in the base table.',
      how: 'Eleven tagged rows come in from runs in the sample.',
      alternatives: 'Nothing else in the query carries run_key, so runs is the only possible source.',
      tradeoff: 'Building on the previous step keeps each step to one idea.',
      when: 'Chained CTEs where each step refines the last.',
    },
    {
      line: 9,
      what: 'Forms one group per customer and island key.',
      why: 'Two streaks of the same customer have different keys, so they stay separate.',
      how: 'Customer 11’s keys are 1 May (three rows) and 4 May (the lone 8 May purchase).',
      alternatives: 'Grouping by run_key alone would merge different customers’ streaks that share a key.',
      tradeoff: 'Both columns are needed; the key is only unique within a customer.',
      when: 'Any island key computed with PARTITION BY.',
    },
    {
      line: 11,
      what: 'Returns each qualifying customer once.',
      why: 'A customer with two streaks of the maximum length would otherwise appear twice.',
      how: 'In calendar-edges, customer 21 has two three-day streaks; DISTINCT keeps one row for them.',
      alternatives: 'GROUP BY customer_id HAVING max(run_len) = … gives one row per customer as well.',
      tradeoff: 'DISTINCT is the shortest fix; the GROUP BY form states “best streak per customer” more directly.',
      when: 'Whenever the rows you filter are finer than the rows you report.',
    },
    {
      line: 12,
      what: 'Reads the streak lengths built by the second step.',
      why: 'The question is about streaks, so the final filter runs over streak rows.',
      how: 'Six streak rows in the sample, with lengths 3, 1, 2, 3, 1 and 1.',
      alternatives: 'Reading runs and grouping again here would repeat the previous step.',
      tradeoff: 'Using the named step keeps the final query to a filter and a sort.',
      when: 'Final selection over pre-aggregated rows.',
    },
    {
      line: 13,
      what: 'Keeps the streaks whose length equals the longest streak anyone has.',
      why: 'All customers tied at the top are winners, so the comparison is with the overall maximum.',
      how: 'The maximum in the sample is 3, reached by customer 11 (2–4 May) and customer 12 (5–7 May).',
      alternatives: 'rank() over (order by run_len desc) = 1 keeps the same rows using a window.',
      tradeoff: 'A scalar subquery with max() keeps ties naturally and reads plainly.',
      when: 'Return every row tied for the best value.',
    },
    {
      line: 14,
      what: 'Sorts the answer by customer number and ends the statement.',
      why: 'The question asks for ascending customer_id.',
      how: 'Customers 11 and 12 come out in that order in the sample.',
      alternatives: 'Ordering by the streak length first would be meaningless here, since all rows share it.',
      tradeoff: 'customer_id is unique after DISTINCT, so the order is fully determined.',
      when: 'Every answer whose row order is part of the specification.',
    },
  ],
  alternatives: [
    {
      name: 'One row per customer via GROUP BY',
      sql: `with runs as (
  select customer_id,
         transaction_date - (row_number() over (partition by customer_id order by transaction_date))::int as run_key
  from transactions
),
lengths as (
  select customer_id, run_key, count(*) as run_len
  from runs
  group by customer_id, run_key
)
select customer_id
from lengths
group by customer_id
having max(run_len) = (select max(run_len) from lengths)
order by customer_id;`,
      verdict: 'equivalent',
      explanation: 'Takes each customer’s best streak with max(run_len) and keeps customers whose best equals the overall best; grouping makes each customer appear once.',
      readability: 'Says “best streak per customer” in so many words.',
      performance: 'One extra grouping pass over the streaks; negligible.',
      prefer: 'This when you also want to show each customer’s best streak length.',
    },
    {
      name: 'Without DISTINCT',
      sql: `with runs as (
  select customer_id,
         transaction_date - (row_number() over (partition by customer_id order by transaction_date))::int as run_key
  from transactions
),
lengths as (
  select customer_id, run_key, count(*) as run_len
  from runs
  group by customer_id, run_key
)
select customer_id
from lengths
where run_len = (select max(run_len) from lengths)
order by customer_id;`,
      verdict: 'differs',
      differsOn: ['calendar-edges', 'only-single-days'],
      explanation: 'A customer with two streaks of the top length is listed once per streak: customer 21 appears twice in calendar-edges, and customer 31 twice when every streak is one day long.',
      readability: 'One word shorter.',
      performance: 'Skips a de-duplication step.',
      prefer: 'The reference: the answer is a list of customers, each once.',
    },
  ],
  debugging: [
    {
      name: 'Counting purchases instead of streaks',
      sql: `select customer_id
from transactions
group by customer_id
having count(*) >= all (select count(*) from transactions group by customer_id)
order by customer_id;`,
      errorPattern: null,
      differsOn: ['sample', 'calendar-edges', 'only-single-days'],
      what: 'No error, but it returns the customer with the most purchases, not the longest streak.',
      where: 'The whole query: count(*) per customer ignores whether the days touch.',
      why: 'Customer 12 has five purchases but gaps between them; the number of purchases is not a streak length.',
      diagnose: 'Check a winner by hand: do their days actually follow one another?',
      fix: 'Build an island key (date minus row number) and count per key.',
      prevent: 'Restate the question in words: “longest run of consecutive days”, not “most days”.',
    },
    {
      name: 'MySQL DATE_SUB',
      sql: `with runs as (
  select customer_id,
         date_sub(transaction_date, row_number() over (partition by customer_id order by transaction_date)) as run_key
  from transactions
)
select customer_id from runs;`,
      errorPattern: 'function date_sub\\(.*\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`date_sub(transaction_date, …)`.',
      why: 'DATE_SUB is MySQL; in PostgreSQL you subtract an integer number of days from a date with the minus sign.',
      diagnose: 'The message says the function date_sub(date, bigint) does not exist.',
      fix: 'Write `transaction_date - (row_number() over (…))::int`.',
      prevent: 'Remember PostgreSQL date arithmetic: date − integer is a date, date − date is an integer.',
    },
  ],
  experiments: [
    {
      name: 'Customer 13 fills the gap',
      hypothesis: 'A purchase by customer 13 on 4 May joins 3 and 5 May into a three-day streak, adding 13 to the winners.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into transactions (transaction_id, customer_id, transaction_date, amount) values (12, 13, '2024-05-04', 260)"],
      why: 'Dates 3, 4 and 5 May minus positions 1, 2 and 3 all give 2 May, one island of length 3.',
      conclusion: 'One missing day is the difference between three one-day streaks and one three-day streak.',
      changesResult: true,
    },
    {
      name: 'See the island keys',
      hypothesis: 'Listing each purchase with its run_key shows equal keys exactly where the days are consecutive.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select customer_id, transaction_date,
       transaction_date - (row_number() over (partition by customer_id order by transaction_date))::int as run_key
from transactions
order by customer_id, transaction_date;`,
      why: 'Customer 11’s 2, 3, 4 May share the key 1 May; their 8 May purchase gets a new key, 4 May.',
      conclusion: 'The key changes exactly when a day is skipped, which is why grouping by it finds the streaks.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A neighbourhood grocery runs a loyalty programme and wants to reward the members who shopped on the most consecutive days in a row.',
    statement: 'Each customer has at most one purchase per day. For every customer find their longest run of purchases on consecutive calendar days; return the customer_id of every customer whose longest run equals the longest run of anyone, ordered by customer_id ascending.',
    objective: 'Use the date-minus-row-number trick to find islands of consecutive days and keep all customers tied at the top.',
    assumptions: [
      'A single purchase is a run of length 1.',
      'Each customer is listed once even if they have two runs of the maximum length.',
      'Consecutive means calendar days, so 29 Feb follows 28 Feb only in a leap year.',
    ],
    intuition: 'Number each customer’s purchase days 1, 2, 3… in date order. While the days are consecutive, the date and the number climb together, so date minus number stays the same; a skipped day changes it. Equal values mark one streak.',
    construction: [
      'Number each customer’s purchases by date with row_number().',
      'Subtract that number of days from the date to get run_key.',
      'Group by customer and run_key and count the rows: the streak lengths.',
      'Keep streaks equal to the overall maximum and list their customers once, sorted.',
    ],
    processing: 'runs: FROM transactions → window row_number per customer → SELECT run_key. lengths: FROM runs → GROUP BY customer, run_key → count. Final: FROM lengths → WHERE run_len = (max) → DISTINCT → ORDER BY customer_id.',
    complexity: 'Sorting each customer’s purchases for the window dominates: O(n log n); the groupings are linear.',
    mistakes: [
      'Counting all purchases per customer instead of consecutive ones.',
      'Grouping by run_key without customer_id, merging different customers’ streaks.',
      'Forgetting DISTINCT, so a customer with two top streaks is listed twice.',
    ],
    hints: [
      'What stays the same between consecutive days and their positions 1, 2, 3?',
      'After you have streak lengths, how do you keep every streak tied for the longest?',
      'Can one customer own two streaks of the same top length?',
    ],
    edgeCases: [
      'A streak across 29 Feb in a leap year.',
      'A streak across New Year’s Eve.',
      'Every streak of length 1: everyone wins.',
      'A customer with two equal top streaks: listed once.',
      'No transactions: empty.',
    ],
    postgresNotes: [
      'MySQL’s DATE_SUB(d, INTERVAL n DAY) becomes d - n in PostgreSQL when d is a date and n an integer.',
      'row_number() returns bigint; PostgreSQL has date - integer but not date - bigint, so cast it with ::int.',
    ],
    practice: 'Return each winning customer with the first and last day of their winning streak.',
  },
};
