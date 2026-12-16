import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select g.n as ids
from generate_series(1, (select max(customer_id) from customers)) as g(n)
where not exists (select 1 from customers c where c.customer_id = g.n)
order by ids;`;

export const missingCustomerIds: SqlProblemDef = {
  id: 'missing-customer-ids',
  title: 'Customer numbers that were never used',
  catalogueIds: ['lc1613'],
  interpreted: false,
  area: 11,
  concepts: ['generate_series builds the full list of candidate numbers', 'NOT EXISTS keeps numbers with no matching customer', 'the range ends at the largest id in use', 'an empty table gives an empty range'],
  tables: [
    {
      name: 'customers',
      meaning: 'Customers of a small bicycle repair shop, numbered by hand when they register.',
      columns: [
        { name: 'customer_id', type: 'integer', primaryKey: true, meaning: 'Customer number, between 1 and 100, unique per customer.' },
        { name: 'customer_name', type: 'text', meaning: 'The name written on the customer card.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Customers 1, 3, 4, 7 and 8 exist, so numbers 2, 5 and 6 between 1 and the largest number 8 were never used.',
      rows: {
        customers: [
          [1, 'Kavya'],
          [3, 'Dmitri'],
          [4, 'Olu'],
          [7, 'Hana'],
          [8, 'Rafael'],
        ],
      },
    },
    {
      id: 'only-high-number',
      name: 'One customer with a high number',
      why: 'Only customer 6 exists, so every number below it (1 to 5) is missing, including 1 at the very start of the range.',
      rows: {
        customers: [[6, 'Ingrid']],
      },
    },
    {
      id: 'no-gaps',
      name: 'No gaps',
      why: 'Customers 1 to 4 are all present, so nothing between 1 and the largest number is missing and the answer is empty.',
      rows: {
        customers: [
          [1, 'Abel'],
          [2, 'Mira'],
          [3, 'Tomasz'],
          [4, 'Yuki'],
        ],
      },
    },
    {
      id: 'no-customers',
      name: 'No customers at all',
      why: 'With an empty table there is no largest number, the range is empty, and so is the answer.',
      rows: { customers: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  traceRefused: 'The FROM clause has a comma join, a subquery or a function call, which this trace does not take apart.',
  expected: {
    sample: {
      columns: ['ids'],
      rows: [[2], [5], [6]],
    },
    'only-high-number': {
      columns: ['ids'],
      rows: [[1], [2], [3], [4], [5]],
    },
    'no-gaps': {
      columns: ['ids'],
      rows: [],
    },
    'no-customers': {
      columns: ['ids'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each candidate number under the column name ids.',
      why: 'The answer is a single column listing the unused customer numbers.',
      how: 'In the sample the numbers that reach this line are 2, 5 and 6.',
      alternatives: 'A recursive CTE could produce the same numbers in place of generate_series.',
      tradeoff: 'Naming the column ids here lets ORDER BY use the same name.',
      when: 'Any query that returns values that are not stored in a table.',
    },
    {
      line: 2,
      what: 'Builds every whole number from 1 up to the largest customer number.',
      why: 'The missing numbers are not stored anywhere, so the full range has to be generated first.',
      how: 'The largest customer number in the sample is 8, so the range is 1, 2, … 8.',
      alternatives: 'WITH RECURSIVE nums(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM nums WHERE n < max) is the portable MySQL 8 way.',
      tradeoff: 'generate_series is short and fast but PostgreSQL-only; a recursive CTE runs in more databases.',
      when: 'Finding gaps in ids, dates or any other sequence.',
    },
    {
      line: 3,
      what: 'Keeps a number only when no customer has it.',
      why: 'A number is missing exactly when the customers table has no row with that id.',
      how: 'For n = 3 customer Dmitri exists, so 3 is dropped; for n = 5 nobody matches, so 5 stays.',
      alternatives: 'A LEFT JOIN customers c ON c.customer_id = g.n WHERE c.customer_id IS NULL does the same anti-join.',
      tradeoff: 'NOT EXISTS is safe even if the column could hold NULLs, unlike NOT IN.',
      when: 'Any "which of these values has no match" question.',
    },
    {
      line: 4,
      what: 'Sorts the missing numbers from smallest to largest and ends the statement.',
      why: 'The question asks for the ids in ascending order.',
      how: 'The sample prints 2, then 5, then 6.',
      alternatives: 'order by g.n sorts by the same value through its original name.',
      tradeoff: 'generate_series usually returns rows in order, but only ORDER BY guarantees it.',
      when: 'Whenever the order of rows is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'LEFT JOIN anti-join',
      sql: `select g.n as ids
from generate_series(1, (select max(customer_id) from customers)) as g(n)
left join customers c on c.customer_id = g.n
where c.customer_id is null
order by ids;`,
      verdict: 'equivalent',
      explanation: 'Every number keeps one row; numbers with no customer get NULLs from the join, and the WHERE keeps only those.',
      readability: 'Common in MySQL code; the NULL test is a little indirect.',
      performance: 'PostgreSQL usually plans it as the same anti-join as NOT EXISTS.',
      prefer: 'Either; NOT EXISTS says the intent more directly.',
    },
    {
      name: 'Recursive CTE',
      sql: `with recursive nums(n) as (
  select 1 where exists (select 1 from customers)
  union all
  select n + 1 from nums where n < (select max(customer_id) from customers)
)
select n as ids
from nums
where not exists (select 1 from customers c where c.customer_id = nums.n)
order by ids;`,
      verdict: 'equivalent',
      explanation: 'The CTE counts up from 1 to the largest id one step at a time; the starting row is skipped when the table is empty.',
      readability: 'Longer, but it is the form MySQL 8 solutions use.',
      performance: 'At most 100 steps, so the cost is negligible.',
      prefer: 'This in databases without generate_series; the reference in PostgreSQL.',
    },
    {
      name: 'Always checking 1 to 100',
      sql: `select g.n as ids
