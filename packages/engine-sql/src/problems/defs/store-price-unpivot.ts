import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select product_id, 'bayside' as store, bayside as price
from products
where bayside is not null
union all
select product_id, 'kew', kew
from products
where kew is not null
union all
select product_id, 'old_town', old_town
from products
where old_town is not null;`;

export const storePriceUnpivot: SqlProblemDef = {
  id: 'store-price-unpivot',
  title: 'Unpivot one price column per store into rows',
  catalogueIds: ['lc2253'],
  interpreted: false,
  area: 14,
  concepts: ['unpivot with UNION ALL', 'a column name becomes a value', 'IS NOT NULL versus = NULL', 'why truly dynamic columns need PL/pgSQL'],
  tables: [
    {
      name: 'products',
      meaning: 'A bakery chain’s price sheet: one row per product and one price column per shop, empty where that shop does not sell the product. The chain has exactly three shops.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'bayside', type: 'integer', nullable: true, meaning: 'Price in the Bayside shop in whole rupees, or NULL if Bayside does not sell it.' },
        { name: 'kew', type: 'integer', nullable: true, meaning: 'Price in the Kew shop in whole rupees, or NULL if Kew does not sell it.' },
        { name: 'old_town', type: 'integer', nullable: true, meaning: 'Price in the Old Town shop in whole rupees, or NULL if Old Town does not sell it.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Product 13 is sold in all three shops, product 11 in two and product 12 in two, so the three products unfold into seven rows and the two empty cells are skipped.',
      rows: {
        products: [
          [11, 210, null, 199],
          [12, null, 64, 60],
          [13, 88, 92, 85],
        ],
      },
    },
    {
      id: 'zero-and-unsold',
      name: 'A free product and an unsold one',
      why: 'Product 21’s price of 0 in Bayside is a real price and must be kept; product 22 is sold nowhere and contributes no rows at all.',
      rows: {
        products: [
          [21, 0, null, null],
          [22, null, null, null],
          [23, null, 30, null],
        ],
      },
    },
    {
      id: 'nothing-on-sale',
      name: 'Nothing on sale anywhere',
      why: 'Both products have every price empty, so every cell is skipped and the correct answer is empty even though the table has rows.',
      rows: {
        products: [
          [31, null, null, null],
          [32, null, null, null],
        ],
      },
    },
  ],
  orderMatters: false,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_id', 'store', 'price'],
      rows: [[11, 'bayside', 210], [13, 'bayside', 88], [12, 'kew', 64], [13, 'kew', 92], [11, 'old_town', 199], [12, 'old_town', 60], [13, 'old_town', 85]],
    },
    'zero-and-unsold': {
      columns: ['product_id', 'store', 'price'],
      rows: [[21, 'bayside', 0], [23, 'kew', 30]],
    },
    'nothing-on-sale': {
      columns: ['product_id', 'store', 'price'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Turns the bayside column into rows: product, the shop name as text, and the price.',
      why: 'Unpivoting means each filled cell becomes its own row, with the column’s name stored as a value.',
      how: "Product 11’s bayside value 210 becomes the row (11, 'bayside', 210).",
      alternatives: 'A LATERAL VALUES list can produce all three shops from one scan instead of one SELECT per shop.',
      tradeoff: 'One SELECT per shop is plain SQL that runs anywhere, but it reads the table once per shop.',
      when: 'Turning a wide table with one column per category into a long one.',
    },
    {
      line: 2,
      what: 'Reads the price sheet for the Bayside branch of the union.',
      why: 'Every product row may hold a Bayside price.',
      how: 'All three sample products are read here, then filtered on the next line.',
      alternatives: 'Each branch could read a different table if the shops were stored separately.',
      tradeoff: 'Reading the same table three times is simple; a lateral join reads it once.',
      when: 'Each branch of a UNION-based unpivot.',
    },
    {
      line: 3,
      what: 'Skips products that Bayside does not sell.',
      why: 'An empty cell means “not sold”, and the question says those must not become rows.',
      how: 'Product 12 has NULL in bayside, so only products 11 and 13 produce Bayside rows.',
      alternatives: 'bayside <> null looks similar but is never true, because any comparison with NULL is unknown.',
      tradeoff: 'IS NOT NULL is the only correct test; a price of 0 still passes it.',
      when: 'Whenever missing values must be left out of an unpivot.',
    },
    {
      line: 4,
      what: 'Appends the next branch’s rows below the first, keeping every row.',
      why: 'UNION ALL stacks the per-shop results without trying to remove duplicates.',
      how: 'The two Bayside rows are followed by the Kew rows for products 12 and 13.',
      alternatives: 'UNION would also work here, since rows from different shops can never be identical, but it sorts to look for duplicates.',
      tradeoff: 'UNION ALL is cheaper and says that nothing needs de-duplicating.',
      when: 'Combining results that cannot overlap, or whose duplicates must be kept.',
    },
    {
      line: 5,
      what: 'Builds the Kew rows; the column names come from the first branch.',
      why: 'In a UNION the first SELECT names the output columns, so later branches only need matching positions and types.',
      how: "Product 12’s kew value 64 becomes (12, 'kew', 64).",
      alternatives: "Repeating the aliases (as store, as price) is allowed and harmless.",
      tradeoff: 'Leaving the aliases out is shorter; repeating them documents each branch.',
      when: 'Every later branch of a UNION.',
    },
    {
      line: 6,
      what: 'Reads the price sheet again for the Kew branch.',
      why: 'Every product row may hold a Kew price.',
      how: 'The three sample products are read a second time.',
      alternatives: 'A single scan with LATERAL VALUES avoids reading the table once per shop.',
      tradeoff: 'Three short scans of a small table cost little; for wide tables a single scan wins.',
      when: 'Each branch of a UNION-based unpivot.',
    },
    {
      line: 7,
      what: 'Skips products that Kew does not sell.',
      why: 'Empty Kew cells must not produce rows.',
      how: 'Product 11 has NULL in kew, so only products 12 and 13 produce Kew rows.',
      alternatives: 'coalesce(kew, 0) > 0 would also drop free products, which is wrong.',
      tradeoff: 'Test for NULL, not for a value, so a price of 0 is kept.',
      when: 'Every branch of the unpivot, one column at a time.',
    },
    {
      line: 8,
      what: 'Appends the last branch, again keeping every row.',
      why: 'The Old Town rows complete the long table.',
      how: 'After this the answer has the Bayside, Kew and Old Town rows together.',
      alternatives: 'UNION would give the same rows here at a higher cost.',
      tradeoff: 'UNION ALL avoids an unnecessary duplicate check.',
      when: 'Stacking the last category of an unpivot.',
    },
    {
      line: 9,
      what: "Builds the Old Town rows, with the store value 'old_town'.",
      why: 'The store value is the source column’s name, so the shop with a space is spelled as its column old_town.',
      how: "Product 13’s old_town value 85 becomes (13, 'old_town', 85).",
      alternatives: "Writing 'Old Town' would give the shop’s display name instead of the column name.",
      tradeoff: 'Using the column name keeps the round trip with the pivoted table exact.',
      when: 'Whenever the unpivoted category must match the original column name.',
    },
    {
      line: 10,
      what: 'Reads the price sheet a third time for the Old Town branch.',
      why: 'Every product row may hold an Old Town price.',
      how: 'All three sample products are read once more.',
      alternatives: 'A dynamic version would read the column list from information_schema.columns.',
      tradeoff: 'Naming the columns is simple but must be edited when a shop is added.',
      when: 'Each branch of a UNION-based unpivot.',
    },
    {
      line: 11,
      what: 'Skips products that Old Town does not sell and ends the statement.',
      why: 'Empty Old Town cells must not produce rows either.',
      how: 'All three sample products have an Old Town price, so all three produce rows: 199, 60 and 85.',
      alternatives: 'Filtering once after a lateral VALUES list would replace the three WHERE clauses.',
      tradeoff: 'One filter per branch repeats itself but keeps each branch readable on its own.',
      when: 'The last branch of the unpivot.',
    },
  ],
  alternatives: [
    {
      name: 'LATERAL VALUES',
      sql: `select p.product_id, v.store, v.price
