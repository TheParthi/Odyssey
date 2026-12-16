import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.product_id, p.product_name, y.yr::text as report_year,
       (least(s.period_end, make_date(y.yr, 12, 31))
        - greatest(s.period_start, make_date(y.yr, 1, 1)) + 1) * s.average_daily_sales as total_amount
from sales s
join product p on p.product_id = s.product_id
cross join generate_series(2018, 2020) as y(yr)
where s.period_start <= make_date(y.yr, 12, 31)
  and s.period_end >= make_date(y.yr, 1, 1)
order by s.product_id, y.yr;`;

export const salesSplitByCalendarYear: SqlProblemDef = {
  id: 'sales-split-by-calendar-year',
  title: 'Sales periods split into calendar years',
  catalogueIds: ['lc1384'],
  interpreted: false,
  area: 10,
  concepts: [
    'a generated series of years as a row source',
    'overlap of two date ranges with LEAST and GREATEST',
    'date subtraction gives a day count; inclusive ends need + 1',
    'one input row becoming several output rows',
  ],
  tables: [
    {
      name: 'product',
      meaning: 'Drinks sold by a small tea-stall chain.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'product_name', type: 'text', meaning: 'Name printed on the menu board.' },
      ],
    },
    {
      name: 'sales',
      meaning: 'One selling period per product, with the average number of rupees it took per day across that period.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, references: 'product.product_id', meaning: 'The product the period belongs to; each product has at most one period.' },
        { name: 'period_start', type: 'date', meaning: 'First day of the period, counted as a selling day.' },
        { name: 'period_end', type: 'date', meaning: 'Last day of the period, also counted as a selling day.' },
        { name: 'average_daily_sales', type: 'integer', meaning: 'Average takings per day in the period, in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Masala Chai sells inside 2019 only; Filter Coffee runs from November 2018 into January 2020 and splits into three years; Ginger Lemon Tea crosses New Year 2020 and picks up 29 February.',
      rows: {
        product: [
          [1, 'Masala Chai'],
          [2, 'Filter Coffee'],
          [3, 'Ginger Lemon Tea'],
        ],
        sales: [
          [1, '2019-03-10', '2019-03-19', 40],
          [2, '2018-11-20', '2020-01-10', 7],
          [3, '2019-12-15', '2020-03-01', 12],
        ],
      },
    },
    {
      id: 'year-edges',
      name: 'Single days and year edges',
      why: 'A two-day period from 31 December to 1 January must give one day to each year, a one-day period must count 1 day, and a full 2020 must count 366 days.',
      rows: {
        product: [
          [4, 'Rose Milk'],
          [5, 'Badam Milk'],
          [6, 'Lemon Soda'],
        ],
        sales: [
          [4, '2018-12-31', '2019-01-01', 100],
          [5, '2020-01-01', '2020-12-31', 3],
          [6, '2018-06-15', '2018-06-15', 55],
        ],
      },
    },
    {
      id: 'no-sales',
      name: 'Menu but no sales periods',
      why: 'Products exist but none has a selling period, so there is nothing to split and the answer is empty.',
      rows: {
        product: [
          [7, 'Sukku Coffee'],
          [8, 'Nannari Sherbet'],
        ],
        sales: [],
      },
    },
  ],
  orderMatters: true,
  traceRefused: 'The FROM clause has a comma join, a subquery or a function call, which this trace does not take apart.',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_id', 'product_name', 'report_year', 'total_amount'],
      rows: [[1, 'Masala Chai', '2019', 400], [2, 'Filter Coffee', '2018', 294], [2, 'Filter Coffee', '2019', 2555], [2, 'Filter Coffee', '2020', 70], [3, 'Ginger Lemon Tea', '2019', 204], [3, 'Ginger Lemon Tea', '2020', 732]],
    },
    'year-edges': {
      columns: ['product_id', 'product_name', 'report_year', 'total_amount'],
      rows: [[4, 'Rose Milk', '2018', 100], [4, 'Rose Milk', '2019', 100], [5, 'Badam Milk', '2020', 1098], [6, 'Lemon Soda', '2018', 55]],
    },
    'no-sales': {
      columns: ['product_id', 'product_name', 'report_year', 'total_amount'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the product, its name and the year as text.',
      why: 'The report names each product once per year it sold in, and the year column is text in the expected output.',
      how: 'Filter Coffee (product 2) appears three times, with report_year 2018, 2019 and 2020.',
      alternatives: "to_char(make_date(y.yr, 1, 1), 'YYYY') also gives the year as text, but casting the integer is shorter.",
      tradeoff: 'Keeping the year as text matches the source output; keeping it as an integer would sort the same for four-digit years.',
      when: 'Whenever the expected output wants a label rather than a number.',
    },
    {
      line: 2,
      what: 'Starts the amount: the later of the period end and 31 December of that year.',
      why: 'The part of a period inside one year ends at whichever comes first, the period end or the year end.',
      how: 'For Filter Coffee in 2018, least(2020-01-10, 2018-12-31) is 2018-12-31.',
      alternatives: 'A CASE comparing the two dates does the same thing in more words.',
      tradeoff: 'LEAST and GREATEST read as “clip the range to the year”, which is exactly the idea.',
      when: 'Any time a range must be clipped to a window such as a year, month or shift.',
    },
    {
      line: 3,
      what: 'Subtracts the clipped start, adds one day, and multiplies by the daily average.',
      why: 'Both ends are selling days, so the day count is end minus start plus one, and takings are days times the daily average.',
      how: 'Filter Coffee 2018: 2018-12-31 minus 2018-11-20 is 41, plus 1 is 42 days, times 7 is 294 rupees.',
      alternatives: 'Without the + 1 every year would lose a day; MySQL writes this with DATEDIFF, which PostgreSQL does not have.',
      tradeoff: 'Date minus date is an integer in PostgreSQL, so no extra extraction is needed.',
      when: 'Counting days in an inclusive date range.',
    },
    {
      line: 4,
      what: 'Reads the selling periods, calling the table `s`.',
      why: 'Every output row comes from one selling period clipped to one year.',
      how: 'The sample has three periods, one for each product.',
      alternatives: 'Starting from product with a LEFT JOIN would keep products with no period, which the report does not want.',
      tradeoff: 'Starting from sales means only products that sold appear, as in the source.',
      when: 'When the fact table decides which rows exist in the answer.',
    },
    {
      line: 5,
      what: 'Attaches each period to its product name.',
      why: 'The answer shows product_name, which lives only in product.',
      how: 'Period of product 3 gets the name Ginger Lemon Tea.',
      alternatives: 'A correlated subquery in SELECT could fetch the name instead of a join.',
      tradeoff: 'A join is the usual and clearest way to look up a name by key.',
      when: 'Looking up descriptive columns for a key.',
    },
    {
      line: 6,
      what: 'Pairs every period with each of the years 2018, 2019 and 2020.',
      why: 'A period that spans years must become one row per year, and SQL needs a row for each year to make that happen.',
      how: 'Three periods times three years gives nine candidate rows before the WHERE.',
      alternatives: 'A UNION ALL of three SELECTs, one per year, or a small years table with three rows.',
      tradeoff: 'generate_series is short and easy to widen; a years table works in any database.',
      when: 'Splitting ranges by calendar units: years, months, days.',
    },
    {
      line: 7,
      what: 'Keeps only years the period starts on or before the end of.',
      why: 'A year that ends before the period starts has no selling days in it.',
      how: 'Masala Chai starts 2019-03-10, so the pair with 2018 (ends 2018-12-31) fails here.',
      alternatives: 'Filtering on the computed day count being positive would also work but repeats the long expression.',
      tradeoff: 'Two plain comparisons state the overlap test directly.',
      when: 'Testing whether two date ranges overlap.',
    },
    {
      line: 8,
      what: 'Also keeps only years that start on or before the period end.',
      why: 'A year that begins after the period has finished has no selling days either.',
      how: 'Masala Chai ends 2019-03-19, so its pair with 2020 (starts 2020-01-01) fails here, leaving only 2019.',
      alternatives: 'extract(year from s.period_end) >= y.yr is the same test written with the year number.',
      tradeoff: 'Comparing whole dates avoids mixing numbers and dates.',
      when: 'The second half of any range-overlap test.',
    },
    {
      line: 9,
      what: 'Sorts by product, then by year, and ends the statement.',
      why: 'The question asks for product_id order and, inside one product, year order.',
      how: 'Product 2’s rows come out 2018, 2019, 2020 before product 3’s 2019 and 2020.',
      alternatives: 'Ordering by the text column report_year gives the same order for four-digit years.',
      tradeoff: 'Ordering by the integer year is safe even if years ever had different lengths.',
      when: 'Any report with a stated order.',
    },
  ],
  alternatives: [
    {
      name: 'One SELECT per year with UNION ALL',
      sql: `select s.product_id, p.product_name, '2018' as report_year,
       (least(s.period_end, date '2018-12-31') - greatest(s.period_start, date '2018-01-01') + 1) * s.average_daily_sales as total_amount
