import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select extract(year from t.transaction_date)::int as year,
       t.product_id,
       sum(t.spend) as curr_year_spend,
       (select sum(p.spend) from user_transactions p where p.product_id = t.product_id and extract(year from p.transaction_date) = extract(year from t.transaction_date) - 1) as prev_year_spend,
       round((sum(t.spend) - (select sum(p.spend) from user_transactions p where p.product_id = t.product_id and extract(year from p.transaction_date) = extract(year from t.transaction_date) - 1))
             / (select sum(p.spend) from user_transactions p where p.product_id = t.product_id and extract(year from p.transaction_date) = extract(year from t.transaction_date) - 1) * 100, 2) as yoy_rate
from user_transactions t
group by extract(year from t.transaction_date), t.product_id
order by t.product_id, year;`;

const CTE_FORM = `with yearly as (
  select product_id, extract(year from transaction_date)::int as yr, sum(spend) as spend
  from user_transactions
  group by product_id, extract(year from transaction_date)
)
select cur.yr as year, cur.product_id, cur.spend as curr_year_spend, prev.spend as prev_year_spend,
       round((cur.spend - prev.spend) / prev.spend * 100, 2) as yoy_rate
from yearly cur
left join yearly prev on prev.product_id = cur.product_id and prev.yr = cur.yr - 1
order by cur.product_id, cur.yr;`;

export const productYoySpendGrowth: SqlProblemDef = {
  id: 'product-yoy-spend-growth',
  title: 'Year-on-year spend growth per product',
  catalogueIds: ['lc3214'],
  interpreted: false,
  area: 12,
  concepts: ['GROUP BY a calendar year taken from a timestamp', 'previous year’s total by a correlated subquery', 'NULL for a year with no previous year', 'percentage change rounded to two decimals', 'LAG compares with the previous ROW, not the previous YEAR'],
  tables: [
    {
      name: 'user_transactions',
      meaning: 'Purchases made in a garden-supplies web shop, one row per purchase.',
      columns: [
        { name: 'transaction_id', type: 'integer', primaryKey: true, meaning: 'Purchase number.' },
        { name: 'product_id', type: 'integer', meaning: 'The product that was bought.' },
        { name: 'spend', type: 'numeric(10,2)', meaning: 'Amount paid for the purchase, in rupees.' },
        { name: 'transaction_date', type: 'timestamp', meaning: 'Date and time of the purchase.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Product 40 sells in 2021, 2022 and 2023, growing then shrinking; product 55 sells in 2022 and 2023. Each product’s first year has no previous year and shows NULL.',
      rows: {
        user_transactions: [
          [1, 40, 1200.0, '2021-03-14 10:05:00'],
          [2, 40, 800.0, '2021-09-02 16:40:00'],
          [3, 40, 1500.0, '2022-01-20 11:15:00'],
          [4, 40, 1000.0, '2022-06-30 09:00:00'],
          [5, 40, 2250.0, '2023-04-11 13:30:00'],
          [6, 55, 640.0, '2022-02-08 08:20:00'],
          [7, 55, 960.0, '2023-05-19 17:45:00'],
          [8, 55, 320.0, '2023-11-03 12:10:00'],
        ],
      },
    },
    {
      id: 'gap-and-year-edge',
      name: 'A skipped year and purchases on New Year’s Eve',
      why: 'Product 71 sells in 2020 and 2022 but not 2021, so 2022 has no previous year and must show NULL, not compare with 2020. Purchases one minute either side of midnight on 31 December fall in different years, and 300 to 400 is a repeating 33.33%.',
      rows: {
        user_transactions: [
          [21, 71, 500.0, '2020-05-05 10:00:00'],
          [22, 71, 750.0, '2022-07-07 10:00:00'],
          [23, 88, 300.0, '2023-12-31 23:59:00'],
          [24, 88, 400.0, '2024-01-01 00:01:00'],
          [25, 88, 150.0, '2025-02-14 18:00:00'],
          [26, 88, 99.99, '2025-03-01 09:30:00'],
        ],
      },
    },
    {
      id: 'no-purchases',
      name: 'No purchases',
      why: 'With no purchases there is no product-year to report, so the answer is empty.',
      rows: { user_transactions: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['year', 'product_id', 'curr_year_spend', 'prev_year_spend', 'yoy_rate'],
      rows: [[2021, 40, '2000.00', null, null], [2022, 40, '2500.00', '2000.00', '25.00'], [2023, 40, '2250.00', '2500.00', '-10.00'], [2022, 55, '640.00', null, null], [2023, 55, '1280.00', '640.00', '100.00']],
    },
    'gap-and-year-edge': {
      columns: ['year', 'product_id', 'curr_year_spend', 'prev_year_spend', 'yoy_rate'],
      rows: [[2020, 71, '500.00', null, null], [2022, 71, '750.00', null, null], [2023, 88, '300.00', null, null], [2024, 88, '400.00', '300.00', '33.33'], [2025, 88, '249.99', '400.00', '-37.50']],
    },
    'no-purchases': {
      columns: ['year', 'product_id', 'curr_year_spend', 'prev_year_spend', 'yoy_rate'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Takes the calendar year out of each purchase time and shows it as an integer named year.',
      why: 'Spend is compared year by year, so the year is the first part of every output row.',
      how: 'A purchase on 2021-09-02 16:40 belongs to 2021; extract returns 2021 as numeric and ::int makes it a plain integer.',
      alternatives: 'date_part(\'year\', t.transaction_date) or to_char(t.transaction_date, \'YYYY\') also give the year, the second as text.',
      tradeoff: 'extract is standard SQL; the cast keeps the column an integer instead of numeric 2021.',
      when: 'Any report that buckets timestamps by calendar year.',
    },
    {
      line: 2,
      what: 'Shows which product the row describes.',
      why: 'Growth is measured separately for each product.',
      how: 'Product 40 and product 55 each get their own rows in the sample.',
      alternatives: 'Joining a products table would add a name, but the question only asks for the id.',
      tradeoff: 'The id alone keeps the query to one table.',
      when: 'Per-item time series where the item key is enough.',
    },
    {
      line: 3,
      what: 'Adds up the product’s spend in that year as curr_year_spend.',
      why: 'The year’s total is the number that is compared with the previous year.',
      how: 'Product 40 in 2022: 1500.00 + 1000.00 = 2500.00.',
      alternatives: 'count(*) would measure number of purchases instead of money spent.',
      tradeoff: 'sum over numeric keeps the cents exact; a float column would not.',
      when: 'Yearly revenue or spend totals.',
    },
    {
      line: 4,
      what: 'Looks up the same product’s total for the calendar year before, as prev_year_spend.',
      why: 'The question compares each year with exactly the year before, and wants NULL when that year had no purchases.',
      how: 'For product 40 in 2022 the subquery adds 2021’s 1200.00 and 800.00 = 2000.00; for 2021 it finds no 2020 rows and sum gives NULL.',
      alternatives: 'A CTE of yearly totals LEFT JOINed to itself on year - 1 does the same; LAG would wrongly skip over a missing year.',
      tradeoff: 'The correlated subquery reruns per output row, which is fine for small tables and drawable step by step.',
      when: 'Comparing a group with a specific earlier group, such as last year or last month.',
    },
    {
      line: 5,
      what: 'Starts the growth percentage: this year’s total minus last year’s.',
      why: 'Growth is the change, divided by the old value, times 100.',
      how: 'Product 40 in 2022: 2500.00 - 2000.00 = 500.00. When last year is NULL the whole expression is NULL.',
      alternatives: 'sum(t.spend) / prev - 1 gives the same ratio with one subquery fewer, but reads less like the formula.',
      tradeoff: 'Repeating the subquery is verbose; it keeps the statement a single drawable SELECT.',
      when: 'Percentage change between two totals.',
    },
    {
      line: 6,
      what: 'Divides the change by last year’s total, multiplies by 100 and rounds to two decimals, as yoy_rate.',
      why: 'The rate is relative to the old value and the question asks for two decimals.',
      how: 'Product 40 in 2022: 500.00 / 2000.00 * 100 = 25.00; in 2023: (2250 - 2500) / 2500 * 100 = -10.00.',
      alternatives: 'Rounding a float would need ::numeric first; here spend is numeric so round(x, 2) works directly.',
      tradeoff: 'Numeric division keeps enough digits that rounding at the end is exact.',
      when: 'Any growth or decline rate shown to two decimals.',
    },
    {
      line: 7,
      what: 'Reads every purchase, calling the table t.',
      why: 'All the spend lives in this one table.',
      how: 'Eight purchases in the sample.',
      alternatives: 'Starting from a pre-grouped CTE gives the self-join form.',
      tradeoff: 'Reading raw purchases keeps the query one SELECT.',
      when: 'Single-table time series built straight from raw events.',
    },
    {
      line: 8,
      what: 'Makes one group per product and calendar year.',
      why: 'Each output row is one product in one year.',
      how: 'Product 40 forms three groups: 2021, 2022 and 2023.',
      alternatives: 'Grouping by date_trunc(\'year\', t.transaction_date) gives the same groups keyed by a timestamp.',
      tradeoff: 'The subqueries may use extract(year from t.transaction_date) only because that exact expression is grouped.',
      when: 'Bucketing events by a computed period.',
    },
    {
      line: 9,
      what: 'Sorts by product, then year, and ends the statement.',
      why: 'The question asks for product_id ascending and then year ascending.',
      how: 'Product 40’s three years come first, then product 55’s two.',
      alternatives: 'ORDER BY 2, 1 uses positions, which breaks if the column list changes.',
      tradeoff: 'Naming the columns keeps the order readable.',
      when: 'Time series listed per item in chronological order.',
    },
  ],
  alternatives: [
    {
      name: 'Yearly totals in a CTE, joined to the year before',
      sql: CTE_FORM,
      verdict: 'equivalent',
      explanation: 'The CTE computes each product-year total once; the LEFT JOIN on yr - 1 finds the previous calendar year or nothing.',
      readability: 'Clearer: the formula uses prev.spend instead of three copies of a subquery.',
      performance: 'Groups once and joins; better on large tables.',
      prefer: 'This in practice; the reference stays a single SELECT so it can be traced.',
    },
    {
      name: 'LAG over the years that exist',
      sql: `select extract(year from transaction_date)::int as year, product_id,
       sum(spend) as curr_year_spend,
       lag(sum(spend)) over (partition by product_id order by extract(year from transaction_date)) as prev_year_spend,
       round((sum(spend) - lag(sum(spend)) over (partition by product_id order by extract(year from transaction_date)))
             / lag(sum(spend)) over (partition by product_id order by extract(year from transaction_date)) * 100, 2) as yoy_rate
