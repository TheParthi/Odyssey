import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select product_id, 'store1' as store, store1 as price from products where store1 is not null
union all
select product_id, 'store2', store2 from products where store2 is not null
union all
select product_id, 'store3', store3 from products where store3 is not null
order by product_id, store;`;

export const rearrangeProducts: SqlProblemDef = {
  id: 'rearrange-products',
  title: 'Turn store columns into rows',
  catalogueIds: ['lc1795'],
  interpreted: false,
  area: 14,
  concepts: ['unpivot', 'UNION ALL', 'a column name becomes a value', 'skipping NULLs'],
  tables: [
    {
      name: 'products',
      meaning: 'A wide price list: one row per product, one price column per store. A NULL price means that store does not stock it.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'The product.' },
        { name: 'store1', type: 'integer', nullable: true, meaning: 'Price at store 1, or NULL when not stocked there.' },
        { name: 'store2', type: 'integer', nullable: true, meaning: 'Price at store 2, or NULL when not stocked there.' },
        { name: 'store3', type: 'integer', nullable: true, meaning: 'Price at store 3, or NULL when not stocked there.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Product 201 is in all three stores, product 202 in stores 1 and 3 only, and product 203 only in store 2, so they give 3, 2 and 1 rows.',
      rows: {
        products: [
          [201, 120, 115, 125],
          [202, 64, null, 60],
          [203, null, 45, null],
        ],
      },
    },
    {
      id: 'one-store',
      name: 'Each product in one store',
      why: 'Every product is stocked in exactly one store, so each wide row turns into exactly one long row.',
      rows: {
        products: [
          [10, null, 40, null],
          [11, null, null, 55],
          [12, 20, null, null],
        ],
      },
    },
    {
      id: 'nothing-stocked',
      name: 'Nothing stocked',
      why: 'The only product has NULL in every store column, so no price row exists and the answer is empty.',
      rows: { products: [[5, null, null, null]] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  traceRefused: 'This statement is not a single SELECT',
  expected: {
    sample: {
      columns: ['product_id', 'store', 'price'],
      rows: [[201, 'store1', 120], [201, 'store2', 115], [201, 'store3', 125], [202, 'store1', 64], [202, 'store3', 60], [203, 'store2', 45]],
    },
    'one-store': {
      columns: ['product_id', 'store', 'price'],
      rows: [[10, 'store2', 40], [11, 'store3', 55], [12, 'store1', 20]],
    },
    'nothing-stocked': {
      columns: ['product_id', 'store', 'price'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Takes each product stocked in store 1 and writes it as one row: product, the word store1, and the price.',
      why: 'Each store column must become rows of its own; this branch handles the first column.',
      how: "The text constant 'store1' fills the store column for every row of this branch; `store1 as price` renames the column.",
      alternatives: 'A CROSS JOIN LATERAL with a VALUES list can unpivot all three columns in one pass.',
      tradeoff: 'One branch per column is easy to read but repeats itself once per store.',
      when: 'Turning a fixed, small set of columns into rows.',
    },
    {
      line: 2,
      what: 'Glues the next branch’s rows under the first, keeping every row.',
      why: 'The three branches never overlap, so there is nothing to remove.',
      how: 'UNION ALL appends rows; plain UNION would also sort and drop duplicates.',
      alternatives: 'UNION gives the same rows here but does extra work to look for duplicates.',
      tradeoff: 'UNION ALL is cheaper; UNION is only needed when duplicates must go.',
      when: 'Stacking results that are already disjoint.',
    },
    {
      line: 3,
      what: 'The branch for store 2: same shape, with the label store2.',
      why: 'Every branch of a UNION must have the same number of columns in the same order.',
      how: 'Only the first branch names its columns; later branches take those names by position.',
      alternatives: 'Writing `as store, as price` again is allowed but ignored.',
      tradeoff: 'Positional matching is easy to break by swapping two columns.',
      when: 'Any UNION with more than two branches.',
    },
    {
      line: 4,
      what: 'Appends the store 3 rows as well.',
      why: 'The third store column needs its own branch, like the first two.',
      how: 'Same as line 2: the store 3 rows go under the rows already stacked.',
      alternatives: 'See line 2: UNION would give the same rows here at extra cost.',
      tradeoff: 'Same as line 2: cheaper, but keeps any duplicates.',
      when: 'Adding one more column to an unpivot.',
    },
    {
      line: 5,
      what: 'The branch for store 3, skipping products that store does not stock.',
      why: 'A NULL price means “not stocked”, and the long table only lists real prices.',
      how: '`is not null` keeps products 201 and 202 for store 3 in the sample and drops 203.',
      alternatives: 'Filtering once at the end (`where price is not null` around the union) works too.',
      tradeoff: 'Filtering in each branch keeps the NULL rows from ever being built.',
      when: 'Unpivoting sparse wide tables.',
    },
    {
      line: 6,
      what: 'Sorts the stacked rows by product, then store, and ends the statement.',
      why: 'Any order is accepted, but a fixed one makes the result easy to read and compare.',
      how: 'An ORDER BY after a UNION applies to the whole union and may name the output columns.',
      alternatives: 'Leaving it out is allowed: the answer does not depend on order.',
      tradeoff: 'Sorting costs a little; it removes surprises when reading the output.',
      when: 'Presenting any union to a person.',
    },
  ],
  alternatives: [
    {
      name: 'One pass with a VALUES list',
      sql: `select p.product_id, v.store, v.price
