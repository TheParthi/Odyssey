import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select round(avg(case when order_date = customer_pref_delivery_date then 100.0 else 0 end), 2) as immediate_percentage
from delivery;`;

export const immediateDelivery: SqlProblemDef = {
  id: 'immediate-delivery',
  title: 'Percentage of immediate deliveries',
  catalogueIds: ['lc1173'],
  interpreted: true,
  area: 9,
  concepts: ['a percentage as an average of 100s and 0s', 'CASE inside AVG', 'aggregate without GROUP BY', 'NULL from an empty table'],
  tables: [
    {
      name: 'delivery',
      meaning: 'One row per food order. An order is immediate when the customer’s preferred delivery date is the order date itself; otherwise it is scheduled.',
      columns: [
        { name: 'delivery_id', type: 'integer', primaryKey: true, meaning: 'The order.' },
        { name: 'customer_id', type: 'integer', meaning: 'Who ordered.' },
        { name: 'order_date', type: 'date', meaning: 'When it was ordered.' },
        { name: 'customer_pref_delivery_date', type: 'date', meaning: 'When the customer wants it; never before order_date.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two of six orders are immediate, so the percentage is 2/6 = 33.33 — a repeating decimal that must be rounded.',
      rows: {
        delivery: [
          [1, 1, '2026-08-01', '2026-08-02'],
          [2, 5, '2026-08-02', '2026-08-02'],
          [3, 1, '2026-08-11', '2026-08-11'],
          [4, 3, '2026-08-24', '2026-08-26'],
          [5, 4, '2026-08-21', '2026-08-22'],
          [6, 2, '2026-08-11', '2026-08-13'],
        ],
      },
    },
    {
      id: 'all-immediate',
      name: 'Every order immediate',
      why: 'Both orders are delivered the same day, so the answer is exactly 100.00.',
      rows: {
        delivery: [
          [1, 1, '2026-09-01', '2026-09-01'],
          [2, 2, '2026-09-02', '2026-09-02'],
        ],
      },
    },
    {
      id: 'no-orders',
      name: 'No orders yet',
      why: 'With no orders there is nothing to average: the single result row holds NULL, not 0 and not an empty result.',
      rows: { delivery: [] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['immediate_percentage'],
      rows: [['33.33']],
    },
    'all-immediate': {
      columns: ['immediate_percentage'],
      rows: [['100.00']],
    },
    'no-orders': {
      columns: ['immediate_percentage'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Turns each order into 100 if it is immediate and 0 if not, averages those, and rounds to two places.',
      why: 'The average of 100s and 0s is exactly the percentage of 100s: two 100s among six values average 33.33.',
      how: 'CASE produces 100.0 or 0 per row; AVG adds them and divides by the number of rows. Writing 100.0 (not 100) makes the values exact numerics, so nothing is truncated. With no GROUP BY, the whole table is one group and the result is one row.',
      alternatives: '`100.0 * sum(case … then 1 else 0 end) / count(*)` is the same percentage written as count over total.',
      tradeoff: 'AVG of a 0/100 flag is short and cannot divide by zero; the count form names the parts but needs care with integers.',
      when: 'Any “what percentage of rows satisfy a condition”.',
    },
    {
      line: 2,
      what: 'Reads every order and ends the statement.',
      why: 'The percentage is over all orders.',
      how: 'All six sample rows feed one aggregate. An empty table still yields one row, whose AVG is NULL.',
      alternatives: 'A WHERE on order_date would give the percentage for a period.',
      tradeoff: 'No filter: the whole history.',
      when: 'Ratios computed over the whole table.',
    },
  ],
  alternatives: [
    {
      name: 'Count over total',
      sql: `select round(100.0 * sum(case when order_date = customer_pref_delivery_date then 1 else 0 end) / count(*), 2) as immediate_percentage
from delivery;`,
      verdict: 'equivalent',
      explanation: 'Immediate orders times 100, divided by all orders. On an empty table SUM is NULL, so the whole expression is NULL rather than a division-by-zero error.',
      readability: 'Shows numerator and denominator.',
      performance: 'Same.',
      prefer: 'Either; AVG of a flag is the shorter idiom.',
    },
    {
      name: 'Integer percentage',
      sql: `select round(avg(case when order_date = customer_pref_delivery_date then 100 else 0 end), 0) as immediate_percentage