from sales s join product p on p.product_id = s.product_id
where s.period_start <= date '2018-12-31' and s.period_end >= date '2018-01-01'
union all
select s.product_id, p.product_name, '2019',
       (least(s.period_end, date '2019-12-31') - greatest(s.period_start, date '2019-01-01') + 1) * s.average_daily_sales
from sales s join product p on p.product_id = s.product_id
where s.period_start <= date '2019-12-31' and s.period_end >= date '2019-01-01'
union all
select s.product_id, p.product_name, '2020',
       (least(s.period_end, date '2020-12-31') - greatest(s.period_start, date '2020-01-01') + 1) * s.average_daily_sales
from sales s join product p on p.product_id = s.product_id
where s.period_start <= date '2020-12-31' and s.period_end >= date '2020-01-01'
order by product_id, report_year;`,
      verdict: 'equivalent',
      explanation: 'Writes the three years out by hand. Each branch clips every period to one year, and the final ORDER BY sorts the combined rows.',
      readability: 'Long and repetitive, but every year is visible and nothing is generated.',
      performance: 'Reads sales three times instead of once.',
      prefer: 'The generated series; this form only when a database has no series function.',
    },
    {
      name: 'Count days without the + 1',
      sql: `select s.product_id, p.product_name, y.yr::text as report_year,
       (least(s.period_end, make_date(y.yr, 12, 31))
        - greatest(s.period_start, make_date(y.yr, 1, 1))) * s.average_daily_sales as total_amount
