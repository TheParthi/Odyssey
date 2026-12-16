import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select c.customer_id, c.name, o.order_id, o.amount
from customers c
left join orders o on o.customer_id = c.customer_id
order by c.customer_id, o.order_id;`;

export const customerOrdersLeftJoin: SqlProblemDef = {
  id: 'customer-orders-left-join',
  title: 'Every customer, with each of their orders',
  catalogueIds: ['tuf19'],
  interpreted: false,
  area: 11,
  concepts: ['LEFT JOIN keeps rows with no partner', 'NULL in the columns of the optional side', 'one output row per matching pair', 'qualifying a column both tables share'],
  tables: [
    {
      name: 'customers',
      meaning: 'One row per customer of a neighbourhood plant nursery that takes orders for delivery.',
      columns: [
        { name: 'customer_id', type: 'integer', primaryKey: true, meaning: 'The customer.' },
        { name: 'name', type: 'text', meaning: 'The customer’s name.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'One row per delivery order, with what it cost. Every order belongs to a known customer.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'The order.' },
        { name: 'customer_id', type: 'integer', references: 'customers.customer_id', meaning: 'Who placed the order.' },
        { name: 'amount', type: 'numeric(8,2)', meaning: 'The order total, in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Farah has two orders and appears twice; Joel has one; Priya has none and must appear once with NULL order_id and amount rather than vanish.',
      rows: {
        customers: [
          [1, 'Farah'],
          [2, 'Joel'],
          [3, 'Priya'],
        ],
        orders: [
          [101, 1, 640],
          [102, 2, 215.5],
          [103, 1, 89.9],
        ],
      },
    },
    {
      id: 'nobody-ordered',
      name: 'No orders yet',
      why: 'The nursery has customers but no orders at all, so every customer is listed once with NULL in both order columns.',
      rows: {
        customers: [
          [7, 'Gita'],
          [8, 'Hugo'],
        ],
      },
    },
    {
      id: 'no-customers',
      name: 'No customers',
      why: 'With no customers there is nothing to list, and no order can exist without a customer: an empty result.',
      rows: {},
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer_id', 'name', 'order_id', 'amount'],
      rows: [
        [1, 'Farah', 101, '640.00'],
        [1, 'Farah', 103, '89.90'],
        [2, 'Joel', 102, '215.50'],
        [3, 'Priya', null, null],
      ],
    },
    'nobody-ordered': {
      columns: ['customer_id', 'name', 'order_id', 'amount'],
      rows: [
        [7, 'Gita', null, null],
        [8, 'Hugo', null, null],
      ],
    },
    'no-customers': { columns: ['customer_id', 'name', 'order_id', 'amount'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the customer’s id and name next to the id and amount of one of their orders.',
      why: 'The overview pairs each customer with each order, so both sides contribute columns.',
      how: 'customer_id is taken from c, the customers side, because it is never NULL there; o.order_id and o.amount come from the optional side and are NULL when there is no order.',
      alternatives: 'o.customer_id would also name the customer, but it is NULL for a customer with no orders, which hides who the row is about.',
      tradeoff: 'Prefixing every column with its alias is a little longer and removes any doubt about where a value comes from.',
      when: 'Selecting from two joined tables that share a column name.',
    },
    {
      line: 2,
      what: 'Starts from the customers table and calls it c.',
      why: 'Customers are the rows that must all survive, so they go on the left of a LEFT JOIN.',
      how: 'Every customer row enters the join; the alias c keeps the later lines short.',
      alternatives: 'Start from orders and use RIGHT JOIN customers instead; the result is the same with the roles written the other way round.',
      tradeoff: 'Left-to-right reading (keep everything from the first table) is the convention most readers expect.',
      when: 'The table whose every row must appear is the one named first.',
    },
    {
      line: 3,
      what: 'Attaches every order whose customer_id matches, and keeps customers that match nothing.',
      why: 'An inner join would drop Priya, who has no orders, and the overview must show her.',
      how: 'For each customer, LEFT JOIN emits one row per matching order; when there is no match it emits one row with every orders column set to NULL.',
      alternatives: 'A UNION of an inner join with a NOT EXISTS query for the customers without orders builds the same rows in two pieces.',
      tradeoff: 'One LEFT JOIN says the intent directly; the two-piece version is longer and easy to get out of step.',
      when: 'Listing parent rows together with optional child rows.',
    },
    {
      line: 4,
      what: 'Sorts by customer, then by order id, and ends the statement.',
      why: 'Any order is accepted; grouping each customer’s orders together makes the list easy to read.',
      how: 'o.order_id is NULL for a customer without orders; in ascending order PostgreSQL puts NULL last, which only matters when one customer has both kinds of row (impossible here).',
      alternatives: 'Sort by amount descending to see the biggest orders first.',
      tradeoff: 'A sort costs O(n log n); without it the row order is whatever the join happened to produce.',
      when: 'Presenting a joined list to a person.',
    },
  ],
  alternatives: [
    {
      name: 'RIGHT JOIN with the tables swapped',
      sql: `select c.customer_id, c.name, o.order_id, o.amount
from orders o
right join customers c on o.customer_id = c.customer_id
order by c.customer_id, o.order_id;`,
      verdict: 'equivalent',
      explanation: 'A RIGHT JOIN keeps every row of the table on its right, which is customers here, so the same customers survive with the same NULLs.',
      readability: 'Correct, but the table that must be kept is named second, which most readers find harder to follow.',
      performance: 'The planner turns it into the same join; no difference.',
      prefer: 'The reference: LEFT JOIN with the kept table first is the common style.',
    },
    {
      name: 'Plain (inner) JOIN',
      sql: `select c.customer_id, c.name, o.order_id, o.amount
