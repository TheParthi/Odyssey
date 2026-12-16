import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select c.customer_id, c.name,
       count(o.order_id) as orders,
       coalesce(sum(o.amount), 0) as total_spent
from customers c
left join orders o on o.customer_id = c.customer_id
group by c.customer_id, c.name
order by c.customer_id;`;

export const customerOrdersOverview: SqlProblemDef = {
  id: 'customer-orders-overview',
  title: 'Customer orders overview',
  catalogueIds: [],
  extra: {
    kind: 'extra-practice',
    row: 'tuf19',
    note: "Odyssey extra practice, not a checklist row. Odyssey wrote it from the title of TakeUForward row 19 before that page was opened; the page turned out to pose a different task, so row 19 now opens a workspace that follows the page. This one is kept as further practice on the same topic; it is not TakeUForward's problem.",
  },
  interpreted: true,
  area: 11,
  concepts: ['LEFT JOIN keeps customers with no orders', 'COUNT(column) gives 0', 'COALESCE(SUM, 0)', 'aggregates after an outer join'],
  tables: [
    {
      name: 'customers',
      meaning: 'One row per customer of a small online bookshop.',
      columns: [
        { name: 'customer_id', type: 'integer', primaryKey: true, meaning: 'The customer.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'One row per order, with its total amount.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'The order.' },
        { name: 'customer_id', type: 'integer', references: 'customers.customer_id', meaning: 'Who placed it.' },
        { name: 'amount', type: 'numeric(8,2)', meaning: 'The order total.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Ravi has two orders, Mei one and Tom none; Tom must appear with 0 orders and 0.00 spent, not be left out or show NULL.',
      rows: {
        customers: [
          [1, 'Ravi'],
          [2, 'Mei'],
          [3, 'Tom'],
        ],
        orders: [
          [10, 1, 12.5],
          [11, 1, 30],
          [12, 2, 8.25],
        ],
      },
    },
    {
      id: 'nobody-ordered',
      name: 'Nobody has ordered',
      why: 'Every customer has zero orders; all of them must still appear, each with 0 and 0.',
      rows: {
        customers: [
          [1, 'Ana'],
          [2, 'Ben'],
        ],
        orders: [],
      },
    },
    {
      id: 'no-customers',
      name: 'No customers',
      why: 'With no customers there is no overview to show: an empty result.',
      rows: { customers: [], orders: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer_id', 'name', 'orders', 'total_spent'],
      rows: [[1, 'Ravi', 2, '42.50'], [2, 'Mei', 1, '8.25'], [3, 'Tom', 0, '0']],
    },
    'nobody-ordered': {
      columns: ['customer_id', 'name', 'orders', 'total_spent'],
      rows: [[1, 'Ana', 0, '0'], [2, 'Ben', 0, '0']],
    },
    'no-customers': {
      columns: ['customer_id', 'name', 'orders', 'total_spent'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each customer’s id and name.',
      why: 'The overview has one row per customer.',
      how: 'Both are grouping columns, one value per group.',
      alternatives: 'Return only the name if ids are not needed.',
      tradeoff: 'The id keeps two customers with one name apart.',
      when: 'Reports with one row per customer.',
    },
    {
      line: 2,
      what: 'Counts the customer’s orders.',
      why: 'The overview shows how many orders each customer placed.',
      how: 'count(o.order_id) counts non-NULL order ids. Tom’s only row is the LEFT JOIN’s padded row, whose order_id is NULL, so he gets 0.',
      alternatives: '`count(*)` would count Tom’s padded row as 1.',
      tradeoff: 'Count a column of the right-hand table after a LEFT JOIN.',
      when: 'Counting matches after an outer join.',
    },
    {
      line: 3,
      what: 'Adds up what the customer spent, with 0 when there is nothing to add.',
      why: 'A customer with no orders has spent nothing.',
      how: 'SUM skips NULLs; over Tom’s padded row it has nothing to add and returns NULL. COALESCE turns that NULL into 0.',
      alternatives: '`sum(coalesce(o.amount, 0))` puts the zero inside instead; the result is the same here.',
      tradeoff: 'COALESCE outside the SUM states the rule “no orders means 0” once.',
      when: 'Totals that must be 0, not NULL, for entities with no rows.',
    },
    {
      line: 4,
      what: 'Starts from the customers.',
      why: 'Every customer must appear, ordered or not.',
      how: 'Three customers in the sample.',
      alternatives: 'Starting from orders would lose Tom.',
      tradeoff: 'Start from the table that lists everyone to report.',
      when: 'Reports that must include zeros.',
    },
    {
      line: 5,
      what: 'Attaches each customer’s orders, keeping customers who have none.',
      why: 'Order counts and totals come from orders.',
      how: 'Ravi gets two rows, Mei one, Tom one padded row with NULL in every orders column.',
      alternatives: 'An inner join would drop Tom, who has no orders.',
      tradeoff: 'LEFT JOIN when the left table must be complete.',
      when: 'Optional relationships, where a partner may be missing.',
    },
    {
      line: 6,
      what: 'Makes one group per customer.',
      why: 'The counts and totals are per customer.',
      how: 'Ravi’s two rows form one group; Tom’s padded row forms another.',
      alternatives: 'Group by customer_id only; PostgreSQL accepts it because it is the key.',
      tradeoff: 'Listing name too is portable.',
      when: 'Aggregates computed separately for each entity.',
    },
    {
      line: 7,
      what: 'Sorts by customer id and ends the statement.',
      why: 'A predictable order makes the result easy to check.',
      how: 'Applied to the grouped rows.',
      alternatives: 'Sort by total_spent descending to find the best customers.',
      tradeoff: 'Lookup order versus ranking.',
      when: 'Customer lists looked up by id.',
    },
  ],
  alternatives: [
    {
      name: 'COUNT(*) after the LEFT JOIN',
      sql: `select c.customer_id, c.name,
       count(*) as orders,
       coalesce(sum(o.amount), 0) as total_spent
