import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select customer_id
from customers
where year = 2021
  and revenue > 0
order by customer_id;`;

export const positiveRevenue2021: SqlProblemDef = {
  id: 'positive-revenue-2021',
  title: 'Customers with positive revenue in 2021',
  catalogueIds: ['lc1821'],
  interpreted: false,
  area: 6,
  concepts: ['WHERE with two conditions joined by AND', 'a strict comparison: above 0 excludes 0', 'a composite key means one row per customer and year', 'negative numbers in data'],
  tables: [
    {
      name: 'customers',
      meaning: 'Yearly revenue a consultancy earned from each client. A refund-heavy year can leave the revenue negative.',
      columns: [
        { name: 'customer_id', type: 'integer', primaryKey: true, meaning: 'The client’s number.' },
        { name: 'year', type: 'integer', primaryKey: true, meaning: 'The calendar year the revenue belongs to.' },
        { name: 'revenue', type: 'integer', meaning: 'Net revenue from that client in that year, in euros; may be zero or negative.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Clients 7 and 9 earned money in 2021. Client 8 lost money in 2021 despite a good 2022, and client 10 has no 2021 row at all, so neither is listed.',
      rows: {
        customers: [
          [7, 2020, 340],
          [7, 2021, 1250],
          [8, 2021, -60],
          [8, 2022, 900],
          [9, 2019, 480],
          [9, 2021, 75],
          [10, 2022, 1500],
        ],
      },
    },
    {
      id: 'zero-and-losses',
      name: 'Zero, one and minus one',
      why: 'Revenue of exactly 0 in 2021 is not above 0, revenue of 1 is, and revenue of -1 is not. Client 23 is profitable only in other years and must be left out.',
      rows: {
        customers: [
          [21, 2021, 0],
          [22, 2021, 1],
          [23, 2020, 5000],
          [23, 2022, 10],
          [24, 2021, -1],
        ],
      },
    },
    {
      id: 'no-positive-2021',
      name: 'A bad 2021',
      why: 'Every 2021 row is zero or negative and the only profit is in 2020, so the answer is empty.',
      rows: {
        customers: [
          [31, 2021, -300],
          [32, 2020, 800],
          [33, 2021, 0],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer_id'],
      rows: [[7], [9]],
    },
    'zero-and-losses': {
      columns: ['customer_id'],
      rows: [[22]],
    },
    'no-positive-2021': {
      columns: ['customer_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number of each client that passes the filter.',
      why: 'The question asks only for customer ids.',
      how: 'For the sample this produces clients 7 and 9.',
      alternatives: 'DISTINCT is not needed: the key allows only one 2021 row per client.',
      tradeoff: 'Without the composite key, a client could appear twice and DISTINCT would be required.',
      when: 'Listing rows of a table that meet simple conditions.',
    },
    {
      line: 2,
      what: 'Reads the yearly revenue table.',
      why: 'All the facts the question needs are in this one table.',
      how: 'The sample has seven client-year rows for four clients.',
      alternatives: 'No join is needed; a client table would only add names.',
      tradeoff: 'A single-table query is the cheapest and clearest possible plan.',
      when: 'Questions answered entirely from one table.',
    },
    {
      line: 3,
      what: 'Keeps only rows for the year 2021.',
      why: 'Revenue in other years does not matter, however large it is.',
      how: 'Client 10’s only row is 2022, so client 10 is removed here.',
      alternatives: 'year between 2021 and 2021 says the same but less clearly.',
      tradeoff: 'An equality on an integer year is the simplest and can use an index.',
      when: 'Restricting a fact table to one period.',
    },
    {
      line: 4,
      what: 'Keeps only rows whose revenue is strictly above 0, then the filter is complete.',
      why: '“Positive” excludes both zero and negative revenue.',
      how: 'Client 8’s 2021 row has -60 and is dropped; client 9’s 75 passes.',
      alternatives: 'revenue >= 0 would wrongly keep a break-even year of exactly 0.',
      tradeoff: 'The strict comparison is exactly what the question states.',
      when: 'Thresholds where the boundary value itself does not qualify.',
    },
    {
      line: 5,
      what: 'Sorts the clients by number and ends the statement.',
      why: 'Any order is accepted, and key order is easy to check.',
      how: 'The sample answer comes out as 7, then 9.',
      alternatives: 'Ordering by revenue desc would show the biggest client first.',
      tradeoff: 'Revenue order would need a tie-break; key order does not.',
      when: 'Returning an id list where order is not part of the question.',
    },
  ],
  alternatives: [
    {
      name: 'Grouped with a conditional sum',
      sql: `select customer_id
