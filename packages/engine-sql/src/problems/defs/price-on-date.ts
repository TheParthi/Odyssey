import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct p.product_id,
       coalesce((
         select x.new_price
         from products x
         where x.product_id = p.product_id and x.change_date <= date '2019-08-16'
         order by x.change_date desc
         limit 1
       ), 10) as price
from products p
order by p.product_id;`;

export const priceOnDate: SqlProblemDef = {
  id: 'price-on-date',
  title: 'Each product’s price on a given day',
  catalogueIds: ['lc1164'],
  interpreted: false,
  area: 14,
  concepts: ['latest change on or before a date', 'scalar subquery with ORDER BY … LIMIT 1', 'COALESCE to a starting value', 'products with only later changes'],
  tables: [
    {
      name: 'products',
      meaning: 'A price-change log for a grocery app. Every product starts at a price of 10; each row records a new price from a given day on.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'The product.' },
        { name: 'new_price', type: 'integer', meaning: 'Its price from change_date onwards.' },
        { name: 'change_date', type: 'date', primaryKey: true, meaning: 'The day the new price started; at most one change per product per day.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Product 1 changed three times up to 16 August (latest: 35); product 2 changed only after it, so it is still 10; product 3 changed on 16 August itself, which counts; product 4 changed once, on the 14th.',
      rows: {
        products: [
          [1, 20, '2019-08-14'],
          [4, 50, '2019-08-14'],
          [1, 30, '2019-08-15'],
          [1, 35, '2019-08-16'],
          [2, 65, '2019-08-17'],
          [3, 18, '2019-08-16'],
        ],
      },
    },
    {
      id: 'all-later',
      name: 'Every change after the day',
      why: 'Both products changed price only after 16 August, so both are still at the starting price of 10.',
      rows: {
        products: [
          [7, 40, '2019-08-17'],
          [8, 12, '2019-09-01'],
        ],
      },
    },
    {
      id: 'empty',
      name: 'No price changes recorded',
      why: 'The log is empty, so no product is known and the answer is empty.',
      rows: { products: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_id', 'price'],
      rows: [[1, 35], [2, 10], [3, 18], [4, 50]],
    },
    'all-later': {
      columns: ['product_id', 'price'],
      rows: [[7, 10], [8, 10]],
    },
    empty: {
      columns: ['product_id', 'price'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each product once.',
      why: 'The log has several rows per product, but the answer has one row per product.',
      how: 'DISTINCT removes repeated (product_id, price) rows; the price is the same for every row of a product.',
      alternatives: 'Reading a separate product list (if there were one) would avoid DISTINCT.',
      tradeoff: 'DISTINCT is simplest when the only product list is the log itself.',
      when: 'Deriving one row per entity from an event table.',
    },
    {
      line: 2,
      what: 'Computes the price on 16 August: the subquery’s answer, or 10 if it has none.',
      why: 'A product with no change on or before the day still has its starting price.',
      how: 'COALESCE returns its first non-NULL argument; a scalar subquery that finds no row gives NULL.',
      alternatives: 'A CASE with EXISTS would do the same with more words.',
      tradeoff: 'COALESCE states “otherwise 10” directly.',
      when: 'Falling back to a default value.',
    },
    {
      line: 3,
      what: 'The subquery returns a new price…',
      why: '…the one that was in force on the day.',
      how: 'It returns at most one value because of LIMIT 1 below.',
      alternatives: 'Selecting max(change_date) and joining back is the two-step version.',
      tradeoff: 'ORDER BY … LIMIT 1 finds the row in one step.',
      when: 'Fetching a value from the latest row.',
    },
    {
      line: 4,
      what: 'Reads the change log again, as `x`.',
      why: 'To look up this product’s own changes.',
      how: 'A separate reading of the same table.',
      alternatives: 'A self-join on product_id.',
      tradeoff: 'The scalar subquery keeps the lookup next to the column it fills.',
      when: 'Per-row lookups in the same table.',
    },
    {
      line: 5,
      what: 'Keeps this product’s changes made on or before 16 August.',
      why: 'Later changes had not happened yet on that day.',
      how: '`<=` includes a change made on 16 August itself (product 3).',
      alternatives: '`<` would wrongly ignore changes made that same day.',
      tradeoff: 'Read “on or before” as <=.',
      when: '“As of” queries on a change log.',
    },
    {
      line: 6,
      what: 'Puts the most recent of those changes first.',
      why: 'The price in force is the latest change up to the day.',
      how: 'For product 1: 16 Aug (35), 15 Aug (30), 14 Aug (20).',
      alternatives: '`x.change_date = (select max(…))` picks the same row.',
      tradeoff: 'Sorting needs no second subquery.',
      when: 'Latest-row lookups inside a subquery.',
    },
    {
      line: 7,
      what: 'Takes only that first row.',
      why: 'A scalar subquery must return at most one value.',
      how: 'Without LIMIT 1, product 1 would return three rows and PostgreSQL would raise an error.',
      alternatives: 'max() of a date and a join back, as above.',
      tradeoff: 'LIMIT 1 is short; it needs the ORDER BY to mean anything.',
      when: 'Every scalar subquery that could match several rows.',
    },
    {
      line: 8,
      what: 'Closes the subquery, gives COALESCE its fallback of 10, and names the column price.',
      why: 'The fallback is the starting price every product has before any change.',
      how: 'If the subquery returned no row, its value is NULL and COALESCE moves on to 10.',
      alternatives: 'Writing the default in application code would hide the rule from the query.',
      tradeoff: 'Keeping the default in SQL makes the answer complete on its own.',
      when: 'Any default value for a missing lookup.',
    },
    {
      line: 9,
      what: 'Reads the log as `p` to list the products.',
      why: 'The log is the only place the products appear.',
      how: 'Six rows for four products in the sample; DISTINCT reduces them to four.',
      alternatives: 'A products master table, if one existed.',
      tradeoff: 'One table keeps the problem self-contained.',
      when: 'Using an event table as the entity list.',
    },
    {
      line: 10,
      what: 'Orders by product and ends the statement.',
      why: 'Any order is accepted; by id is easy to check.',
      how: 'Sorting by product_id, which is in the select list as DISTINCT requires.',
      alternatives: 'Order by price to see the cheapest first.',
      tradeoff: 'A stable order for comparison.',
      when: 'Per-product reports compared by id.',
    },
  ],
  alternatives: [
    {
      name: 'Latest change per product, then a LEFT JOIN',
      sql: `select ids.product_id, coalesce(c.new_price, 10) as price
