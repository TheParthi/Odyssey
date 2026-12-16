import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select product_id,
       max(case when store = 'store1' then price end) as store1,
       max(case when store = 'store2' then price end) as store2,
       max(case when store = 'store3' then price end) as store3
from products
group by product_id
order by product_id;`;

export const productPricePerStorePivot: SqlProblemDef = {
  id: 'product-price-per-store-pivot',
  title: 'One row per product, one column per store',
  catalogueIds: ['lc1777'],
  interpreted: false,
  area: 10,
  concepts: ['pivot with conditional aggregation', 'CASE without ELSE gives NULL', 'MAX ignores NULLs', 'GROUP BY the row key', 'FILTER as the PostgreSQL shorthand'],
  tables: [
    {
      name: 'products',
      meaning: 'Shelf prices of a hardware chain’s products in its three stores. A product has at most one price per store and may not be sold in some stores.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'store', type: 'text', primaryKey: true, meaning: "Which store the price is for: 'store1', 'store2' or 'store3'." },
        { name: 'price', type: 'integer', meaning: 'The product’s price in that store, in whole currency units.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Product 31 is sold in all three stores at different prices, product 32 only in store1 and store3, and product 33 only in store2, so the pivot has gaps that must show NULL.',
      rows: {
        products: [
          [31, 'store1', 120],
          [31, 'store2', 115],
          [31, 'store3', 129],
          [32, 'store1', 45],
          [32, 'store3', 42],
          [33, 'store2', 260],
        ],
      },
    },
    {
      id: 'single-store-items',
      name: 'Each product in one store',
      why: 'Every product is stocked by exactly one store, so each output row has one price and two NULLs, and a price of 0 must stay 0 rather than look missing.',
      rows: {
        products: [
          [51, 'store3', 8],
          [52, 'store1', 0],
          [53, 'store2', 17],
        ],
      },
    },
    {
      id: 'no-prices',
      name: 'Empty price list',
      why: 'With no prices recorded there is no product to put in a row, so the correct answer of the pivot is empty.',
      rows: { products: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_id', 'store1', 'store2', 'store3'],
      rows: [[31, 120, 115, 129], [32, 45, null, 42], [33, null, 260, null]],
    },
    'single-store-items': {
      columns: ['product_id', 'store1', 'store2', 'store3'],
      rows: [[51, null, null, 8], [52, 0, null, null], [53, null, 17, null]],
    },
    'no-prices': {
      columns: ['product_id', 'store1', 'store2', 'store3'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the product number as the row label of the pivot.',
      why: 'The result has one row per product, so the product is what identifies each row.',
      how: 'The sample’s six price rows collapse to three output rows: 31, 32 and 33.',
      alternatives: 'Adding a product name would need a join to a product table, which this problem does not have.',
      tradeoff: 'Only grouped columns may be selected bare, and product_id is the grouping column.',
      when: 'Every pivot: one column stays as the row key.',
    },
    {
      line: 2,
      what: 'Picks the product’s store1 price, or NULL when store1 does not sell it.',
      why: 'The CASE keeps the price only on the store1 row; MAX then collapses the group to that one value.',
      how: 'Product 31 has 120 on its store1 row and NULL on the others, so MAX gives 120; product 33 has only NULLs, so it gets NULL.',
      alternatives: "max(price) filter (where store = 'store1') says the same thing more directly in PostgreSQL.",
      tradeoff: 'MAX, MIN or SUM all work because there is at most one price per store; MAX also works on text.',
      when: 'Turning the values of one column into separate output columns.',
    },
    {
      line: 3,
      what: 'Picks the product’s store2 price, or NULL when store2 does not sell it.',
      why: 'Each store needs its own column with its own condition.',
      how: 'Product 31 gets 115, product 33 gets 260, product 32 gets NULL.',
      alternatives: 'A correlated subquery (select price from products q where q.product_id = … and q.store = ‘store2’) also works.',
      tradeoff: 'One grouping pass serves all three columns; subqueries look up each cell separately.',
      when: 'Pivots with a small, fixed list of categories.',
    },
    {
      line: 4,
      what: 'Picks the product’s store3 price, or NULL when store3 does not sell it.',
      why: 'The third and last store column the question asks for.',
      how: 'Product 31 gets 129, product 32 gets 42, product 33 gets NULL.',
      alternatives: 'The tablefunc extension’s crosstab() can build pivots too, but needs the extension installed.',
      tradeoff: 'Conditional aggregation needs no extension and runs everywhere.',
      when: 'Whenever the set of output columns is known in advance.',
    },
    {
      line: 5,
      what: 'Reads every price row of every product and store.',
      why: 'Each row contributes one cell of the pivot.',
      how: 'The sample has six rows for three products.',
      alternatives: 'A WHERE store in (...) would only matter if other stores existed.',
      tradeoff: 'Every row is needed, so there is nothing to filter.',
      when: 'Pivots over the whole table.',
    },
    {
      line: 6,
      what: 'Makes one group per product.',
      why: 'The pivot has one row per product, so all its store rows must collapse into one.',
      how: 'Product 31’s three rows form one group, product 32’s two rows another.',
      alternatives: 'group by 1 refers to the first selected column, the same product_id.',
      tradeoff: 'Grouping by the column name is clearer than by position.',
      when: 'Every conditional-aggregation pivot.',
    },
    {
      line: 7,
      what: 'Sorts the products by number and ends the statement.',
      why: 'Any order is accepted; product order makes the pivot easy to read.',
      how: 'The rows come out as 31, 32, 33.',
      alternatives: 'Ordering by store1 nulls last would show the cheapest store1 items first.',
      tradeoff: 'product_id is unique per output row, so the order is fully determined.',
      when: 'Presenting a pivoted table.',
    },
  ],
  alternatives: [
    {
      name: 'FILTER clause',
      sql: `select product_id,
       max(price) filter (where store = 'store1') as store1,
       max(price) filter (where store = 'store2') as store2,
       max(price) filter (where store = 'store3') as store3
