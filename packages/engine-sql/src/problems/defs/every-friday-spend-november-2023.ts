import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select ceil(extract(day from cal.day_date) / 7)::int as week_of_month,
       cal.day_date::date as purchase_date,
       coalesce(sum(p.amount_spend), 0) as total_amount
from generate_series(date '2023-11-01', date '2023-11-30', interval '1 day') as cal(day_date)
left join purchases p on p.purchase_date = cal.day_date
where extract(isodow from cal.day_date) = 5
group by cal.day_date
order by week_of_month;`;

export const everyFridaySpendNovember2023: SqlProblemDef = {
  id: 'every-friday-spend-november-2023',
  title: 'Spending on every Friday of November 2023, zeros included',
  catalogueIds: ['lc2994'],
  interpreted: false,
  area: 14,
  concepts: ['generate_series builds a calendar of days', 'LEFT JOIN keeps Fridays with no purchases', 'COALESCE turns a missing sum into 0', 'week of month as CEIL(day / 7)'],
  tables: [
    {
      name: 'purchases',
      meaning: 'Purchases in a bakery’s app. The same user can buy several times on one day.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'Customer who made the purchase.' },
        { name: 'purchase_date', type: 'date', primaryKey: true, meaning: 'Day the purchase was made.' },
        { name: 'amount_spend', type: 'integer', primaryKey: true, meaning: 'Amount paid for the purchase, in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Fridays 3 and 24 November have purchases; 10 and 17 November have none and must still be listed with 0. A Tuesday purchase is ignored.',
      rows: {
        purchases: [
          [41, '2023-11-03', 260],
          [42, '2023-11-03', 180],
          [41, '2023-11-07', 999],
          [43, '2023-11-24', 520],
          [44, '2023-11-24', 75],
        ],
      },
    },
    {
      id: 'near-misses',
      name: 'Purchases next to Fridays',
      why: 'Friday 27 October and Friday 1 December are outside the month, and the Thursday and Saturday around 17 November do not count, so only 10 November has a total.',
      rows: {
        purchases: [
          [51, '2023-10-27', 640],
          [52, '2023-12-01', 810],
          [53, '2023-11-16', 300],
          [54, '2023-11-18', 450],
          [55, '2023-11-10', 125],
          [55, '2023-11-10', 40],
        ],
      },
    },
    {
      id: 'no-purchases',
      name: 'No purchases at all',
      why: 'With an empty table every one of the four Fridays still appears, each with a total of 0.',
      rows: { purchases: [] },
    },
  ],
  fixedRows: 4,
  orderMatters: true,
  traceRefused: 'The FROM clause has a comma join, a subquery or a function call, which this trace does not take apart.',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['week_of_month', 'purchase_date', 'total_amount'],
      rows: [[1, '2023-11-03', 440], [2, '2023-11-10', 0], [3, '2023-11-17', 0], [4, '2023-11-24', 595]],
    },
    'near-misses': {
      columns: ['week_of_month', 'purchase_date', 'total_amount'],
      rows: [[1, '2023-11-03', 0], [2, '2023-11-10', 165], [3, '2023-11-17', 0], [4, '2023-11-24', 0]],
    },
    'no-purchases': {
      columns: ['week_of_month', 'purchase_date', 'total_amount'],
      rows: [[1, '2023-11-03', 0], [2, '2023-11-10', 0], [3, '2023-11-17', 0], [4, '2023-11-24', 0]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Turns each calendar Friday’s day of the month into its week number.',
      why: 'Days 1–7 are week 1, days 8–14 week 2, so the week is the day divided by 7 rounded up.',
      how: '3 November gives 1, 10 gives 2, 17 gives 3 and 24 gives 4.',
      alternatives: '(extract(day from cal.day_date)::int + 6) / 7 rounds up with integer division instead.',
      tradeoff: 'CEIL states the intent; the integer trick avoids numeric values.',
      when: 'Week-of-month counted from the first day of the month.',
    },
    {
      line: 2,
      what: 'Returns the Friday’s date, taken from the calendar rather than from purchases.',
      why: 'A Friday with no purchases has no purchase row, so only the calendar knows its date.',
      how: 'generate_series hands back timestamps; ::date turns 2023-11-10 00:00 into 2023-11-10.',
      alternatives: 'p.purchase_date would be NULL on the Fridays without sales, losing their date.',
      tradeoff: 'The cast is needed because a date series with an interval step produces timestamps.',
      when: 'Any report that must show days with no activity.',
    },
    {
      line: 3,
      what: 'Adds up the purchases of each Friday, using 0 when there were none.',
      why: 'SUM over only NULLs is NULL, but the question wants 0 for empty Fridays.',
      how: '3 November: 260 + 180 = 440; 10 November’s only joined row has NULL, so SUM is NULL and COALESCE gives 0.',
      alternatives: 'sum(coalesce(p.amount_spend, 0)) also gives 0, adding a zero for the empty row.',
      tradeoff: 'Wrapping the SUM is clearer about where the 0 comes from.',
      when: 'Totals that must show 0 instead of NULL.',
    },
    {
      line: 4,
      what: 'Builds a calendar of every day of November 2023 and calls it cal.',
      why: 'The purchases table cannot produce Fridays nobody bought on, so the days must come from elsewhere.',
      how: 'generate_series makes 30 rows, from 2023-11-01 to 2023-11-30, one day apart.',
      alternatives: "A recursive CTE as in MySQL, or generate_series(date '2023-11-03', date '2023-11-24', interval '7 days') for the Fridays alone.",
      tradeoff: 'Generating every day and filtering is general; generating Fridays directly needs the first Friday known in advance.',
      when: 'Filling gaps in any time series.',
    },
    {
      line: 5,
      what: 'Attaches each day’s purchases, keeping days that have none.',
      why: 'A LEFT JOIN keeps 10 and 17 November with a row of NULLs instead of dropping them.',
      how: '3 November joins two purchases; 10 November joins nothing and keeps one NULL row.',
      alternatives: 'An inner join would lose the Fridays without purchases.',
      tradeoff: 'The join condition compares a timestamp with a date, which PostgreSQL handles at midnight.',
      when: 'Counting or summing per calendar slot.',
    },
    {
      line: 6,
      what: 'Keeps only the calendar days that are Fridays.',
      why: 'The filter is on the calendar column, so it cannot remove the empty Fridays.',
      how: 'Of the 30 days, 3, 10, 17 and 24 November have ISO weekday 5.',
      alternatives: 'Filtering on p.purchase_date would throw away the NULL rows and turn the LEFT JOIN into an inner join.',
      tradeoff: 'Filtering after the join costs a little more than generating only Fridays, but is easy to read.',
      when: 'Restricting a calendar to a weekday.',
    },
    {
      line: 7,
      what: 'Makes one group per Friday.',
      why: 'Each Friday’s purchases are summed together, and every Friday is one output row.',
      how: '24 November’s two purchases form one group; 17 November’s NULL row forms another.',
      alternatives: 'Grouping by the week expression and the date gives the same four groups.',
      tradeoff: 'Grouping by the calendar date is enough because the other columns are computed from it.',
      when: 'Per-day totals over a generated calendar.',
    },
    {
      line: 8,
      what: 'Sorts the four Fridays by week and ends the statement.',
      why: 'The question asks for ascending week of month.',
      how: 'Weeks 1, 2, 3, 4 in every case.',
      alternatives: 'order by purchase_date gives the same order, one Friday per week.',
      tradeoff: 'Ordering by the alias mirrors the question’s wording.',
      when: 'Whenever the output order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'Generate only the Fridays',
      sql: `select ceil(extract(day from cal.day_date) / 7)::int as week_of_month,
       cal.day_date::date as purchase_date,
       coalesce(sum(p.amount_spend), 0) as total_amount
