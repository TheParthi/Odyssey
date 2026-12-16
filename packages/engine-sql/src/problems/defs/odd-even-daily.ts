import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select transaction_date,
       sum(case when amount % 2 = 1 then amount else 0 end) as odd_sum,
       sum(case when amount % 2 = 0 then amount else 0 end) as even_sum
from transactions
group by transaction_date
order by transaction_date;`;

export const oddEvenDaily: SqlProblemDef = {
  id: 'odd-even-daily',
  title: 'Odd and even transaction totals per day',
  catalogueIds: ['lc3220'],
  interpreted: false,
  area: 10,
  concepts: ['the % (remainder) operator', 'conditional sums with CASE', 'ELSE 0 so an empty side shows 0', 'FILTER returns NULL when nothing matches'],
  tables: [
    {
      name: 'transactions',
      meaning: 'Card payments taken by a bakery.',
      columns: [
        { name: 'transaction_id', type: 'integer', primaryKey: true, meaning: 'Payment number.' },
        { name: 'amount', type: 'integer', meaning: 'Amount paid, in whole rupees; always positive.' },
        { name: 'transaction_date', type: 'date', meaning: 'Day of the payment.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'On 2 May the odd amounts are 45 and 7 (52) and the even ones 120 (120). On 3 May only 64, which is even, so odd_sum is 0.',
      rows: {
        transactions: [
          [1, 45, '2024-05-02'],
          [2, 120, '2024-05-02'],
          [3, 64, '2024-05-03'],
          [4, 7, '2024-05-02'],
        ],
      },
    },
    {
      id: 'one-sided-days',
      name: 'Days with only one kind',
      why: 'One day has only odd amounts and the next only even ones; the missing side must show 0, not be blank.',
      rows: {
        transactions: [
          [10, 1, '2024-05-10'],
          [11, 99, '2024-05-10'],
          [12, 2, '2024-05-11'],
          [13, 200, '2024-05-11'],
        ],
      },
    },
    {
      id: 'no-payments',
      name: 'No payments',
      why: 'With no payments there are no days to report, so the answer is empty.',
      rows: { transactions: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['transaction_date', 'odd_sum', 'even_sum'],
      rows: [['2024-05-02', 52, 120], ['2024-05-03', 0, 64]],
    },
    'one-sided-days': {
      columns: ['transaction_date', 'odd_sum', 'even_sum'],
      rows: [['2024-05-10', 100, 0], ['2024-05-11', 0, 202]],
    },
    'no-payments': {
      columns: ['transaction_date', 'odd_sum', 'even_sum'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each day that had at least one payment.',
      why: 'The answer has one row per payment day.',
      how: 'transaction_date is the grouping column, so it can be shown directly.',
      alternatives: 'A calendar table would also list days with no payments.',
      tradeoff: 'The question only asks about days that had payments.',
      when: 'Daily summaries of a payment log.',
    },
    {
      line: 2,
      what: 'Adds up the odd amounts of the day.',
      why: 'An amount is odd when dividing it by 2 leaves 1.',
      how: '% gives the remainder: 45 % 2 = 1, so 45 is added; 120 % 2 = 0, so 0 is added instead.',
      alternatives: 'sum(amount) filter (where amount % 2 = 1), wrapped in coalesce(…, 0).',
      tradeoff: 'ELSE 0 makes a day with no odd amounts sum to 0 without COALESCE.',
      when: 'Splitting one column into several conditional totals.',
    },
    {
      line: 3,
      what: 'Adds up the even amounts of the day.',
      why: 'An amount is even when dividing it by 2 leaves 0.',
      how: 'On 2 May only 120 passes; on 3 May 64 passes.',
      alternatives: 'amount - (odd part) would be harder to read.',
      tradeoff: 'Two parallel CASE expressions keep the two totals symmetrical.',
      when: 'Side-by-side totals for two kinds of rows.',
    },
    {
      line: 4,
      what: 'Reads every payment in the log.',
      why: 'Every payment belongs to one day and is either odd or even.',
      how: 'Four payments in the sample, on two days.',
      alternatives: 'No join is needed: everything is in one table.',
      tradeoff: 'A single-table aggregate keeps this simple.',
      when: 'Summaries of a single log table.',
    },
    {
      line: 5,
      what: 'Makes one group per payment day.',
      why: 'Both totals are reported per day.',
      how: 'The three 2 May payments form one group.',
      alternatives: 'Grouping by day and parity would give two rows per day instead of two columns.',
      tradeoff: 'One group per day gives the requested one row per day.',
      when: 'Daily rollups with several measures.',
    },
    {
      line: 6,
      what: 'Lists the days in date order and ends the statement.',
      why: 'The result must be ordered by transaction_date.',
      how: 'Dates sort chronologically: 2 May before 3 May.',
      alternatives: 'Descending order would show the latest day first.',
      tradeoff: 'The question asks for ascending dates.',
      when: 'Time series shown oldest first.',
    },
  ],
  alternatives: [
    {
      name: 'FILTER with COALESCE',
      sql: `select transaction_date,
       coalesce(sum(amount) filter (where amount % 2 = 1), 0) as odd_sum,
       coalesce(sum(amount) filter (where amount % 2 = 0), 0) as even_sum
