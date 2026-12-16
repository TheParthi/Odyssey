import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct d.visited_on,
       (select sum(c.amount) from customer c where c.visited_on between d.visited_on - 6 and d.visited_on) as amount,
       round((select sum(c.amount) from customer c where c.visited_on between d.visited_on - 6 and d.visited_on) / 7.0, 2) as average_amount
from customer d
where d.visited_on >= (select min(x.visited_on) from customer x) + 6
order by d.visited_on;`;

export const sevenDayRevenue: SqlProblemDef = {
  id: 'seven-day-revenue',
  title: 'Seven-day moving total and average',
  catalogueIds: ['lc1321', 'tuf28'],
  interpreted: false,
  area: 14,
  concepts: ['a moving window of the last 7 days', 'only days with a full window', 'per-day versus per-visit totals', 'SUM … OVER (ROWS 6 PRECEDING) as the window version'],
  tables: [
    {
      name: 'customer',
      meaning: 'Visits to a small restaurant: who came, on which day, and how much they paid. Every day of the period has at least one visit.',
      columns: [
        { name: 'customer_id', type: 'integer', primaryKey: true, meaning: 'The customer.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
        { name: 'visited_on', type: 'date', primaryKey: true, meaning: 'Day of the visit; a customer visits at most once a day.' },
        { name: 'amount', type: 'integer', meaning: 'What they paid, in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Eight days, 1–8 March, with two visits on 4 March. The first full window ends on 7 March; the 8 March window drops 1 March and adds 8 March.',
      rows: {
        customer: [
          [1, 'Anu', '2026-03-01', 120],
          [2, 'Bala', '2026-03-02', 90],
          [3, 'Chitra', '2026-03-03', 150],
          [1, 'Anu', '2026-03-04', 60],
          [4, 'Dev', '2026-03-04', 40],
          [5, 'Eswar', '2026-03-05', 200],
          [2, 'Bala', '2026-03-06', 110],
          [3, 'Chitra', '2026-03-07', 130],
          [6, 'Fathima', '2026-03-08', 75],
        ],
      },
    },
    {
      id: 'month-edge',
      name: 'A window across a month end',
      why: 'Seven days from 26 February to 4 March: the window for 4 March reaches back into February.',
      rows: {
        customer: [
          [1, 'Anu', '2026-02-26', 70],
          [2, 'Bala', '2026-02-27', 70],
          [3, 'Chitra', '2026-02-28', 70],
          [4, 'Dev', '2026-03-01', 70],
          [5, 'Eswar', '2026-03-02', 70],
          [6, 'Fathima', '2026-03-03', 70],
          [7, 'Gita', '2026-03-04', 71],
        ],
      },
    },
    {
      id: 'too-short',
      name: 'Fewer than seven days',
      why: 'Only five days of visits: no day has six earlier days behind it, so the answer is empty.',
      rows: {
        customer: [
          [1, 'Anu', '2026-04-01', 100],
          [2, 'Bala', '2026-04-02', 100],
          [3, 'Chitra', '2026-04-03', 100],
          [4, 'Dev', '2026-04-04', 100],
          [5, 'Eswar', '2026-04-05', 100],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['visited_on', 'amount', 'average_amount'],
      rows: [['2026-03-07', 900, '128.57'], ['2026-03-08', 855, '122.14']],
    },
    'month-edge': {
      columns: ['visited_on', 'amount', 'average_amount'],
      rows: [['2026-03-04', 491, '70.14']],
    },
    'too-short': {
      columns: ['visited_on', 'amount', 'average_amount'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each day once, as the first column.',
      why: 'The answer has one row per day, but a day with several visits appears several times in the table.',
      how: 'DISTINCT merges the identical rows that a busy day produces (4 March has two visits).',
      alternatives: 'GROUP BY d.visited_on does the same, but then the subqueries must be written differently.',
      tradeoff: 'DISTINCT is simplest when every column of a day’s rows is identical.',
      when: 'One output row per value of a repeated column.',
    },
    {
      line: 2,
      what: 'Computes the total paid over the seven days ending on this day.',
      why: 'The moving total covers this day and the six before it.',
      how: '`d.visited_on - 6` is six days earlier; BETWEEN includes both ends: seven days. For 7 March: 120 + 90 + 150 + 60 + 40 + 200 + 110 + 130 = 900.',
      alternatives: '`sum(daily) over (order by day rows between 6 preceding and current row)` on per-day totals.',
      tradeoff: 'The subquery is easy to check by hand; the window is one pass.',
      when: 'Moving totals over a fixed number of days.',
    },
    {
      line: 3,
      what: 'Computes the average per day over the same seven days, rounded to two decimals.',
      why: 'The average is per day, not per visit: the total divided by 7.',
      how: 'Dividing by 7.0 makes the division numeric, so 900 / 7.0 = 128.571… rounds to 128.57.',
      alternatives: 'avg(amount) over the visits would divide by the number of visits (8), not days (7).',
      tradeoff: 'Dividing by 7 matches “average per day” because every day has a visit.',
      when: 'Daily averages from a visit-level table.',
    },
    {
      line: 4,
      what: 'Reads the visits as `d`, one possible end day per row.',
      why: 'Every visit day could be the end of a window.',
      how: 'Nine visits over eight days in the sample.',
      alternatives: 'A calendar of days would list each day once from the start.',
      tradeoff: 'Using the table itself needs DISTINCT, but no extra table.',
      when: 'Using an event table as the list of days.',
    },
    {
      line: 5,
      what: 'Keeps only days that have six full days before them in the data.',
      why: 'A window that would start before the first day is not complete and is not reported.',
      how: 'The first day is 1 March, so only days from 7 March on are kept.',
      alternatives: 'Counting the distinct days in each window and keeping those with 7.',
      tradeoff: 'Comparing with the first day + 6 relies on every day having a visit, which the problem guarantees.',
      when: 'Skipping the warm-up period of a moving window.',
    },
    {
      line: 6,
      what: 'Lists the days in date order and ends the statement.',
      why: 'The question asks for date order, so order is part of the answer.',
      how: 'Sorts the remaining days from earliest to latest.',
      alternatives: 'There is no other sensible order for a moving window.',
      tradeoff: 'Date order is required here.',
      when: 'Time series output in date order.',
    },
  ],
  alternatives: [
    {
      name: 'Daily totals, then a window',
      sql: `with daily as (
  select visited_on, sum(amount) as day_total
  from customer
  group by visited_on
), moving as (
  select visited_on,
         sum(day_total) over (order by visited_on rows between 6 preceding and current row) as amount,
         row_number() over (order by visited_on) as n
  from daily
)
select visited_on, amount, round(amount / 7.0, 2) as average_amount
from moving
where n >= 7
order by visited_on;`,
      verdict: 'equivalent',
      explanation: 'First one row per day; then a window sums each day with the six rows before it; days before the 7th have an incomplete window and are dropped.',
      readability: 'Clear steps; the ROWS frame counts rows, which equals days because every day has a visit.',
      performance: 'One grouping pass and one sort.',
      prefer: 'This on long histories.',
    },
    {
      name: 'Average per visit instead of per day',
      sql: `select distinct d.visited_on,
       (select sum(c.amount) from customer c where c.visited_on between d.visited_on - 6 and d.visited_on) as amount,
       round((select avg(c.amount) from customer c where c.visited_on between d.visited_on - 6 and d.visited_on), 2) as average_amount
