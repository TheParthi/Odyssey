import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select o.order_id, o.customer_id, o.order_type
from orders o
where o.order_type = 0
   or not exists (select 1
                  from orders z
                  where z.customer_id = o.customer_id
                    and z.order_type = 0)
order by o.order_id;`;

export const dropTypeOneOrders: SqlProblemDef = {
  id: 'drop-type-one-orders',
  title: 'Drop type-1 orders of customers who have a type-0 order',
  catalogueIds: ['lc2084'],
  interpreted: false,
  area: 10,
  concepts: ['NOT EXISTS anti-join', 'correlated subquery in WHERE', 'OR between a row test and a customer test', 'UNION ALL of two disjoint sets'],
  tables: [
    {
      name: 'orders',
      meaning: 'Orders at a print shop; type 0 is a standard order and type 1 a sample order the shop sends for free.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Order number.' },
        { name: 'customer_id', type: 'integer', meaning: 'The customer who placed the order.' },
        { name: 'order_type', type: 'integer', meaning: '0 for a standard order, 1 for a sample order.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Customer 61 has standard and sample orders, so the samples go; customer 75 has only sample orders, so they all stay; customer 80 has only standard orders.',
      rows: {
        orders: [
          [401, 61, 0],
          [402, 61, 1],
          [403, 75, 1],
          [404, 80, 0],
          [405, 61, 1],
          [406, 75, 1],
          [407, 80, 0],
        ],
      },
    },
    {
      id: 'one-order-customers',
      name: 'Customers with a single order, and a late standard order',
      why: 'Customer 2 has one sample order and keeps it; customer 3 has one standard order. Customer 4 placed a sample first and a standard order later, and still loses the sample, because order does not matter.',
      rows: {
        orders: [
          [1, 2, 1],
          [2, 3, 0],
          [3, 4, 1],
          [4, 4, 1],
          [5, 4, 0],
        ],
      },
    },
    {
      id: 'no-orders',
      name: 'No orders',
      why: 'With no orders there is nothing to report, so the answer is empty and every customer test is skipped.',
      rows: { orders: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['order_id', 'customer_id', 'order_type'],
      rows: [[401, 61, 0], [403, 75, 1], [404, 80, 0], [406, 75, 1], [407, 80, 0]],
    },
    'one-order-customers': {
      columns: ['order_id', 'customer_id', 'order_type'],
      rows: [[1, 2, 1], [2, 3, 0], [5, 4, 0]],
    },
    'no-orders': {
      columns: ['order_id', 'customer_id', 'order_type'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each kept order with its customer and type, unchanged.',
      why: 'The answer is a subset of the orders table, so its columns are the table’s own.',
      how: 'In the sample five of the seven orders survive, for example 401 for customer 61 with type 0.',
      alternatives: 'select o.* returns the same three columns, but naming them protects against future columns.',
      tradeoff: 'Listing the columns is a little longer and much clearer about the expected shape.',
      when: 'Filtering questions that return rows exactly as stored.',
    },
    {
      line: 2,
      what: 'Reads every order, calling the table o.',
      why: 'Each order is judged on its own, so every order is a candidate.',
      how: 'Seven orders in the sample from three customers.',
      alternatives: 'Reading a per-customer summary first would need a join back to get the orders.',
      tradeoff: 'Starting from orders keeps the row grain the answer needs.',
      when: 'Whenever the answer lists original rows rather than groups.',
    },
    {
      line: 3,
      what: 'Keeps every standard (type 0) order straight away.',
      why: 'Only type-1 orders can ever be dropped, so type-0 orders always belong in the answer.',
      how: 'Orders 401, 404 and 407 pass on this test alone, without looking at the subquery.',
      alternatives: 'order_type <> 1 says the same thing while the type is only ever 0 or 1.',
      tradeoff: 'Testing the cheap row condition first lets OR skip the subquery for these rows.',
      when: 'Rules of the form “keep X, and keep Y only if …”.',
    },
    {
      line: 4,
      what: 'Otherwise keeps the order only if the customer has no standard order anywhere.',
      why: 'A sample order is dropped exactly when its customer has at least one type-0 order.',
      how: 'Order 403 belongs to customer 75, who has no type-0 order, so NOT EXISTS is true and it stays.',
      alternatives: 'o.customer_id not in (select customer_id from orders where order_type = 0) gives the same result here because customer_id is never NULL.',
      tradeoff: 'NOT EXISTS is safe even if the subquery could return NULL; NOT IN is not.',
      when: 'Anti-joins: keep rows that have no partner meeting a condition.',
    },
    {
      line: 5,
      what: 'The subquery reads the orders table again, as z, to look at the customer’s other orders.',
      why: 'Whether a customer has a type-0 order is a fact about other rows of the same table.',
      how: 'For order 402 of customer 61, z scans the orders looking for customer 61’s orders.',
      alternatives: 'A window min(order_type) over (partition by customer_id) gives each row its customer’s lowest type.',
      tradeoff: 'The correlated form can be traced; the window form scans once.',
      when: 'Judging a row by facts about its siblings in the same table.',
    },
    {
      line: 6,
      what: 'Ties the subquery to the outer order’s customer.',
      why: 'Only the same customer’s standard orders decide whether this sample is dropped.',
      how: 'For order 402, z rows of customer 61 are 401, 402 and 405.',
      alternatives: 'Without this line the subquery would find any customer’s type-0 order, dropping every sample.',
      tradeoff: 'The correlation is what makes the test per customer.',
      when: 'Every correlated EXISTS needs a condition linking it to the outer row.',
    },
    {
      line: 7,
      what: 'Looks only for that customer’s standard orders.',
      why: 'The question is whether at least one type-0 order exists for this customer.',
      how: 'Customer 61 has order 401 of type 0, so EXISTS is true, NOT EXISTS is false and order 402 is dropped.',
      alternatives: 'min(z.order_type) = 0 in a scalar subquery asks the same thing.',
      tradeoff: 'EXISTS stops at the first match, so it never counts more than it needs.',
      when: 'Presence checks: has this customer ever done X?',
    },
    {
      line: 8,
      what: 'Lists the kept orders by order number.',
      why: 'Any order is accepted; order number makes the result easy to check.',
      how: 'The sample result reads 401, 403, 404, 406, 407.',
      alternatives: 'Ordering by customer_id groups each customer’s orders together.',
      tradeoff: 'Ordering is optional here and costs a small sort.',
      when: 'Presenting a filtered list for review.',
    },
  ],
  alternatives: [
    {
      name: 'Two disjoint sets with UNION ALL',
      sql: `select order_id, customer_id, order_type