from (select distinct product_id from products) ids
left join (
  select x.product_id, x.new_price
  from products x
  where x.change_date = (
    select max(y.change_date) from products y
    where y.product_id = x.product_id and y.change_date <= date '2019-08-16'
  )
) c on c.product_id = ids.product_id
order by ids.product_id;`,
      verdict: 'equivalent',
      explanation: 'Lists the products, finds each one’s latest change up to the day, and LEFT JOINs so products without one get 10.',
      readability: 'More steps; each is simple.',
      performance: 'Similar on small tables.',
      prefer: 'The reference for brevity.',
    },
    {
      name: 'Latest change overall, ignoring the date',
      sql: `select distinct p.product_id,
       coalesce((
         select x.new_price
         from products x
         where x.product_id = p.product_id
         order by x.change_date desc
         limit 1
       ), 10) as price
from products p
order by p.product_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'all-later'],
      explanation: 'Returns today’s price, not the price on 16 August: changes after the day leak in.',
      readability: 'Shorter, and wrong.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting the starting price',
      sql: `select p.product_id, p.new_price as price
from products p
where p.change_date = (
  select max(y.change_date) from products y
  where y.product_id = p.product_id and y.change_date <= date '2019-08-16'
)
order by p.product_id;`,
      errorPattern: null,
      differsOn: ['sample', 'all-later'],
      what: 'No error; products with no change by 16 August are missing.',
      where: 'Only rows that are a product’s latest change survive; nothing supplies 10.',
      why: 'A product whose changes are all later has no such row.',
      diagnose: 'Count products in the answer and in the log.',
      fix: 'Start from the list of all products and COALESCE to 10.',
      prevent: 'Ask what the answer is for an entity with no matching rows.',
    },
    {
      name: 'Scalar subquery without LIMIT',
      sql: `select distinct p.product_id,
       coalesce((
         select x.new_price
         from products x
         where x.product_id = p.product_id and x.change_date <= date '2019-08-16'
       ), 10) as price
from products p;`,
      errorPattern: 'more than one row returned by a subquery used as an expression',
      what: 'PostgreSQL refuses to finish the query.',
      where: 'The subquery inside COALESCE.',
      why: 'Product 1 has three changes up to the day; a value expression can hold only one.',
      diagnose: 'The error names a subquery used as an expression.',
      fix: 'Order by change_date descending and LIMIT 1.',
      prevent: 'Make sure a scalar subquery can return at most one row.',
    },
  ],
  experiments: [
    {
      name: 'Product 2 changes early',
      hypothesis: 'A change for product 2 on 15 August becomes its price on the 16th.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into products (product_id, new_price, change_date) values (2, 55, '2019-08-15')"],
      why: 'Product 2 now has a change on the 15th, before the day, so its price is 55 instead of the starting 10.',
      conclusion: 'Only the latest change up to the day matters.',
      changesResult: true,
    },
    {
      name: 'Ask about an earlier day',
      hypothesis: 'On 13 August every product is still at 10.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select distinct p.product_id,
       coalesce((
         select x.new_price
         from products x
         where x.product_id = p.product_id and x.change_date <= date '2019-08-13'
         order by x.change_date desc
         limit 1
       ), 10) as price
from products p
order by p.product_id;`,
      why: 'No change had happened by 13 August, so COALESCE supplies 10 for all four.',
      conclusion: 'The same query answers any “as of” day by changing one date.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A grocery app logs every price change. Support needs to know what each product cost on 16 August 2019, when a customer complaint came in.',
    statement: 'Every product starts at price 10. For each product in the log, return product_id and price: the new_price of its latest change on or before 2019-08-16, or 10 if it had none by then. Any order is accepted.',
    objective: 'Answer an “as of” question: the latest row on or before a date, with a default when there is none.',
    assumptions: ['At most one change per product per day.', 'A change takes effect on its change_date.'],
    intuition: 'For each product, look back from 16 August and take the most recent change; if there is none, the price never moved from 10.',
    construction: ['List the products with DISTINCT.', 'For each, select new_price of changes on or before the day, latest first, LIMIT 1.', 'COALESCE the result to 10.'],
    processing: 'FROM products p → SELECT runs the scalar subquery per row → DISTINCT → ORDER BY.',
    complexity: 'One small sorted lookup per row: O(n · k log k) for k changes per product; an index on (product_id, change_date) makes each lookup fast.',
    mistakes: ['Ignoring the date and taking the latest change overall.', 'Forgetting products with no change by the day.', 'A scalar subquery that returns several rows.', '< instead of <= on the day.'],
    hints: ['Which changes had happened by 16 August?', 'Which of those was in force?', 'What is the price of a product that never changed?'],
    edgeCases: ['A change on 16 August itself counts.', 'Only later changes: price 10.', 'Empty log: empty answer.'],
    postgresNotes: ['MySQL’s IFNULL(x, 10) is COALESCE(x, 10) in PostgreSQL; COALESCE also works in MySQL.'],
    practice: 'Return each product’s price on 16 August and on 17 August side by side.',
  },
};