from sales s
join product p on p.product_id = s.product_id
cross join generate_series(2018, 2020) as y(yr)
where s.period_start <= make_date(y.yr, 12, 31)
  and s.period_end >= make_date(y.yr, 1, 1)
order by s.product_id, y.yr;`,
      verdict: 'differs',
      differsOn: ['sample', 'year-edges'],
      explanation: 'Treats the end date as exclusive, so every year piece loses one day; a one-day period earns 0.',
      readability: 'Looks almost identical, which is why the bug hides well.',
      performance: 'The same.',
      prefer: 'The reference: both ends of a period are selling days.',
    },
  ],
  debugging: [
    {
      name: 'DATEDIFF from MySQL',
      sql: `select s.product_id, p.product_name, y.yr::text as report_year,
       (datediff(least(s.period_end, make_date(y.yr, 12, 31)), greatest(s.period_start, make_date(y.yr, 1, 1))) + 1) * s.average_daily_sales as total_amount
from sales s
join product p on p.product_id = s.product_id
cross join generate_series(2018, 2020) as y(yr)
where s.period_start <= make_date(y.yr, 12, 31)
  and s.period_end >= make_date(y.yr, 1, 1)
order by s.product_id, y.yr;`,
      errorPattern: 'function datediff\\(date, date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`datediff(…)` around the two clipped dates.',
      why: 'DATEDIFF is a MySQL function. PostgreSQL subtracts one date from another directly and gets a whole number of days.',
      diagnose: 'The error names datediff(date, date) and says it does not exist.',
      fix: 'Write `end_date - start_date + 1`.',
      prevent: 'In PostgreSQL, reach for plain date arithmetic before looking for a date function.',
    },
    {
      name: 'Forgetting to clip the start',
      sql: `select s.product_id, p.product_name, y.yr::text as report_year,
       (least(s.period_end, make_date(y.yr, 12, 31)) - s.period_start + 1) * s.average_daily_sales as total_amount
from sales s
join product p on p.product_id = s.product_id
cross join generate_series(2018, 2020) as y(yr)
where s.period_start <= make_date(y.yr, 12, 31)
  and s.period_end >= make_date(y.yr, 1, 1)
