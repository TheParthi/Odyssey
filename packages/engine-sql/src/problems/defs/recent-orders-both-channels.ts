import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select order_id, order_date, amount
from online_orders
where order_date >= date '2023-01-01'
union
select order_id, order_date, amount
from store_orders
where order_date >= date '2023-01-01'
order by amount desc;`;

export const recentOrdersBothChannels: SqlProblemDef = {
  id: 'recent-orders-both-channels',
  title: 'Recent orders from the shop and the website',
  catalogueIds: ['tuf59'],
  interpreted: false,
  area: 14,
  concepts: ['UNION removes rows that appear in both sources', 'a WHERE belongs to one SELECT of a union', 'ORDER BY sorts the whole union', 'inclusive date cut-off'],
  tables: [
    {
      name: 'online_orders',
      meaning: 'Orders placed on a bike shop’s website. An order that was later also entered at the till appears in both tables with the same values.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'The order number, shared by both systems.' },
        { name: 'order_date', type: 'date', meaning: 'Day the order was placed.' },
        { name: 'amount', type: 'integer', meaning: 'Order total, in whole currency units.' },
      ],
    },
    {
      name: 'store_orders',
      meaning: 'Orders entered at the shop’s till.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'The order number, shared by both systems.' },
        { name: 'order_date', type: 'date', meaning: 'Day the order was placed.' },
        { name: 'amount', type: 'integer', meaning: 'Order total, in whole currency units.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Order 103 is in both systems and must appear once; order 102 is from 2022 and is left out; the rest are sorted by amount, largest first.',
      rows: {
        online_orders: [
          [101, '2023-02-14', 620],
          [102, '2022-11-30', 450],
          [103, '2023-03-01', 1180],
        ],
        store_orders: [
          [103, '2023-03-01', 1180],
          [104, '2023-04-22', 275],
        ],
      },
    },
    {
      id: 'new-year',
      name: 'Orders either side of New Year',
      why: 'An order on 2023-01-01 itself counts (“on or after”); one on 2022-12-31 does not.',
      rows: {
        online_orders: [
          [201, '2022-12-31', 900],
          [202, '2023-01-01', 340],
        ],
        store_orders: [[203, '2023-01-01', 515]],
      },
    },
    {
      id: 'old-only',
      name: 'Only last year’s orders',
      why: 'Every order is from before 2023, so nothing is recent: an empty result.',
      rows: {
        online_orders: [[301, '2022-06-10', 150]],
        store_orders: [[302, '2022-08-19', 820]],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  traceRefused: 'This statement is not a single SELECT',
  expected: {
    sample: {
      columns: ['order_id', 'order_date', 'amount'],
      rows: [
        [103, '2023-03-01', 1180],
        [101, '2023-02-14', 620],
        [104, '2023-04-22', 275],
      ],
    },
    'new-year': {
      columns: ['order_id', 'order_date', 'amount'],
      rows: [
        [203, '2023-01-01', 515],
        [202, '2023-01-01', 340],
      ],
    },
    'old-only': { columns: ['order_id', 'order_date', 'amount'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Names the three columns of the website half, in the order the answer needs.',
      why: 'The report shows each order’s number, date and amount.',
      how: 'These names and positions become the result’s columns; the second half must line up with them by position.',
      alternatives: 'select * works only while both tables keep the same columns in the same order.',
      tradeoff: 'An explicit list is safer when a table later gains a column.',
      when: 'The first SELECT of any union.',
    },
    {
      line: 2,
      what: 'Reads the website’s orders.',
      why: 'Online orders are one of the two sources of the report.',
      how: 'Every row of online_orders is offered to the WHERE on the next line.',
      alternatives: 'A view that already combines both channels would hide the union, at the cost of one more object to maintain.',
      tradeoff: 'Reading the table directly keeps the query self-contained.',
      when: 'Naming the first source of a union.',
    },
    {
      line: 3,
      what: 'Keeps only website orders placed on or after 1 January 2023.',
      why: 'The report is about recent orders, and the cut-off day itself counts.',
      how: 'This WHERE belongs to the first SELECT only. >= keeps 2023-01-01; date \'2023-01-01\' makes the literal a real date.',
      alternatives: 'Filter once, after the union, by wrapping the union in a subquery; the answer is the same.',
      tradeoff: 'Filtering each half early means fewer rows to de-duplicate; filtering once is shorter to write.',
      when: 'Any cut-off on a date column.',
    },
    {
      line: 4,
      what: 'Stacks the shop’s recent orders under the website’s and removes rows that appear twice.',
      why: 'An order entered in both systems is one order and must be listed once.',
      how: 'UNION compares whole rows: order 103 has the same number, date and amount in both tables, so one copy survives.',
      alternatives: 'UNION ALL would list order 103 twice.',
      tradeoff: 'UNION must sort or hash to find duplicates; that work is the price of the right answer here.',
      when: 'Merging two systems that can hold the same record.',
    },
    {
      line: 5,
      what: 'Names the same three columns for the shop half.',
      why: 'Both halves must produce rows of the same shape.',
      how: 'Same order, same types: integer, date, integer.',
      alternatives: 'Listing amount before order_date would make PostgreSQL refuse the union, because a date cannot sit in an integer column.',
      tradeoff: 'Positions, not names, decide which values line up.',
      when: 'Every later SELECT of a union.',
    },
    {
      line: 6,
      what: 'Reads the shop’s till orders.',
      why: 'In-store orders are the second source.',
      how: 'Every row of store_orders is offered to its own WHERE on the next line.',
      alternatives: 'There is no join here: the two tables are combined by stacking, not by matching.',
      tradeoff: 'A join would pair orders across systems, which is not what the report asks.',
      when: 'Naming the second source of a union.',
    },
    {
      line: 7,
      what: 'Keeps only till orders placed on or after 1 January 2023.',
      why: 'The first WHERE does not reach this half; without this line old shop orders would slip in.',
      how: 'Each SELECT of a union has its own WHERE, applied before the halves are combined.',
      alternatives: 'One WHERE after the union, inside a subquery, would cover both halves at once.',
      tradeoff: 'Repeating the filter is easy to forget in one half; a single outer filter cannot be forgotten.',
      when: 'Applying the same rule to every source of a union.',
    },
    {
      line: 8,
      what: 'Sorts the combined orders by amount, largest first, and ends the statement.',
      why: 'The report lists the biggest recent orders first.',
      how: 'ORDER BY after the last SELECT sorts the whole union. The datasets have no two kept orders with the same amount, so the order is fully fixed; the source names no tie-break.',
      alternatives: 'order by amount desc, order_id would fix the order even when amounts tie.',
      tradeoff: 'A tie-break makes the result repeatable; the question does not ask for one.',
      when: 'Ranking a combined list by a value.',
    },
  ],
  alternatives: [
    {
      name: 'Filter once, after the union',
      sql: `select order_id, order_date, amount