from products p
cross join lateral (values ('store1', p.store1), ('store2', p.store2), ('store3', p.store3)) as v(store, price)
where v.price is not null
order by p.product_id, v.store;`,
      verdict: 'equivalent',
      explanation: 'For every product the VALUES list makes three (store, price) rows; WHERE drops the NULL ones.',
      readability: 'Shorter, but LATERAL is a less familiar idea.',
      performance: 'Reads products once instead of three times.',
      prefer: 'This one on big tables; the UNION ALL version when teaching the idea.',
    },
    {
      name: 'UNION instead of UNION ALL',
      sql: `select product_id, 'store1' as store, store1 as price from products where store1 is not null
union
select product_id, 'store2', store2 from products where store2 is not null
union
select product_id, 'store3', store3 from products where store3 is not null
order by product_id, store;`,
      verdict: 'equivalent',
      explanation: 'The branches can never produce the same row (the store label differs), so removing duplicates removes nothing.',
      readability: 'Same.',
      performance: 'Slightly slower: it has to look for duplicates.',
      prefer: 'UNION ALL.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting to skip NULL prices',
      sql: `select product_id, 'store1' as store, store1 as price from products
union all
select product_id, 'store2', store2 from products
union all
select product_id, 'store3', store3 from products
order by product_id, store;`,
      errorPattern: null,
      differsOn: ['sample', 'one-store', 'nothing-stocked'],
      what: 'No error; rows with an empty price appear for stores that do not stock the product.',
      where: 'Every branch is missing `where storeN is not null`.',
      why: 'Each branch emits one row per product whether or not the store has a price.',
      diagnose: 'Look for NULL in the price column of the result.',
      fix: 'Add `where storeN is not null` to each branch.',
      prevent: 'When a NULL means “absent”, filter it out before it becomes a row.',
    },
    {
      name: 'Branches with different column counts',
      sql: `select product_id, 'store1' as store, store1 as price from products where store1 is not null
union all
select product_id, store2 from products where store2 is not null;`,
      errorPattern: 'each UNION query must have the same number of columns',
      what: 'PostgreSQL refuses the statement.',
      where: 'The second branch lists two columns; the first lists three.',
      why: 'A UNION stacks rows, so every branch must give rows of the same width.',
      diagnose: 'Count the select-list items in each branch.',
      fix: "Add the missing label: `select product_id, 'store2', store2 …`.",
      prevent: 'Write the first branch, then copy it and change only the store number.',
    },
  ],
  experiments: [
    {
      name: 'Store 2 starts stocking product 202',
      hypothesis: 'Filling a NULL with a price adds exactly one row to the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update products set store2 = 62 where product_id = 202'],
      why: 'Product 202 now has three prices, so it produces three rows instead of two.',
      conclusion: 'The long table has one row per non-NULL cell of the wide table.',
      changesResult: true,
    },
    {
      name: 'Count prices per product after unpivoting',
      hypothesis: 'Grouping the long rows counts how many stores stock each product.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select product_id, count(*) as stores
from (
  select product_id, store1 as price from products where store1 is not null
  union all
  select product_id, store2 from products where store2 is not null
  union all
  select product_id, store3 from products where store3 is not null
) as long_prices
group by product_id
order by product_id;`,
      why: 'Product 201 has 3 stores, 202 has 2 and 203 has 1 — the same numbers as their rows in the reference.',
      conclusion: 'A long table is easy to aggregate, which is the usual reason to unpivot.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A shop keeps one wide price list with a column for each of its three stores. Reporting needs a long list: one row per product and store that actually stocks it.',
    statement: 'Return product_id, store and price for every store that has a price for the product. Leave out stores where the price is NULL. Any row order is accepted.',
    objective: 'Unpivot a fixed set of columns into rows with UNION ALL, turning a column name into a value and skipping NULLs.',
    assumptions: ['There are exactly three store columns.', 'NULL means the store does not stock the product.'],
    intuition: 'Read the table three times, once per store column, and stack the three readings.',
    construction: ['Write one SELECT for store1 with a constant label.', 'Copy it for store2 and store3.', 'Skip NULL prices in each branch.', 'Join the branches with UNION ALL.'],
    processing: 'Each branch runs FROM → WHERE → SELECT on its own; UNION ALL stacks the three results; ORDER BY sorts the stacked rows.',
    complexity: 'Three reads of products, each O(n), and up to 3n output rows; sorting adds O(n log n).',
    mistakes: ['Keeping NULL prices.', 'Using UNION and paying for a duplicate check that can never find anything.', 'Branches with different numbers of columns.'],
    hints: ['How many rows can one product give at most?', 'Where does the word “store1” in the output come from?', 'What should happen to a NULL price?'],
    edgeCases: ['A product stocked nowhere gives no rows.', 'A product stocked everywhere gives three rows.', 'An empty answer when nothing is stocked.'],
    practice: 'Write the reverse: from the long list, build the wide table again with one column per store, using CASE inside MAX.',
  },
};
