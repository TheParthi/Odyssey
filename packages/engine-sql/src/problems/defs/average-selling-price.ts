import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.product_id,
       coalesce(round(sum(p.price * u.units)::numeric / sum(u.units), 2), 0) as average_price
from prices p
left join units_sold u on u.product_id = p.product_id and u.purchase_date between p.start_date and p.end_date
group by p.product_id
order by p.product_id;`;

export const averageSellingPrice: SqlProblemDef = {
  id: 'average-selling-price',
  title: 'Average selling price of each product',
  catalogueIds: ['tuf26', 'lc1251'],
  interpreted: true,
  area: 9,
  concepts: ['weighted average', 'join on a date range (BETWEEN)', 'LEFT JOIN keeps unsold products', 'COALESCE a NULL average to 0'],
  tables: [
    {
      name: 'prices',
      meaning: 'One row per price period of a product: from start_date to end_date (both included) it sold at price. A product’s periods do not overlap.',
      columns: [
        { name: 'product_id', type: 'integer', meaning: 'The product.' },
        { name: 'start_date', type: 'date', meaning: 'First day of the period.' },
        { name: 'end_date', type: 'date', meaning: 'Last day of the period.' },
        { name: 'price', type: 'integer', meaning: 'Price per unit during the period.' },
      ],
    },
    {
      name: 'units_sold',
      meaning: 'One row per purchase: a number of units of a product bought on a date.',
      columns: [
        { name: 'product_id', type: 'integer', meaning: 'The product bought.' },
        { name: 'purchase_date', type: 'date', meaning: 'The day of purchase.' },
        { name: 'units', type: 'integer', meaning: 'How many units.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Product 1 sold at two prices; its average must weight each price by the units sold: (100×5 + 15×20) / 115 = 6.96.',
      rows: {
        prices: [
          [1, '2026-02-17', '2026-02-28', 5],
          [1, '2026-03-01', '2026-03-22', 20],
          [2, '2026-02-01', '2026-02-20', 15],
          [2, '2026-02-21', '2026-03-31', 30],
        ],
        units_sold: [
          [1, '2026-02-25', 100],
          [1, '2026-03-01', 15],
          [2, '2026-02-10', 200],
          [2, '2026-03-22', 30],
        ],
      },
    },
    {
      id: 'unsold',
      name: 'A product nobody bought',
      why: 'Product 3 has a price but no sales: its average must be 0, not NULL and not missing.',
      rows: {
        prices: [
          [3, '2026-01-01', '2026-01-31', 40],
          [4, '2026-01-01', '2026-01-31', 10],
        ],
        units_sold: [
          [4, '2026-01-31', 3],
          [4, '2026-02-01', 9],
        ],
      },
    },
    {
      id: 'no-products',
      name: 'No price list',
      why: 'With no prices there is no product to report, even though a sale row exists: an empty result.',
      rows: { prices: [], units_sold: [[9, '2026-01-01', 1]] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_id', 'average_price'],
      rows: [[1, '6.96'], [2, '16.96']],
    },
    unsold: {
      columns: ['product_id', 'average_price'],
      rows: [[3, '0'], [4, '10.00']],
    },
    'no-products': {
      columns: ['product_id', 'average_price'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the product id of each result row.',
      why: 'The answer has one row per product.',
      how: 'product_id is the grouping column, so it has one value per group.',
      alternatives: 'Join a products table to show names as well.',
      tradeoff: 'The id is enough for this question.',
      when: 'Any report with one row per product.',
    },
    {
      line: 2,
      what: 'Computes the average price weighted by units, rounded to two places, and 0 when nothing sold.',
      why: 'An average selling price must count each unit, so a big sale at one price weighs more than a small sale at another.',
      how: 'sum(price × units) is the revenue; dividing by sum(units) gives revenue per unit. `::numeric` makes the division exact. With no sale, both sums are NULL, the division is NULL, and COALESCE turns it into 0.',
      alternatives: '`avg(p.price)` would average the price periods, ignoring how much sold in each.',
      tradeoff: 'The weighted form answers “what did a unit sell for on average”; a plain AVG answers a different question.',
      when: 'Averages where each row stands for a different quantity.',
    },
    {
      line: 3,
      what: 'Starts from the price periods.',
      why: 'Every product with a price must appear, sold or not.',
      how: 'Product 3 in the “unsold” case exists only here, so starting from prices is what keeps it.',
      alternatives: 'Starting from units_sold would lose unsold products.',
      tradeoff: 'Start from the table that lists everything the answer must include.',
      when: 'Reports that must include zeros.',
    },
    {
      line: 4,
      what: 'Attaches each sale to the price period it happened in, keeping periods with no sale.',
      why: 'A sale’s price is the one in force on its date.',
      how: 'BETWEEN includes both ends: a sale on 2026-03-01 matches the period starting that day. LEFT JOIN keeps a period with no matching sale, with NULL units. A sale outside every period (product 4 on 2026-02-01) matches nothing and is ignored.',
      alternatives: '`u.purchase_date >= p.start_date and u.purchase_date <= p.end_date` is the same condition written out.',
      tradeoff: 'BETWEEN is shorter; the written-out form makes the inclusive ends explicit.',
      when: 'Matching events to the period they fall in.',
    },
    {
      line: 5,
      what: 'Makes one group per product.',
      why: 'The average is per product, across all its price periods.',
      how: 'Product 1’s two periods, each joined with its sale, form one group of two rows.',
      alternatives: 'Group by product and period for the average within each period.',
      tradeoff: 'Group at the level the question reports.',
      when: 'Per-entity totals across several related rows.',
    },
    {
      line: 6,
      what: 'Sorts by product, for readability only, and ends the statement.',
      why: 'A predictable order makes the result easy to check by eye. The checker does not compare row order on this problem: the same rows in any order pass.',
      how: 'Applied to the per-product rows.',
      alternatives: 'Sort by average_price to rank products.',
      tradeoff: 'Lookup order versus ranking.',
      when: 'Every result a person reads.',
    },
  ],
  alternatives: [
    {
      name: 'Plain average of prices',
      sql: `select p.product_id, round(avg(p.price), 2) as average_price
