import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select c.name as customer_name, o.customer_id, o.order_id, o.order_date
from customers c
join orders o on o.customer_id = c.customer_id
where (select count(*) from orders n where n.customer_id = o.customer_id and n.order_date > o.order_date) < 3
order by c.name, o.customer_id, o.order_date desc;`;

export const recentThreeOrders: SqlProblemDef = {
  id: 'recent-three-orders',
  title: 'Each customer’s three most recent orders',
  catalogueIds: ['lc1532'],
  interpreted: false,
  area: 14,
  concepts: ['top N per group by counting newer rows', 'a correlated COUNT in WHERE', 'ROW_NUMBER as the window version', 'a three-key ORDER BY with one key descending', 'inner join drops customers without orders'],
  tables: [
    {
      name: 'customers',
      meaning: 'Customers of a neighbourhood bakery’s pre-order service.',
      columns: [
        { name: 'customer_id', type: 'integer', primaryKey: true, meaning: 'Customer number.' },
        { name: 'name', type: 'text', meaning: 'The customer’s first name; two customers may share one.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'Pre-orders placed with the bakery. A customer places at most one order per day.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Order number.' },
        { name: 'order_date', type: 'date', meaning: 'The day the order was placed.' },
        { name: 'customer_id', type: 'integer', references: 'customers.customer_id', meaning: 'The customer who placed the order.' },
        { name: 'cost', type: 'integer', meaning: 'Order total in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Meera has five orders and only her three latest (22, 19, 17) are kept; Arjun has two and Kavya three, so all of theirs appear; Rohan never ordered and does not appear.',
      rows: {
        customers: [
          [1, 'Meera'],
          [2, 'Arjun'],
          [3, 'Kavya'],
          [4, 'Rohan'],
        ],
        orders: [
          [11, '2024-01-05', 1, 340],
          [12, '2024-01-08', 2, 250],
          [13, '2024-01-10', 3, 610],
          [14, '2024-01-19', 1, 120],
          [16, '2024-01-28', 3, 180],
          [17, '2024-02-02', 1, 560],
          [19, '2024-02-11', 1, 90],
          [20, '2024-02-14', 2, 75],
          [21, '2024-02-20', 3, 330],
          [22, '2024-02-25', 1, 410],
        ],
      },
    },
    {
      id: 'same-name-month-ends',
      name: 'Two customers called Nila, orders on month ends',
      why: 'Customers 5 and 7 are both Nila, so customer_id must break the name tie; Nila 7’s oldest order (2023-12-31) is dropped while 2024-02-29, 2024-01-31 and 2024-01-01 stay; Asha has a single order.',
      rows: {
        customers: [
          [5, 'Nila'],
          [6, 'Asha'],
          [7, 'Nila'],
        ],
        orders: [
          [31, '2024-02-29', 7, 220],
          [32, '2023-12-31', 7, 480],
          [33, '2024-03-01', 5, 150],
          [34, '2024-01-01', 7, 95],
          [35, '2024-02-29', 6, 310],
          [36, '2024-01-31', 7, 260],
          [37, '2023-12-31', 5, 400],
          [38, '2024-02-29', 5, 135],
        ],
      },
    },
    {
      id: 'no-orders-yet',
      name: 'Customers but no orders',
      why: 'Three customers have signed up but nobody has ordered yet, so there are no orders to list and the answer is empty.',
      rows: {
        customers: [
          [1, 'Meera'],
          [2, 'Arjun'],
          [3, 'Kavya'],
        ],
        orders: [],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer_name', 'customer_id', 'order_id', 'order_date'],
      rows: [['Arjun', 2, 20, '2024-02-14'], ['Arjun', 2, 12, '2024-01-08'], ['Kavya', 3, 21, '2024-02-20'], ['Kavya', 3, 16, '2024-01-28'], ['Kavya', 3, 13, '2024-01-10'], ['Meera', 1, 22, '2024-02-25'], ['Meera', 1, 19, '2024-02-11'], ['Meera', 1, 17, '2024-02-02']],
    },
    'same-name-month-ends': {
      columns: ['customer_name', 'customer_id', 'order_id', 'order_date'],
      rows: [['Asha', 6, 35, '2024-02-29'], ['Nila', 5, 33, '2024-03-01'], ['Nila', 5, 38, '2024-02-29'], ['Nila', 5, 37, '2023-12-31'], ['Nila', 7, 31, '2024-02-29'], ['Nila', 7, 36, '2024-01-31'], ['Nila', 7, 34, '2024-01-01']],
    },
    'no-orders-yet': {
      columns: ['customer_name', 'customer_id', 'order_id', 'order_date'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the customer’s name, number, and the order’s number and date.',
      why: 'These are the four columns the question asks for, with name renamed to customer_name.',
      how: 'Meera’s latest order shows as (Meera, 1, 22, 2024-02-25).',
      alternatives: 'Including cost would help checking but changes the shape of the answer.',
      tradeoff: 'Return exactly the requested columns, named as requested.',
      when: 'Whenever the output columns are fixed by the question.',
    },
    {
      line: 2,
      what: 'Reads the customers, calling the table `c`.',
      why: 'The customer’s name lives only in customers, and it is the first sort key.',
      how: 'Four customers in the sample: Meera, Arjun, Kavya and Rohan.',
      alternatives: 'Starting from orders and joining customers gives the same rows.',
      tradeoff: 'The order of tables in an inner join does not change the result.',
      when: 'Reports that need a descriptive column from a lookup table.',
    },
    {
      line: 3,
      what: 'Pairs every customer with each of their orders, dropping customers without orders.',
      why: 'Only customers who ordered have recent orders to show, so an inner join is right.',
      how: 'Meera gets five rows, Arjun two, Kavya three; Rohan has no match and disappears.',
      alternatives: 'A LEFT JOIN would keep Rohan with NULL order columns, which the question does not want.',
      tradeoff: 'The inner join quietly removes the customers who have nothing to list.',
      when: 'Listing child rows together with their parent’s details.',
    },
    {
      line: 4,
      what: 'Keeps an order only if fewer than three of the same customer’s orders are newer.',
      why: 'The three most recent orders are exactly those with 0, 1 or 2 newer orders; one order per day means no date ties.',
      how: 'Meera’s order 17 (2024-02-02) has two newer orders (19 and 22), so it stays; order 14 has three newer orders and is dropped.',
      alternatives: 'row_number() over (partition by customer_id order by order_date desc) <= 3 does this with a window.',
      tradeoff: 'Counting newer rows is drawable but runs a subquery per order; the window sorts once.',
      when: 'Top-N-per-group questions where window functions are not wanted.',
    },
    {
      line: 5,
      what: 'Sorts by name, then customer number, then newest order first, and ends the statement.',
      why: 'The question fixes this order; customer_id separates two customers who share a name.',
      how: 'Arjun comes before Kavya and Meera, and Meera’s orders are listed 22, 19, 17.',
      alternatives: 'Ordering by customer_id first would put Meera (1) before Arjun (2), which is wrong.',
      tradeoff: 'One order per customer per day makes this three-key order fully deterministic.',
      when: 'Whenever a stated multi-key order must be reproduced exactly.',
    },
  ],
  alternatives: [
    {
      name: 'ROW_NUMBER per customer',
      sql: `select customer_name, customer_id, order_id, order_date