from products p
cross join lateral (values ('bayside', p.bayside),
                           ('kew', p.kew),
                           ('old_town', p.old_town)) as v(store, price)
where v.price is not null;`,
      verdict: 'equivalent',
      explanation: 'For each product the VALUES list makes three (store, price) rows, one per column; the WHERE drops the empty ones.',
      readability: 'Lists the shop columns once, in one place.',
      performance: 'Reads the table once instead of three times.',
      prefer: 'This in PostgreSQL for wide tables; UNION ALL when the query must run on databases without LATERAL.',
    },
    {
      name: 'Keeping the empty cells',
      sql: `select p.product_id, v.store, v.price
from products p
cross join lateral (values ('bayside', p.bayside),
                           ('kew', p.kew),
                           ('old_town', p.old_town)) as v(store, price);`,
      verdict: 'differs',
      differsOn: ['sample', 'zero-and-unsold', 'nothing-on-sale'],
      explanation: 'Every product gets three rows, including rows with a NULL price for shops that do not sell it.',
      readability: 'Simpler, but ignores the “skip unsold” rule.',
      performance: 'Slightly cheaper, with more rows in the output.',
      prefer: 'The reference: unsold cells must not appear.',
    },
  ],
  debugging: [
    {
      name: 'Comparing with NULL using <>',
      sql: `select product_id, 'bayside' as store, bayside as price