from delivery;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Rounds to whole percent: 33 instead of 33.33. Where the percentage is whole anyway (100), the numbers agree — Odyssey compares numbers by value, so 100 equals 100.00.',
      readability: 'Same shape.',
      performance: 'Same.',
      prefer: 'The reference: the question asks for two decimals.',
    },
  ],
  debugging: [
    {
      name: 'Integer division',
      sql: `select round(100 * sum(case when order_date = customer_pref_delivery_date then 1 else 0 end) / count(*), 2) as immediate_percentage
from delivery;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; the sample gives 33.00 instead of 33.33. When every order is immediate, 200 / 2 has no fraction to lose, so that dataset still agrees.',
      where: '`100 * sum(…) / count(*)` — every part an integer.',
      why: '200 / 6 in integers is 33; the fraction is gone before ROUND sees it.',
      diagnose: 'A percentage ending in .00 for a ratio like 2/6 means integer division.',
      fix: 'Write 100.0, or cast: `100.0 * sum(…) / count(*)`.',
      prevent: 'Make at least one operand exact before dividing.',
    },
    {
      name: 'CASE without ELSE',
      sql: `select round(avg(case when order_date = customer_pref_delivery_date then 100.0 end), 2) as immediate_percentage
from delivery;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; the sample gives 100.00.',
      where: 'The missing `else 0`.',
      why: 'Without ELSE, a non-immediate order becomes NULL, and AVG skips NULLs — so it averages only the immediate orders, all 100.',
      diagnose: 'A suspiciously perfect percentage: check what non-matching rows turn into.',
      fix: 'Add `else 0`.',
      prevent: 'A flag averaged into a percentage needs both branches.',
    },
  ],
  experiments: [
    {
      name: 'The flag per order',
      hypothesis: 'Before averaging, each order is 100 or 0.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select delivery_id, case when order_date = customer_pref_delivery_date then 100.0 else 0 end as flag
from delivery
order by delivery_id;`,
      why: 'Orders 2 and 3 show 100.0; the other four show 0.',
      conclusion: 'AVG of these six values is 200 / 6 = 33.33.',
      changesResult: true,
    },
    {
      name: 'A same-day order',
      hypothesis: 'One more immediate order raises the percentage to 3/7.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into delivery (delivery_id, customer_id, order_date, customer_pref_delivery_date) values (7, 6, '2026-08-30', '2026-08-30')"],
      why: '3 / 7 = 42.86%.',
      conclusion: 'Both the numerator and the denominator move.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A food delivery company wants to know what share of its orders customers want delivered the same day.',
    statement: 'Return the percentage of orders whose preferred delivery date equals the order date, rounded to two decimal places, as immediate_percentage.',
    objective: 'Compute a percentage over a whole table as the average of a 100/0 flag.',
    assumptions: ['No column is NULL.', 'The preferred date is never before the order date.'],
    intuition: 'Mark each order 100 if immediate and 0 if not; the average of the marks is the percentage.',
    construction: ['Write the CASE flag with 100.0 and 0.', 'Average it.', 'Round to two places.', 'No GROUP BY: one row.'],
    processing: 'Logically: FROM delivery → the whole table is one group → SELECT ROUND(AVG(flag), 2). One row comes back even when the table is empty.',
    complexity: 'One pass over the orders, adding one flag per row: O(n).',
    mistakes: ['Integer division.', 'CASE without ELSE.', 'Expecting 0 rows from an empty table.'],
    hints: ['What is the average of 100, 100, 0, 0, 0, 0?', 'What does CASE return when no branch matches and there is no ELSE?', 'Why 100.0 rather than 100?'],
    edgeCases: ['A repeating decimal (33.33).', 'Exactly 100.00.', 'No orders: one row holding NULL.'],
    practice: 'Return the same percentage for each customer, with GROUP BY.',
  },
};
