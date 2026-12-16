import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct o.product_id
from orders o
where (select count(*) from orders same_year
       where same_year.product_id = o.product_id
         and extract(year from same_year.purchase_date) = extract(year from o.purchase_date)) >= 3
  and (select count(*) from orders next_year
       where next_year.product_id = o.product_id
         and extract(year from next_year.purchase_date) = extract(year from o.purchase_date) + 1) >= 3
order by o.product_id;`;

export const threeOrdersConsecutiveYears: SqlProblemDef = {
  id: 'three-orders-consecutive-years',
  title: 'Products ordered three times in two years running',
  catalogueIds: ['lc2292'],
  interpreted: false,
  area: 12,
  concepts: ['counting rows per calendar year', 'EXTRACT(YEAR …) in PostgreSQL', 'correlated subqueries compare a year with the next one', 'DISTINCT removes repeats'],
  tables: [
    {
      name: 'orders',
      meaning: 'Orders placed at a small online shop that sells garden tools; one row per order.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Order number, unique for every order.' },
        { name: 'product_id', type: 'integer', meaning: 'The product that was ordered.' },
        { name: 'quantity', type: 'integer', meaning: 'How many units of the product the order contained.' },
        { name: 'purchase_date', type: 'date', meaning: 'The calendar day the order was placed.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Product 31 has three orders in 2023 and three in 2024, product 47 has three in 2024 and four in 2025. Product 52 skips a year and product 60 falls one order short in 2024.',
      rows: {
        orders: [
          [1, 31, 2, '2023-02-11'],
          [2, 31, 1, '2023-06-03'],
          [3, 31, 5, '2023-10-19'],
          [4, 31, 1, '2024-01-22'],
          [5, 31, 2, '2024-05-14'],
          [6, 31, 1, '2024-09-30'],
          [7, 47, 3, '2024-03-08'],
          [8, 47, 1, '2024-07-17'],
          [9, 47, 2, '2024-11-02'],
          [10, 47, 1, '2025-01-09'],
          [11, 47, 4, '2025-02-25'],
          [12, 47, 1, '2025-04-12'],
          [13, 47, 2, '2025-08-21'],
          [14, 52, 1, '2022-04-04'],
          [15, 52, 1, '2022-06-16'],
          [16, 52, 2, '2022-12-01'],
          [17, 52, 1, '2024-03-27'],
          [18, 52, 3, '2024-06-05'],
          [19, 52, 1, '2024-10-10'],
          [20, 60, 2, '2023-01-15'],
          [21, 60, 1, '2023-05-05'],
          [22, 60, 1, '2023-08-28'],
          [23, 60, 9, '2024-02-14'],
          [24, 60, 7, '2024-12-20'],
        ],
      },
    },
    {
      id: 'year-edges',
      name: 'New Year boundaries, three good years and big orders',
      why: 'Orders on 31 December and 1 January land in different years; product 74 qualifies three years running but must appear once; product 88 has large quantities but only two orders in 2023.',
      rows: {
        orders: [
          [101, 71, 1, '2023-12-29'],
          [102, 71, 1, '2023-12-30'],
          [103, 71, 1, '2023-12-31'],
          [104, 71, 1, '2024-01-01'],
          [105, 71, 1, '2024-01-02'],
          [106, 71, 1, '2024-01-03'],
          [107, 73, 1, '2023-12-30'],
          [108, 73, 1, '2023-12-31'],
          [109, 73, 1, '2024-01-01'],
          [110, 73, 1, '2024-01-02'],
          [111, 73, 1, '2024-01-03'],
          [112, 74, 2, '2022-03-01'],
          [113, 74, 2, '2022-07-01'],
          [114, 74, 2, '2022-11-01'],
          [115, 74, 2, '2023-03-01'],
          [116, 74, 2, '2023-07-01'],
          [117, 74, 2, '2023-11-01'],
          [118, 74, 2, '2024-03-01'],
          [119, 74, 2, '2024-07-01'],
          [120, 74, 2, '2024-11-01'],
          [121, 88, 40, '2023-04-18'],
          [122, 88, 35, '2023-09-09'],
          [123, 88, 1, '2024-02-02'],
          [124, 88, 1, '2024-06-06'],
          [125, 88, 1, '2024-10-10'],
        ],
      },
    },
    {
      id: 'no-steady-product',
      name: 'Nobody keeps it up two years',
      why: 'Every product has three orders in some year but never in the following year as well, so the answer is empty.',
      rows: {
        orders: [
          [201, 90, 1, '2023-02-02'],
          [202, 90, 1, '2023-05-05'],
          [203, 90, 1, '2023-08-08'],
          [204, 90, 1, '2024-03-03'],
          [205, 91, 2, '2024-01-10'],
          [206, 91, 2, '2024-04-10'],
          [207, 91, 2, '2024-07-10'],
          [208, 91, 2, '2025-01-10'],
          [209, 91, 2, '2025-02-10'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_id'],
      rows: [[31], [47]],
    },
    'year-edges': {
      columns: ['product_id'],
      rows: [[71], [74]],
    },
    'no-steady-product': {
      columns: ['product_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying product number, once.',
      why: 'A product can qualify through several of its orders and through several pairs of years, so repeats must be removed.',
      how: 'Product 31 passes the test on all three of its 2023 orders; DISTINCT folds those three rows into a single 31.',
      alternatives: 'GROUP BY o.product_id would also fold the repeats into one row per product.',
      tradeoff: 'DISTINCT is the plainest way to say "each product once" when nothing is aggregated in the output.',
      when: 'Whenever a row-by-row test can succeed on many rows that belong to the same answer.',
    },
    {
      line: 2,
      what: 'Reads every order, calling the table o for the outer row.',
      why: 'Each order supplies a candidate product and a candidate first year to test.',
      how: 'The sample has 24 orders; each one proposes its product and the year of its purchase_date.',
      alternatives: 'Starting from a list of distinct (product, year) pairs needs a derived table or a CTE.',
      tradeoff: 'Testing every order repeats work for busy products, but keeps the query a single drawable SELECT.',
      when: 'Small and medium tables where clarity matters more than the repeated counting.',
    },
    {
      line: 3,
      what: 'Starts counting the orders of the same product in the same year as the outer order.',
      why: 'The first year of the pair needs at least three orders of this product.',
      how: 'For order 1 (product 31, 2023) the subquery counts orders 1, 2 and 3: three of them.',
      alternatives: 'A GROUP BY product and year with HAVING count(*) >= 3 finds the busy years in one pass.',
      tradeoff: 'A correlated count is easy to read per row, but runs once for every outer order.',
      when: 'Checking a per-group condition for each row without a derived table.',
    },
    {
      line: 4,
      what: 'Ties the counted orders to the outer order’s product.',
      why: 'Without this condition the count would include every product’s orders in that year.',
      how: 'For order 20 (product 60) only orders 20, 21 and 22 match in 2023, not product 31’s orders.',
      alternatives: 'Comparing product_id through a join would need a GROUP BY instead of a subquery.',
      tradeoff: 'Forgetting the correlation silently counts the whole shop, so it is the line to check first.',
      when: 'Any correlated subquery that must stay inside one group.',
    },
    {
      line: 5,
      what: 'Keeps only orders from the same calendar year and requires three or more of them.',
      why: 'The rule speaks of calendar years, so the year number of the date is what is compared.',
      how: 'extract(year from date 2023-12-31) is 2023 and for 1 January 2024 it is 2024, so product 73 has only two orders in 2023.',
      alternatives: "date_trunc('year', purchase_date) compares the first day of each year and gives the same result.",
      tradeoff: 'EXTRACT returns a number that is easy to add 1 to; date_trunc keeps a date and needs an interval.',
      when: 'Grouping or comparing by calendar year in PostgreSQL.',
    },
    {
      line: 6,
      what: 'Also requires a second count: orders of the same product in the next year.',
      why: 'Two consecutive years means the year after the outer order’s year must be busy as well.',
      how: 'For product 52 the first year 2022 has three orders but 2023 has none, so this count is 0.',
      alternatives: 'Comparing with the previous year (year - 1) works too, as long as every pair is tested once.',
      tradeoff: 'A second subquery doubles the counting, but keeps each condition readable on its own.',
      when: 'Conditions that span two neighbouring periods.',
    },
    {
      line: 7,
      what: 'Again limits the second count to the outer order’s product.',
      why: 'The next-year orders must belong to the same product as the first-year orders.',
      how: 'For order 7 (product 47) the next-year count looks only at product 47’s 2025 orders.',
      alternatives: 'A self join on product_id with GROUP BY could gather both years at once.',
      tradeoff: 'Repeating the correlation is verbose but makes each subquery independently correct.',
      when: 'Each subquery that must stay within the outer row’s group.',
    },
    {
      line: 8,
      what: 'Counts orders in the year after the outer order’s year and needs three or more.',
      why: 'Adding 1 to the year number names the following calendar year exactly.',
      how: 'For product 47 in 2024 the next year 2025 has orders 10 to 13: four, which passes.',
      alternatives: "purchase_date >= date_trunc('year', o.purchase_date) + interval '1 year' with an upper bound is an index-friendly range.",
      tradeoff: 'Comparing EXTRACT results cannot use a plain date index; a date range can, at the cost of length.',
      when: 'Looking one calendar period ahead of a row’s own period.',
    },
    {
      line: 9,
      what: 'Lists the products by number and ends the statement.',
      why: 'Any order is accepted, and product order makes the answer easy to check.',
      how: 'The sample answer is 31 followed by 47.',
      alternatives: 'Leaving ORDER BY out is allowed, but the rows could then appear in any order.',
      tradeoff: 'Sorting a short list of products costs almost nothing.',
      when: 'Presenting a list of identifiers to a person.',
    },
  ],
  alternatives: [
    {
      name: 'Busy years in a CTE, then a self join',
      sql: `with busy as (
  select product_id, extract(year from purchase_date) as yr
  from orders
  group by product_id, extract(year from purchase_date)
  having count(*) >= 3
)
select distinct a.product_id
from busy a
join busy b on b.product_id = a.product_id and b.yr = a.yr + 1
order by a.product_id;`,
      verdict: 'equivalent',
      explanation: 'The CTE keeps one row per product and year with three or more orders; joining it to itself on year + 1 finds two busy years in a row.',
      readability: 'States the idea in two clear steps: find busy years, then pair neighbouring ones.',
      performance: 'Counts each product-year once instead of once per order, so it scales better.',
      prefer: 'This on large tables; the reference when the logical trace should be drawn.',
    },
    {
      name: 'Counting units instead of orders',
      sql: `select distinct o.product_id