from customers
group by customer_id
having sum(case when year = 2021 then revenue end) > 0
order by customer_id;`,
      verdict: 'equivalent',
      explanation: 'Each client’s 2021 revenue is picked out by the CASE; clients with no 2021 row get NULL, which is not above 0.',
      readability: 'More machinery than the question needs.',
      performance: 'Groups every row instead of filtering first.',
      prefer: 'The reference; this form only helps when several years are compared at once.',
    },
    {
      name: 'Positive in any year',
      sql: `select distinct customer_id
from customers
where revenue > 0
order by customer_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'zero-and-losses', 'no-positive-2021'],
      explanation: 'Without the year filter, a client who earned money in any year is listed.',
      readability: 'Shorter, but answers a different question.',
      performance: 'About the same.',
      prefer: 'The reference: only 2021 counts.',
    },
  ],
  debugging: [
    {
      name: 'Zero counted as positive',
      sql: `select customer_id
from customers
where year = 2021
  and revenue >= 0
order by customer_id;`,
      errorPattern: null,
      differsOn: ['zero-and-losses', 'no-positive-2021'],
      what: 'No error, but clients who broke even in 2021 are listed.',
      where: '`revenue >= 0`.',
      why: 'Zero is neither positive nor negative; “above 0” excludes it.',
      diagnose: 'Look for listed clients whose 2021 revenue is exactly 0.',
      fix: 'Use `revenue > 0`.',
      prevent: 'Test the boundary value of every threshold with a row of its own.',
    },
    {
      name: 'MySQL IFNULL',
      sql: `select customer_id
from customers
where year = 2021
  and ifnull(revenue, 0) > 0;`,
      errorPattern: 'function ifnull\\(integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The `ifnull(revenue, 0)` call.',
      why: 'IFNULL is a MySQL function; PostgreSQL spells it COALESCE, and revenue is never NULL here anyway.',
      diagnose: 'The error names the missing function and its argument types.',
      fix: 'Drop the call, or write `coalesce(revenue, 0)` if NULL revenue were possible.',
      prevent: 'Use COALESCE: it is standard SQL and works in both databases.',
    },
  ],
  experiments: [
    {
      name: 'Client 8’s refund is reversed',
      hypothesis: 'Raising client 8’s 2021 revenue from -60 to 10 adds client 8 to the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update customers set revenue = 10 where customer_id = 8 and year = 2021'],
      changesResult: true,
      why: 'Client 8’s 2021 row now passes both conditions.',
      conclusion: 'Each client is judged only by their own 2021 row.',
    },
    {
      name: 'Conditions in the other order',
      hypothesis: 'Writing `revenue > 0 and year = 2021` returns the same clients.',
      caseId: 'zero-and-losses',
      before: REFERENCE,
      after: `select customer_id
from customers
where revenue > 0
  and year = 2021
order by customer_id;`,
      changesResult: false,
      why: 'AND is commutative: a row passes only if both conditions hold, whichever is written first.',
      conclusion: 'The order of AND-ed conditions is for readability; the planner chooses its own order.',
    },
  ],
  teaching: {
    scenario: 'A consultancy keeps one revenue figure per client per year, after refunds, and wants the clients that actually made it money in 2021.',
    statement: 'Return the customer_id of every client whose revenue in 2021 was above 0. Any order is accepted.',
    objective: 'Filter one table with two conditions, using a strict comparison at the boundary.',
    assumptions: [
      '(customer_id, year) is the key, so each client has at most one 2021 row.',
      'Revenue may be negative or zero; only values above 0 count as positive.',
    ],
    intuition: 'Look only at the 2021 rows and keep those with a revenue above zero; each surviving row is one client.',
    construction: ['Read customers.', 'Keep rows where year = 2021.', 'Keep rows where revenue > 0.', 'Return customer_id.'],
    processing: 'FROM customers → WHERE year = 2021 AND revenue > 0 → SELECT customer_id → ORDER BY.',
    complexity: 'One scan of the table, O(n); an index on year would make it proportional to the 2021 rows.',
    mistakes: ['Using >= 0 and keeping break-even clients.', 'Forgetting the year filter.', 'Using MySQL IFNULL instead of COALESCE.'],
    hints: ['Is 0 a positive number?', 'Does revenue in 2022 matter?'],
    edgeCases: ['Revenue exactly 0: excluded.', 'Negative 2021 revenue: excluded.', 'No 2021 row: excluded.', 'No positive 2021 rows: empty answer.'],
    postgresNotes: [
      'MySQL IFNULL becomes COALESCE in PostgreSQL.',
      'year is not reserved in PostgreSQL, so it works as a column name unquoted.',
    ],
    practice: 'Return the clients whose 2021 revenue was higher than their 2020 revenue.',
  },
};
