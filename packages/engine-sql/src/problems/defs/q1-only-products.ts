import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.product_id, p.product_name
from product p
join sales s on s.product_id = p.product_id
group by p.product_id, p.product_name
having min(s.sale_date) >= date '2026-01-01'
   and max(s.sale_date) <= date '2026-03-31'
order by p.product_id;`;

export const q1OnlyProducts: SqlProblemDef = {
  id: 'q1-only-products',
  title: 'Products sold only in the first quarter',
  catalogueIds: ['lc1084'],
  interpreted: true,
  area: 10,
  concepts: ['“only” as MIN and MAX inside a range', 'HAVING on dates', 'date literals', 'why WHERE cannot say “only”'],
  tables: [
    {
      name: 'product',
      meaning: 'One row per product a shop sells.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'The product.' },
        { name: 'product_name', type: 'text', meaning: 'Its name.' },
        { name: 'unit_price', type: 'integer', meaning: 'Its price.' },
      ],
    },
    {
      name: 'sales',
      meaning: 'One row per sale of a product on a date.',
      columns: [
        { name: 'sale_id', type: 'integer', primaryKey: true, meaning: 'The sale.' },
        { name: 'product_id', type: 'integer', references: 'product.product_id', meaning: 'What was sold.' },
        { name: 'sale_date', type: 'date', meaning: 'When.' },
        { name: 'quantity', type: 'integer', meaning: 'How many.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'The S8 sold only in Q1 2026; the G4 sold in Q1 and again in June, so it is out; the iPhone never sold and is out too.',
      rows: {
        product: [
          [1, 'S8', 1000],
          [2, 'G4', 800],
          [3, 'iPhone', 1400],
        ],
        sales: [
          [1, 1, '2026-01-21', 2],
          [2, 2, '2026-02-17', 1],
          [3, 2, '2026-06-02', 1],
          [4, 1, '2026-03-31', 3],
        ],
      },
    },
    {
      id: 'boundaries',
      name: 'On the quarter’s edges',
      why: 'Sales on 1 January and 31 March are inside Q1; a sale on 1 April or 31 December 2025 is outside.',
      rows: {
        product: [
          [1, 'Pen', 2],
          [2, 'Ink', 5],
          [3, 'Pad', 3],
        ],
        sales: [
          [1, 1, '2026-01-01', 1],
          [2, 1, '2026-03-31', 1],
          [3, 2, '2026-04-01', 1],
          [4, 3, '2025-12-31', 1],
          [5, 3, '2026-02-01', 1],
        ],
      },
    },
    {
      id: 'none-in-q1',
      name: 'Nothing sold in Q1',
      why: 'Every sale falls after March, so no product sold only in Q1: an empty result.',
      rows: {
        product: [[1, 'Pen', 2]],
        sales: [[1, 1, '2026-05-05', 1]],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['product_id', 'product_name'],
      rows: [[1, 'S8']],
    },
    boundaries: {
      columns: ['product_id', 'product_name'],
      rows: [[1, 'Pen']],
    },
    'none-in-q1': {
      columns: ['product_id', 'product_name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the id and name of each qualifying product.',
      why: 'The question asks which products.',
      how: 'Both are grouping columns.',
      alternatives: 'Return the first and last sale date too, to show why each qualified.',
      tradeoff: 'Extra columns help checking; the question asks for these two.',
      when: 'Listing entities that pass a rule over their rows.',
    },
    {
      line: 2,
      what: 'Starts from the products, the answer’s rows.',
      why: 'The answer is a list of products.',
      how: 'Three products in the sample.',
      alternatives: 'Start from sales and join product: the same rows.',
      tradeoff: 'Start from the table the answer lists.',
      when: 'Rules decided at the level of the product.',
    },
    {
      line: 3,
      what: 'Attaches every sale of each product.',
      why: '“Sold only in Q1” is decided by all of a product’s sales.',
      how: 'An inner join: a product that never sold (the iPhone) has no rows and cannot qualify — it was not “sold only in Q1”.',
      alternatives: 'A LEFT JOIN would keep it with NULL dates, and MIN/MAX of nothing are NULL, so HAVING would drop it anyway.',
      tradeoff: 'The inner join makes “must have sold” explicit.',
      when: 'Rules about the rows an entity has.',
    },
    {
      line: 4,
      what: 'Makes one group per product.',
      why: 'The first and last sale date are per product.',
      how: 'The G4’s two sales form one group.',
      alternatives: 'Group by product_id only; PostgreSQL accepts it because it is the key.',
      tradeoff: 'Listing the name too is portable.',
      when: 'Summaries with one row per entity.',
    },
    {
      line: 5,
      what: 'Requires the product’s first sale to be on or after 1 January.',
      why: 'If even the earliest sale is in the quarter, no sale is before it.',
      how: '`date \'2026-01-01\'` is a date literal. MIN finds each product’s earliest sale; the S8’s is 21 January.',
      alternatives: '`bool_and(s.sale_date between …)` tests every sale directly.',
      tradeoff: 'MIN and MAX turn “all rows in range” into two comparisons anyone can check.',
      when: 'Testing that all of a group’s values lie in a range.',
    },
    {
      line: 6,
      what: 'And requires the last sale to be on or before 31 March.',
      why: 'If even the latest sale is in the quarter, no sale is after it.',
      how: 'The G4’s latest sale is 2 June, so it fails. Both ends are included: 31 March qualifies.',
      alternatives: '`< date \'2026-04-01\'` is the same for a date column and is safer for timestamps.',
      tradeoff: '<= the last day reads naturally for dates; < the next day works for every time type.',
      when: 'The upper end of a date range.',
    },
    {
      line: 7,
      what: 'Sorts by product id and ends the statement.',
      why: 'A predictable order makes the result easy to check.',
      how: 'Applied to the qualifying products.',
      alternatives: 'Sort by product_name for an alphabetical list.',
      tradeoff: 'Id order is stable even when names repeat.',
      when: 'Every list a person reads.',
    },
  ],
  alternatives: [
    {
      name: 'WHERE instead of HAVING',
      sql: `select distinct p.product_id, p.product_name
from product p
join sales s on s.product_id = p.product_id
where s.sale_date between date '2026-01-01' and date '2026-03-31'
order by p.product_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'boundaries'],
      explanation: 'Finds products with SOME sale in Q1, not ONLY in Q1: the G4 sold in February, so it is kept although it also sold in June.',
      readability: 'Simpler, and answers “sold in Q1”.',
      performance: 'Cheaper.',
      prefer: 'The reference for “only”.',
    },
    {
      name: 'Every sale tested with bool_and',
      sql: `select p.product_id, p.product_name
from product p
join sales s on s.product_id = p.product_id
group by p.product_id, p.product_name
having bool_and(s.sale_date between date '2026-01-01' and date '2026-03-31')
order by p.product_id;`,
      verdict: 'equivalent',
      explanation: 'bool_and is TRUE when the condition is TRUE for every row of the group.',
      readability: 'Says “all sales in Q1” directly.',
      performance: 'Same.',
      prefer: 'Either; MIN/MAX works in every database.',
    },
  ],
  debugging: [
    {
      name: 'A date that does not exist',
      sql: `select p.product_id
from product p
join sales s on s.product_id = p.product_id
group by p.product_id
having max(s.sale_date) <= date '2026-03-32';`,
      errorPattern: 'date/time field value out of range',
      what: 'PostgreSQL refuses the statement.',
      where: '`date \'2026-03-32\'`.',
      why: 'March has 31 days; PostgreSQL checks date literals.',
      diagnose: 'The message quotes the bad value.',
      fix: '`date \'2026-03-31\'`.',
      prevent: 'Use the next day with < if unsure of the month’s length.',
    },
    {
      name: 'MIN and MAX swapped',
      sql: `select p.product_id, p.product_name
from product p
join sales s on s.product_id = p.product_id
group by p.product_id, p.product_name
having max(s.sale_date) >= date '2026-01-01'
   and min(s.sale_date) <= date '2026-03-31'
order by p.product_id;`,
      errorPattern: null,
      differsOn: ['sample', 'boundaries'],
      what: 'No error; products with sales outside Q1 are kept.',
      where: 'HAVING — MIN and MAX in each other’s place.',
      why: 'This says “some sale is after 1 January and some sale is before 31 March”, which nearly everything satisfies.',
      diagnose: 'The G4, with a June sale, appears.',
      fix: 'The earliest sale must be on or after the start; the latest on or before the end.',
      prevent: 'All in range ⇔ MIN ≥ start AND MAX ≤ end.',
    },
  ],
  experiments: [
    {
      name: 'First and last sale per product',
      hypothesis: 'Showing MIN and MAX explains each product’s result.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select p.product_name, min(s.sale_date) as first_sale, max(s.sale_date) as last_sale
from product p
join sales s on s.product_id = p.product_id
group by p.product_id, p.product_name
order by p.product_id;`,
      why: 'S8: 21 Jan – 31 Mar (inside). G4: 17 Feb – 2 Jun (ends outside).',
      conclusion: 'HAVING tests exactly these two dates.',
      changesResult: true,
    },
    {
      name: 'An April sale of the S8',
      hypothesis: 'One sale on 1 April removes the S8.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into sales (sale_id, product_id, sale_date, quantity) values (5, 1, '2026-04-01', 1)"],
      why: 'The S8’s last sale moves outside the quarter.',
      conclusion: 'A single row outside the range breaks “only”.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A shop wants to find products that sold only during the first quarter of 2026 — perhaps a seasonal line.',
    statement: 'Return the id and name of every product that was sold at least once, and only between 2026-01-01 and 2026-03-31 inclusive, sorted by product id.',
    objective: 'Express “only within a range” as conditions on MIN and MAX in HAVING.',
    assumptions: ['sale_date is never NULL.', 'Both ends of the quarter are included.'],
    intuition: 'A product sold only in Q1 if its first sale is not before Q1 and its last sale is not after it.',
    construction: ['Join products to their sales.', 'Group by product.', 'HAVING MIN(date) ≥ start AND MAX(date) ≤ end.', 'Sort.'],
    processing: 'Logically: FROM product → JOIN sales → GROUP BY product → HAVING first and last sale inside Q1 → SELECT → ORDER BY.',
    complexity: 'One join and one grouping pass: about O(n log n).',
    mistakes: ['Using WHERE, which finds “some sale in Q1”.', 'Swapping MIN and MAX.', 'Excluding the quarter’s last day.'],
    hints: ['Can a single row tell you a product sold ONLY in Q1?', 'Which two values bound all of a product’s dates?', 'Is 31 March inside Q1?'],
    edgeCases: ['Sales on the first and last day.', 'A sale just outside the quarter.', 'A product never sold is not listed.'],
    practice: 'Return the products that sold in every month of Q1.',
  },
};