from (
  select order_id, order_date, amount from online_orders
  union
  select order_id, order_date, amount from store_orders
) as orders
where order_date >= date '2023-01-01'
order by amount desc;`,
      verdict: 'equivalent',
      explanation: 'Combining first and filtering afterwards keeps the same rows, because the filter looks only at each row’s own date.',
      readability: 'The cut-off is written once, so it cannot be forgotten in one half.',
      performance: 'PostgreSQL can push the filter into both halves itself; compare the plans.',
      prefer: 'Either; the subquery form is safer when there are many sources.',
    },
    {
      name: 'UNION ALL',
      sql: `select order_id, order_date, amount
from online_orders
where order_date >= date '2023-01-01'
union all
select order_id, order_date, amount
from store_orders
where order_date >= date '2023-01-01'
order by amount desc;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Order 103 is in both systems, so UNION ALL lists it twice. The other datasets have no shared order, so the two agree there.',
      readability: 'Identical apart from one word.',
      performance: 'Cheaper, and wrong when the systems overlap.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'The cut-off written only once, in the second half',
      sql: `select order_id, order_date, amount
from online_orders
union
select order_id, order_date, amount
from store_orders
where order_date >= date '2023-01-01'
order by amount desc;`,
      errorPattern: null,
      differsOn: ['sample', 'new-year', 'old-only'],
      what: 'No error; old website orders appear in the report.',
      where: 'The website half has no WHERE.',
      why: 'A WHERE written after the last SELECT belongs to that SELECT, not to the whole union.',
      diagnose: 'Look for a 2022 date in the result and ask which half let it in.',
      fix: 'Repeat the WHERE in every half, or filter once around the whole union.',
      prevent: 'Read a union as separate queries glued together; each needs its own filter.',
    },
    {
      name: 'Strictly after New Year’s Day',
      sql: `select order_id, order_date, amount
from online_orders
where order_date > date '2023-01-01'
union
select order_id, order_date, amount
from store_orders
where order_date > date '2023-01-01'
order by amount desc;`,
      errorPattern: null,
      differsOn: ['new-year'],
      what: 'No error; orders placed on 1 January 2023 go missing.',
      where: 'Both WHERE clauses: > instead of >=.',
      why: '“On or after” includes the day itself.',
      diagnose: 'Test an order dated exactly on the cut-off.',
      fix: 'Use >=.',
      prevent: 'Translate “on or after” to >= and “after” to >.',
    },
  ],
  experiments: [
    {
      name: 'UNION or UNION ALL for overlapping systems',
      hypothesis: 'UNION ALL adds one row for each order that is in both systems.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select order_id, order_date, amount
from online_orders
where order_date >= date '2023-01-01'
union all
select order_id, order_date, amount
from store_orders
where order_date >= date '2023-01-01'
order by amount desc;`,
      why: 'Order 103 is identical in both tables and appears twice after UNION ALL.',
      conclusion: 'When two systems can record the same order, UNION gives each order once.',
      changesResult: true,
    },
    {
      name: 'The same order with a different total',
      hypothesis: 'If the till records order 101 with a different amount, UNION no longer treats it as a duplicate.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into store_orders (order_id, order_date, amount) values (101, '2023-02-14', 600)"],
      why: 'UNION compares whole rows; (101, 2023-02-14, 600) differs from (101, 2023-02-14, 620), so both stay.',
      conclusion: 'UNION removes exact duplicates only; conflicting copies of one order both survive and need a business rule.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A bike shop takes orders on its website and at the till. Some website orders are also typed in at the till. The owner wants one list of this year’s orders, biggest first.',
    statement: 'Return order_id, order_date and amount for every distinct order in online_orders or store_orders dated on or after 2023-01-01, sorted by amount from largest to smallest.',
    objective: 'Filter each half of a union, remove cross-system duplicates with UNION, and sort the combined result.',
    assumptions: ['No column is NULL.', 'An order present in both tables has the same values in both.', 'No two kept orders have the same amount in these datasets.'],
    intuition: 'Take this year’s orders from each system, put the two lists together, cross out exact repeats, and sort by size.',
    construction: ['Select the three columns from online_orders with the date filter.', 'Do the same for store_orders.', 'Join the halves with UNION.', 'Order by amount descending.'],
    processing: 'Logically: first SELECT with its WHERE → second SELECT with its WHERE → stack → remove duplicate rows (UNION) → ORDER BY amount DESC.',
    complexity: 'Each table read once, then a sort or hash of the kept rows for de-duplication and one more sort for the order: O(n log n).',
    mistakes: ['Writing the date filter only in the last half.', 'Using > instead of >= for “on or after”.', 'Using UNION ALL, which lists shared orders twice.'],
    hints: ['Which orders appear in both systems, and how often should they be listed?', 'Does a WHERE after the second SELECT also filter the first?', 'Is an order on 2023-01-01 recent?'],
    edgeCases: ['An order in both systems appears once.', 'An order dated exactly 2023-01-01 is kept.', 'No order from 2023: an empty result.'],
    postgresNotes: [
      'The source names the tables OnlineOrders and StoreOrders; Odyssey uses snake_case because unquoted identifiers fold to lower case in PostgreSQL.',
      'date \'2023-01-01\' is a typed date literal; comparing a date column with the plain string \'2023-01-01\' also works in PostgreSQL because the string is cast to the column’s type.',
    ],
    practice: 'List the orders that appear in both systems with the same values, using INTERSECT, and then the website orders that never reached the till, using EXCEPT.',
  },
};