from prices p
group by p.product_id
order by p.product_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'unsold'],
      explanation: 'Averages the listed prices, as if each period sold the same amount, and gives unsold product 3 its list price instead of 0.',
      readability: 'Simple, and not what “average selling price” means.',
      performance: 'Cheaper: no join.',
      prefer: 'The reference.',
    },
    {
      name: 'Range written out, CASE instead of COALESCE',
      sql: `select p.product_id,
       case when sum(u.units) is null then 0
            else round(sum(p.price * u.units)::numeric / sum(u.units), 2) end as average_price
from prices p
left join units_sold u on u.product_id = p.product_id and u.purchase_date >= p.start_date and u.purchase_date <= p.end_date
group by p.product_id
order by p.product_id;`,
      verdict: 'equivalent',
      explanation: 'The same inclusive range and the same zero for unsold products, written with explicit comparisons and a CASE.',
      readability: 'More explicit, longer.',
      performance: 'Same.',
      prefer: 'Either; the reference is shorter.',
    },
  ],
  debugging: [
    {
      name: 'Integer division',
      sql: `select p.product_id,
       coalesce(round(sum(p.price * u.units) / sum(u.units), 2), 0) as average_price
from prices p
left join units_sold u on u.product_id = p.product_id and u.purchase_date between p.start_date and p.end_date
group by p.product_id
order by p.product_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; product 1 shows 6.00 instead of 6.96.',
      where: 'The division, without `::numeric`.',
      why: 'Both sums are integers, so `/` drops the fraction before ROUND sees it.',
      diagnose: 'An average that is always a whole number is a sign of integer division.',
      fix: 'Cast one side: `sum(…)::numeric / sum(u.units)`.',
      prevent: 'Cast before dividing integers whenever a fraction is expected.',
    },
    {
      name: 'Date range joined with AND outside ON, after an inner join',
      sql: `select p.product_id,
       coalesce(round(sum(p.price * u.units)::numeric / sum(u.units), 2), 0) as average_price
from prices p
join units_sold u on u.product_id = p.product_id
where u.purchase_date between p.start_date and p.end_date
group by p.product_id
order by p.product_id;`,
      errorPattern: null,
      differsOn: ['unsold'],
      what: 'No error; the unsold product disappears instead of showing 0.',
      where: 'The inner `join` and the date test in WHERE.',
      why: 'An inner join drops products with no sales, so COALESCE never gets a NULL to replace.',
      diagnose: 'Count the products in the result against the price list.',
      fix: 'LEFT JOIN, with the date range in ON.',
      prevent: 'When zeros must appear, keep the outer join and put the right table’s conditions in ON.',
    },
  ],
  experiments: [
    {
      name: 'The joined rows',
      hypothesis: 'Each sale lands on exactly one price period; periods without a sale appear once with NULLs.',
      caseId: 'unsold',
      before: REFERENCE,
      after: `select p.product_id, p.start_date, p.end_date, p.price, u.purchase_date, u.units
from prices p
left join units_sold u on u.product_id = p.product_id and u.purchase_date between p.start_date and p.end_date
order by p.product_id, u.purchase_date;`,
      why: 'Product 3 appears with NULL units; product 4 has its 31 January sale, and the 1 February sale matched no period.',
      conclusion: 'BETWEEN includes the end date, and a sale outside every period is dropped.',
      changesResult: true,
    },
    {
      name: 'A big sale at the low price',
      hypothesis: 'Another 400 units of product 1 at the 5-unit price pull its average down sharply.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into units_sold (product_id, purchase_date, units) values (1, '2026-02-20', 400)"],
      why: 'Product 1 is now (500×5 + 15×20) / 515 = 5.44.',
      conclusion: 'Units, not periods, carry the weight.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A shop changes its prices over time and wants each product’s true average selling price per unit sold.',
    statement: 'For every product in the price list, return the product id and its average selling price — total revenue divided by total units sold, rounded to two places — or 0 if it never sold. The rows may come in any order.',
    objective: 'Join events to the period they fall in, compute a weighted average, and keep zero rows with a LEFT JOIN and COALESCE.',
    assumptions: ['A product’s price periods do not overlap.', 'Both ends of a period are included.'],
    intuition: 'Find the price that applied to each sale, add up the money and the units per product, and divide.',
    construction: ['LEFT JOIN units_sold on product and date BETWEEN the period.', 'Group by product.', 'sum(price × units)::numeric / sum(units).', 'Round and COALESCE to 0; optionally sort by product for readability (any order is accepted).'],
    processing: 'Logically: FROM prices → LEFT JOIN units_sold (one row per matching sale, or one NULL row) → GROUP BY product_id → SELECT the weighted average → ORDER BY (for display only).',
    complexity: 'Each period is matched against the product’s sales; with an index on (product_id, purchase_date), about O(n log n).',
    mistakes: ['Averaging prices instead of weighting by units.', 'Integer division.', 'An inner join that drops unsold products.'],
    hints: ['Which price applied to the sale on 2026-03-01?', 'What is the revenue of product 1?', 'What should an unsold product show?'],
    edgeCases: ['A sale on the first or last day of a period.', 'A product with no sales: 0.', 'A sale outside every period is ignored.'],
    practice: 'Return each product’s total revenue and the price period in which it earned the most.',
  },
};
