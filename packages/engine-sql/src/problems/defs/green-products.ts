import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select product_id
from products
where low_fats = 'Y' and recyclable = 'Y'
order by product_id;`;

export const greenProducts: SqlProblemDef = {
  id: 'green-products',
  title: 'Low-fat and recyclable products',
  catalogueIds: ['lc1757'],
  interpreted: false,
  area: 6,
  concepts: ['WHERE with AND', 'text literals in single quotes', 'flag columns'],
  tables: [
    {
      name: 'products',
      meaning: 'One row per product in a grocery’s catalogue, with two yes/no flags stored as Y or N.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'low_fats', type: 'text', meaning: 'Y if the product is low in fat, N otherwise.' },
        { name: 'recyclable', type: 'text', meaning: 'Y if the packaging is recyclable, N otherwise.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Products 1 and 3 have both flags; product 2 is only low-fat and product 4 only recyclable, so each fails one half of the AND.',
      rows: {
        products: [
          [1, 'Y', 'Y'],
          [2, 'Y', 'N'],
          [3, 'Y', 'Y'],
          [4, 'N', 'Y'],
          [5, 'N', 'N'],
        ],
      },
    },
    {
      id: 'none',
      name: 'Never both',
      why: 'Every product has at most one flag set, so the answer is empty.',
      rows: {
        products: [
          [6, 'Y', 'N'],
          [7, 'N', 'Y'],
        ],
      },
    },
    {
      id: 'all',
      name: 'All green',
      why: 'Every product qualifies; the ids come back sorted.',
      rows: {
        products: [
          [9, 'Y', 'Y'],
          [8, 'Y', 'Y'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: { columns: ['product_id'], rows: [[1], [3]] },
    none: { columns: ['product_id'], rows: [] },
    all: { columns: ['product_id'], rows: [[8], [9]] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the product number of each qualifying product.',
      why: 'The question asks only for ids.',
      how: 'One output row per product that passes WHERE.',
      alternatives: 'Return the flags too while checking your work.',
      tradeoff: 'Extra columns help checking; the answer asks for the id alone.',
      when: 'Producing a list of keys for another step to use.',
    },
    {
      line: 2,
      what: 'Reads the product catalogue.',
      why: 'Both flags live in this one table.',
      how: 'Every product row goes to WHERE.',
      alternatives: 'No join is needed: both flags are columns of this table.',
      tradeoff: 'A single table keeps the query short and the reasoning local.',
      when: 'Any filter whose conditions all live in one table.',
    },
    {
      line: 3,
      what: 'Keeps a product only if BOTH flags are Y.',
      why: 'The product must be low-fat and also recyclable.',
      how: 'AND is true only when both comparisons are true. Text values are written in single quotes; \'Y\' is compared exactly, letter case included.',
      alternatives: '`where (low_fats, recyclable) = (\'Y\', \'Y\')` compares both at once.',
      tradeoff: 'Two comparisons joined by AND are the most familiar form; the row comparison is compact but less common.',
      when: 'Any rule that needs several conditions at once.',
    },
    {
      line: 4,
      what: 'Sorts the ids and ends the statement.',
      why: 'A stable order; the question accepts any order.',
      how: 'Ascending by product_id, smallest first.',
      alternatives: 'Leave the order out when the order truly does not matter.',
      tradeoff: 'Sorting costs a little; it makes the output reproducible.',
      when: 'Any list a person reads or compares.',
    },
  ],
  alternatives: [
    {
      name: 'Row comparison',
      sql: `select product_id
from products
where (low_fats, recyclable) = ('Y', 'Y')
order by product_id;`,
      verdict: 'equivalent',
      explanation: 'Comparing the pair of columns with a pair of values is the same as comparing each and combining with AND.',
      readability: 'Compact, but fewer readers know row comparisons.',
      performance: 'The same.',
      prefer: 'The reference, for clarity.',
    },
  ],
  debugging: [
    {
      name: 'OR instead of AND',
      sql: `select product_id
from products
where low_fats = 'Y' or recyclable = 'Y'
order by product_id;`,
      errorPattern: null,
      differsOn: ['sample', 'none'],
      what: 'No error; products with only one flag are included.',
      where: 'WHERE: `or`.',
      why: 'OR is true when either comparison is true, so product 2 and product 4 pass.',
      diagnose: 'Check a row that has exactly one of the two properties.',
      fix: 'Use AND.',
      prevent: 'Translate “and also” into AND and “either” into OR, and test a row with only one property.',
    },
    {
      name: 'Double quotes around a value',
      sql: `select product_id
from products
where low_fats = "Y" and recyclable = "Y";`,
      errorPattern: 'column "Y" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'WHERE: `"Y"`.',
      why: 'In SQL double quotes name a column or table; text values take single quotes.',
      diagnose: 'A “column does not exist” error naming a value you meant as text.',
      fix: 'Write `\'Y\'`.',
      prevent: 'Single quotes for values, double quotes only for names.',
    },
  ],
  experiments: [
    {
      name: 'AND against OR',
      hypothesis: 'OR returns more products than AND whenever some product has exactly one flag.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select product_id
from products
where low_fats = 'Y' or recyclable = 'Y'
order by product_id;`,
      why: 'Products 2 and 4 each have one flag and pass OR.',
      conclusion: 'AND narrows, OR widens.',
      changesResult: true,
    },
    {
      name: 'Product 2 changes packaging',
      hypothesis: 'Making product 2 recyclable adds it to the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update products set recyclable = 'Y' where product_id = 2"],
      why: 'Product 2 was low-fat already; now both flags are Y.',
      conclusion: 'A filter reflects the data as it is when the query runs.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A grocery wants to label products that are both low-fat and in recyclable packaging.',
    statement: 'Return the id of every product that is both low-fat and recyclable. Any order is accepted.',
    objective: 'Filter rows with two conditions combined by AND, writing text values correctly.',
    assumptions: ['The flags hold exactly Y or N.'],
    intuition: 'A product passes only if it clears both checks.',
    construction: ['Read products.', 'Test low_fats = \'Y\'.', 'Add AND recyclable = \'Y\'.', 'Return the ids.'],
    processing: 'Logically: FROM products → WHERE both flags are Y → SELECT product_id → ORDER BY product_id.',
    complexity: 'One scan of the table, testing two columns per row: O(n).',
    mistakes: ['Using OR.', 'Writing "Y" in double quotes.', 'Comparing with a lower-case y.'],
    hints: ['What must be true for both properties at once?', 'How is a text value written in SQL?'],
    edgeCases: ['A product with only one flag is excluded.', 'No product has both: empty answer.'],
    practice: 'Return the products that have exactly one of the two flags set.',
  },
};
