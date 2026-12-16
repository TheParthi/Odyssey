import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select customer_id
from customers
where year = 2021
  and revenue > 0
order by customer_id;`;

export const customersPositiveRevenue2021: SqlProblemDef = {
  id: 'customers-positive-revenue-2021',
  title: 'Customers with revenue above zero in 2021',
  catalogueIds: ['tuf47'],
  interpreted: false,
  area: 6,
  concepts: ['two conditions joined by AND', 'a strict comparison: above 0 leaves out 0', 'one row per customer and year (composite key)', 'equality is = in SQL, not =='],
  tables: [
    {
      name: 'customers',
      meaning: 'One row per client of a solar-panel installer per year, with the net revenue that client brought in that year. Warranty refunds can push it to zero or below.',
      columns: [
        { name: 'customer_id', type: 'integer', primaryKey: true, meaning: 'The client.' },
        { name: 'year', type: 'integer', primaryKey: true, meaning: 'The calendar year this revenue belongs to.' },
        { name: 'revenue', type: 'integer', meaning: 'Net revenue from the client in that year, in dollars; may be zero or negative.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Clients 31 and 45 earned money in 2021 and are listed; client 38 lost money in 2021 despite a good 2020; client 52 only has a 2022 row.',
      rows: {
        customers: [
          [31, 2021, 4200],
          [31, 2020, -300],
          [38, 2020, 9100],
          [38, 2021, -750],
          [45, 2021, 180],
          [52, 2022, 6000],
        ],
      },
    },
    {
      id: 'zero-is-not-positive',
      name: 'Zero and one',
      why: 'Client 60 broke exactly even in 2021 and is not listed, because zero is not above zero; client 61 made a single dollar and is.',
      rows: {
        customers: [
          [60, 2021, 0],
          [61, 2021, 1],
          [62, 2019, 500],
        ],
      },
    },
    {
      id: 'no-2021-profit',
      name: 'No positive 2021 revenue',
      why: 'Every 2021 row is negative and the positive revenue all belongs to other years, so nobody is listed: an empty result.',
      rows: {
        customers: [
          [70, 2021, -40],
          [70, 2022, 1300],
          [71, 2020, 900],
          [71, 2021, -5],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: { columns: ['customer_id'], rows: [[31], [45]] },
    'zero-is-not-positive': { columns: ['customer_id'], rows: [[61]] },
    'no-2021-profit': { columns: ['customer_id'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns only the id of each qualifying client.',
      why: 'The question asks for customer_id and nothing else.',
      how: 'One column; because (customer_id, year) is the key, a client has at most one 2021 row, so no id can repeat.',
      alternatives: 'Add revenue to see how much each client brought in; DISTINCT is unnecessary here because of the key.',
      tradeoff: 'Returning only the id matches the question exactly; the checker compares the number of columns.',
      when: 'Producing a list of ids for another step to use.',
    },
    {
      line: 2,
      what: 'Reads the yearly revenue rows.',
      why: 'Both the year and the revenue live in this one table.',
      how: 'Every row, from every year, goes to the WHERE below.',
      alternatives: 'A yearly table per year would avoid the year test, at the cost of many near-identical tables.',
      tradeoff: 'One table with a year column is the normal design and needs the filter.',
      when: 'Filtering a table keyed by entity and period.',
    },
    {
      line: 3,
      what: 'Keeps only rows that belong to 2021.',
      why: 'Revenue from other years does not count, however large.',
      how: 'year is an integer column, so it is compared with the number 2021 using a single =.',
      alternatives: 'year between 2021 and 2021 says the same thing in a roundabout way.',
      tradeoff: 'A plain equality is the clearest and can use an index on year.',
      when: 'Selecting one period from a table of periods.',
    },
    {
      line: 4,
      what: 'Also requires the revenue to be above zero.',
      why: 'Only clients who brought in money count; zero or a loss does not.',
      how: 'AND means both conditions must be true for the same row, so it must be the 2021 row whose revenue is above zero.',
      alternatives: 'revenue >= 1 is the same test for whole-number revenue.',
      tradeoff: 'revenue > 0 states the rule directly and would stay right if revenue ever had decimals.',
      when: 'A row must pass several independent conditions.',
    },
    {
      line: 5,
      what: 'Sorts the ids in ascending order and ends the statement.',
      why: 'Any order is accepted; sorted ids are easier to compare with another list.',
      how: 'Applied to the rows that passed both conditions.',
      alternatives: 'Sort by revenue descending to see the biggest clients first (with revenue added to the SELECT).',
      tradeoff: 'Sorting by id is cheap and predictable.',
      when: 'Presenting a list of ids to a person or another query.',
    },
  ],
  alternatives: [
    {
      name: 'At least one dollar',
      sql: `select customer_id
from customers
where year = 2021
  and revenue >= 1
order by customer_id;`,
      verdict: 'equivalent',
      explanation: 'revenue is an integer, so the smallest value above zero is 1; “above 0” and “at least 1” keep the same rows.',
      readability: 'Correct only because of the column type, which the reader has to know.',
      performance: 'The same.',
      prefer: 'The reference: it says the rule, not a consequence of the type.',
    },
    {
      name: 'Zero or more',
      sql: `select customer_id
