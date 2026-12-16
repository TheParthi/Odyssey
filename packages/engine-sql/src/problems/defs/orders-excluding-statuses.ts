import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select order_id, customer_id, status
from orders
where status not in ('Cancelled', 'Returned')
order by order_id;`;

export const ordersExcludingStatuses: SqlProblemDef = {
  id: 'orders-excluding-statuses',
  title: 'Orders that were not cancelled or returned',
  catalogueIds: ['tuf77'],
  interpreted: false,
  area: 7,
  concepts: ['NOT IN with a list of values', 'NOT IN as a chain of <> joined by AND', 'exclusion list against inclusion list', 'a NULL inside a NOT IN list'],
  tables: [
    {
      name: 'orders',
      meaning: 'One row per order placed with an online plant nursery.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'The order.' },
        { name: 'customer_id', type: 'integer', meaning: 'The customer who placed it.' },
        { name: 'status', type: 'text', meaning: 'Where the order stands, such as Pending, Processing, Shipped, Completed, Cancelled or Returned; never NULL.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'One order was cancelled and one returned, so they are left out; the completed, shipped and pending orders are listed.',
      rows: {
        orders: [
          [101, 7, 'Completed'],
          [102, 7, 'Cancelled'],
          [103, 9, 'Shipped'],
          [104, 12, 'Returned'],
          [105, 9, 'Pending'],
        ],
      },
    },
    {
      id: 'nothing-excluded',
      name: 'No unwanted statuses, and one new status',
      why: 'No order is cancelled or returned, so every order is listed, including one whose status, On hold, is not among the usual ones: an exclusion list keeps it.',
      rows: {
        orders: [
          [201, 3, 'Processing'],
          [202, 4, 'On hold'],
          [203, 3, 'Shipped'],
        ],
      },
    },
    {
      id: 'all-excluded',
      name: 'Every order cancelled or returned',
      why: 'A bad week: each order was cancelled or returned, so nothing is listed, an empty result.',
      rows: {
        orders: [
          [301, 5, 'Cancelled'],
          [302, 6, 'Returned'],
          [303, 5, 'Returned'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['order_id', 'customer_id', 'status'],
      rows: [
        [101, 7, 'Completed'],
        [103, 9, 'Shipped'],
        [105, 9, 'Pending'],
      ],
    },
    'nothing-excluded': {
      columns: ['order_id', 'customer_id', 'status'],
      rows: [
        [201, 3, 'Processing'],
        [202, 4, 'On hold'],
        [203, 3, 'Shipped'],
      ],
    },
    'all-excluded': { columns: ['order_id', 'customer_id', 'status'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each listed order’s id, customer and status.',
      why: 'The task asks for these three columns, and showing the status lets a reader confirm each row was rightly kept.',
      how: 'Three columns from orders, in the order the task names them.',
      alternatives: 'Return only order_id when the list feeds another query.',
      tradeoff: 'Extra columns make the list checkable by eye at no real cost.',
      when: 'Listing the rows that pass a filter.',
    },
    {
      line: 2,
      what: 'Reads every order the nursery has.',
      why: 'Each order is judged on its own status; no other table is involved.',
      how: 'All rows go to the WHERE on the next line.',
      alternatives: 'A view of open orders could hide the unwanted statuses for every report at once.',
      tradeoff: 'A view keeps the rule in one place but hides it from the person reading this query.',
      when: 'A row filter on a single table.',
    },
    {
      line: 3,
      what: 'Keeps orders whose status is neither Cancelled nor Returned.',
      why: 'The nursery wants the orders that are still, or were successfully, going through.',
      how: 'status NOT IN (a, b) means status <> a AND status <> b. The comparison is exact text, so the capital letters must match what is stored.',
      alternatives: 'status <> \'Cancelled\' and status <> \'Returned\' spells it out; status <> all (array[\'Cancelled\', \'Returned\']) uses an array.',
      tradeoff: 'NOT IN is the shortest and grows easily to more values; it misbehaves if the list ever contains a NULL.',
      when: 'Excluding a short, fixed set of values.',
    },
    {
      line: 4,
      what: 'Sorts by order id and ends the statement.',
      why: 'Any order is accepted; numbering order is the easiest to check.',
      how: 'Applied to the rows the WHERE kept.',
      alternatives: 'Sort by status to group orders at the same stage.',
      tradeoff: 'Sorting is cheap here and can be dropped when order does not matter.',
      when: 'Presenting a filtered list to a person.',
    },
  ],
  alternatives: [
    {
      name: 'Two inequalities joined with AND',
      sql: `select order_id, customer_id, status
from orders
where status <> 'Cancelled' and status <> 'Returned'
order by order_id;`,
      verdict: 'equivalent',
      explanation: 'NOT IN over a list is defined as a chain of <> comparisons joined by AND, so the two keep the same rows on every case.',
      readability: 'Clear for two values; grows long with more.',
      performance: 'Identical: PostgreSQL treats both as the same test.',
      prefer: 'The reference for a list; this form when teaching what NOT IN means.',
    },
    {
      name: 'List the wanted statuses instead',
      sql: `select order_id, customer_id, status
