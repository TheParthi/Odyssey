import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select c.name as customer
from customers c
left join orders o on o.customer_id = c.id
where o.id is null
order by c.name;`;

export const customersWithoutOrders: SqlProblemDef = {
  id: 'customers-without-orders',
  title: 'Customers who never ordered',
  catalogueIds: ['lc183', 'tuf39'],
  interpreted: false,
  area: 11,
  concepts: ['LEFT JOIN … IS NULL (anti-join)', 'NOT EXISTS', 'NULL comparison', 'IS NULL vs = NULL'],
  tables: [
    {
      name: 'customers',
      meaning: 'One row per registered customer of an online bookshop.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Customer number.' },
        { name: 'name', type: 'text', meaning: 'Customer name.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'One row per order placed.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Order number.' },
        { name: 'customer_id', type: 'integer', references: 'customers.id', meaning: 'Who placed the order.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Farid ordered twice and Gita once; Hari and Ivy never ordered. Farid’s two orders must not make him appear, or appear twice.',
      rows: {
        customers: [
          [1, 'Farid'],
          [2, 'Gita'],
          [3, 'Hari'],
          [4, 'Ivy'],
        ],
        orders: [
          [100, 1],
          [101, 2],
          [102, 1],
        ],
      },
    },
    {
      id: 'all-ordered',
      name: 'Everybody ordered',
      why: 'Every customer has an order, so the correct answer is empty.',
      rows: {
        customers: [
          [1, 'Jay'],
          [2, 'Kim'],
        ],
        orders: [
          [200, 2],
          [201, 1],
        ],
      },
    },
    {
      id: 'no-orders',
      name: 'No orders yet',
      why: 'A shop that has just opened: every customer is a customer who never ordered.',
      rows: {
        customers: [
          [1, 'Lena'],
          [2, 'Moti'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: { columns: ['customer'], rows: [['Hari'], ['Ivy']] },
    'all-ordered': { columns: ['customer'], rows: [] },
    'no-orders': { columns: ['customer'], rows: [['Lena'], ['Moti']] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the name of each customer who survives the filter, under the heading customer.',
      why: 'The question asks who never ordered, by name.',
      how: 'After the join each customer without orders is exactly one row, so each name appears once.',
      alternatives: 'Also return `c.id` so two customers with the same name stay distinguishable.',
      tradeoff: 'Names alone match the question; ids make the list unambiguous.',
      when: 'Listing the members of a set that something is missing for.',
    },
    {
      line: 2,
      what: 'Starts from customers, the people we want to check.',
      why: 'A customer who never ordered exists only in this table.',
      how: 'Every customer row enters the join.',
      alternatives: 'Starting from orders cannot work: a customer without orders has no order row to start from.',
      tradeoff: 'The table that holds the candidates must be the preserved side.',
      when: 'Finding rows of one table with no partner in another.',
    },
    {
      line: 3,
      what: 'Pairs each customer with their orders, keeping customers who have none.',
      why: 'The customers with no partner are the ones the question wants, so they must not be dropped by the join.',
      how: 'Farid gets two rows (orders 100 and 102), Gita one, and Hari and Ivy one row each with NULL in every order column.',
      alternatives: '`where not exists (select 1 from orders …)` asks the same question without joining.',
      tradeoff: 'The anti-join shows the intermediate rows; NOT EXISTS states the intent more directly.',
      when: 'Any question of the form “which X has no Y”.',
    },
    {
      line: 4,
      what: 'Keeps only the rows where no order was found.',
      why: 'A NULL order id can only come from the LEFT JOIN’s “no match” row, because orders.id is a primary key and never NULL.',
      how: 'IS NULL is true for Hari and Ivy and false for every real order row, so Farid and Gita are removed.',
      alternatives: '`where o.customer_id is null` works too, since that column is also never NULL in a real order.',
      tradeoff: 'Test a column that cannot be NULL in real rows; testing a nullable column would confuse “no order” with “order with a missing value”.',
      when: 'Completing every LEFT JOIN anti-join.',
    },
    {
      line: 5,
      what: 'Sorts the names alphabetically and ends the statement.',
      why: 'A stable order is easier to read; the question itself accepts any order.',
      how: 'Applied to the remaining rows.',
      alternatives: 'Sort by id to follow registration order.',
      tradeoff: 'Alphabetical suits a person scanning names; id order suits a follow-up by number.',
      when: 'Any list read by a person.',
    },
  ],
  alternatives: [
    {
      name: 'NOT EXISTS',
      sql: `select c.name as customer