from customers
where year = 2021
  and revenue >= 0
order by customer_id;`,
      verdict: 'differs',
      differsOn: ['zero-is-not-positive'],
      explanation: '>= 0 also keeps a client who broke exactly even, so client 60 wrongly appears. The other datasets have no 2021 row with revenue exactly zero, so there the results agree.',
      readability: 'One character different, and the wrong rule.',
      performance: 'The same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Double equals',
      sql: `select customer_id
from customers
where year == 2021
  and revenue > 0;`,
      errorPattern: 'operator does not exist: integer == integer',
      what: 'PostgreSQL refuses the statement.',
      where: 'Line 3: == is used for equality.',
      why: 'SQL compares with a single =; PostgreSQL looks for an operator named == and finds none for integers.',
      diagnose: 'An “operator does not exist” error naming == means a habit from another language.',
      fix: 'Write year = 2021.',
      prevent: 'In SQL, = compares and there is no assignment inside a WHERE.',
    },
    {
      name: 'OR instead of AND',
      sql: `select customer_id
from customers
where year = 2021
   or revenue > 0
order by customer_id;`,
      errorPattern: null,
      differsOn: ['sample', 'zero-is-not-positive', 'no-2021-profit'],
      what: 'No error; clients appear for any 2021 row or any positive year, some of them twice.',
      where: 'Line 4: the conditions are joined by OR.',
      why: 'OR keeps a row when either condition holds, so a loss-making 2021 row and a profitable 2020 row both pass, and a client can come back once per passing row.',
      diagnose: 'Look for ids that repeat or that have no positive 2021 revenue.',
      fix: 'Join the conditions with AND so both must hold on the same row.',
      prevent: 'Say the rule as one sentence about one row: “this row is 2021 and its revenue is above zero”.',
    },
  ],
  experiments: [
    {
      name: 'Above zero versus zero or more',
      hypothesis: 'Changing > 0 to >= 0 adds the client who broke exactly even.',
      caseId: 'zero-is-not-positive',
      before: REFERENCE,
      after: `select customer_id
from customers
where year = 2021
  and revenue >= 0
order by customer_id;`,
      changesResult: true,
      why: 'Client 60’s 2021 revenue is 0, which satisfies >= 0 but not > 0.',
      conclusion: 'Read “positive” as strictly above zero, and check the boundary value explicitly.',
    },
    {
      name: 'Client 52 is recorded for 2021',
      hypothesis: 'Adding a profitable 2021 row for client 52, who so far only had 2022, puts them on the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into customers (customer_id, year, revenue) values (52, 2021, 950)'],
      changesResult: true,
      why: 'The new row is 2021 with revenue above zero, so it passes both conditions; the key allows it because (52, 2021) did not exist yet.',
      conclusion: 'Each year is its own row: only the 2021 row decides whether a client is listed.',
    },
  ],
  teaching: {
    scenario: 'A solar-panel installer records each client’s net revenue per year and wants the clients that actually brought in money in 2021, to thank them before a price change.',
    statement: 'Return customer_id for every customer whose revenue in the year 2021 was greater than zero. Revenue can be zero or negative, and rows for other years do not count. Any order is accepted.',
    objective: 'Combine two conditions with AND on the same row, and treat “positive” as a strict comparison that leaves zero out.',
    assumptions: ['(customer_id, year) is the primary key, so a client has at most one row per year.', 'revenue is never NULL.'],
    intuition: 'Look only at the 2021 rows, then keep the ones whose revenue is above zero; what a client did in other years is irrelevant.',
    construction: ['Select customer_id from customers.', 'Keep rows where year = 2021.', 'Add AND revenue > 0.', 'Check a zero and a negative 2021 row by hand.'],
    processing: 'Logically: FROM customers → WHERE keeps rows that are from 2021 and have revenue above zero → SELECT customer_id → ORDER BY customer_id.',
    complexity: 'Each row is tested once: O(n). The key (customer_id, year) does not help a test on year alone; an index on year would.',
    mistakes: ['Using >= 0, which counts a client who broke even.', 'Joining the conditions with OR, which mixes years and repeats ids.', 'Writing == for equality, which PostgreSQL refuses.'],
    hints: ['Which rows of the table belong to 2021?', 'Is zero greater than zero?', 'Must both conditions hold on the same row, or is one enough?'],
    edgeCases: ['Revenue exactly 0 in 2021: not listed.', 'Positive revenue only in other years: not listed.', 'No positive 2021 revenue at all: an empty result.'],
    postgresNotes: [
      'The source names the table Customers; unquoted identifiers fold to lower case in PostgreSQL, so Odyssey uses the snake_case name customers.',
      'year is not a reserved word in PostgreSQL and can be used as a column name without quotes, as it can in MySQL.',
    ],
    practice: 'Return each customer_id with the number of years in which its revenue was above zero, most profitable years first.',
  },
};