from products
group by product_id
order by product_id;`,
      verdict: 'equivalent',
      explanation: 'FILTER feeds the aggregate only the rows of one store; a product with no such row gets NULL, as with CASE.',
      readability: 'Shorter and states the condition next to the aggregate.',
      performance: 'The same single grouping pass.',
      prefer: 'This in PostgreSQL; CASE when the query must also run on MySQL.',
    },
    {
      name: 'Zero for missing stores',
      sql: `select product_id,
       sum(case when store = 'store1' then price else 0 end) as store1,
       sum(case when store = 'store2' then price else 0 end) as store2,
       sum(case when store = 'store3' then price else 0 end) as store3
from products
group by product_id
order by product_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'single-store-items'],
      explanation: 'ELSE 0 makes a store that does not sell the product show 0, so “not sold” and “free” become indistinguishable.',
      readability: 'Looks tidy, but loses information.',
      performance: 'The same cost.',
      prefer: 'The reference: a store that does not sell the product is NULL.',
    },
  ],
  debugging: [
    {
      name: 'Grouping by store as well',
      sql: `select product_id,
       max(case when store = 'store1' then price end) as store1,
       max(case when store = 'store2' then price end) as store2,
       max(case when store = 'store3' then price end) as store3
from products
group by product_id, store;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but each product appears once per store, with mostly NULL cells.',
      where: 'group by product_id, store.',
      why: 'Each group then holds a single store row, so only one of the three columns can be filled per output row.',
      diagnose: 'Product 31 appears three times instead of once.',
      fix: 'Group by product_id only; the store becomes the column, not part of the row key.',
      prevent: 'In a pivot, the column being spread out must not be in GROUP BY.',
    },
    {
      name: 'MySQL IF()',
      sql: `select product_id,
       sum(if(store = 'store1', price, null)) as store1,
       sum(if(store = 'store2', price, null)) as store2,
       sum(if(store = 'store3', price, null)) as store3
from products
group by product_id;`,
      errorPattern: 'function if\\(boolean, integer, unknown\\) does not exist',
      what: 'PostgreSQL rejects the statement.',
      where: "if(store = 'store1', price, null) on line 2.",
      why: 'IF() is a MySQL function; PostgreSQL has no function of that name.',
      diagnose: 'The error names if and its argument types.',
      fix: 'Write case when store = ‘store1’ then price end, or use FILTER.',
      prevent: 'Use CASE for conditional values in portable SQL.',
    },
  ],
  experiments: [
    {
      name: 'Store2 starts selling product 32',
      hypothesis: 'Adding a store2 price fills product 32’s NULL store2 cell.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into products (product_id, store, price) values (32, 'store2', 47)"],
      why: 'Product 32’s group now has a store2 row, so the CASE yields 47 and MAX returns it.',
      conclusion: 'The pivot shows exactly the rows that exist; a missing row is a NULL cell.',
      changesResult: true,
    },
    {
      name: 'SUM instead of MAX',
      hypothesis: 'With at most one price per product and store, SUM gives the same cells as MAX.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select product_id,
       sum(case when store = 'store1' then price end) as store1,
       sum(case when store = 'store2' then price end) as store2,
       sum(case when store = 'store3' then price end) as store3
from products
group by product_id
order by product_id;`,
      why: 'Each CASE column has one non-NULL value or none per group; the sum of one value is that value, and of none is NULL.',
      conclusion: 'The (product_id, store) key is what makes the choice of aggregate irrelevant.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A hardware chain wants to compare shelf prices across its three stores, with one line per product and one column per store, so buyers can spot price differences.',
    statement: 'Return product_id, store1, store2 and store3: one row per product, each store column holding that product’s price in that store, or NULL if the store does not sell it. Any order is accepted.',
    objective: 'Pivot rows into columns with conditional aggregation: CASE per target column, then an aggregate per product.',
    assumptions: ["store is always one of 'store1', 'store2', 'store3'.", 'A product has at most one price per store.', 'A store that does not sell the product shows NULL (confirmed on the doocs page for problem 1777).'],
    intuition: 'For each product, look at its rows and, for each store column, keep the price only from the row of that store. Collapsing the group with MAX leaves that one price, or NULL when there was no such row.',
    construction: ['GROUP BY product_id.', 'For each store, write CASE WHEN store = … THEN price END.', 'Wrap each CASE in MAX.', 'Name the columns store1, store2, store3.'],
    processing: 'FROM products → GROUP BY product_id → evaluate each CASE per row → MAX per group per column → SELECT → ORDER BY.',
    complexity: 'One grouping pass over the price rows: O(n), with three cheap CASE tests per row.',
    mistakes: ['Writing ELSE 0, which turns “not sold” into a price of 0.', 'Grouping by store too, which splits each product into several rows.', 'Using MySQL’s IF().'],
    hints: ['What does a CASE without ELSE return when nothing matches?', 'Which aggregate ignores NULLs and returns the only remaining value?', 'Should store be in GROUP BY?'],
    edgeCases: ['A product sold in one store only: two NULLs.', 'A price of 0: shown as 0, not NULL.', 'No rows at all: empty answer.'],
    postgresNotes: ['MySQL’s ENUM column becomes text in PostgreSQL, optionally with a CHECK constraint or a CREATE TYPE … AS ENUM.', 'MySQL’s IF(cond, a, NULL) becomes CASE WHEN cond THEN a END in PostgreSQL.', 'PostgreSQL also supports aggregate FILTER (WHERE …), which MySQL does not.'],
    practice: 'Add a column cheapest_store naming the store with the lowest price for each product.',
  },
};
