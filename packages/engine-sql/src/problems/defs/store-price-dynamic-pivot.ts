import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select product_id,
       max(case when store = 'Bayside' then price end) as "Bayside",
       max(case when store = 'Kew' then price end) as "Kew",
       max(case when store = 'Old Town' then price end) as "Old Town"
from products
group by product_id
order by product_id;`;

export const storePriceDynamicPivot: SqlProblemDef = {
  id: 'store-price-dynamic-pivot',
  title: 'Pivot prices into one column per store, stores in alphabetical order',
  catalogueIds: ['lc2252'],
  interpreted: false,
  area: 10,
  concepts: ['pivot with conditional aggregation', 'column order set by the SELECT list', 'quoted identifiers for names with capitals and spaces', 'why truly dynamic columns need PL/pgSQL'],
  tables: [
    {
      name: 'products',
      meaning: 'Prices of a bakery chain’s products in its shops. A product has at most one price per shop and is not sold everywhere. The chain has exactly three shops: Bayside, Kew and Old Town.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'store', type: 'text', primaryKey: true, meaning: "The shop the price is for: 'Bayside', 'Kew' or 'Old Town', written exactly so." },
        { name: 'price', type: 'integer', meaning: 'The product’s price in that shop, in whole rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Product 8 is sold in all three shops, product 3 only in Kew and Old Town, and product 15 only in Bayside, so the pivot has gaps that must show NULL and columns must come out as Bayside, Kew, Old Town.',
      rows: {
        products: [
          [8, 'Old Town', 95],
          [8, 'Bayside', 90],
          [8, 'Kew', 99],
          [3, 'Old Town', 40],
          [3, 'Kew', 35],
          [15, 'Bayside', 310],
        ],
      },
    },
    {
      id: 'one-shop-each-and-zero',
      name: 'Each product in a single shop, one free',
      why: 'Every product is sold in exactly one shop, so each row has one price and two NULLs; product 21’s free sample costs 0 and must stay 0, not look missing.',
      rows: {
        products: [
          [21, 'Kew', 0],
          [22, 'Old Town', 64],
          [23, 'Bayside', 18],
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
      columns: ['product_id', 'Bayside', 'Kew', 'Old Town'],
      rows: [[3, null, 35, 40], [8, 90, 99, 95], [15, 310, null, null]],
    },
    'one-shop-each-and-zero': {
      columns: ['product_id', 'Bayside', 'Kew', 'Old Town'],
      rows: [[21, null, 0, null], [22, null, null, 64], [23, 18, null, null]],
    },
    'no-prices': {
      columns: ['product_id', 'Bayside', 'Kew', 'Old Town'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts each output row with the product number.',
      why: 'The pivot has one row per product, and product_id names the row.',
      how: 'The sample has three products, 3, 8 and 15, so the answer has three rows.',
      alternatives: 'Nothing else identifies a row; a product name would need another table.',
      tradeoff: 'The row key always comes first so the reader can find a product quickly.',
      when: 'Every pivot: first the column that becomes the rows.',
    },
    {
      line: 2,
      what: 'Builds the Bayside column: the product’s Bayside price, or NULL if it is not sold there.',
      why: 'A CASE without ELSE gives NULL for rows of other shops, and MAX picks the one real price out of the group.',
      how: 'Product 8’s group has rows for Old Town, Bayside and Kew; the CASE gives NULL, 90, NULL and MAX returns 90. Product 3 has no Bayside row, so the column is NULL.',
      alternatives: "max(price) filter (where store = 'Bayside') is PostgreSQL’s shorter spelling of the same thing.",
      tradeoff: 'CASE works in every database; FILTER is clearer but PostgreSQL-specific.',
      when: 'Turning the values of one column into separate output columns.',
    },
    {
      line: 3,
      what: 'Builds the Kew column the same way.',
      why: 'Store columns must appear in alphabetical order, and Kew comes after Bayside.',
      how: 'Product 3’s Kew price 35 is the only non-NULL value in its CASE, so MAX returns 35.',
      alternatives: 'Writing the store columns in a different order would give a different column order in the answer.',
      tradeoff: 'The SELECT list fixes the column order, so it must be written in the order the question demands.',
      when: 'Each additional category of a pivot.',
    },
    {
      line: 4,
      what: 'Builds the Old Town column and names it with a quoted identifier.',
      why: 'The name contains a capital and a space, which PostgreSQL accepts only inside double quotes.',
      how: 'Product 15 has no Old Town row, so its CASE gives only NULLs and MAX returns NULL.',
      alternatives: 'An unquoted alias old_town is legal but no longer matches the shop’s name.',
      tradeoff: 'Quoted names keep the exact spelling but must be quoted every time they are used afterwards.',
      when: 'Whenever an output column must carry a name with capitals, spaces or symbols.',
    },
    {
      line: 5,
      what: 'Reads every price row of the products table.',
      why: 'Each row is one cell of the pivot: a product, a shop and a price.',
      how: 'The sample has six rows that will fill six of the nine cells; the other three stay NULL.',
      alternatives: 'A join to a shops table could supply the shop list if one existed.',
      tradeoff: 'Reading one table keeps the pivot simple.',
      when: 'The table holding one row per (row key, column key) pair.',
    },
    {
      line: 6,
      what: 'Makes one group per product.',
      why: 'All of a product’s prices must collapse into one output row.',
      how: 'Product 8’s three rows become one group, from which the three CASE columns pick their prices.',
      alternatives: 'Adding store to the GROUP BY would split each product back into one row per shop.',
      tradeoff: 'Group by exactly the row key of the pivot, nothing more.',
      when: 'Every pivot built with aggregates.',
    },
    {
      line: 7,
      what: 'Lists products by number and ends the statement.',
      why: 'Any row order is accepted; product order is easiest to read.',
      how: 'The rows come out as 3, 8, 15.',
      alternatives: 'Leaving out ORDER BY is also correct, since the order does not matter here.',
      tradeoff: 'Sorting costs a little for a tidier result.',
      when: 'Presenting a pivot to a reader.',
    },
  ],
  alternatives: [
    {
      name: 'FILTER clauses',
      sql: `select product_id,
       max(price) filter (where store = 'Bayside') as "Bayside",
       max(price) filter (where store = 'Kew') as "Kew",
       max(price) filter (where store = 'Old Town') as "Old Town"