from transactions
group by transaction_date
order by transaction_date;`,
      verdict: 'equivalent',
      explanation: 'FILTER sums only matching rows and gives NULL when none match; COALESCE turns that NULL into 0.',
      readability: 'States each condition once, next to its sum.',
      performance: 'The same single pass.',
      prefer: 'Either; FILTER is PostgreSQL syntax that MySQL lacks.',
    },
    {
      name: 'FILTER without COALESCE',
      sql: `select transaction_date,
       sum(amount) filter (where amount % 2 = 1) as odd_sum,
       sum(amount) filter (where amount % 2 = 0) as even_sum
from transactions
group by transaction_date
order by transaction_date;`,
      verdict: 'differs',
      differsOn: ['sample', 'one-sided-days'],
      explanation: 'A day with no odd (or no even) amounts shows NULL instead of 0.',
      readability: 'Looks complete.',
      performance: 'Same.',
      prefer: 'The reference, or wrap in COALESCE.',
    },
  ],
  debugging: [
    {
      name: 'CASE without ELSE',
      sql: `select transaction_date,
       sum(case when amount % 2 = 1 then amount end) as odd_sum,
       sum(case when amount % 2 = 0 then amount end) as even_sum
from transactions
group by transaction_date
order by transaction_date;`,
      errorPattern: null,
      differsOn: ['sample', 'one-sided-days'],
      what: 'No error; a day with only even amounts shows NULL for odd_sum.',
      where: 'The CASE has no ELSE, so non-matching rows give NULL.',
      why: 'SUM ignores NULLs, and a sum of nothing but NULLs is NULL, not 0.',
      diagnose: 'Blank cells on days that have only one kind of amount.',
      fix: 'Add `else 0`.',
      prevent: 'When a total must show 0, make the CASE produce 0.',
    },
    {
      name: 'MySQL’s MOD as an operator',
      sql: `select transaction_date,
       sum(case when amount mod 2 = 1 then amount else 0 end) as odd_sum
from transactions
group by transaction_date;`,
      errorPattern: 'syntax error at or near "mod"',
      what: 'PostgreSQL refuses the statement.',
      where: '`amount mod 2`.',
      why: 'MySQL accepts MOD as an infix operator; PostgreSQL has % or the function mod(a, b).',
      diagnose: 'A syntax error at the word mod.',
      fix: 'Write `amount % 2` or `mod(amount, 2)`.',
      prevent: 'Use % for remainders; it works in both.',
    },
  ],
  experiments: [
    {
      name: 'An odd payment on 3 May',
      hypothesis: 'A payment of 15 on 3 May changes its odd_sum from 0 to 15 and leaves even_sum at 64.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into transactions (transaction_id, amount, transaction_date) values (5, 15, '2024-05-03')"],
      why: '15 % 2 = 1, so it goes into the odd total only.',
      conclusion: 'Each amount lands in exactly one of the two totals.',
      changesResult: true,
    },
    {
      name: 'Show each payment’s remainder',
      hypothesis: 'Listing amount % 2 per payment shows how each one is classified.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select transaction_id, transaction_date, amount, amount % 2 as remainder
from transactions
order by transaction_date, transaction_id;`,
      why: '45 and 7 have remainder 1; 120 and 64 have remainder 0.',
      conclusion: 'The remainder by 2 is the whole odd/even test.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A bakery’s accountant splits each day’s card takings into odd and even amounts for a quick reconciliation check.',
    statement: 'Return transaction_date, odd_sum (total of that day’s odd amounts) and even_sum (total of that day’s even amounts), with 0 where a day has none of a kind, ordered by transaction_date.',
    objective: 'Compute two conditional totals per group with CASE … ELSE 0 inside SUM.',
    assumptions: ['Amounts are positive whole numbers.', 'Dates have no time part.'],
    intuition: 'For each day, add every amount into one of two totals depending on whether it divides evenly by 2.',
    construction: ['Group by transaction_date.', 'SUM(CASE odd THEN amount ELSE 0).', 'SUM(CASE even THEN amount ELSE 0).', 'Order by date.'],
    processing: 'FROM transactions → GROUP BY transaction_date → two conditional SUMs per group → SELECT → ORDER BY date.',
    complexity: 'One grouping pass: O(n), plus sorting the days.',
    mistakes: ['CASE without ELSE, giving NULL instead of 0.', 'FILTER without COALESCE.', 'MySQL’s infix MOD.'],
    hints: ['How do you test whether a number is odd?', 'What is the SUM of no rows?', 'Can one row feed both totals?'],
    edgeCases: ['A day with only odd or only even amounts.', 'A single payment on a day.', 'No payments: empty.'],
    postgresNotes: ['MySQL’s `a MOD b` becomes `a % b` or `mod(a, b)` in PostgreSQL.', 'FILTER (WHERE …) on aggregates is PostgreSQL syntax; MySQL needs CASE.'],
    practice: 'Also return how many odd and how many even payments each day had.',
  },
};