from generate_series(date '2023-11-03', date '2023-11-24', interval '7 days') as cal(day_date)
left join purchases p on p.purchase_date = cal.day_date
group by cal.day_date
order by week_of_month;`,
      verdict: 'equivalent',
      explanation: 'Starting at the first Friday and stepping a week at a time produces the four Fridays directly, so no weekday filter is needed.',
      readability: 'Shorter, but the dates 3 and 24 November must be worked out by hand.',
      performance: 'Joins 4 calendar rows instead of 30.',
      prefer: 'This for a fixed month; the reference when the month changes.',
    },
    {
      name: 'Inner join loses empty Fridays',
      sql: `select ceil(extract(day from cal.day_date) / 7)::int as week_of_month,
       cal.day_date::date as purchase_date,
       coalesce(sum(p.amount_spend), 0) as total_amount
from generate_series(date '2023-11-01', date '2023-11-30', interval '1 day') as cal(day_date)
join purchases p on p.purchase_date = cal.day_date
where extract(isodow from cal.day_date) = 5
group by cal.day_date
order by week_of_month;`,
      verdict: 'differs',
      differsOn: ['sample', 'near-misses', 'no-purchases'],
      explanation: 'Fridays with no purchases have nothing to join to and disappear, which is the Friday Purchases I answer, not this one.',
      readability: 'One word different from the reference.',
      performance: 'Slightly cheaper.',
      prefer: 'The reference: every Friday must appear.',
    },
  ],
  debugging: [
    {
      name: 'IFNULL from MySQL',
      sql: `select ceil(extract(day from cal.day_date) / 7)::int as week_of_month,
       cal.day_date::date as purchase_date,
       ifnull(sum(p.amount_spend), 0) as total_amount
