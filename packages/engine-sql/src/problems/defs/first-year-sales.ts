import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.product_id, s.year as first_year, s.quantity, s.price
from sales s
where s.year = (select min(x.year) from sales x where x.product_id = s.product_id)
order by s.product_id, s.sale_id;`;

export const firstYearSales: SqlProblemDef = {
  id: 'first-year-sales',
  title: 'Every sale in each product’s first year',
  catalogueIds: ['lc1070'],
  interpreted: false,
  area: 14,
  concepts: ['correlated MIN per group', 'keep all rows that match a group value', 'why GROUP BY cannot return the other columns', 'RANK as the window version'],
  tables: [
    {
      name: 'sales',
      meaning: 'Sales of a handloom co-operative: each row is one sale of a product in a year. A product can be sold several times in the same year.',
      columns: [
        { name: 'sale_id', type: 'integer', primaryKey: true, meaning: 'Sale number.' },
        { name: 'product_id', type: 'integer', meaning: 'The product sold.' },
        { name: 'year', type: 'integer', primaryKey: true, meaning: 'Year of the sale; (sale_id, year) identifies a row.' },
        { name: 'quantity', type: 'integer', meaning: 'Pieces sold.' },
        { name: 'price', type: 'integer', meaning: 'Price per piece, in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Product 100 was first sold in 2021, twice that year; product 200 first in 2023. All three first-year sales are listed, later years are not.',
      rows: {
        sales: [
          [1, 100, 2021, 12, 450],
          [2, 100, 2022, 20, 480],
          [3, 200, 2023, 5, 1200],
          [4, 100, 2021, 8, 450],
          [5, 200, 2024, 9, 1150],
        ],
      },
    },
    {
      id: 'one-year-only',
      name: 'Products sold in one year only',
      why: 'Each product has sales in a single year, so every row is a first-year sale and all of them come back.',
      rows: {
        sales: [
          [1, 300, 2022, 3, 800],
          [2, 300, 2022, 4, 820],
          [3, 400, 2020, 1, 2500],
        ],
      },
    },
    {
      id: 'no-sales',
      name: 'No sales',
      why: 'With no sales there is no first year for any product, so the answer is empty.',
      rows: { sales: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_id', 'first_year', 'quantity', 'price'],
      rows: [[100, 2021, 12, 450], [100, 2021, 8, 450], [200, 2023, 5, 1200]],
    },
    'one-year-only': {
      columns: ['product_id', 'first_year', 'quantity', 'price'],
      rows: [[300, 2022, 3, 800], [300, 2022, 4, 820], [400, 2020, 1, 2500]],
    },
    'no-sales': {
      columns: ['product_id', 'first_year', 'quantity', 'price'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the product, its first year (renamed first_year), and the quantity and price of the sale.',
      why: 'The question asks for these four values for every sale in the first year.',
      how: 'Because only first-year rows survive, s.year is the first year on every row.',
      alternatives: 'Selecting the subquery’s MIN again would give the same number.',
      tradeoff: 'Renaming s.year keeps the select list simple.',
      when: 'Returning whole rows that match a per-group value.',
    },
    {
      line: 2,
      what: 'Reads every sale, calling the table `s`.',
      why: 'Each sale is tested: was it made in its product’s first year?',
      how: 'Five sales in the sample, for two products.',
      alternatives: 'Joining to a derived table of first years does the same test with a join.',
      tradeoff: 'The correlated form keeps the rule in one line.',
      when: 'Filtering rows by a property of their group.',
    },
    {
      line: 3,
      what: 'Keeps a sale only if its year equals the earliest year of the same product.',
      why: 'That is the definition of a first-year sale; several sales can share it.',
      how: 'For sale 4 (product 100, 2021) the subquery returns 2021, so it is kept; sale 2 (2022) is not.',
      alternatives: '`rank() over (partition by product_id order by year) = 1` in an outer query.',
      tradeoff: 'Correlated subquery: simple and traceable. Window: one pass, better on large tables.',
      when: '“Earliest / latest per group, keep all ties” questions.',
    },
    {
      line: 4,
      what: 'Orders by product and sale number and ends the statement.',
      why: 'Any order is accepted; this one is easy to read.',
      how: 'Sorts the surviving sales.',
      alternatives: 'Leave it out; the order is not part of the answer.',
      tradeoff: 'A small sort for a readable answer.',
      when: 'Presenting per-product rows.',
    },
  ],
  alternatives: [
    {
      name: 'Join to the first years',
      sql: `select s.product_id, s.year as first_year, s.quantity, s.price
from sales s
join (select product_id, min(year) as first_year from sales group by product_id) f
  on f.product_id = s.product_id and f.first_year = s.year