from customers c
where not exists (select 1 from orders o where o.customer_id = c.id)
order by c.name;`,
      verdict: 'equivalent',
      explanation: 'For each customer the subquery looks for any order; NOT EXISTS keeps the customers for whom it finds none.',
      readability: 'Reads like the question: customers for whom no order exists.',
      performance: 'PostgreSQL plans NOT EXISTS as an anti-join too; it can stop at the first order found.',
      prefer: 'Either. NOT EXISTS is the clearest once subqueries are familiar.',
    },
    {
      name: 'NOT IN',
      sql: `select c.name as customer
from customers c
where c.id not in (select customer_id from orders)
order by c.name;`,
      verdict: 'equivalent',
      explanation: 'Same rows here, because orders.customer_id is never NULL. If it could be NULL, NOT IN would return nothing at all.',
      readability: 'Short and readable.',
      performance: 'Usually planned less well than NOT EXISTS on large tables.',
      prefer: 'NOT EXISTS, which has no NULL trap.',
    },
  ],
  debugging: [
    {
      name: 'Comparing with = NULL',
      sql: `select c.name as customer
from customers c
left join orders o on o.customer_id = c.id
where o.id = null
order by c.name;`,
      errorPattern: null,
      differsOn: ['sample', 'no-orders'],
      what: 'No error, and no rows at all.',
      where: 'WHERE: `o.id = null`.',
      why: 'Comparing anything with NULL using = gives NULL (unknown), never true, so WHERE keeps nothing.',
      diagnose: 'A filter that should match something returns nothing: look for = NULL or <> NULL.',
      fix: 'Write `o.id is null`.',
      prevent: 'Test for missing values only with IS NULL and IS NOT NULL.',
    },
    {
      name: 'WHERE before the join',
      sql: `select c.name as customer
from customers c
where o.id is null
left join orders o on o.customer_id = c.id;`,
      errorPattern: 'syntax error at or near "left"',
      what: 'PostgreSQL refuses the statement.',
      where: 'The word `left` after the WHERE clause.',
      why: 'Joins belong to the FROM clause; once WHERE has started, FROM is over.',
      diagnose: 'A syntax error at a clause keyword usually means the clauses are out of order.',
      fix: 'Write FROM and all its joins first, then WHERE.',
      prevent: 'Keep the clause order: SELECT, FROM (with joins), WHERE, GROUP BY, HAVING, ORDER BY.',
    },
  ],
  experiments: [
    {
      name: 'Look before filtering',
      hypothesis: 'Without the WHERE, the join returns one row per order plus one row per customer without orders.',
      caseId: 'sample',
      before: `select c.name, o.id as order_id
from customers c
left join orders o on o.customer_id = c.id
order by c.name, o.id;`,
      after: REFERENCE,
      why: 'Farid has two rows, Gita one, and Hari and Ivy one each with a NULL order id; the WHERE keeps the NULL ones.',
      conclusion: 'The anti-join is a LEFT JOIN followed by keeping the rows it padded with NULL.',
      changesResult: true,
    },
    {
      name: 'Hari places an order',
      hypothesis: 'One new order for Hari removes him from the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into orders (id, customer_id) values (103, 3)'],
      why: 'Hari now has a matching order row, so no NULL row is produced for him.',
      conclusion: 'One order is enough to leave the never-ordered list.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'An online bookshop wants to send a welcome discount to registered customers who have never placed an order.',
    statement: 'Return the name of every customer who has no order at all. Any order of rows is accepted.',
    objective: 'Find rows with no partner in another table using LEFT JOIN … IS NULL, and see the NOT EXISTS form.',
    assumptions: ['Every order belongs to an existing customer.', 'orders.id is never NULL.'],
    intuition: 'Pair every customer with their orders; the customers left holding nothing are the answer.',
    construction: ['LEFT JOIN customers to orders.', 'Look at the rows: who has NULL order columns?', 'Keep those rows with IS NULL.', 'Return the names.'],
    processing: 'Logically: FROM customers → LEFT JOIN orders (customers without orders get NULLs) → WHERE keeps the NULL rows → SELECT name → ORDER BY name.',
    complexity: 'One anti-join: a hash join is about O(n + m).',
    mistakes: ['Writing = NULL instead of IS NULL.', 'Using an inner join, which can never produce the unmatched rows.', 'Testing a nullable column for NULL.'],
    hints: ['Which customers have no row in orders?', 'What does the LEFT JOIN put in the order columns for them?', 'How do you test for that value?'],
    edgeCases: ['A customer with several orders is excluded once, not listed.', 'Everyone ordered: empty answer.', 'No orders at all: every customer.'],
    practice: 'Return the customers who placed exactly one order.',
  },
};
