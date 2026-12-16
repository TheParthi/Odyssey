import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.product_name, s.year, s.price
from sales s
join products p on p.product_id = s.product_id
order by s.sale_id;`;

export const saleProductNames: SqlProblemDef = {
  id: 'sale-product-names',
  title: 'Product names for every sale',
  catalogueIds: ['lc1068', 'tuf51'],
  interpreted: false,
  area: 11,
  concepts: ['INNER JOIN', 'foreign key lookup', 'qualified column names'],
  tables: [
    {
      name: 'products',
      meaning: 'One row per product a phone shop sells.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'product_name', type: 'text', meaning: 'Product name.' },
      ],
    },
    {
      name: 'sales',
      meaning: 'One row per batch of a product sold in a year, at one unit price.',
      columns: [
        { name: 'sale_id', type: 'integer', primaryKey: true, meaning: 'Sale record number.' },
        { name: 'product_id', type: 'integer', references: 'products.product_id', meaning: 'What was sold.' },
        { name: 'year', type: 'integer', meaning: 'Year of the sale.' },
        { name: 'quantity', type: 'integer', meaning: 'Units sold.' },
        { name: 'price', type: 'integer', meaning: 'Price per unit, in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two sales of the same phone in different years and one of another: each sale gets its product’s name. The charger was never sold and does not appear.',
      rows: {
        products: [
          [10, 'Lumen X'],
          [20, 'Volt 5'],
          [30, 'Charger'],
        ],
        sales: [
          [1, 10, 2024, 12, 15000],
          [2, 10, 2025, 8, 14500],
          [3, 20, 2025, 5, 22000],
        ],
      },
    },
    {
      id: 'one-product',
      name: 'Same product, same year, two prices',
      why: 'Two sales of one product in one year at different prices stay two rows: the answer is per sale, not per product.',
      rows: {
        products: [[40, 'Nova']],
        sales: [
          [7, 40, 2026, 3, 9000],
          [8, 40, 2026, 2, 8500],
        ],
      },
    },
    {
      id: 'no-sales',
      name: 'No sales',
      why: 'Products without any sale give no rows: the answer lists sales.',
      rows: { products: [[50, 'Pixel Case']] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_name', 'year', 'price'],
      rows: [
        ['Lumen X', 2024, 15000],
        ['Lumen X', 2025, 14500],
        ['Volt 5', 2025, 22000],
      ],
    },
    'one-product': {
      columns: ['product_name', 'year', 'price'],
      rows: [
        ['Nova', 2026, 9000],
        ['Nova', 2026, 8500],
      ],
    },
    'no-sales': { columns: ['product_name', 'year', 'price'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the product’s name with the year and unit price of each sale.',
      why: 'The sales table stores only a product number; a person reading the report needs the name.',
      how: 'product_name comes from products, year and price from sales; the aliases say which is which.',
      alternatives: 'Also return `s.quantity` or `s.quantity * s.price as revenue` for a fuller report.',
      tradeoff: 'More columns answer more questions but make the result harder to compare with the one asked for.',
      when: 'Replacing an id with a readable label from a lookup table.',
    },
    {
      line: 2,
      what: 'Starts from the sales, one row per sale.',
      why: 'The answer has one row per sale, so sales is the table that sets the row count.',
      how: 'Every sale row goes into the join.',
      alternatives: 'Start from products and join sales; for an inner join the order of the tables does not change the rows.',
      tradeoff: 'Starting from the table the answer is “about” makes the intent clearer.',
      when: 'Choosing the driving table of a lookup join.',
    },
    {
      line: 3,
      what: 'Finds, for each sale, the product with the same product_id.',
      why: 'That product row carries the name the report needs.',
      how: 'Each sale matches exactly one product because product_id is the products key; a product without sales matches nothing and is not shown.',
      alternatives: '`left join products` would keep a sale whose product is missing, with a NULL name; the foreign key makes that impossible here.',
      tradeoff: 'An inner join is right when the foreign key guarantees a match; LEFT JOIN protects against missing lookup rows.',
      when: 'Lookups along a foreign key.',
    },
    {
      line: 4,
      what: 'Lists the sales in record order and ends the statement.',
      why: 'A stable order makes the output easy to check; the question accepts any order.',
      how: 'sale_id is not selected but can still be used to sort.',
      alternatives: 'Order by name then year to group each product’s sales together.',
      tradeoff: 'Record order follows the data entry; name order suits a reader.',
      when: 'Any listing read by a person.',
    },
  ],
  alternatives: [
    {
      name: 'Products first',
      sql: `select p.product_name, s.year, s.price