from products
group by product_id
order by product_id;`,
      verdict: 'equivalent',
      explanation: 'FILTER feeds MAX only the rows of one shop; a product with no such row gets NULL, exactly as the CASE does.',
      readability: 'Shorter and says plainly which rows each column uses.',
      performance: 'The same single grouping pass.',
      prefer: 'FILTER in PostgreSQL code; CASE when the query must also run on MySQL.',
    },
    {
      name: 'Zero instead of NULL for missing prices',
      sql: `select product_id,
       coalesce(max(case when store = 'Bayside' then price end), 0) as "Bayside",
       coalesce(max(case when store = 'Kew' then price end), 0) as "Kew",
       coalesce(max(case when store = 'Old Town' then price end), 0) as "Old Town"
from products
group by product_id
order by product_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'one-shop-each-and-zero'],
      explanation: 'A shop that does not sell the product shows 0, which looks like a free product; the question asks for NULL there.',
      readability: 'Looks friendlier but loses the difference between “free” and “not sold”.',
      performance: 'The same, plus a COALESCE per cell.',
      prefer: 'The reference: NULL means not sold, 0 means free.',
    },
  ],
  debugging: [
    {
      name: 'Unquoted name with a space',
      sql: `select product_id,
       max(case when store = 'Bayside' then price end) as Bayside,
       max(case when store = 'Kew' then price end) as Kew,
       max(case when store = 'Old Town' then price end) as Old Town
from products
group by product_id;`,
      errorPattern: 'syntax error at or near "Town"',
      what: 'PostgreSQL refuses the statement.',
      where: '`as Old Town`.',
      why: 'An alias without quotes is one word; PostgreSQL reads Old as the alias and does not know what Town is.',
      diagnose: 'A syntax error pointing at the second word of the name.',
      fix: 'Write as "Old Town" with double quotes (MySQL’s backticks are not accepted either).',
      prevent: 'Quote any identifier with spaces or capitals you want to keep.',
    },
    {
      name: 'Grouping by the shop as well',
      sql: `select product_id,
       max(case when store = 'Bayside' then price end) as "Bayside",
       max(case when store = 'Kew' then price end) as "Kew",
       max(case when store = 'Old Town' then price end) as "Old Town"
from products
group by product_id, store
order by product_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; products sold in several shops come out as several rows, each with one price.',
      where: '`group by product_id, store`.',
      why: 'Each (product, shop) pair becomes its own group, so nothing is pivoted.',
      diagnose: 'A product id appears more than once in the result.',
      fix: 'Group by product_id only.',
      prevent: 'In a pivot, the column being spread into columns must not be in GROUP BY.',
    },
  ],
  experiments: [
    {
      name: 'A fourth shop opens',
      hypothesis: 'A price for a new shop, Harbour, does not appear, because the columns are written into the query.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into products (product_id, store, price) values (8, 'Harbour', 92)"],
      why: 'No CASE mentions Harbour, so its row is ignored by every column and product 8 already has a row.',
      conclusion: 'A static pivot only knows the shops it names. Picking up new shops automatically needs dynamic SQL: a PL/pgSQL function that builds the column list from the data and runs it with EXECUTE.',
      changesResult: false,
    },
    {
      name: 'Product 15 arrives in Kew',
      hypothesis: 'Adding a Kew price fills one of product 15’s NULL cells.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into products (product_id, store, price) values (15, 'Kew', 305)"],
      why: 'Product 15’s group now has a Kew row, so the Kew CASE finds 305.',
      conclusion: 'Each cell of the pivot is just one source row, picked out by its shop.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A bakery chain’s buyers compare prices across its shops. They want one line per product with a column for each shop, shops in alphabetical order, and an empty cell where a product is not sold.',
    statement: 'Return one row per product: product_id, then one column per shop named exactly after the shop ("Bayside", "Kew", "Old Town", in alphabetical order) holding the product’s price there, or NULL when that shop does not sell it. Any row order is accepted.',
    objective: 'Pivot rows into columns with conditional aggregation, control column order and names, and see why truly dynamic columns are beyond a single SELECT.',
    assumptions: [
      'The chain has exactly the three shops Bayside, Kew and Old Town, so the columns can be written into the query. Discovering the shops from the data would need dynamic SQL, which a single SELECT cannot do.',
      'A product has at most one price per shop.',
      'Every non-empty case uses all three shops, so the fixed columns match what the dynamic procedure would build.',
    ],
    intuition: 'Collect each product’s rows into one group; for each shop column, look only at that shop’s row and take its price, or nothing if the row is missing.',
    construction: ['Group by product_id.', 'For each shop, in alphabetical order, write max(case when store = … then price end).', 'Name each column after its shop, in double quotes.', 'Sort by product_id for readability.'],
    processing: 'FROM products → GROUP BY product_id → for each group compute the three MAX(CASE …) values → SELECT with quoted names → ORDER BY.',
    complexity: 'One grouping pass, O(n log n) for n price rows, with constant work per shop column.',
    mistakes: ['Grouping by store too, which undoes the pivot.', 'Using ELSE 0 or COALESCE, which turns “not sold” into “free”.', 'Leaving names with spaces unquoted.', 'Writing the shop columns out of alphabetical order.'],
    hints: ['What does a CASE with no ELSE return for another shop’s row?', 'Which of MAX’s inputs are not NULL?', 'How does PostgreSQL treat Old Town without quotes?'],
    edgeCases: ['A product sold in one shop: two NULL cells.', 'A price of 0: shown as 0.', 'No prices: an empty answer.', 'A new shop that is not in the query: ignored by a static pivot.'],
    postgresNotes: [
      'The source uses a MySQL stored procedure that builds the column list with GROUP_CONCAT and runs it as a prepared statement. In PostgreSQL the same idea is a PL/pgSQL function that builds the SELECT with string_agg and format(\'%I\', store) and runs it with EXECUTE; because a function must declare its result columns, it usually returns a refcursor or JSON instead.',
      'PostgreSQL folds unquoted names to lower case, so columns named after shops with capitals or spaces need double quotes; MySQL uses backticks for the same job.',
      'PostgreSQL also has crosstab() in the tablefunc extension, but it still needs the output columns spelled out.',
    ],
    practice: 'Add a fourth column, "cheapest", holding the lowest price of each product across all shops.',
  },
};