from customers c
join orders o on o.customer_id = c.customer_id
order by c.customer_id, o.order_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'nobody-ordered'],
      explanation: 'An inner join keeps only customers with at least one order, so Priya (sample) and both customers in nobody-ordered disappear. With no customers at all both queries return nothing.',
      readability: 'Shorter, and wrong for the overview.',
      performance: 'Slightly less work, because unmatched customers are thrown away.',
      prefer: 'The reference, whenever customers without orders must be shown.',
    },
  ],
  debugging: [
    {
      name: 'Unqualified shared column',
      sql: `select customer_id, name, order_id, amount
from customers c
left join orders o on o.customer_id = c.customer_id;`,
      errorPattern: 'column reference "customer_id" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: 'Line 1: customer_id has no table prefix.',
      why: 'Both customers and orders have a customer_id column, and PostgreSQL will not guess which one is meant.',
      diagnose: 'The message names the column; look for it in both tables.',
      fix: 'Write c.customer_id, the side that is never NULL.',
      prevent: 'In any join, prefix every column with its table alias.',
    },
    {
      name: 'Orders on the kept side',
      sql: `select c.customer_id, c.name, o.order_id, o.amount
from orders o
left join customers c on c.customer_id = o.customer_id
order by c.customer_id, o.order_id;`,
      errorPattern: null,
      differsOn: ['sample', 'nobody-ordered'],
      what: 'No error; customers without orders are missing.',
      where: 'Lines 2–3: orders is the left table, so it is the side that is kept.',
      why: 'LEFT JOIN keeps every row of the FIRST table. Every order has a customer, so this behaves like an inner join and Priya, Gita and Hugo never appear.',
      diagnose: 'Count the customers in the result and compare with the customers table; the missing ones are exactly those with no orders.',
      fix: 'Put customers first: from customers c left join orders o.',
      prevent: 'Before writing the join, say which table must keep all its rows and name it first.',
    },
  ],
  experiments: [
    {
      name: 'LEFT JOIN versus inner JOIN',
      hypothesis: 'Changing LEFT JOIN to JOIN removes the customer who has no orders.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select c.customer_id, c.name, o.order_id, o.amount
from customers c
join orders o on o.customer_id = c.customer_id
order by c.customer_id, o.order_id;`,
      changesResult: true,
      why: 'Priya has no matching order; only a LEFT JOIN emits a row for her.',
      conclusion: 'The join type decides whether unmatched rows survive, and nothing warns you when they are dropped.',
    },
    {
      name: 'Priya places her first order',
      hypothesis: 'Once Priya has an order, her NULL row is replaced by a row carrying that order.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into orders (order_id, customer_id, amount) values (104, 3, 120)'],
      changesResult: true,
      why: 'The LEFT JOIN now finds a partner for Priya, so it emits the matched row and no longer needs the NULL-filled one.',
      conclusion: 'A customer gets a NULL row only while they have no orders at all; the row count is orders plus customers without orders.',
    },
  ],
  teaching: {
    scenario: 'A plant nursery wants one list that shows every customer next to each delivery order they have placed, including customers who have registered but never ordered.',
    statement: 'Return customer_id, name, order_id and amount for every customer and each of their orders. A customer with several orders appears once per order; a customer with no orders appears once, with NULL order_id and amount. Any order is accepted.',
    objective: 'Use a LEFT JOIN to keep every row of one table, and read the NULLs it produces for rows that have no partner.',
    assumptions: ['Every order belongs to an existing customer (orders.customer_id references customers).', 'amount is never NULL, so a NULL amount in the result always means “no order”.'],
    intuition: 'Walk down the customer list; for each one, write a line per order they placed, and if they placed none, still write one line with the order columns left blank.',
    construction: ['Start from customers, the table that must keep every row.', 'LEFT JOIN orders on the shared customer_id.', 'Select the customer columns from customers and the order columns from orders, each with its alias.', 'Check by hand that a customer with no orders appears once with NULLs.'],
    processing: 'Logically: FROM customers → LEFT JOIN orders (one row per match, or one NULL-filled row when there is none) → SELECT the four columns → ORDER BY customer and order.',
    complexity: 'With an index on orders.customer_id (or a hash join) the work is about O(customers + orders); the output has one row per order plus one per customer without orders.',
    mistakes: ['Using an inner JOIN, which silently drops customers with no orders.', 'Putting orders first in a LEFT JOIN, which keeps orders instead of customers.', 'Writing customer_id without a table prefix, which PostgreSQL refuses as ambiguous.'],
    hints: ['Which table must have every one of its rows in the answer?', 'What does a LEFT JOIN put in the right-hand columns when nothing matches?', 'Which table should customer_id be read from so it is never NULL?'],
    edgeCases: ['A customer with no orders: one row with NULL order_id and amount.', 'A customer with several orders: one row per order.', 'No orders at all: every customer once, all with NULLs.', 'No customers: an empty result.'],
    postgresNotes: [
      'The source names the tables Customers and Orders; unquoted identifiers fold to lower case in PostgreSQL, so Odyssey uses snake_case names (customers, orders).',
      'amount is numeric(8,2), which PostgreSQL returns with exactly two decimal places (640.00), so an amount reads the same however it was inserted.',
    ],
    practice: 'Return only the customers who have never placed an order, using the same LEFT JOIN and a test for NULL on the orders side.',
  },
};