order by s.product_id, s.sale_id;`,
      verdict: 'equivalent',
      explanation: 'Computes each product’s first year once, then joins back to keep the sales in that year.',
      readability: 'Two clear steps.',
      performance: 'One grouping pass and one join; good on large tables.',
      prefer: 'This or the window version on large tables.',
    },
    {
      name: 'One row per product with DISTINCT ON',
      sql: `select distinct on (product_id) product_id, year as first_year, quantity, price
from sales
order by product_id, year, sale_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'one-year-only'],
      explanation: 'Keeps only the first row of each product, so a second sale in the first year is lost.',
      readability: 'Short, PostgreSQL-only.',
      performance: 'One sort.',
      prefer: 'The reference: the question wants every first-year sale.',
    },
  ],
  debugging: [
    {
      name: 'GROUP BY with the other columns left loose',
      sql: `select product_id, min(year) as first_year, quantity, price
from sales
group by product_id;`,
      errorPattern: 'column "sales.quantity" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`quantity, price` in the select list.',
      why: 'A group has many quantities; PostgreSQL will not pick one for you. (MySQL with loose settings would, silently and wrongly.)',
      diagnose: 'The error names a column that is neither grouped nor aggregated.',
      fix: 'Find the first year per product, then go back to the rows of that year.',
      prevent: 'If you need whole rows, filter rows; do not group them away.',
    },
    {
      name: 'Comparing with the overall first year',
      sql: `select s.product_id, s.year as first_year, s.quantity, s.price
from sales s
where s.year = (select min(x.year) from sales x)
order by s.product_id, s.sale_id;`,
      errorPattern: null,
      differsOn: ['sample', 'one-year-only'],
      what: 'No error; products that started later than the earliest product disappear.',
      where: 'The subquery has no `x.product_id = s.product_id`.',
      why: 'Without the correlation it finds the first year of all sales, not of this product.',
      diagnose: 'A product with no rows in the answer but sales in the table.',
      fix: 'Add `where x.product_id = s.product_id` to the subquery.',
      prevent: 'Per-group subqueries need the group condition.',
    },
  ],
  experiments: [
    {
      name: 'An older sale turns up',
      hypothesis: 'A 2020 sale of product 100 replaces its two 2021 sales in the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into sales (sale_id, product_id, year, quantity, price) values (6, 100, 2020, 2, 430)'],
      why: 'The first year of product 100 becomes 2020, so only sale 6 qualifies for it.',
      conclusion: 'The answer follows the group’s minimum, wherever it moves.',
      changesResult: true,
    },
    {
      name: 'Show the first year next to every sale',
      hypothesis: 'Printing the subquery’s value for every sale shows which rows pass.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select s.sale_id, s.product_id, s.year,
       (select min(x.year) from sales x where x.product_id = s.product_id) as product_first_year
from sales s
order by s.sale_id;`,
      why: 'Rows where year equals product_first_year are exactly the answer’s rows.',
      conclusion: 'A correlated subquery is easiest to check by selecting it.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A handloom co-operative wants to see how each product did in the year it was launched — every sale of that year, not a summary.',
    statement: 'For each product, find the earliest year it was sold and return product_id, first_year, quantity and price for every sale of that product in that year. Any order is accepted.',
    objective: 'Return whole rows that match a per-group minimum, keeping ties, with a correlated subquery.',
    assumptions: ['A product can have several sales in one year.', 'Years are whole numbers.'],
    intuition: 'Find each product’s first year, then keep the sales made in it.',
    construction: ['For each sale, compute its product’s earliest year.', 'Keep sales whose year equals it.', 'Show the four columns.'],
    processing: 'FROM sales s → WHERE runs the MIN subquery for this product and compares → SELECT the four columns → ORDER BY.',
    complexity: 'One subquery per row: O(n²) worst case; the join or window version is O(n log n).',
    mistakes: ['GROUP BY with ungrouped columns.', 'DISTINCT ON, which keeps only one sale per product.', 'Forgetting the product condition in the subquery.'],
    hints: ['What is product 100’s first year?', 'How many sales did it have that year?', 'Why can’t GROUP BY return each sale?'],
    edgeCases: ['Several sales in the first year: all listed.', 'A product sold in one year only: all its sales listed.', 'No sales: empty.'],
    postgresNotes: [
      'PostgreSQL rejects selecting columns that are neither grouped nor aggregated; MySQL can allow it and return arbitrary values.',
      'year is a non-reserved word in PostgreSQL, so it can be a column name without quotes.',
    ],
    practice: 'Return each product’s last year instead, with the total quantity sold in that year.',
  },
};
