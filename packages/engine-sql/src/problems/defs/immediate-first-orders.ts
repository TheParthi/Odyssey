import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select round(avg(case when f.order_date = f.customer_pref_delivery_date then 100.0 else 0 end), 2) as immediate_percentage
from delivery f
left join delivery e on e.customer_id = f.customer_id and e.order_date < f.order_date
where e.delivery_id is null;`;

export const immediateFirstOrders: SqlProblemDef = {
  id: 'immediate-first-orders',
  title: 'Percentage of first orders that are immediate',
  catalogueIds: ['lc1174'],
  interpreted: true,
  area: 11,
  concepts: ['first row per group with an anti-join', 'percentage as AVG of a flag', 'filter, then aggregate', 'subquery-free first order'],
  tables: [
    {
      name: 'delivery',
      meaning: 'One row per food order. A customer’s first order is the one with the earliest order_date; each customer has exactly one order on that date.',
      columns: [
        { name: 'delivery_id', type: 'integer', primaryKey: true, meaning: 'The order.' },
        { name: 'customer_id', type: 'integer', meaning: 'Who ordered.' },
        { name: 'order_date', type: 'date', meaning: 'When it was ordered.' },
        { name: 'customer_pref_delivery_date', type: 'date', meaning: 'When the customer wants it. Equal to order_date means immediate.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Four customers; two first orders are immediate, so 50.00 — although immediate orders that are NOT first (customer 1’s second) must not count.',
      rows: {
        delivery: [
          [1, 1, '2026-08-01', '2026-08-02'],
          [2, 2, '2026-08-02', '2026-08-02'],
          [3, 1, '2026-08-11', '2026-08-11'],
          [4, 3, '2026-08-24', '2026-08-24'],
          [5, 3, '2026-08-21', '2026-08-22'],
          [6, 2, '2026-08-11', '2026-08-13'],
          [7, 4, '2026-08-09', '2026-08-09'],
        ],
      },
    },
    {
      id: 'later-immediate',
      name: 'Only later orders are immediate',
      why: 'Every customer’s later order is immediate but no first order is, so the answer is 0.00 — counting all orders would give 50.00.',
      rows: {
        delivery: [
          [1, 1, '2026-01-01', '2026-01-03'],
          [2, 1, '2026-01-05', '2026-01-05'],
          [3, 2, '2026-01-02', '2026-01-04'],
          [4, 2, '2026-01-06', '2026-01-06'],
        ],
      },
    },
    {
      id: 'no-orders',
      name: 'No orders',
      why: 'No customer has a first order, so the average is over nothing: one row holding NULL.',
      rows: { delivery: [] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['immediate_percentage'],
      rows: [['50.00']],
    },
    'later-immediate': {
      columns: ['immediate_percentage'],
      rows: [['0.00']],
    },
    'no-orders': {
      columns: ['immediate_percentage'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Averages a 100-or-0 flag over the first orders and rounds to two places.',
      why: 'The average of 100s and 0s is the percentage of 100s, so this is the share of first orders that are immediate.',
      how: 'CASE gives 100.0 for an immediate order, 0 otherwise. Only rows that survive WHERE (the first orders) are averaged. With no GROUP BY, all of them form one group: one result row.',
      alternatives: '`100.0 * count(*) filter (where …) / count(*)` writes the same ratio as a count over a total.',
      tradeoff: 'AVG of a flag cannot divide by zero; the count form names the parts.',
      when: 'A percentage over a filtered set of rows.',
    },
    {
      line: 2,
      what: 'Reads every order as a candidate first order, under the alias f.',
      why: 'Each customer’s first order is one of their orders; the join below decides which.',
      how: 'All seven sample orders are candidates.',
      alternatives: 'With a subquery: `where (customer_id, order_date) in (select customer_id, min(order_date) … group by customer_id)`. Subqueries come later in the curriculum.',
      tradeoff: 'The anti-join needs only joins, which are already taught, and the trace can draw it.',
      when: 'Picking one row per group by a rule.',
    },
    {
      line: 3,
      what: 'Looks for an EARLIER order by the same customer.',
      why: 'An order is the customer’s first exactly when no earlier order exists.',
      how: 'For order 3 (customer 1, 11 August) the join finds order 1 (1 August), so order 3 is not first. For order 1, nothing earlier exists, so the LEFT JOIN keeps it once with e all NULL.',
      alternatives: 'MIN(order_date) per customer finds the first date, but not the row — the preferred date would be lost.',
      tradeoff: 'The anti-join keeps the whole first row; MIN keeps only one value.',
      when: 'First, latest or best row per group without window functions.',
    },
    {
      line: 4,
      what: 'Keeps only orders with no earlier order: the first orders.',
      why: 'e.delivery_id is NULL only on the padded row the LEFT JOIN adds when nothing earlier matched.',
      how: 'delivery_id is the key, never NULL in a real row. Orders 1, 2, 5 and 7 survive — one per customer — and two of them (2 and 7) are immediate: 50.00.',
      alternatives: '`where e.order_date is null` works the same, since order_date is NOT NULL in real rows.',
      tradeoff: 'Testing the key is the safest IS NULL test after a LEFT JOIN.',
      when: 'Every anti-join: LEFT JOIN, then IS NULL on the key.',
    },
  ],
  alternatives: [
    {
      name: 'All orders instead of first orders',
      sql: `select round(avg(case when order_date = customer_pref_delivery_date then 100.0 else 0 end), 2) as immediate_percentage