from (
  select c.name as customer_name, o.customer_id, o.order_id, o.order_date,
         row_number() over (partition by o.customer_id order by o.order_date desc) as rn
  from customers c
  join orders o on o.customer_id = c.customer_id
) ranked
where rn <= 3
order by customer_name, customer_id, order_date desc;`,
      verdict: 'equivalent',
      explanation: 'Numbers each customer’s orders from newest to oldest and keeps numbers 1 to 3.',
      readability: 'The standard window pattern for “top N per group”.',
      performance: 'One sort per customer instead of a count per order.',
      prefer: 'This on large tables; the correlated count when the steps should be traced.',
    },
    {
      name: 'Oldest three instead of newest',
      sql: `select c.name as customer_name, o.customer_id, o.order_id, o.order_date
from customers c
join orders o on o.customer_id = c.customer_id
where (select count(*) from orders n where n.customer_id = o.customer_id and n.order_date < o.order_date) < 3
order by c.name, o.customer_id, o.order_date desc;`,
      verdict: 'differs',
      differsOn: ['sample', 'same-name-month-ends'],
      explanation: 'Counting older orders instead of newer ones keeps each customer’s first three orders.',
      readability: 'One character away from the reference.',
      performance: 'The same.',
      prefer: 'The reference: the question asks for the most recent orders.',
    },
  ],
  debugging: [
    {
      name: 'LIMIT 3 on the whole result',
      sql: `select c.name as customer_name, o.customer_id, o.order_id, o.order_date
