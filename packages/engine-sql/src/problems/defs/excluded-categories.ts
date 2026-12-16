import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select id, name, category
from products
where category not in ('Toys', 'Garden')
   or category is null
order by id;`;

export const excludedCategories: SqlProblemDef = {
  id: 'excluded-categories',
  title: 'Products outside two categories',
  catalogueIds: [],
  extra: {
    kind: 'extra-practice',
    row: 'tuf77',
    note: "Odyssey extra practice, not a checklist row. Odyssey wrote it from the title of TakeUForward row 77 before that page was opened; the page turned out to pose a different task, so row 77 now opens a workspace that follows the page. This one is kept as further practice on the same topic; it is not TakeUForward's problem.",
  },
  interpreted: true,
  area: 7,
  concepts: ['NOT IN with a list', 'NULL and NOT IN', 'IS NULL', 'exact text comparison'],
  tables: [
    {
      name: 'products',
      meaning: 'One row per product in a neighbourhood store’s catalogue.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'name', type: 'text', meaning: 'Product name.' },
        { name: 'category', type: 'text', nullable: true, meaning: 'Shelf category; NULL while the product has not been shelved yet.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Toys and Garden products must go; Home products stay, and so does the mug with no category — NOT IN alone would drop it.',
      rows: {
        products: [
          [1, 'Kite', 'Toys'],
          [2, 'Rake', 'Garden'],
          [3, 'Lamp', 'Home'],
          [4, 'Mug', null],
          [5, 'Hose', 'Garden'],
          [6, 'Puzzle', 'Toys'],
          [7, 'Rug', 'Home'],
        ],
      },
    },
    {
      id: 'lower-case',
      name: 'A category typed in lower case',
      why: '“toys” is not the same text as “Toys”, so the ball is not excluded. Whether that is right is a data-cleaning question, not a SQL one.',
      rows: {
        products: [
          [1, 'Ball', 'toys'],
          [2, 'Kite', 'Toys'],
        ],
      },
    },
    {
      id: 'all-excluded',
      name: 'Only excluded categories',
      why: 'Every product is in Toys or Garden, so nothing is left and the answer is empty.',
      rows: {
        products: [
          [1, 'Kite', 'Toys'],
          [2, 'Rake', 'Garden'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id', 'name', 'category'],
      rows: [
        [3, 'Lamp', 'Home'],
        [4, 'Mug', null],
        [7, 'Rug', 'Home'],
      ],
    },
    'lower-case': { columns: ['id', 'name', 'category'], rows: [[1, 'Ball', 'toys']] },
    'all-excluded': { columns: ['id', 'name', 'category'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the id, name and category of each product that is kept.',
      why: 'The store wants to see which products remain and on which shelf.',
      how: 'Three columns per surviving row; a product with no category shows NULL in the last one.',
      alternatives: '`coalesce(category, \'Unshelved\')` would print a word instead of NULL.',
      tradeoff: 'A word reads better; NULL says honestly that there is no category yet.',
      when: 'Any filtered list a person will read.',
    },
    {
      line: 2,
      what: 'Reads every product in the catalogue.',
      why: 'All the facts the filter needs are on each product’s own row.',
      how: 'Seven rows in the sample go on to WHERE.',
      alternatives: 'No other table is needed; nothing here would justify a join.',
      tradeoff: 'A single table: the simplest input a filter can have.',
      when: 'Whenever every fact a filter needs sits on one table’s rows.',
    },
    {
      line: 3,
      what: 'Keeps products whose category is neither Toys nor Garden…',
      why: 'Those two categories are the ones to exclude.',
      how: '`not in (a, b)` means `<> a and <> b`. For a NULL category both comparisons are UNKNOWN, so this line alone is UNKNOWN and would drop the mug.',
      alternatives: '`category <> \'Toys\' and category <> \'Garden\'` spells the same test out.',
      tradeoff: 'NOT IN is shorter with a long list; the spelled-out form shows exactly what NULL does to each comparison.',
      when: 'Excluding a fixed set of values.',
    },
    {
      line: 4,
      what: '…or have no category at all.',
      why: 'A product nobody has shelved yet is not in Toys or Garden, so it belongs in the answer.',
      how: '`category is null` is TRUE for the mug, and OR keeps a row when either side is TRUE.',
      alternatives: '`coalesce(category, \'\') not in (\'Toys\', \'Garden\')` turns NULL into empty text first.',
      tradeoff: 'IS NULL states the rule; COALESCE invents a value that must never be a real category.',
      when: 'Whenever a NOT IN or <> filter must keep rows whose value is missing.',
    },
    {
      line: 5,
      what: 'Sorts by product id and ends the statement.',
      why: 'A fixed order a reader can scan and compare between runs.',
      how: 'Applied to the rows that passed WHERE.',
      alternatives: '`order by category nulls first, name` groups the shelves together.',
      tradeoff: 'By id is neutral; by category reads like the store’s shelves.',
      when: 'Any report a person reads or compares.',
    },
  ],
  alternatives: [
    {
      name: 'Spelled-out comparisons',
      sql: `select id, name, category
from products
where (category <> 'Toys' and category <> 'Garden')
   or category is null
order by id;`,
      verdict: 'equivalent',
      explanation: 'NOT IN over two values is exactly two `<>` tests joined by AND; NULL behaves the same way in both forms.',
      readability: 'Longer, but every comparison is visible.',
      performance: 'PostgreSQL treats the two forms the same.',
      prefer: 'NOT IN for a list; the spelled-out form when teaching what NULL does.',
    },
    {
      name: 'NOT IN without the NULL branch',
      sql: `select id, name, category
from products
where category not in ('Toys', 'Garden')
order by id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Drops the mug: NOT IN is UNKNOWN for a NULL category. The other datasets have no NULL, so they agree.',
      readability: 'Shorter, and quietly loses the unshelved products.',
      performance: 'Same.',
      prefer: 'The reference: unshelved products are not in the excluded categories.',
    },
  ],
  debugging: [
    {
      name: 'A NULL inside the NOT IN list',
      sql: `select id, name, category
from products
where category not in ('Toys', 'Garden', null)
   or category is null
order by id;`,
      errorPattern: null,
      differsOn: ['sample', 'lower-case'],
      what: 'No error, but only the products with no category come back.',
      where: 'The `null` in the NOT IN list.',
      why: '`x not in (…, null)` includes `x <> null`, which is UNKNOWN, so NOT IN can never be TRUE for any row.',
      diagnose: 'If NOT IN returns nothing on data that clearly has other values, look for a NULL in the list — often from a subquery.',
      fix: 'Remove the NULL from the list.',
      prevent: 'Never let NULL into a NOT IN list; with a subquery, filter it out or use NOT EXISTS.',
    },
    {
      name: 'List without brackets',
      sql: `select id, name
from products
where category not in 'Toys', 'Garden';`,
      errorPattern: 'syntax error at or near',
      what: 'PostgreSQL rejects the statement before running it.',
      where: 'Just after NOT IN.',
      why: 'IN and NOT IN take their list inside brackets.',
      diagnose: 'A syntax error points at the first token that did not fit; read the clause just before it.',
      fix: '`not in (\'Toys\', \'Garden\')`.',
      prevent: 'Remember the shape: x IN (a, b, c).',
    },
  ],
  experiments: [
    {
      name: 'IN or NOT IN',
      hypothesis: 'IN keeps exactly the Toys and Garden products that NOT IN removed — but neither keeps the mug by itself.',
      caseId: 'sample',
      before: `select id, name, category
from products
where category not in ('Toys', 'Garden')
order by id;`,
      after: `select id, name, category
from products
where category in ('Toys', 'Garden')
order by id;`,
      why: 'IN returns 1, 2, 5 and 6; NOT IN returns 3 and 7. The mug is in neither, because both tests are UNKNOWN for NULL.',
      conclusion: 'IN and NOT IN do not split a table in two when NULLs are present.',
      changesResult: true,
    },
    {
      name: 'A new unshelved product',
      hypothesis: 'A new product with no category appears in the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into products (id, name, category) values (8, \'Seeds\', null)'],
      why: 'Its category is NULL, so the IS NULL branch keeps it.',
      conclusion: 'The OR branch is what carries unshelved products through the filter.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A neighbourhood store is clearing its Toys and Garden shelves and wants a list of every other product, including ones not shelved yet.',
    statement: 'Return id, name and category of every product whose category is not Toys or Garden, including products with no category, ordered by id.',
    objective: 'Exclude a set of values with NOT IN, and know that NULL makes NOT IN UNKNOWN.',
    assumptions: ['Category text is compared exactly, as stored.', 'A NULL category means “not shelved yet”.'],
    intuition: 'Remove the two categories, then remember the products that have no category to compare.',
    construction: ['Write `category not in (\'Toys\', \'Garden\')`.', 'Run it and check the mug is missing.', 'Add `or category is null`.', 'Sort by id.'],
    processing: 'Logically: FROM products → WHERE keeps rows where NOT IN is TRUE or the category is NULL → SELECT → ORDER BY id.',
    complexity: 'One pass over the table with two comparisons per row, then a sort of the survivors.',
    mistakes: ['Forgetting that NOT IN drops NULL rows.', 'A NULL inside the NOT IN list.', 'Expecting “toys” to equal “Toys”.'],
    hints: ['What does `NULL <> \'Toys\'` evaluate to?', 'How do you keep rows whose category is missing?', 'Is “toys” the same text as “Toys”?'],
    edgeCases: ['NULL category: kept.', 'Different capitals: a different value.', 'Everything excluded: empty result.'],
    practice: 'Count the products in each category, showing unshelved products as their own row.',
  },
};