from user_transactions
group by extract(year from transaction_date), product_id
order by product_id, year;`,
      verdict: 'differs',
      differsOn: ['gap-and-year-edge'],
      explanation: 'LAG takes the previous ROW in the product’s list, so for product 71 it compares 2022 with 2020 although 2021 had no purchases.',
      readability: 'Short and popular, which is why the gap bug is easy to miss.',
      performance: 'One sort per product; cheaper than subqueries.',
      prefer: 'The reference or the CTE form, unless every product is known to sell every year.',
    },
  ],
  debugging: [
    {
      name: 'MySQL’s YEAR()',
      sql: `select year(transaction_date) as year, product_id, sum(spend) as curr_year_spend
from user_transactions
group by year(transaction_date), product_id;`,
      errorPattern: 'function year\\(timestamp without time zone\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`year(transaction_date)`.',
      why: 'YEAR() is a MySQL function; PostgreSQL uses extract(year from …).',
      diagnose: 'An error saying function year(timestamp without time zone) does not exist.',
      fix: 'Write extract(year from transaction_date).',
      prevent: 'Translate MySQL date functions: YEAR, MONTH and DATE_FORMAT become extract and to_char.',
    },
    {
      name: 'Rounding a float',
      sql: `select extract(year from t.transaction_date)::int as year, t.product_id,
       round(sum(t.spend)::float, 2) as curr_year_spend