from orders o
where (select sum(quantity) from orders same_year
       where same_year.product_id = o.product_id
         and extract(year from same_year.purchase_date) = extract(year from o.purchase_date)) >= 3
  and (select sum(quantity) from orders next_year
       where next_year.product_id = o.product_id
         and extract(year from next_year.purchase_date) = extract(year from o.purchase_date) + 1) >= 3
order by o.product_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'year-edges', 'no-steady-product'],
      explanation: 'The rule counts orders, not units. Summing quantity lets a few large orders pass, like product 60 in the sample or product 88 with 75 units in two orders.',
      readability: 'Reads almost the same, which is what makes the mistake easy.',
      performance: 'The same work as the reference.',
      prefer: 'The reference: the question is about how many times a product was ordered.',
    },
  ],
  debugging: [
    {
      name: 'MySQL YEAR()',
      sql: `select distinct o.product_id
from orders o
where (select count(*) from orders x
       where x.product_id = o.product_id and year(x.purchase_date) = year(o.purchase_date)) >= 3
  and (select count(*) from orders y
       where y.product_id = o.product_id and year(y.purchase_date) = year(o.purchase_date) + 1) >= 3;`,
      errorPattern: 'function year\\(date\\) does not exist',
      what: 'PostgreSQL refuses the statement before reading any rows.',
      where: '`year(x.purchase_date)`.',
      why: 'YEAR() is a MySQL function; PostgreSQL has no function by that name.',
      diagnose: 'The error names year(date) and suggests that no function matches.',
      fix: 'Write `extract(year from x.purchase_date)` or `date_part(\'year\', x.purchase_date)`.',
      prevent: 'Translate MySQL date helpers (YEAR, MONTH, DATEDIFF) to EXTRACT and date arithmetic.',
    },
    {
      name: 'Forgetting DISTINCT',
      sql: `select o.product_id
from orders o
where (select count(*) from orders same_year
       where same_year.product_id = o.product_id
         and extract(year from same_year.purchase_date) = extract(year from o.purchase_date)) >= 3
  and (select count(*) from orders next_year
       where next_year.product_id = o.product_id
         and extract(year from next_year.purchase_date) = extract(year from o.purchase_date) + 1) >= 3
order by o.product_id;`,
      errorPattern: null,
      differsOn: ['sample', 'year-edges'],
      what: 'No error, but each qualifying product appears several times.',
      where: 'The SELECT list, which returns one row per passing order.',
      why: 'Every order in a busy first year passes the test, so product 31 comes back three times.',
      diagnose: 'The same product_id repeats in the output.',
      fix: 'Add DISTINCT, or group by product_id.',
      prevent: 'Ask whether the FROM rows are the answer’s rows; if not, collapse them.',
    },
  ],
  experiments: [
    {
      name: 'Product 60 gets a third order in 2024',
      hypothesis: 'One more 2024 order gives product 60 three orders in 2023 and three in 2024, so it joins the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, product_id, quantity, purchase_date) values (25, 60, 1, '2024-07-07')"],
      changesResult: true,
      why: 'Product 60’s 2024 count rises from two to three, so the next-year test now passes for its 2023 orders.',
      conclusion: 'The rule counts orders, and one small order is enough to cross the threshold.',
    },
    {
      name: 'Compare years with date_trunc instead of EXTRACT',
      hypothesis: 'Comparing the first day of each year gives the same answer as comparing year numbers.',
      caseId: 'year-edges',
      before: REFERENCE,
      after: `select distinct o.product_id
from orders o
where (select count(*) from orders same_year
       where same_year.product_id = o.product_id
         and date_trunc('year', same_year.purchase_date) = date_trunc('year', o.purchase_date)) >= 3
  and (select count(*) from orders next_year
       where next_year.product_id = o.product_id
         and date_trunc('year', next_year.purchase_date) = date_trunc('year', o.purchase_date) + interval '1 year') >= 3
order by o.product_id;`,
      changesResult: false,
      why: 'Both forms put 31 December and 1 January into different years, so every count stays the same.',
      conclusion: 'EXTRACT and date_trunc are two spellings of the same calendar-year idea.',
    },
  ],
  teaching: {
    scenario: 'A garden-tools web shop wants to know which products keep selling steadily: the ones ordered at least three times in a year, two years in a row.',
    statement: 'Return product_id for every product that was ordered at least three times in some calendar year and at least three times in the next calendar year. Count orders, not units. Each product once; any order.',
    objective: 'Count rows per product and calendar year, and compare one year with the next using correlated subqueries.',
    assumptions: ['"Ordered three times" means three orders (rows), whatever their quantity.', 'Years are calendar years, January to December.', 'A product appears once even if it qualifies for several pairs of years.'],
    intuition: 'Take any order: it names a product and a year. If that product has three orders in that year and three in the year after, the product qualifies.',
    construction: ['Read each order as a candidate (product, year).', 'Count the product’s orders in that year and require three.', 'Count the product’s orders in the next year and require three.', 'Keep each product once with DISTINCT.'],
    processing: 'FROM orders → WHERE runs the two correlated counts for each order → SELECT DISTINCT product_id → ORDER BY product_id.',
    complexity: 'Each outer order runs two counts over the table: O(n²) without an index on product_id, fine for small tables.',
    mistakes: ['Summing quantity instead of counting orders.', 'Using MySQL YEAR() in PostgreSQL.', 'Forgetting DISTINCT, so busy products repeat.', 'Accepting two busy years with a gap between them.'],
    hints: ['What does extract(year from a date) return?', 'How do you name "the year after this order’s year"?', 'Why might the same product come back three times?'],
    edgeCases: ['Orders on 31 December and 1 January belong to different years.', 'Busy years with a gap between them do not count.', 'Three busy years in a row still give one row.', 'Large quantities do not make up for missing orders.', 'No qualifying product: empty.'],
    postgresNotes: ['MySQL’s YEAR(d) becomes EXTRACT(YEAR FROM d) or date_part(\'year\', d) in PostgreSQL.', 'EXTRACT returns a numeric value, so adding 1 to it names the next year directly.', 'date_trunc(\'year\', d) is PostgreSQL’s way to get the first moment of the year.'],
    practice: 'Change the query to find products ordered at least three times in each of three consecutive years.',
  },
};
