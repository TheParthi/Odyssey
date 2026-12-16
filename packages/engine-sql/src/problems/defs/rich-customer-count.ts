import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select count(distinct customer_id) as rich_count
from store
where amount > 500;`;

export const richCustomerCount: SqlProblemDef = {
  id: 'rich-customer-count',
  title: 'How many customers had a bill above 500',
  catalogueIds: ['lc2082'],
  interpreted: false,
  area: 9,
  concepts: ['COUNT(DISTINCT …) counts each customer once', 'a strict boundary with >', 'an aggregate without GROUP BY returns one row', 'COUNT returns 0, never NULL'],
  tables: [
    {
      name: 'store',
      meaning: 'Bills issued at the till of a hardware shop.',
      columns: [
        { name: 'bill_id', type: 'integer', primaryKey: true, meaning: 'Bill number printed on the receipt.' },
        { name: 'customer_id', type: 'integer', meaning: 'The loyalty-card customer the bill belongs to.' },
        { name: 'amount', type: 'integer', meaning: 'The bill total in whole rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Customer 14 has two bills above 500 and still counts once; customer 9 has one; customer 22 never goes above 500. The answer is 2.',
      rows: {
        store: [
          [7001, 14, 820],
          [7002, 9, 1340],
          [7003, 22, 310],
          [7004, 14, 615],
          [7005, 22, 120],
          [7006, 9, 45],
        ],
      },
    },
    {
      id: 'exactly-500',
      name: 'Bills of exactly 500',
      why: 'Customers 3 and 4 spent exactly 500, which is not above 500; only customer 5 with 501 counts, so the answer is 1 and a >= filter would give 3.',
      rows: {
        store: [
          [11, 3, 500],
          [12, 4, 500],
          [13, 5, 501],
          [14, 5, 502],
          [15, 4, 499],
        ],
      },
    },
    {
      id: 'empty-store',
      name: 'No bills at all',
      why: 'With no bills nobody is rich, and the single answer row holds 0 rather than nothing or NULL.',
      rows: { store: [] },
    },
  ],
  fixedRows: 1,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['rich_count'],
      rows: [[2]],
    },
    'exactly-500': {
      columns: ['rich_count'],
      rows: [[1]],
    },
    'empty-store': {
      columns: ['rich_count'],
      rows: [[0]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Counts the different customers among the remaining bills and calls the result rich_count.',
      why: 'A customer with several big bills is still one rich customer, so duplicates must collapse before counting.',
      how: 'In the sample the rows left are customers 14, 9 and 14; the distinct customers are 14 and 9, so the count is 2.',
      alternatives: 'count(distinct case when amount > 500 then customer_id end) moves the filter into the count.',
      tradeoff: 'DISTINCT needs a sort or hash of the customer ids, which is cheap compared with reading the table.',
      when: 'Counting entities (customers, users) from a table of events (bills, logins).',
    },
    {
      line: 2,
      what: 'Reads every bill in the store table.',
      why: 'The amounts and customers are both on the bill rows, so no other table is needed.',
      how: 'Six bills in the sample, from three customers.',
      alternatives: 'There is no customer table here; with one, an EXISTS over bills would count customers directly.',
      tradeoff: 'A single-table count is the simplest possible plan: one scan.',
      when: 'Summaries that only need one table of facts.',
    },
    {
      line: 3,
      what: 'Keeps only bills strictly above 500.',
      why: 'A rich customer has at least one bill greater than 500; 500 itself does not qualify.',
      how: 'In the sample 820, 1340 and 615 pass; 310, 120 and 45 are dropped.',
      alternatives: 'HAVING max(amount) > 500 after grouping by customer finds the same customers, then needs another count.',
      tradeoff: 'Filtering rows before counting is cheaper than grouping first.',
      when: 'Any “at least one row that meets a condition” count.',
    },
  ],
  alternatives: [
    {
      name: 'Condition inside the count',
      sql: `select count(distinct case when amount > 500 then customer_id end) as rich_count