from generate_series(date '2023-11-01', date '2023-11-30', interval '1 day') as cal(day_date)
left join purchases p on p.purchase_date = cal.day_date
where extract(isodow from cal.day_date) = 5
group by cal.day_date
order by week_of_month;`,
      errorPattern: 'function ifnull\\(.*\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`ifnull(sum(p.amount_spend), 0)`.',
      why: 'IFNULL exists only in MySQL; PostgreSQL uses the standard COALESCE.',
      diagnose: 'The error names ifnull with its argument types.',
      fix: 'Write coalesce(sum(p.amount_spend), 0).',
      prevent: 'Use COALESCE everywhere; it is portable.',
    },
    {
      name: 'Weekday tested on the purchase side',
      sql: `select ceil(extract(day from cal.day_date) / 7)::int as week_of_month,
       cal.day_date::date as purchase_date,
       coalesce(sum(p.amount_spend), 0) as total_amount
from generate_series(date '2023-11-01', date '2023-11-30', interval '1 day') as cal(day_date)
left join purchases p on p.purchase_date = cal.day_date
where extract(isodow from p.purchase_date) = 5
group by cal.day_date
order by week_of_month;`,
      errorPattern: null,
      differsOn: ['sample', 'near-misses', 'no-purchases'],
      what: 'No error, but the Fridays without purchases vanish.',
      where: '`extract(isodow from p.purchase_date)` in WHERE.',
      why: 'On an unmatched row p.purchase_date is NULL, the test is NULL, and WHERE drops the row, undoing the LEFT JOIN.',
      diagnose: 'Only Fridays with sales are listed and no 0 ever appears.',
      fix: 'Test the weekday on the calendar column cal.day_date.',
      prevent: 'After a LEFT JOIN, filter on the kept side only, or move conditions on the other side into ON.',
    },
  ],
  experiments: [
    {
      name: 'A sale on Friday 17 November',
      hypothesis: 'One purchase replaces the 0 in week 3 without adding a row.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into purchases (user_id, purchase_date, amount_spend) values (45, '2023-11-17', 330)"],
      changesResult: true,
      why: 'Week 3 already had a row with 0; now its sum is 330.',
      conclusion: 'The calendar fixes the rows; purchases only change the totals.',
    },
    {
      name: 'A sale on a Saturday',
      hypothesis: 'A purchase on Saturday 25 November changes nothing.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into purchases (user_id, purchase_date, amount_spend) values (45, '2023-11-25', 610)"],
      changesResult: false,
      why: 'The Saturday joins to the 25 November calendar row, which the Friday filter removes.',
      conclusion: 'Only purchases on the four Fridays can affect the answer.',
    },
  ],
  teaching: {
    scenario: 'A bakery runs a Friday special and wants a weekly report for November 2023 that shows every Friday, including the ones when nobody bought anything.',
    statement: 'For every Friday of November 2023, return week_of_month (the day of the month divided by 7, rounded up), purchase_date and total_amount, the sum of amount_spend that day, or 0 if there were no purchases. Order by week_of_month.',
    objective: 'Generate missing dates with generate_series, keep them with a LEFT JOIN, and turn empty sums into 0.',
    assumptions: ['Only purchases dated in November 2023 count; the table may hold others.', 'Week 1 is days 1–7, week 2 days 8–14, and so on.', 'November 2023 has four Fridays: the 3rd, 10th, 17th and 24th.'],
    intuition: 'The answer always has the same four rows, so build those rows first from a calendar, then hang whatever purchases exist onto them.',
    construction: ['Generate every day of November with generate_series.', 'LEFT JOIN purchases on the date.', 'Keep Fridays by testing the calendar date.', 'Group by date, sum with COALESCE to 0, compute the week and order by it.'],
    processing: 'FROM generate_series → LEFT JOIN purchases → WHERE calendar weekday is Friday → GROUP BY day → COALESCE(SUM) → SELECT → ORDER BY week.',
    complexity: 'A 30-row calendar joined to the purchases, then one grouping: about O(n), dominated by the purchases.',
    mistakes: ['Starting from purchases, so empty Fridays can never appear.', 'Filtering on the purchase side and undoing the LEFT JOIN.', 'Leaving SUM’s NULL instead of 0.'],
    hints: ['Where can the date 10 November come from if nobody bought anything?', 'What is SUM of a single NULL?', 'Which table should the Friday test look at?'],
    edgeCases: ['Fridays with no purchases: 0.', 'Purchases on Fridays just outside November.', 'Several purchases on one Friday.', 'An empty table: four rows of 0.'],
    postgresNotes: ['MySQL needs a recursive CTE to list the days; PostgreSQL has generate_series.', 'generate_series over dates with an interval step returns timestamps; cast to date for display.', 'MySQL’s IFNULL becomes COALESCE, and DAYOFWEEK becomes EXTRACT(isodow) with Friday as 5.', 'Week-of-month has no built-in in either dialect; compute it from the day of the month.'],
    practice: 'Change the report to show every Saturday of December 2023 instead, with zeros.',
  },
};
