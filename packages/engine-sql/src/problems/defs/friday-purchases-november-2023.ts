import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select ceil(extract(day from purchase_date) / 7)::int as week_of_month,
       purchase_date,
       sum(amount_spend) as total_amount
from purchases
where purchase_date between '2023-11-01' and '2023-11-30'
  and extract(isodow from purchase_date) = 5
group by purchase_date
order by week_of_month;`;

export const fridayPurchasesNovember2023: SqlProblemDef = {
  id: 'friday-purchases-november-2023',
  title: 'Friday spending in November 2023, by week',
  catalogueIds: ['lc2993'],
  interpreted: false,
  area: 10,
  concepts: ['filter a month with an inclusive date range', 'pick a weekday with EXTRACT(ISODOW)', 'week of month as CEIL(day / 7)', 'GROUP BY the date to total each Friday'],
  tables: [
    {
      name: 'purchases',
      meaning: 'Purchases made in a stationery shop’s online store. The same user can buy several times on one day.',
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
      why: 'Fridays 3, 17 and 24 November have purchases (24 November has two by the same user); 10 November has none, and the Monday, Saturday and Thursday purchases are ignored.',
      rows: {
        purchases: [
          [11, '2023-11-03', 640],
          [12, '2023-11-03', 1280],
          [11, '2023-11-06', 300],
          [13, '2023-11-17', 2150],
          [14, '2023-11-18', 900],
          [12, '2023-11-24', 415],
          [12, '2023-11-24', 95],
          [15, '2023-11-30', 700],
        ],
      },
    },
    {
      id: 'month-edges',
      name: 'Fridays just outside November',
      why: 'Friday 27 October and Friday 1 December sit next to the month and must be left out; 10 November has two equal purchases by different users that must both be added.',
      rows: {
        purchases: [
          [21, '2023-10-27', 500],
          [22, '2023-12-01', 800],
          [23, '2023-11-10', 350],
          [24, '2023-11-10', 350],
          [25, '2023-11-24', 1200],
          [26, '2023-11-25', 60],
        ],
      },
    },
    {
      id: 'no-friday-sales',
      name: 'Nobody bought on a Friday',
      why: 'Every purchase falls on another weekday, including Saturdays, so no week qualifies and the answer is empty.',
      rows: {
        purchases: [
          [31, '2023-11-04', 220],
          [32, '2023-11-11', 480],
          [33, '2023-11-14', 150],
          [31, '2023-11-29', 999],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['week_of_month', 'purchase_date', 'total_amount'],
      rows: [[1, '2023-11-03', 1920], [3, '2023-11-17', 2150], [4, '2023-11-24', 510]],
    },
    'month-edges': {
      columns: ['week_of_month', 'purchase_date', 'total_amount'],
      rows: [[2, '2023-11-10', 700], [4, '2023-11-24', 1200]],
    },
    'no-friday-sales': {
      columns: ['week_of_month', 'purchase_date', 'total_amount'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Turns each Friday’s day of the month into its week number, 1 to 5.',
      why: 'Days 1–7 are week 1, days 8–14 week 2, and so on, so the week is the day divided by 7 rounded up.',
      how: '3 November: ceil(3 / 7) = 1; 17 November: ceil(17 / 7) = 3; 24 November: ceil(24 / 7) = 4.',
      alternatives: '(extract(day from purchase_date)::int + 6) / 7 uses integer division to round up instead.',
      tradeoff: 'CEIL says “round up” directly; the +6 trick is shorter but needs a comment.',
      when: 'Any week-of-month that starts counting on day 1 rather than on a Monday.',
    },
    {
      line: 2,
      what: 'Returns the Friday’s date itself.',
      why: 'The answer shows which Friday each total belongs to.',
      how: 'The sample returns 2023-11-03, 2023-11-17 and 2023-11-24.',
      alternatives: "to_char(purchase_date, 'YYYY-MM-DD') would return the same date as text.",
      tradeoff: 'Keeping the date type lets later steps still do date arithmetic.',
      when: 'Per-day reports that must name the day they describe.',
    },
    {
      line: 3,
      what: 'Adds up every purchase made on that Friday.',
      why: 'The question asks for the total spent on each Friday, across all users.',
      how: '3 November: 640 + 1280 = 1920; 24 November: 415 + 95 = 510.',
      alternatives: 'count(*) would count purchases instead of summing their amounts.',
      tradeoff: 'SUM over integers stays an exact integer, which suits rupee amounts.',
      when: 'Totals per day, week or month.',
    },
    {
      line: 4,
      what: 'Reads the purchases table.',
      why: 'Every purchase is a candidate until the filters decide otherwise.',
      how: 'The sample has eight purchases on six different days.',
      alternatives: 'A calendar table joined here would also show Fridays with no sales (see Friday Purchases II).',
      tradeoff: 'Reading purchases alone only shows Fridays that had sales, which is what this version asks.',
      when: 'Reports that list only days with activity.',
    },
    {
      line: 5,
      what: 'Keeps purchases from 1 to 30 November 2023, both days included.',
      why: 'Only November counts; Fridays in the neighbouring months must not appear.',
      how: 'In the month-edges case 27 October and 1 December are removed here.',
      alternatives: "purchase_date >= '2023-11-01' and purchase_date < '2023-12-01' is a half-open range that also works for timestamps.",
      tradeoff: 'BETWEEN is inclusive and fine for a date column; with timestamps the half-open form is safer.',
      when: 'Filtering a single calendar month.',
    },
    {
      line: 6,
      what: 'Keeps only purchases made on a Friday.',
      why: 'ISO day-of-week numbers Monday 1 to Sunday 7, so Friday is 5.',
      how: '6 November (Monday, 1), 18 November (Saturday, 6) and 30 November (Thursday, 4) are dropped.',
      alternatives: "extract(dow …) = 5 also works (Sunday 0 to Saturday 6); to_char(purchase_date, 'ID') = '5' does too.",
      tradeoff: 'ISODOW avoids the Sunday-is-0 surprise; DOW matches many older examples.',
      when: 'Any filter that keeps one weekday, such as Fridays or weekends.',
    },
    {
      line: 7,
      what: 'Makes one group per Friday.',
      why: 'Each Friday’s purchases must be summed together; the week number follows from the date.',
      how: 'The two 24 November purchases form one group.',
      alternatives: 'Grouping by both the week expression and purchase_date gives the same groups.',
      tradeoff: 'Grouping by the date alone is enough because the week is computed from it.',
      when: 'Per-day totals whose extra columns are derived from the day.',
    },
    {
      line: 8,
      what: 'Sorts the Fridays by week number and ends the statement.',
      why: 'The question asks for the weeks in ascending order.',
      how: 'Weeks 1, 3 and 4 in the sample.',
      alternatives: 'order by purchase_date gives the same order because each week has one Friday.',
      tradeoff: 'Ordering by the output alias reads like the question.',
      when: 'Whenever the output order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'Integer round-up and to_char weekday',
      sql: `select (extract(day from purchase_date)::int + 6) / 7 as week_of_month,
       purchase_date,
       sum(amount_spend) as total_amount