from products p
join sales s on s.product_id = p.product_id
order by s.sale_id;`,
      verdict: 'equivalent',
      explanation: 'An inner join keeps the same pairs whichever table is named first.',
      readability: 'Equally clear.',
      performance: 'The planner chooses the join order itself.',
      prefer: 'Either.',
    },
    {
      name: 'Every product, sold or not',
      sql: `select p.product_name, s.year, s.price
from products p
left join sales s on s.product_id = p.product_id
order by s.sale_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'no-sales'],
      explanation: 'Keeping every product adds a row with NULL year and price for each product never sold, such as the charger.',
      readability: 'Clear, but answers a different question.',
      performance: 'Similar.',
      prefer: 'The reference: the question is about sales.',
    },
  ],
  debugging: [
    {
      name: 'Unqualified shared column',
      sql: `select product_id, product_name, year, price
from sales s
join products p on p.product_id = s.product_id;`,
      errorPattern: 'column reference "product_id" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: 'The select list: `product_id`.',
      why: 'Both joined tables have a product_id column.',
      diagnose: 'The message names the column that more than one table has.',
      fix: 'Write `s.product_id` (or `p.product_id`; they are equal after the join).',
      prevent: 'Qualify columns in every join.',
    },
    {
      name: 'Joining on the wrong column',
      sql: `select p.product_name, s.year, s.price
from sales s
join products p on p.product_id = s.sale_id
order by s.sale_id;`,
      errorPattern: null,
      differsOn: ['sample', 'one-product'],
      what: 'No error; the rows are wrong or missing.',
      where: 'ON: `s.sale_id`.',
      why: 'A sale number is not a product number; they match only by accident, and here never.',
      diagnose: 'Check the join columns against the foreign key the schema declares.',
      fix: 'Join on `s.product_id`.',
      prevent: 'Join along declared keys, and read both sides of every ON aloud.',
    },
  ],
  experiments: [
    {
      name: 'Without the lookup',
      hypothesis: 'Reading sales alone gives the same rows, with product numbers instead of names.',
      caseId: 'sample',
      before: `select s.product_id, s.year, s.price
from sales s
order by s.sale_id;`,
      after: REFERENCE,
      why: 'The join adds a column of names; it neither adds nor removes sales.',
      conclusion: 'A key lookup changes what each row says, not how many rows there are.',
      changesResult: true,
    },
    {
      name: 'The charger sells',
      hypothesis: 'A first sale of the charger adds exactly one row.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into sales (sale_id, product_id, year, quantity, price) values (4, 30, 2026, 40, 499)'],
      why: 'The new sale finds product 30 and gets its name.',
      conclusion: 'One row per sale, whatever the product.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A phone shop’s sales table stores product numbers; the owner wants a readable list of each sale’s product, year and price.',
    statement: 'For every sale, return the product name, the year and the unit price. Any order of rows is accepted.',
    objective: 'Use an inner join along a foreign key to turn ids into names.',
    assumptions: ['Every sale refers to an existing product.', 'A product can be sold many times.'],
    intuition: 'Each sale carries a product number; look the number up in the product list to get the name.',
    construction: ['Read sales.', 'JOIN products on product_id.', 'Pick name, year and price.', 'Check a product sold twice appears twice.'],
    processing: 'Logically: FROM sales → JOIN products on product_id (one match per sale) → SELECT three columns → ORDER BY sale_id.',
    complexity: 'One lookup per sale: O(n log m) with the primary-key index on products.',
    mistakes: ['Leaving product_id unqualified.', 'Joining on the wrong column.', 'Expecting one row per product instead of per sale.'],
    hints: ['Which table has the names?', 'Which column connects the two tables?', 'How many rows should a product sold twice produce?'],
    edgeCases: ['A product sold several times appears several times.', 'An unsold product does not appear.', 'No sales: empty answer.'],
    practice: 'Return each product’s name and the total quantity sold over all years.',
  },
};