from store;`,
      verdict: 'equivalent',
      explanation: 'Bills of 500 or less give NULL, which COUNT ignores; the rest give the customer id, counted once each.',
      readability: 'Useful when several different counts are needed from one scan.',
      performance: 'Reads every row, but the reference also reads every row without an index on amount.',
      prefer: 'The reference for one count; this form when counting several conditions side by side.',
    },
    {
      name: 'Counting bills instead of customers',
      sql: `select count(*) as rich_count
from store
where amount > 500;`,
      verdict: 'differs',
      differsOn: ['sample', 'exactly-500'],
      explanation: 'A customer with two big bills is counted twice, so the result is the number of big bills, not of customers.',
      readability: 'Shorter, which is why it is tempting.',
      performance: 'Slightly cheaper, since no DISTINCT is needed.',
      prefer: 'The reference: the question counts customers.',
    },
  ],
  debugging: [
    {
      name: 'At least 500 instead of above 500',
      sql: `select count(distinct customer_id) as rich_count
from store
where amount >= 500;`,
      errorPattern: null,
      differsOn: ['exactly-500'],
      what: 'No error, but customers whose bill is exactly 500 are counted.',
      where: 'The comparison `amount >= 500`.',
      why: 'The rule is strictly greater than 500, so 500 must be left out.',
      diagnose: 'Add a bill of exactly 500 and see whether the count moves.',
      fix: 'Use `amount > 500`.',
      prevent: 'Read every boundary in the question and write a test row exactly on it.',
    },
    {
      name: 'MySQL IF() inside COUNT',
      sql: `select count(distinct if(amount > 500, customer_id, null)) as rich_count
from store;`,
      errorPattern: 'function if\\(boolean, integer, unknown\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`if(amount > 500, customer_id, null)`.',
      why: 'IF() is a MySQL function; PostgreSQL has no function called if.',
      diagnose: 'The error says function if(...) does not exist.',
      fix: 'Write `case when amount > 500 then customer_id end`.',
      prevent: 'Use CASE for conditional values; it is portable.',
    },
  ],
  experiments: [
    {
      name: 'Customer 22 makes a big purchase',
      hypothesis: 'One new bill of 900 for customer 22 raises the count from 2 to 3.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into store (bill_id, customer_id, amount) values (7007, 22, 900)'],
      why: 'Customer 22 now has a bill above 500, so a third distinct customer passes the filter.',
      conclusion: 'One qualifying bill is enough to make a customer rich.',
      changesResult: true,
    },
    {
      name: 'Customer 14 buys big again',
      hypothesis: 'A third big bill for customer 14 leaves the count at 2.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into store (bill_id, customer_id, amount) values (7008, 14, 2000)'],
      why: 'Customer 14 was already counted; DISTINCT collapses the new bill into the same customer.',
      conclusion: 'COUNT(DISTINCT) counts customers, so repeat bills change nothing.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A hardware shop wants to know how many loyalty-card customers have ever spent more than 500 rupees on a single bill, to size a premium-member offer.',
    statement: 'store lists bills with their customer and amount. Return one row with one column, rich_count: the number of different customers with at least one bill whose amount is strictly greater than 500.',
    objective: 'Filter rows by a strict boundary and count distinct entities rather than rows.',
    assumptions: ['Above 500 means strictly greater than 500.', 'Amounts are whole numbers.'],
    intuition: 'Throw away the small bills, then count how many different customers are left.',
    construction: ['Read the bills.', 'Keep amounts above 500.', 'Count distinct customer_id.'],
    processing: 'FROM store → WHERE amount > 500 → COUNT(DISTINCT customer_id) over the remaining rows → one row.',
    complexity: 'One scan plus a de-duplication of the surviving customer ids: O(n) with hashing.',
    mistakes: ['count(*) counts bills, not customers.', '>= 500 includes bills of exactly 500.', 'Using MySQL IF() inside the count.'],
    hints: ['If one customer has two big bills, how many times should they count?', 'Is a bill of exactly 500 above 500?', 'What does COUNT return on no rows?'],
    edgeCases: ['A bill of exactly 500.', 'One customer with several big bills.', 'No bills: 0.'],
    postgresNotes: ['The source table is Store; PostgreSQL folds unquoted names to lower case, so it is store here.', 'MySQL’s IF() becomes CASE in PostgreSQL.'],
    practice: 'Return, for each customer who qualifies, their largest bill, ordered from largest to smallest.',
  },
};