from purchases
where purchase_date >= '2023-11-01' and purchase_date < '2023-12-01'
  and to_char(purchase_date, 'ID') = '5'
group by purchase_date
order by week_of_month;`,
      verdict: 'equivalent',
      explanation: 'Adding 6 before integer division rounds up, the half-open range selects the same month, and to_char’s ISO weekday is 5 on Fridays.',
      readability: 'Less obvious than CEIL and EXTRACT, but shows two common tricks.',
      performance: 'The same single scan.',
      prefer: 'The reference for clarity; this when integer arithmetic is preferred.',
    },
    {
      name: 'Forgetting the month filter',
      sql: `select ceil(extract(day from purchase_date) / 7)::int as week_of_month,
       purchase_date,
       sum(amount_spend) as total_amount
from purchases
where extract(isodow from purchase_date) = 5
group by purchase_date
order by week_of_month;`,
      verdict: 'differs',
      differsOn: ['month-edges'],
      explanation: 'Fridays from October and December slip in with their own week numbers.',
      readability: 'Simpler, but answers for every month.',
      performance: 'The same.',
      prefer: 'The reference: the question is about November 2023 only.',
    },
  ],
  debugging: [
    {
      name: 'DAYOFWEEK from MySQL',
      sql: `select ceil(dayofmonth(purchase_date) / 7) as week_of_month,
       purchase_date,
       sum(amount_spend) as total_amount
from purchases
where dayofweek(purchase_date) = 6
group by purchase_date
order by week_of_month;`,
      errorPattern: 'function (dayofweek|dayofmonth)\\(date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`dayofmonth(…)` and `dayofweek(…)`.',
      why: 'These are MySQL functions; PostgreSQL reads date parts with EXTRACT (or date_part).',
      diagnose: 'A “function … (date) does not exist” error naming the MySQL function.',
      fix: 'Use extract(day from …) and extract(isodow from …) = 5.',
      prevent: 'Translate MySQL date helpers to EXTRACT before running.',
    },
    {
      name: 'MySQL’s Friday number with DOW',
      sql: `select ceil(extract(day from purchase_date) / 7)::int as week_of_month,
       purchase_date,
       sum(amount_spend) as total_amount
from purchases
where purchase_date between '2023-11-01' and '2023-11-30'
  and extract(dow from purchase_date) = 6