from delivery;`,
      verdict: 'differs',
      differsOn: ['sample', 'later-immediate'],
      explanation: 'Averages over every order, so later immediate orders count. That is a different question (see “Percentage of immediate deliveries”).',
      readability: 'Simpler, and answers the easier problem.',
      performance: 'Cheaper: no self-join.',
      prefer: 'The reference for first orders.',
    },
    {
      name: 'Count over total with FILTER',
      sql: `select round(100.0 * count(*) filter (where f.order_date = f.customer_pref_delivery_date) / nullif(count(*), 0), 2) as immediate_percentage
from delivery f
left join delivery e on e.customer_id = f.customer_id and e.order_date < f.order_date
where e.delivery_id is null;`,
      verdict: 'equivalent',
      explanation: 'Immediate first orders over all first orders. NULLIF turns a zero total into NULL, so an empty table gives NULL instead of a division-by-zero error.',
      readability: 'Shows both parts of the ratio.',
      performance: 'Same.',
      prefer: 'Either.',
    },
  ],
  debugging: [
    {
      name: 'Inner join in the anti-join',
      sql: `select round(avg(case when f.order_date = f.customer_pref_delivery_date then 100.0 else 0 end), 2) as immediate_percentage
from delivery f
join delivery e on e.customer_id = f.customer_id and e.order_date < f.order_date
where e.delivery_id is null;`,
      errorPattern: null,
      differsOn: ['sample', 'later-immediate'],
      what: 'No error; always NULL.',
      where: '`join` instead of `left join`.',
      why: 'An inner join keeps only orders that HAVE an earlier order, and on those e.delivery_id is never NULL — so WHERE removes everything and AVG has no rows.',
      diagnose: 'A NULL percentage on a table with orders: run the FROM and WHERE alone and count the rows.',
      fix: 'Use `left join`.',
      prevent: 'Anti-join = LEFT JOIN + IS NULL on the right side’s key.',
    },
    {
      name: 'Comparison the wrong way',
      sql: `select round(avg(case when f.order_date = f.customer_pref_delivery_date then 100.0 else 0 end), 2) as immediate_percentage
from delivery f
left join delivery e on e.customer_id = f.customer_id and e.order_date > f.order_date
where e.delivery_id is null;`,
      errorPattern: null,
      differsOn: ['sample', 'later-immediate'],
      what: 'No error; it measures LAST orders instead of first.',
      where: '`e.order_date > f.order_date`.',
      why: 'An order with no LATER order is the customer’s last one.',
      diagnose: 'Read the condition aloud: “there is an order after this one”.',
      fix: 'Use `<`: “an order before this one”.',
      prevent: 'Say what the joined row means before writing the comparison.',
    },
  ],
  experiments: [
    {
      name: 'Which orders are first?',
      hypothesis: 'The FROM and WHERE alone return exactly one order per customer.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select f.delivery_id, f.customer_id, f.order_date, f.customer_pref_delivery_date
from delivery f
left join delivery e on e.customer_id = f.customer_id and e.order_date < f.order_date
where e.delivery_id is null
order by f.customer_id;`,
      why: 'Orders 1, 2, 5 and 7 — one for each of customers 1 to 4.',
      conclusion: 'Check the rows a percentage is taken over before trusting it.',
      changesResult: true,
    },
    {
      name: 'An even earlier order',
      hypothesis: 'A new earlier, scheduled order for customer 2 replaces their immediate first order.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into delivery (delivery_id, customer_id, order_date, customer_pref_delivery_date) values (8, 2, '2026-07-30', '2026-07-31')"],
      why: 'Only customer 4’s first order is immediate now: 1 of 4 = 25.00.',
      conclusion: 'Which row is “first” is re-decided on the current data.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A food delivery company wants to know how often a customer’s very first order is a same-day delivery.',
    statement: 'Among each customer’s first order (their earliest order_date), return the percentage that are immediate — preferred delivery date equal to the order date — rounded to two places, as immediate_percentage.',
    objective: 'Select the first row of each group with an anti-join, then compute a percentage over those rows.',
    assumptions: ['Each customer has exactly one order on their earliest date.', 'No column is NULL.'],
    intuition: 'Keep only orders with no earlier order by the same customer, then take the share of them that are immediate.',
    construction: ['Self LEFT JOIN on same customer and earlier date.', 'Keep rows where the earlier order is NULL.', 'Average the 100/0 flag.', 'Round.'],
    processing: 'Logically: FROM delivery f → LEFT JOIN earlier orders e → WHERE e.delivery_id IS NULL (first orders) → one group → SELECT ROUND(AVG(flag), 2).',
    complexity: 'The self-join compares each order with the same customer’s orders: O(k²) per customer with k orders.',
    mistakes: ['Averaging over all orders.', 'An inner join in the anti-join.', 'Reversing the date comparison.'],
    hints: ['What makes an order the first one?', 'How do you keep rows that have NO earlier order?', 'What do you average?'],
    edgeCases: ['Immediate orders that are not first.', 'No first order immediate: 0.00.', 'No orders: NULL.'],
    practice: 'Return the percentage of LAST orders that are immediate, and compare.',
  },
};