from products
where bayside <> null
union all
select product_id, 'kew', kew
from products
where kew <> null
union all
select product_id, 'old_town', old_town
from products
where old_town <> null;`,
      errorPattern: null,
      differsOn: ['sample', 'zero-and-unsold'],
      what: 'No error; the result is always empty.',
      where: 'Each `<> null` condition.',
      why: 'Any comparison with NULL is unknown, never true, so WHERE keeps no rows.',
      diagnose: 'An empty result from a table that clearly has prices.',
      fix: 'Use IS NOT NULL.',
      prevent: 'Test for missing values only with IS NULL and IS NOT NULL.',
    },
    {
      name: 'A branch with a missing column',
      sql: `select product_id, 'bayside' as store, bayside as price
from products
where bayside is not null
union all
select product_id, kew
from products
where kew is not null;`,
      errorPattern: 'each UNION query must have the same number of columns',
      what: 'PostgreSQL refuses the statement.',
      where: 'The second branch selects two columns, the first selects three.',
      why: 'UNION stacks rows, so every branch must have the same number of columns in the same order.',
      diagnose: 'The error says the UNION queries have different numbers of columns.',
      fix: "Add the shop name: select product_id, 'kew', kew.",
      prevent: 'Write each branch with the same column list shape as the first.',
    },
  ],
  experiments: [
    {
      name: 'Kew starts selling product 11',
      hypothesis: 'Filling product 11’s empty Kew cell adds one row to the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update products set kew = 205 where product_id = 11'],
      why: 'The Kew branch now finds a non-NULL value for product 11.',
      conclusion: 'Each filled cell of the wide table is exactly one row of the long table.',
      changesResult: true,
    },
    {
      name: 'UNION instead of UNION ALL',
      hypothesis: 'Rows from different shops always differ in the store column, so removing duplicates removes nothing; both versions are sorted so only the rows are compared.',
      caseId: 'sample',
      before: `select product_id, 'bayside' as store, bayside as price
from products
where bayside is not null
union all
select product_id, 'kew', kew
from products
where kew is not null
union all
select product_id, 'old_town', old_town
from products
where old_town is not null
order by product_id, store;`,
      after: `select product_id, 'bayside' as store, bayside as price
from products
where bayside is not null
union
select product_id, 'kew', kew
from products
where kew is not null
union
select product_id, 'old_town', old_town
from products
where old_town is not null
order by product_id, store;`,
      why: 'No two output rows can be identical, so UNION’s de-duplication finds nothing to drop.',
      conclusion: 'UNION ALL gives the same rows here and skips the extra duplicate check.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A bakery chain keeps its prices in a spreadsheet-like table with one column per shop. The new ordering system wants the same data as one row per product and shop, leaving out shops that do not sell a product.',
    statement: 'Return product_id, store and price: one row for every filled price cell, where store is the name of the price column (bayside, kew or old_town). Skip cells that are NULL. Any order is accepted.',
    objective: 'Unpivot a wide table into a long one with UNION ALL, turning column names into values and skipping NULLs correctly.',
    assumptions: [
      'The price sheet has exactly three shop columns, so they can be named in the query. Discovering the shop columns from the data would need dynamic SQL, which a single query cannot do.',
      'The store value is the column’s name as it appears in the table.',
      'A price of 0 is a real price and is kept; only NULL means not sold.',
    ],
    intuition: 'Go through the sheet one shop column at a time: for each product with a value in that column, write down (product, shop, price); then stack the three lists.',
    construction: ['Write one SELECT per shop column, with the shop name as a text literal.', 'Keep only rows where that column IS NOT NULL.', 'Stack the SELECTs with UNION ALL.'],
    processing: 'Each branch: FROM products → WHERE column IS NOT NULL → SELECT (product_id, literal, column); then UNION ALL appends the branches in order.',
    complexity: 'One scan of the table per shop column: O(n × s) for n products and s shops; the LATERAL form reads the table once.',
    mistakes: ['Testing <> NULL, which keeps nothing.', 'Dropping prices of 0 by testing > 0.', 'Branches with different numbers of columns.', 'Using UNION where UNION ALL suffices.'],
    hints: ['What does bayside <> NULL evaluate to?', 'Which SELECT of a UNION decides the output column names?', 'How many rows should a product sold in two shops produce?'],
    edgeCases: ['A price of 0: kept.', 'A product sold nowhere: no rows.', 'Every cell empty: an empty answer.', 'A product sold everywhere: one row per shop.'],
    postgresNotes: [
      'The source uses a MySQL stored procedure that reads the column names from information_schema and runs a prepared statement. In PostgreSQL the same idea is a PL/pgSQL function that builds the UNION ALL text with string_agg and format(\'%I\', column_name) and runs it with RETURN QUERY EXECUTE.',
      'PostgreSQL’s CROSS JOIN LATERAL (VALUES …) unpivots in one scan; MySQL 8 has LATERAL too but older MySQL needs the UNION ALL form.',
    ],
    practice: 'Return only the shops where each product is at its cheapest, still as (product_id, store, price) rows.',
  },
};