from generate_series(1, 100) as g(n)
where not exists (select 1 from customers c where c.customer_id = g.n)
order by ids;`,
      verdict: 'differs',
      differsOn: ['sample', 'only-high-number', 'no-gaps', 'no-customers'],
      explanation: 'The range must stop at the largest id actually used; a fixed 100 also lists every number above it.',
      readability: 'Shorter, but answers a different question.',
      performance: 'Always 100 candidates.',
      prefer: 'The reference: the upper end comes from the data.',
    },
  ],
  debugging: [
    {
      name: 'An aggregate directly inside generate_series',
      sql: `select g.n as ids
from customers c0, generate_series(1, max(c0.customer_id)) as g(n)
where not exists (select 1 from customers c where c.customer_id = g.n)
order by ids;`,
      errorPattern: 'aggregate functions are not allowed in functions in FROM',
      what: 'PostgreSQL refuses the statement.',
      where: '`generate_series(1, max(c0.customer_id))` in FROM.',
      why: 'FROM is evaluated before any grouping, so an aggregate cannot be computed there.',
      diagnose: 'The error says aggregate functions are not allowed in functions in FROM.',
      fix: 'Compute the maximum in a scalar subquery: generate_series(1, (select max(customer_id) from customers)).',
      prevent: 'Aggregates belong in SELECT, HAVING or a subquery, never in FROM.',
    },
    {
      name: 'Counting customers instead of taking the largest number',
      sql: `select g.n as ids
from generate_series(1, (select count(*) from customers)) as g(n)
where not exists (select 1 from customers c where c.customer_id = g.n)
order by ids;`,
      errorPattern: null,
      differsOn: ['sample', 'only-high-number'],
      what: 'No error, but the range stops too early whenever there are gaps.',
      where: '`select count(*) from customers` as the upper end.',
      why: 'With gaps, the number of customers is smaller than the largest id: the sample has 5 customers but goes up to 8.',
      diagnose: 'Missing numbers near the top (5 and 6) are absent from the result.',
      fix: 'Use max(customer_id) as the upper end.',
      prevent: 'The upper end of a gap search is the largest value, not how many values there are.',
    },
  ],
  experiments: [
    {
      name: 'Fill one gap',
      hypothesis: 'Registering customer 5 removes 5 from the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into customers (customer_id, customer_name) values (5, 'Selin')"],
      changesResult: true,
      why: 'Number 5 now has a customer, so NOT EXISTS drops it.',
      conclusion: 'The answer is exactly the range minus the ids in the table.',
    },
    {
      name: 'Remove the largest customer',
      hypothesis: 'Deleting customer 8 shrinks the range to 1 … 7, but 2, 5 and 6 are still missing.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['delete from customers where customer_id = 8'],
      changesResult: false,
      why: 'The new largest id is 7, which exists, so no new gap appears at the top.',
      conclusion: 'Numbers above the largest id are never reported, so removing the top customer only matters if a gap opens below it.',
    },
    {
      name: 'Remove customer 7 as well',
      hypothesis: 'Deleting customers 7 and 8 makes 4 the largest id, so 5 and 6 drop out of the range.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['delete from customers where customer_id in (7, 8)'],
      changesResult: true,
      why: 'The range is now 1 … 4, and only 2 is missing inside it.',
      conclusion: 'The upper end follows the data, so gaps above the new maximum are no longer gaps.',
    },
  ],
  teaching: {
    scenario: 'A bicycle repair shop numbers its customer cards by hand. The owner wants to know which card numbers were skipped so they can be reused.',
    statement: 'Return, in one column named ids, every whole number from 1 to the largest customer_id in the table that does not belong to any customer, sorted ascending. With no customers the answer is empty.',
    objective: 'Generate a sequence of numbers that is not stored anywhere and anti-join it against a table.',
    assumptions: ['The range includes both 1 and the largest customer_id; the largest is always in use, so it is never reported.', 'customer_id is never larger than 100.'],
    intuition: 'Write down every number from 1 to the highest card number, then cross out every number that belongs to a customer: what is left is the answer.',
    construction: ['Find the largest customer_id with a scalar subquery.', 'Generate 1 … that number with generate_series.', 'Keep numbers with NOT EXISTS a matching customer.', 'Sort ascending.'],
    processing: 'Scalar subquery max(customer_id) → generate_series in FROM → WHERE NOT EXISTS → SELECT → ORDER BY.',
    complexity: 'At most 100 candidate numbers, each checked against the key index: about O(m log n).',
    mistakes: ['Using count(*) as the upper end.', 'Putting max() directly inside generate_series in FROM.', 'Using a fixed upper end such as 100.'],
    hints: ['The missing numbers are not in any table: where can they come from?', 'What is the highest number you need to check?', 'How do you keep values that have no match?'],
    edgeCases: ['No gaps: empty.', 'Empty table: empty.', 'Number 1 itself missing.', 'A single customer with a high number.'],
    postgresNotes: ['PostgreSQL has generate_series built in; MySQL solutions build the range with a recursive CTE.', 'NOT EXISTS and LEFT JOIN … IS NULL behave the same in both databases.'],
    practice: 'Also report how many numbers are missing in total, as a single row with a column named missing_count.',
  },
};