from customers c
join orders o on o.customer_id = c.customer_id
order by c.name, o.customer_id, o.order_date desc
limit 3;`,
      errorPattern: null,
      differsOn: ['sample', 'same-name-month-ends'],
      what: 'No error; only three rows come back in total.',
      where: '`limit 3` applies to the whole result, not to each customer.',
      why: 'LIMIT cuts the final sorted list once, so only the first customer’s orders appear.',
      diagnose: 'Only one or two customers appear, however many have ordered.',
      fix: 'Limit per customer: count newer orders, or number them with ROW_NUMBER partitioned by customer.',
      prevent: 'Ask whether “top 3” means overall or per group before writing LIMIT.',
    },
    {
      name: 'A window function in WHERE',
      sql: `select c.name as customer_name, o.customer_id, o.order_id, o.order_date
from customers c
join orders o on o.customer_id = c.customer_id
where row_number() over (partition by o.customer_id order by o.order_date desc) <= 3
order by c.name, o.customer_id, o.order_date desc;`,
      errorPattern: 'window functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: '`row_number() over (…)` inside WHERE.',
      why: 'Window functions are computed after WHERE has filtered the rows, so WHERE cannot use them.',
      diagnose: 'A “window functions are not allowed in WHERE” error.',
      fix: 'Compute the row number in a subquery and filter on it outside, or use the correlated count.',
      prevent: 'Remember the logical order: FROM, WHERE, GROUP BY, HAVING, window functions, SELECT, ORDER BY.',
    },
  ],
  experiments: [
    {
      name: 'Meera orders again',
      hypothesis: 'A new order from Meera pushes her oldest kept order (17) out of the top three.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, order_date, customer_id, cost) values (23, '2024-03-04', 1, 210)"],
      why: 'Order 17 now has three newer orders (19, 22, 23), so the count is 3 and it fails the filter.',
      conclusion: 'The window of three moves forward as new orders arrive.',
      changesResult: true,
    },
    {
      name: 'Dropping customer_id from the sort',
      hypothesis: 'When every customer has a different name, sorting by name and date alone gives the same order.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select c.name as customer_name, o.customer_id, o.order_id, o.order_date
from customers c
join orders o on o.customer_id = c.customer_id
where (select count(*) from orders n where n.customer_id = o.customer_id and n.order_date > o.order_date) < 3
order by c.name, o.order_date desc;`,
      why: 'Arjun, Kavya and Meera have distinct names, so customer_id never has to break a tie in the sample.',
      conclusion: 'The extra key is needed only for same-name customers, which is why the second case has two Nilas.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A neighbourhood bakery wants a quick reminder sheet listing each regular customer’s last three pre-orders, so staff can suggest a repeat.',
    statement: 'Return customer_name, customer_id, order_id and order_date for each customer’s three most recent orders (all of their orders if they have fewer than three). Order by customer_name, then customer_id, then order_date from newest to oldest.',
    objective: 'Select the top N rows per group by counting newer rows, and reproduce a three-key ordering with one key descending.',
    assumptions: ['A customer places at most one order per day, so order dates never tie within a customer.', 'Customers who never ordered do not appear.'],
    intuition: 'An order is among a customer’s three most recent if at most two of that customer’s orders are newer than it.',
    construction: ['Join customers to their orders.', 'For each order, count the same customer’s newer orders.', 'Keep orders with fewer than three newer ones.', 'Sort by name, customer_id and date descending.'],
    processing: 'FROM customers JOIN orders → WHERE correlated COUNT of newer orders < 3 → SELECT the four columns → ORDER BY name, customer_id, order_date DESC.',
    complexity: 'O(n²) per customer for the correlated count without an index; the ROW_NUMBER form sorts once, O(n log n).',
    mistakes: ['LIMIT 3 on the whole result.', 'Putting ROW_NUMBER directly in WHERE.', 'Counting older orders and returning the first three.', 'Forgetting customer_id as a tiebreak for equal names.'],
    hints: ['How many newer orders can the third most recent order have?', 'Does LIMIT know about customers?', 'What if two customers have the same name?'],
    edgeCases: ['Fewer than three orders: all kept.', 'Exactly three: all kept.', 'Two customers with the same name.', 'Customers with no orders: absent.', 'No orders at all: empty.'],
    postgresNotes: ['PostgreSQL and MySQL 8 both allow ROW_NUMBER, but neither allows it in WHERE; MySQL 5.7 had no window functions, which is why counting newer rows is a common portable form.'],
    practice: 'Also show each customer’s total spend over those three orders on every row.',
  },
};
