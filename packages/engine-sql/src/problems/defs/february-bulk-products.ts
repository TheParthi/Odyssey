import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.product_name, sum(o.unit) as unit
from products p
join orders o on o.product_id = p.product_id
where o.order_date >= date '2020-02-01' and o.order_date < date '2020-03-01'
group by p.product_id, p.product_name
having sum(o.unit) >= 100
order by p.product_name;`;

export const februaryBulkProducts: SqlProblemDef = {
  id: 'february-bulk-products',
  title: 'Products ordered at least 100 units in February 2020',
  catalogueIds: ['lc1327'],
  interpreted: false,
  area: 10,
  concepts: ['a calendar month as a half-open range', 'SUM per product after a join', 'HAVING on the total', 'a leap-year February'],
  tables: [
    {
      name: 'products',
      meaning: 'The catalogue of an office-supplies shop.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'product_name', type: 'text', meaning: 'Its name.' },
        { name: 'product_category', type: 'text', meaning: 'Its category.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'One row per order line: which product, when, how many units. The table has no key, so identical rows can repeat.',
      columns: [
        { name: 'product_id', type: 'integer', references: 'products.product_id', meaning: 'The product ordered.' },
        { name: 'order_date', type: 'date', meaning: 'Day of the order.' },
        { name: 'unit', type: 'integer', meaning: 'Units ordered.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Staplers reach 130 units in February; pens reach only 90 in February (their March order does not count); paper clips reach exactly 100, which qualifies.',
      rows: {
        products: [
          [1, 'Stapler', 'Desk'],
          [2, 'Gel pen', 'Writing'],
          [3, 'Paper clips', 'Desk'],
        ],
        orders: [
          [1, '2020-02-03', 60],
          [1, '2020-02-17', 70],
          [2, '2020-02-10', 90],
          [2, '2020-03-01', 50],
          [3, '2020-02-05', 40],
          [3, '2020-02-05', 40],
          [3, '2020-02-29', 20],
        ],
      },
    },
    {
      id: 'month-edges',
      name: 'The month’s edges',
      why: 'Orders on 31 January and 1 March are outside February; 1 and 29 February are inside. Only the notebook reaches 100 inside the month.',
      rows: {
        products: [
          [4, 'Notebook', 'Paper'],
          [5, 'Eraser', 'Writing'],
        ],
        orders: [
          [4, '2020-02-01', 50],
          [4, '2020-02-29', 50],
          [5, '2020-01-31', 80],
          [5, '2020-03-01', 80],
          [5, '2020-02-15', 10],
        ],
      },
    },
    {
      id: 'none-qualify',
      name: 'Nobody reaches 100',
      why: 'Every product sells fewer than 100 units in February, so the answer is empty.',
      rows: {
        products: [[6, 'Ruler', 'Desk']],
        orders: [[6, '2020-02-11', 99]],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_name', 'unit'],
      rows: [['Paper clips', 100], ['Stapler', 130]],
    },
    'month-edges': {
      columns: ['product_name', 'unit'],
      rows: [['Notebook', 100]],
    },
    'none-qualify': {
      columns: ['product_name', 'unit'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying product’s name and its February total, as unit.',
      why: 'The question asks for the name and the total units.',
      how: 'sum(o.unit) adds every February order line of the product, repeats included.',
      alternatives: 'Returning product_id too would tell apart two products with the same name.',
      tradeoff: 'The question asks for names only.',
      when: 'Per-product totals for a period.',
    },
    {
      line: 2,
      what: 'Reads the products, calling the table `p`.',
      why: 'The answer shows the product name, which lives here.',
      how: 'Three products in the sample.',
      alternatives: 'Grouping orders first and joining names afterwards works too.',
      tradeoff: 'Joining first keeps the query in one level.',
      when: 'Reports that need a label from a lookup table.',
    },
    {
      line: 3,
      what: 'Attaches each product’s order lines.',
      why: 'The unit counts live in the orders table, not in products.',
      how: 'An inner join: products with no orders drop out, which is fine because they cannot reach 100.',
      alternatives: 'A LEFT JOIN would keep them with a NULL total, which HAVING would remove anyway.',
      tradeoff: 'The inner join is enough when zero can never qualify.',
      when: 'Joining a fact table to its labels.',
    },
    {
      line: 4,
      what: 'Keeps order lines dated from 1 February to the end of 29 February 2020.',
      why: 'Only February 2020 counts; 2020 is a leap year, so the month has 29 days.',
      how: 'A half-open range: `>=` the 1st and `<` 1 March catches every day, leap day included.',
      alternatives: "to_char(order_date, 'YYYY-MM') = '2020-02' gives the same rows but cannot use an index.",
      tradeoff: 'The range needs no knowledge of how long the month is.',
      when: 'Filtering any calendar month.',
    },
    {
      line: 5,
      what: 'Makes one group per product.',
      why: 'The total is per product; the name is grouped so it can be shown.',
      how: 'product_id keeps two products with the same name apart.',
      alternatives: 'Grouping by the name alone would merge namesakes.',
      tradeoff: 'Group by the key, show the label.',
      when: 'Per-entity totals with a display name.',
    },
    {
      line: 6,
      what: 'Keeps only products whose February total is at least 100.',
      why: 'The threshold applies to the total, which exists only after grouping.',
      how: 'Paper clips: 40 + 40 + 20 = 100, which passes `>= 100`.',
      alternatives: 'Wrapping the grouped query and filtering outside does the same.',
      tradeoff: 'HAVING is the direct place for a condition on a group.',
      when: 'Any threshold that applies to a group total.',
    },
    {
      line: 7,
      what: 'Lists the products by name and ends the statement.',
      why: 'Any order is accepted; alphabetical makes the result easy to check.',
      how: 'Sorts the surviving groups by name.',
      alternatives: 'Ordering by the total shows the biggest sellers first.',
      tradeoff: 'Alphabetical suits a short list.',
      when: 'Presenting a short list of names.',
    },
  ],
  alternatives: [
    {
      name: 'Formatting the month as text',
      sql: `select p.product_name, sum(o.unit) as unit