from orders
where order_type = 0
union all
select order_id, customer_id, order_type
from orders
where customer_id not in (select customer_id from orders where order_type = 0)
order by order_id;`,
      verdict: 'equivalent',
      explanation: 'The first half is every standard order; the second half is every order of customers with no standard order, which can only be samples. The halves never overlap, so UNION ALL is safe.',
      readability: 'Reads as the two rules of the question, one per half.',
      performance: 'Scans orders more than once.',
      prefer: 'The reference for one SELECT; this form when explaining the two rules separately.',
    },
    {
      name: 'Customer’s lowest type with a window',
      sql: `select order_id, customer_id, order_type
from (select o.*, min(order_type) over (partition by customer_id) as lowest_type
      from orders o) t
where order_type = lowest_type
order by order_id;`,
      verdict: 'equivalent',
      explanation: 'A customer with any type-0 order has lowest type 0, so only their type-0 orders match; a customer with only samples has lowest type 1 and keeps them all.',
      readability: 'Compact, but relies on the types being only 0 and 1.',
      performance: 'One scan and one sort per customer.',
      prefer: 'When the table is large and types are known to be 0 and 1.',
    },
    {
      name: 'Keeping only standard orders',
      sql: `select order_id, customer_id, order_type
from orders
where order_type = 0
order by order_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'one-order-customers'],
      explanation: 'Customers who only ever placed sample orders lose all of them, but the question keeps those.',
      readability: 'The shortest possible filter.',
      performance: 'Cheapest, and wrong.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Uncorrelated NOT EXISTS',
      sql: `select o.order_id, o.customer_id, o.order_type
from orders o
where o.order_type = 0
   or not exists (select 1
                  from orders z
                  where z.order_type = 0)
order by o.order_id;`,
      errorPattern: null,
      differsOn: ['sample', 'one-order-customers'],
      what: 'No error, but every sample order disappears as soon as anybody has a standard order.',
      where: 'The subquery has no `z.customer_id = o.customer_id`.',
      why: 'Without the correlation, EXISTS asks whether any standard order exists in the whole table, which is the same answer for every row.',
      diagnose: 'A customer with only sample orders vanishes from the result.',
      fix: 'Add `z.customer_id = o.customer_id` to the subquery.',
      prevent: 'Make sure every correlated subquery mentions the outer alias.',
    },
    {
      name: 'An aggregate in WHERE',
      sql: `select order_id, customer_id, order_type
from orders
where order_type = min(order_type)
order by order_id;`,
      errorPattern: 'aggregate functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: '`min(order_type)` inside WHERE.',
      why: 'WHERE runs on single rows before any grouping, so it cannot use an aggregate.',
      diagnose: 'The error names WHERE and aggregate functions.',
      fix: 'Compute the minimum per customer in a subquery or a window, and compare with it.',
      prevent: 'Aggregates belong in SELECT and HAVING, or inside a subquery.',
    },
  ],
  experiments: [
    {
      name: 'Customer 75 places a standard order',
      hypothesis: 'One type-0 order for customer 75 removes both of its sample orders and adds the new order.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into orders (order_id, customer_id, order_type) values (408, 75, 0)'],
      why: 'Customer 75 now has a standard order, so NOT EXISTS becomes false for orders 403 and 406.',
      conclusion: 'Whether a row survives depends on other rows of the same customer, not only on itself.',
      changesResult: true,
    },
    {
      name: 'More samples for customer 61',
      hypothesis: 'Another sample order for customer 61 changes nothing in the result.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into orders (order_id, customer_id, order_type) values (409, 61, 1)'],
      why: 'Customer 61 already has a standard order, so the new sample is dropped like the others.',
      conclusion: 'Adding rows that the rule removes leaves the answer the same.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A print shop sends free sample orders (type 1) to new customers. Once a customer places a real order (type 0), their samples should no longer appear in the sales report.',
    statement: 'orders lists order_id, customer_id and order_type (0 or 1). Return every order except the type-1 orders of customers who have at least one type-0 order. Return order_id, customer_id and order_type in any order.',
    objective: 'Combine a row condition with a per-customer existence test using OR and NOT EXISTS.',
    assumptions: ['order_type is only 0 or 1.', 'customer_id is never NULL.', 'Whether the type-0 order came before or after the sample does not matter.'],
    intuition: 'A standard order always stays; a sample stays only when its customer never placed a standard order.',
    construction: ['Read every order.', 'Keep it if it is type 0.', 'Otherwise keep it only if NOT EXISTS a type-0 order of the same customer.'],
    processing: 'FROM orders o → WHERE: the type test, or else the correlated NOT EXISTS for that customer → SELECT → ORDER BY order_id.',
    complexity: 'For each sample order the subquery looks up the customer’s orders: O(n²) without an index, about O(n log n) with an index on customer_id.',
    mistakes: ['Dropping every type-1 order, including customers who have only samples.', 'Forgetting to correlate the subquery with the outer customer.', 'Using NOT IN on a column that could hold NULL.'],
    hints: ['Which orders can never be dropped?', 'For a sample order, what fact about its customer decides it?', 'How do you ask “no such row exists” in SQL?'],
    edgeCases: ['A customer with only sample orders keeps them all.', 'A customer with one order.', 'A sample placed before the first standard order is still dropped.', 'No orders: empty.'],
    practice: 'Return, per customer, how many orders were dropped by this rule.',
  },
};