from user_transactions t
group by extract(year from t.transaction_date), t.product_id;`,
      errorPattern: 'function round\\(double precision, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`round(… ::float, 2)`.',
      why: 'PostgreSQL only has round(numeric, integer); there is no two-argument round for double precision.',
      diagnose: 'An error naming round(double precision, integer).',
      fix: 'Keep money as numeric, or cast to ::numeric before rounding.',
      prevent: 'Store money as numeric and never cast it to float.',
    },
    {
      name: 'Dividing by this year instead of last year',
      sql: `select extract(year from t.transaction_date)::int as year,
       t.product_id,
       sum(t.spend) as curr_year_spend,
       (select sum(p.spend) from user_transactions p where p.product_id = t.product_id and extract(year from p.transaction_date) = extract(year from t.transaction_date) - 1) as prev_year_spend,
       round((sum(t.spend) - (select sum(p.spend) from user_transactions p where p.product_id = t.product_id and extract(year from p.transaction_date) = extract(year from t.transaction_date) - 1))
             / sum(t.spend) * 100, 2) as yoy_rate
from user_transactions t
group by extract(year from t.transaction_date), t.product_id
order by t.product_id, year;`,
      errorPattern: null,
      differsOn: ['sample', 'gap-and-year-edge'],
      what: 'No error; every rate is smaller than it should be.',
      where: 'The divisor `/ sum(t.spend)`.',
      why: 'Growth is measured against the starting value; dividing by the new value gives 20.00 instead of 25.00 for product 40 in 2022.',
      diagnose: 'Check one row by hand: 2000 → 2500 should be +25%.',
      fix: 'Divide by the previous year’s total.',
      prevent: 'Write the formula as (new - old) / old before writing SQL.',
    },
  ],
  experiments: [
    {
      name: 'Fill the empty year for product 40 in 2020',
      hypothesis: 'A 2020 purchase gives product 40 a new first row, and 2021 gets a previous year and a rate instead of NULL.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into user_transactions (transaction_id, product_id, spend, transaction_date) values (9, 40, 1600.00, '2020-08-08 12:00:00')"],
      why: '2021’s 2000.00 is now compared with 1600.00: +25.00%.',
      conclusion: 'The NULL in the first year is not special-cased; it appears simply because no earlier year exists.',
      changesResult: true,
    },
    {
      name: 'Move a purchase within the same year',
      hypothesis: 'Changing the date of purchase 4 from June to December 2022 changes nothing, because only the year matters.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update user_transactions set transaction_date = '2022-12-30 15:00:00' where transaction_id = 4"],
      why: 'The purchase stays in the 2022 group, so every total and rate is the same.',
      conclusion: 'Grouping by year ignores where in the year a purchase falls.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A garden-supplies web shop wants to see, for every product, how much customers spent on it each year and how that changed from the year before.',
    statement: 'For each product and each calendar year with purchases, return year, product_id, curr_year_spend (that year’s total), prev_year_spend (the total for the previous calendar year, NULL if there were no purchases then) and yoy_rate, the change as a percentage of the previous total rounded to two decimals (NULL when there is no previous total). Order by product_id, then year.',
    objective: 'Group by a year taken from a timestamp and fetch the previous year’s total with a correlated subquery, keeping NULL where no previous year exists.',
    assumptions: ['spend is positive, so a previous total is never 0.', 'The previous year means the calendar year just before, not the last year that had purchases.', 'curr_year_spend and prev_year_spend are shown as stored totals; only yoy_rate is rounded.'],
    intuition: 'First get one total per product and year; then each row looks up its own product’s total for year - 1, and the rate is the difference over that old total.',
    construction: ['Extract the year from each purchase time.', 'Group by year and product and sum the spend.', 'Find the same product’s total for year - 1 with a correlated subquery.', 'Compute (current - previous) / previous * 100 and round to 2.', 'Order by product, then year.'],
    processing: 'FROM user_transactions → GROUP BY year, product → SUM per group → correlated subqueries for the previous year → SELECT and ROUND → ORDER BY product_id, year.',
    complexity: 'Grouping is O(n log n); each of the g groups runs subqueries that scan the table, so O(g × n) without an index on (product_id, transaction_date).',
    mistakes: ['Using LAG, which compares with the previous row and skips missing years.', 'Dividing by the current year instead of the previous one.', 'Using MySQL’s YEAR() or rounding a float.'],
    hints: ['What should 2022 compare with if 2021 had no purchases?', 'Which grouped expression can the subquery safely refer to?', 'Compute 2000 → 2500 as a percentage by hand.'],
    edgeCases: ['A product’s first year: NULL previous total and NULL rate.', 'A skipped year: NULL again, not a comparison with two years back.', 'Purchases at 23:59 on 31 December and 00:01 on 1 January fall in different years.', 'Repeating percentages such as 33.333… round to 33.33.', 'No purchases: empty.'],
    postgresNotes: ['MySQL’s YEAR(d) becomes extract(year from d) in PostgreSQL, which returns numeric; cast it with ::int.', 'PostgreSQL’s round(x, 2) needs a numeric argument: cast double precision to numeric first.'],
    practice: 'Change the report to compare each month with the same month a year earlier.',
  },
};