group by purchase_date
order by week_of_month;`,
      errorPattern: null,
      differsOn: ['sample', 'month-edges', 'no-friday-sales'],
      what: 'No error; Saturdays are reported instead of Fridays.',
      where: '`extract(dow …) = 6`.',
      why: 'MySQL’s DAYOFWEEK counts Sunday as 1, so Friday is 6; PostgreSQL’s DOW counts Sunday as 0, so 6 is Saturday.',
      diagnose: 'The listed dates are 4, 11, 18 or 25 November, which are Saturdays.',
      fix: 'Use extract(isodow …) = 5 or extract(dow …) = 5.',
      prevent: 'Check one known date’s weekday number before filtering on it.',
    },
    {
      name: 'Integer division rounds down',
      sql: `select extract(day from purchase_date)::int / 7 as week_of_month,
       purchase_date,
       sum(amount_spend) as total_amount
from purchases
where purchase_date between '2023-11-01' and '2023-11-30'
  and extract(isodow from purchase_date) = 5
group by purchase_date
order by week_of_month;`,
      errorPattern: null,
      differsOn: ['sample', 'month-edges'],
      what: 'No error, but the week numbers are one too small or start at 0.',
      where: '`::int / 7`.',
      why: 'Dividing two integers drops the fraction: 3 / 7 is 0 and 24 / 7 is 3.',
      diagnose: 'The first Friday of the month shows week 0.',
      fix: 'Round up: ceil(extract(day …) / 7) or (day + 6) / 7.',
      prevent: 'Ask whether a division should round down, up or not at all.',
    },
  ],
  experiments: [
    {
      name: 'A sale on Friday 10 November',
      hypothesis: 'One purchase on 10 November adds a week 2 row.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into purchases (user_id, purchase_date, amount_spend) values (16, '2023-11-10', 430)"],
      changesResult: true,
      why: '10 November is a Friday in week ceil(10 / 7) = 2, so a new group appears.',
      conclusion: 'Weeks appear only when their Friday has at least one purchase.',
    },
    {
      name: 'DOW 5 instead of ISODOW 5',
      hypothesis: 'Both numbering schemes give Friday the number 5, so nothing changes.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE.replace('isodow', 'dow'),
      changesResult: false,
      why: 'DOW and ISODOW only disagree about Sunday (0 versus 7).',
      conclusion: 'Know which scheme you use; for Friday they happen to agree.',
    },
  ],
  teaching: {
    scenario: 'A stationery shop runs Friday-only deals and wants to see how much customers spent on each Friday of November 2023.',
    statement: 'For each Friday in November 2023 that has at least one purchase, return week_of_month (the day of the month divided by 7, rounded up), purchase_date and total_amount, the sum of amount_spend that day. Order by week_of_month.',
    objective: 'Filter by month and weekday with date functions, derive a week number from the day, and total per day.',
    assumptions: ['The table may also hold purchases from other months; only November 2023 counts.', 'Week 1 is days 1–7 of the month, week 2 days 8–14, and so on.', 'Fridays without purchases are not listed.'],
    intuition: 'Throw away everything that is not a November Friday, then add up what is left per date and label each date with its week.',
    construction: ['Keep November 2023 with an inclusive date range.', 'Keep Fridays with extract(isodow) = 5.', 'Group by date and sum the amounts.', 'Compute the week with ceil(day / 7) and order by it.'],
    processing: 'FROM purchases → WHERE month and weekday → GROUP BY purchase_date → SUM → SELECT week, date, total → ORDER BY week.',
    complexity: 'One scan of the purchases and one grouping pass over the Fridays that survive: O(n).',
    mistakes: ['Using MySQL’s Friday number 6 with PostgreSQL’s DOW.', 'Rounding the week down with integer division.', 'Forgetting to restrict to November.'],
    hints: ['What does extract(isodow from date \'2023-11-03\') return?', 'Which week is day 7? Day 8?', 'Which neighbouring days are Fridays too?'],
    edgeCases: ['Fridays in October or December.', 'Several purchases by one user on the same Friday.', 'A Friday with no purchases is simply absent.', 'No Friday purchases at all: empty.'],
    postgresNotes: ['MySQL’s DAYOFWEEK and DAYOFMONTH become EXTRACT(isodow / dow / day) in PostgreSQL.', 'MySQL’s DAYOFWEEK says Friday is 6; PostgreSQL’s DOW and ISODOW say 5.', 'Week-of-month has no built-in in either dialect; compute it from the day of the month.', "MySQL’s DATE_FORMAT(d, '%Y%m') becomes to_char(d, 'YYYYMM')."],
    practice: 'Also return how many different users bought something on each Friday.',
  },
};