from customers c
left join orders o on o.customer_id = c.customer_id
group by c.customer_id, c.name
order by c.customer_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'nobody-ordered'],
      explanation: 'Counts the padded row, so customers with no orders show 1 order.',
      readability: 'One token different.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
    {
      name: 'Inner join',
      sql: `select c.customer_id, c.name,
       count(o.order_id) as orders,
       coalesce(sum(o.amount), 0) as total_spent
from customers c
join orders o on o.customer_id = c.customer_id
group by c.customer_id, c.name
order by c.customer_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'nobody-ordered'],
      explanation: 'Leaves out every customer with no orders.',
      readability: 'Same shape.',
      performance: 'Same.',
      prefer: 'The reference: an overview lists everyone.',
    },
  ],
  debugging: [
    {
      name: 'Name not grouped',
      sql: `select c.customer_id, c.name, count(o.order_id) as orders
from customers c
left join orders o on o.customer_id = c.customer_id
group by o.customer_id;`,
      errorPattern: 'must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses the statement.',
      where: 'SELECT `c.customer_id` — the grouping is by the ORDERS side.',
      why: 'o.customer_id is NULL for every customer without orders, so it does not identify a customer; c.customer_id is not grouped.',
      diagnose: 'The message names a customers column.',
      fix: 'Group by c.customer_id, c.name.',
      prevent: 'After a LEFT JOIN, group by the left table’s key.',
    },
    {
      name: 'No COALESCE',
      sql: `select c.customer_id, c.name,
       count(o.order_id) as orders,
       sum(o.amount) as total_spent
from customers c
left join orders o on o.customer_id = c.customer_id
group by c.customer_id, c.name
order by c.customer_id;`,
      errorPattern: null,
      differsOn: ['sample', 'nobody-ordered'],
      what: 'No error; customers with no orders show NULL spent.',
      where: 'The SUM without COALESCE.',
      why: 'SUM over nothing is NULL, not 0.',
      diagnose: 'A NULL total next to a count of 0.',
      fix: '`coalesce(sum(o.amount), 0)`.',
      prevent: 'After a LEFT JOIN, decide what an empty SUM should show.',
    },
  ],
  experiments: [
    {
      name: 'The joined rows',
      hypothesis: 'Tom appears once, with NULL in every orders column.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select c.name, o.order_id, o.amount
from customers c
left join orders o on o.customer_id = c.customer_id
order by c.customer_id, o.order_id;`,
      why: 'Four rows: two for Ravi, one for Mei, one padded row for Tom.',
      conclusion: 'COUNT(o.order_id) and SUM skip Tom’s NULLs.',
      changesResult: true,
    },
    {
      name: 'Tom’s first order',
      hypothesis: 'An order for Tom changes only his row.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into orders (order_id, customer_id, amount) values (13, 3, 5.00)'],
      why: 'Tom: 1 order, 5.00 spent.',
      conclusion: 'The padded row is replaced by a real one.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A bookshop wants an overview of every customer: how many orders they placed and how much they spent in total.',
    statement: 'For every customer, return the id, the name, the number of orders (orders) and the total amount spent (total_spent, 0 if none), sorted by customer id.',
    objective: 'Aggregate after a LEFT JOIN so that customers with no orders appear with 0, using COUNT(column) and COALESCE.',
    assumptions: ['amount is never NULL.', 'Every order refers to an existing customer.'],
    intuition: 'List everyone, attach their orders if any, then count and add up — treating “no orders” as zero.',
    construction: ['LEFT JOIN orders to customers.', 'Group by customer.', 'count(o.order_id), coalesce(sum(o.amount), 0).', 'Sort.'],
    processing: 'Logically: FROM customers → LEFT JOIN orders (a NULL row for customers with none) → GROUP BY customer → SELECT counts and totals → ORDER BY.',
    complexity: 'One join and one grouping pass: about O(n log n).',
    mistakes: ['COUNT(*) after a LEFT JOIN.', 'An inner join.', 'SUM without COALESCE.'],
    hints: ['What does Tom’s row look like after the join?', 'Which COUNT ignores NULLs?', 'What does SUM return over nothing?'],
    edgeCases: ['A customer with no orders.', 'Nobody ordered.', 'No customers: empty result.'],
    practice: 'Add each customer’s largest single order, showing NULL for customers with none.',
  },
};