from orders
where status in ('Pending', 'Processing', 'Shipped', 'Completed')
order by order_id;`,
      verdict: 'differs',
      differsOn: ['nothing-excluded'],
      explanation: 'An inclusion list drops any status it does not name. On hold is in no list, so order 202 is lost; where every status is one of the usual six, the two agree.',
      readability: 'Reads well, but answers a different question: “which orders are in these stages”.',
      performance: 'The same.',
      prefer: 'The reference: the task says what to exclude, and new statuses should not silently vanish.',
    },
  ],
  debugging: [
    {
      name: 'Statuses without quotes',
      sql: `select order_id, customer_id, status
from orders
where status not in (Cancelled, Returned);`,
      errorPattern: 'column "cancelled" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'Line 3: Cancelled and Returned have no quotes.',
      why: 'Without quotes a word is read as a column name, folded to lower case; orders has no column called cancelled.',
      diagnose: 'An error about a column whose name is one of your values.',
      fix: 'Put each value in single quotes: (\'Cancelled\', \'Returned\').',
      prevent: 'Text values always take single quotes.',
    },
    {
      name: 'OR instead of AND',
      sql: `select order_id, customer_id, status
from orders
where status <> 'Cancelled' or status <> 'Returned'
order by order_id;`,
      errorPattern: null,
      differsOn: ['sample', 'all-excluded'],
      what: 'No error; every order is listed, the cancelled and returned ones included.',
      where: 'Line 3: the two inequalities are joined by OR.',
      why: 'A Cancelled order is not Returned, so the second test is true; every status differs from at least one of the two values, so OR keeps every row.',
      diagnose: 'A filter that keeps every row is a sign the condition is always true.',
      fix: 'Join the inequalities with AND, or write NOT IN.',
      prevent: '“Neither A nor B” is “not A AND not B”.',
    },
  ],
  experiments: [
    {
      name: 'An order is returned',
      hypothesis: 'Marking the shipped order as returned removes it from the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update orders set status = 'Returned' where order_id = 103"],
      why: 'Order 103 now has a status on the exclusion list, so NOT IN rejects it and two orders remain.',
      conclusion: 'The list follows the current status of each order.',
      changesResult: true,
    },
    {
      name: 'A NULL in the list',
      hypothesis: 'Adding NULL to the NOT IN list makes the query return nothing at all.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select order_id, customer_id, status
from orders
where status not in ('Cancelled', 'Returned', null)
order by order_id;`,
      why: 'NOT IN becomes … AND status <> NULL, and a comparison with NULL is never true, so no row can pass: the result is empty.',
      conclusion: 'Never let a NULL into a NOT IN list; with a subquery, filter its NULLs out or use NOT EXISTS.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'An online plant nursery wants a list of orders that are going through — anything not cancelled and not returned — to plan the week’s packing and follow-ups.',
    statement: 'Return order_id, customer_id and status of every order whose status is not Cancelled and not Returned, using NOT IN. Any order is accepted.',
    objective: 'Exclude a fixed set of values with NOT IN, and know what it means in terms of <> and AND.',
    assumptions: ['status is never NULL.', 'Statuses are stored with a capital first letter, exactly as listed; the comparison is case-sensitive.', 'Other statuses than the usual six may appear and should be listed.'],
    intuition: 'Read each order’s status; if it is one of the two unwanted words, skip the order, otherwise list it.',
    construction: ['Select the three columns from orders.', 'Write the unwanted values as a quoted list.', 'Keep rows whose status is NOT IN that list.', 'Check an order with an unusual status by hand.'],
    processing: 'Logically: FROM orders → WHERE keeps rows whose status matches neither value → SELECT the three columns → ORDER BY order_id.',
    complexity: 'Each row is compared with a two-value list once: O(n).',
    mistakes: ['Joining two <> tests with OR, which keeps everything.', 'Forgetting the quotes around the values.', 'Writing the values in a different case from the stored data.'],
    hints: ['How do you say “not one of these values” in SQL?', 'What does NOT IN expand to?', 'Should an order with a status you have never seen be listed?'],
    edgeCases: ['A status outside the usual list is kept.', 'No unwanted statuses: every order is listed.', 'Every order cancelled or returned: an empty result.'],
    postgresNotes: [
      'The source names the table Orders; unquoted identifiers fold to lower case in PostgreSQL, so Odyssey uses orders.',
      'Text comparison in PostgreSQL is case-sensitive, so \'cancelled\' would not match \'Cancelled\'; MySQL’s default collations ignore case.',
      'If status could be NULL, status NOT IN (…) would be unknown for that row and the row would be dropped; add OR status IS NULL to keep such rows.',
    ],
    practice: 'Count the orders of each customer that were not cancelled or returned, keeping only customers with at least two such orders.',
  },
};