order by s.product_id, y.yr;`,
      errorPattern: null,
      differsOn: ['sample', 'year-edges'],
      what: 'No error; later years of a spanning period count days from the period start, not from 1 January.',
      where: 'The day count uses `s.period_start` instead of `greatest(s.period_start, 1 January)`.',
      why: 'Only one end of the range was clipped to the year, so a year piece reaches back into earlier years.',
      diagnose: 'Add up the yearly amounts for one product: they come to more than its whole period earned.',
      fix: 'Clip both ends: GREATEST for the start and LEAST for the end.',
      prevent: 'When clipping a range to a window, always clip both sides and check that the pieces add back up.',
    },
  ],
  experiments: [
    {
      name: 'Masala Chai keeps selling into 2020',
      hypothesis: 'Moving the end of product 1’s period to 2020-02-01 turns its one row into two.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update sales set period_end = '2020-02-01' where product_id = 1"],
      why: 'The period now overlaps both 2019 and 2020, so the series produces a surviving pair for each year.',
      conclusion: 'The number of output rows follows how many years a period touches, not how many periods there are.',
      changesResult: true,
    },
    {
      name: 'Sort by the text year instead',
      hypothesis: 'Ordering by report_year (text) gives the same order as ordering by the integer year.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select s.product_id, p.product_name, y.yr::text as report_year,
       (least(s.period_end, make_date(y.yr, 12, 31))
        - greatest(s.period_start, make_date(y.yr, 1, 1)) + 1) * s.average_daily_sales as total_amount
from sales s
join product p on p.product_id = s.product_id
cross join generate_series(2018, 2020) as y(yr)
where s.period_start <= make_date(y.yr, 12, 31)
  and s.period_end >= make_date(y.yr, 1, 1)
order by s.product_id, report_year;`,
      why: 'All years have four digits, so text order and number order agree.',
      conclusion: 'Text sorting is only safe here because every year has the same length.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A tea-stall chain records one selling period per drink with its average daily takings. The accountant needs the takings split into calendar years 2018 to 2020 for the tax filings.',
    statement: 'Return product_id, product_name, report_year (as text) and total_amount for every product and every year its selling period overlaps. Both period dates are selling days. Order by product_id, then report_year.',
    objective: 'Turn one date range into one row per calendar year it touches, and count the days of each piece correctly.',
    assumptions: [
      'Every period lies between 2018-01-01 and 2020-12-31.',
      'Each product has at most one selling period.',
      'Products with no period do not appear.',
      'report_year is returned as text.',
    ],
    intuition: 'Pair each period with each year, keep the pairs that overlap, and clip the period to the year: the clipped length times the daily average is that year’s takings.',
    construction: [
      'Join sales to product for the name.',
      'Cross join the years 2018, 2019 and 2020.',
      'Keep pairs where the period and the year overlap.',
      'Clip with GREATEST and LEAST, count days with + 1, multiply by the daily average.',
      'Sort by product and year.',
    ],
    processing: 'FROM sales → JOIN product → CROSS JOIN years → WHERE overlap → SELECT clipped days × daily average → ORDER BY product_id, year.',
    complexity: 'Each period is tried against three years: O(3·s) rows, plus the sort.',
    mistakes: [
      'Dropping the + 1, so each piece loses a day.',
      'Clipping only one end of the range.',
      'Using DATEDIFF or YEAR() from MySQL.',
      'Splitting by year with GROUP BY on the start year, which never splits a spanning period.',
    ],
    hints: [
      'How many rows should Filter Coffee produce, and where does each come from?',
      'What is the first and last day of a period inside 2019?',
      'Is 2019-03-19 minus 2019-03-10 the number of selling days?',
    ],
    edgeCases: [
      'A period of a single day: 1 day.',
      'A period from 31 December to 1 January: one day in each year.',
      'A full leap year 2020: 366 days.',
      'No sales periods: empty answer.',
    ],
    postgresNotes: [
      'MySQL’s DATEDIFF(a, b) becomes a - b in PostgreSQL, which returns an integer number of days.',
      'MySQL’s YEAR(d) becomes extract(year from d); make_date builds a date from year, month and day.',
      'generate_series(2018, 2020) produces the year rows that MySQL solutions usually write out with UNION ALL.',
    ],
    practice: 'Split the same periods by calendar month of 2019 instead of by year.',
  },
};