from products p
join orders o on o.product_id = p.product_id
where to_char(o.order_date, 'YYYY-MM') = '2020-02'
group by p.product_id, p.product_name
having sum(o.unit) >= 100
order by p.product_name;`,
      verdict: 'equivalent',
      explanation: 'Every February date formats to 2020-02, so the same rows are kept.',
      readability: 'Reads like the question.',
      performance: 'Formats every date; an index on order_date cannot help.',
      prefer: 'The range on large tables.',
    },
    {
      name: 'BETWEEN 1 and 28 February',
      sql: `select p.product_name, sum(o.unit) as unit
from products p
join orders o on o.product_id = p.product_id
where o.order_date between date '2020-02-01' and date '2020-02-28'
group by p.product_id, p.product_name
having sum(o.unit) >= 100
order by p.product_name;`,
      verdict: 'differs',
      differsOn: ['sample', 'month-edges'],
      explanation: 'Forgets the leap day: orders on 29 February 2020 are lost, so paper clips and the notebook fall short.',
      readability: 'Looks reasonable.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Threshold in WHERE',
      sql: `select p.product_name, sum(o.unit) as unit
from products p
join orders o on o.product_id = p.product_id
where o.order_date >= date '2020-02-01' and o.order_date < date '2020-03-01' and o.unit >= 100
group by p.product_id, p.product_name;`,
      errorPattern: null,
      differsOn: ['sample', 'month-edges'],
      what: 'No error; it keeps only single order lines of 100 or more, so totals built from smaller lines vanish.',
      where: '`o.unit >= 100` in WHERE.',
      why: 'WHERE tests each order line before summing; the threshold is about the total.',
      diagnose: 'A product whose lines add up to 100 or more is missing.',
      fix: 'Move the condition to `having sum(o.unit) >= 100`.',
      prevent: 'Conditions on totals go in HAVING.',
    },
    {
      name: 'MySQL’s MONTH() and YEAR()',
      sql: `select p.product_name, sum(o.unit) as unit
from products p
join orders o on o.product_id = p.product_id
where year(o.order_date) = 2020 and month(o.order_date) = 2
group by p.product_id, p.product_name;`,
      errorPattern: 'function year\\(date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`year(…)` and `month(…)`.',
      why: 'These are MySQL functions; PostgreSQL uses EXTRACT.',
      diagnose: 'A “function does not exist” error naming a date function.',
      fix: 'Use a date range, or `extract(year from …) = 2020 and extract(month from …) = 2`.',
      prevent: 'Prefer date ranges; they work in every database.',
    },
  ],
  experiments: [
    {
      name: 'A big pen order on 29 February',
      hypothesis: 'A leap-day order of 10 pens lifts pens to exactly 100 and into the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (product_id, order_date, unit) values (2, '2020-02-29', 10)"],
      why: 'Pens go from 90 to 100 February units, which meets the threshold.',
      conclusion: 'The leap day is inside the half-open range.',
      changesResult: true,
    },
    {
      name: 'See every product’s February total',
      hypothesis: 'Removing HAVING shows the totals behind the threshold.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select p.product_name, sum(o.unit) as unit
from products p
join orders o on o.product_id = p.product_id
where o.order_date >= date '2020-02-01' and o.order_date < date '2020-03-01'
group by p.product_id, p.product_name
order by p.product_name;`,
      why: 'Gel pen shows 90, paper clips 100, stapler 130.',
      conclusion: 'Check the totals before trusting the threshold.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'An office-supplies shop wants to know which products sold in bulk in February 2020: at least 100 units across all order lines that month.',
    statement: 'Return product_name and unit (total units ordered in February 2020) for every product whose February 2020 total is at least 100. Any order is accepted.',
    objective: 'Filter a calendar month with a half-open range, sum per product, and apply a threshold with HAVING.',
    assumptions: ['Repeated order lines are separate orders and all count.', 'Dates have no time part.'],
    intuition: 'Keep February’s order lines, add up units per product, keep the products that reach 100.',
    construction: ['Join products to orders.', 'Keep February 2020 dates.', 'Group by product and sum units.', 'HAVING total >= 100.'],
    processing: 'FROM products → JOIN orders → WHERE February → GROUP BY product → HAVING sum ≥ 100 → SELECT → ORDER BY.',
    complexity: 'One join and one grouping pass: about O(p + o).',
    mistakes: ['Forgetting 29 February 2020.', 'The threshold in WHERE.', 'MySQL’s MONTH()/YEAR() in PostgreSQL.'],
    hints: ['How many days did February 2020 have?', 'Is 100 enough?', 'Is the threshold about one order or the total?'],
    edgeCases: ['Exactly 100 qualifies.', 'Orders on 31 January and 1 March do not count.', 'Nobody reaches 100: empty.'],
    postgresNotes: ['MySQL’s YEAR() and MONTH() become EXTRACT(YEAR FROM …) and EXTRACT(MONTH FROM …) in PostgreSQL; a date range works in both.'],
    practice: 'Return each category’s February 2020 total units instead, keeping categories with at least 150.',
  },
};