from customer d
where d.visited_on >= (select min(x.visited_on) from customer x) + 6
order by d.visited_on;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'AVG divides by the number of visits in the window, which is 8 when one day had two visits.',
      readability: 'Looks natural.',
      performance: 'Same.',
      prefer: 'The reference: the question asks for the average per day.',
    },
  ],
  debugging: [
    {
      name: 'Integer division by 7',
      sql: `select distinct d.visited_on,
       (select sum(c.amount) from customer c where c.visited_on between d.visited_on - 6 and d.visited_on) as amount,
       round((select sum(c.amount) from customer c where c.visited_on between d.visited_on - 6 and d.visited_on) / 7, 2) as average_amount
from customer d
where d.visited_on >= (select min(x.visited_on) from customer x) + 6
order by d.visited_on;`,
      errorPattern: null,
      differsOn: ['sample', 'month-edge'],
      what: 'No error; the averages lose their decimals (128.00 instead of 128.57).',
      where: '`/ 7`.',
      why: 'sum of integers is an integer in PostgreSQL, and integer / 7 truncates before ROUND sees it.',
      diagnose: 'Averages that always end in .00.',
      fix: 'Divide by 7.0, or cast the sum to numeric.',
      prevent: 'In PostgreSQL, make one side of a division a decimal when you want decimals.',
    },
    {
      name: 'A six-day window',
      sql: `select distinct d.visited_on,
       (select sum(c.amount) from customer c where c.visited_on > d.visited_on - 6 and c.visited_on <= d.visited_on) as amount,
       round((select sum(c.amount) from customer c where c.visited_on > d.visited_on - 6 and c.visited_on <= d.visited_on) / 7.0, 2) as average_amount
from customer d
where d.visited_on >= (select min(x.visited_on) from customer x) + 6
order by d.visited_on;`,
      errorPattern: null,
      differsOn: ['sample', 'month-edge'],
      what: 'No error; every total is missing the first day of its window.',
      where: '`> d.visited_on - 6`.',
      why: 'Excluding day − 6 leaves only six days.',
      diagnose: 'Count the days your condition allows, including both ends.',
      fix: 'Use `between d.visited_on - 6 and d.visited_on`.',
      prevent: 'Seven days ending on D are D − 6 to D, inclusive.',
    },
  ],
  experiments: [
    {
      name: 'A big night on 2 March',
      hypothesis: 'A visit of 500 on 2 March raises the 7 and 8 March totals by 500.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into customer (customer_id, name, visited_on, amount) values (7, 'Gopi', '2026-03-02', 500)"],
      why: '2 March is inside both windows (1–7 and 2–8 March).',
      conclusion: 'A value affects every window it falls inside.',
      changesResult: true,
    },
    {
      name: 'Show the per-day totals',
      hypothesis: 'Daily totals make the moving sums easy to check.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select visited_on, sum(amount) as day_total
from customer
group by visited_on
order by visited_on;`,
      why: '4 March is 100 (60 + 40); the 7 March window adds 1–7 March: 900.',
      conclusion: 'Moving averages are easiest to verify from daily totals.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A small restaurant tracks growth with a seven-day moving total of takings and the average per day over that week.',
    statement: 'For each day that has six earlier days of data, return visited_on, amount (the total paid over that day and the six before) and average_amount (that total divided by 7, rounded to two decimals). Order by visited_on.',
    objective: 'Compute a moving total over a date window and skip days without a full window.',
    assumptions: ['Every day in the period has at least one visit.', 'Amounts are whole rupees.'],
    intuition: 'For each day, add up everything from six days earlier to that day; start reporting once seven days exist.',
    construction: ['List each day once with DISTINCT.', 'Sum amounts from day − 6 to day.', 'Divide by 7.0 and round.', 'Keep days from the first day + 6.'],
    processing: 'FROM customer d → WHERE keeps days ≥ first + 6 → SELECT runs the two window subqueries per row → DISTINCT → ORDER BY.',
    complexity: 'Each subquery reads up to n rows for each row: O(n²). The window version is O(n log n).',
    mistakes: ['AVG over visits instead of total / 7.', 'Integer division by 7.', 'A six-day window from a strict start.', 'Reporting days with an incomplete window.'],
    hints: ['Which seven days does the 8 March window cover?', 'How many visits are in the first window, and how many days?', 'What is 900 / 7 in integers?'],
    edgeCases: ['A day with several visits is one day.', 'Windows can cross a month end.', 'Fewer than seven days: empty.'],
    postgresNotes: [
      'MySQL’s DATE_SUB(d, INTERVAL 6 DAY) and DATEDIFF become d − 6 and d2 − d1 in PostgreSQL.',
      'PostgreSQL integer / integer truncates; divide by 7.0 for decimals.',
    ],
    practice: 'Report a three-day moving average instead, still per day and rounded to two decimals.',
  },
};
