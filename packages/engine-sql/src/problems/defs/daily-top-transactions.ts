import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select t.transaction_id
from transactions t
where t.amount = (select max(x.amount) from transactions x where x.day::date = t.day::date)
order by t.transaction_id;`;

export const dailyTopTransactions: SqlProblemDef = {
  id: 'daily-top-transactions',
  title: 'Largest transaction of each calendar day',
  catalogueIds: ['lc1831'],
  interpreted: false,
  area: 14,
  concepts: ['a timestamp cast to its calendar date', 'a correlated MAX per day', 'ties kept', 'RANK as the window version'],
  tables: [
    {
      name: 'transactions',
      meaning: 'Card payments taken at a farm shop’s till, each with the moment it was taken.',
      columns: [
        { name: 'transaction_id', type: 'integer', primaryKey: true, meaning: 'Receipt number of the payment.' },
        { name: 'day', type: 'timestamp', meaning: 'Date and time the payment was taken.' },
        { name: 'amount', type: 'integer', meaning: 'Amount paid, in whole rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'On 2024-02-14 the biggest payment is 1850 (receipt 102); on 2024-02-15 it is 960 (receipt 106); on 2024-02-16 there is a single payment of 75, which is the top of its day.',
      rows: {
        transactions: [
          [101, '2024-02-14 08:12:40', 420],
          [102, '2024-02-14 11:05:00', 1850],
          [103, '2024-02-14 17:48:19', 300],
          [104, '2024-02-15 09:00:00', 610],
          [105, '2024-02-15 13:30:25', 150],
          [106, '2024-02-15 19:59:59', 960],
          [107, '2024-02-16 10:20:00', 75],
        ],
      },
    },
    {
      id: 'midnight-ties',
      name: 'Ties and payments around midnight',
      why: 'Receipts 201 and 203 tie at 500 on 2024-03-31 and both are kept; 202 at 23:59:59 belongs to March 31 and 204 at 00:00:00 to April 1, so a day boundary off by one second would mix them up.',
      rows: {
        transactions: [
          [201, '2024-03-31 09:15:00', 500],
          [202, '2024-03-31 23:59:59', 420],
          [203, '2024-03-31 12:00:00', 500],
          [204, '2024-04-01 00:00:00', 480],
          [205, '2024-04-01 14:10:00', 90],
        ],
      },
    },
    {
      id: 'no-payments',
      name: 'Till not yet used',
      why: 'With no payments recorded there is no day to look at, so there is no maximum and the answer is empty.',
      rows: { transactions: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['transaction_id'],
      rows: [[102], [106], [107]],
    },
    'midnight-ties': {
      columns: ['transaction_id'],
      rows: [[201], [203], [204]],
    },
    'no-payments': {
      columns: ['transaction_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns only the receipt number of each winning payment.',
      why: 'The question asks for the transaction ids, nothing else.',
      how: 'In the sample the winning receipts are 102, 106 and 107.',
      alternatives: 'Adding the date and amount would help checking but changes the answer’s shape.',
      tradeoff: 'Returning exactly the asked columns keeps the answer comparable.',
      when: 'Whenever the output columns are fixed by the question.',
    },
    {
      line: 2,
      what: 'Reads every payment, calling the table `t`.',
      why: 'Each payment is a candidate; the filter keeps those that are the largest of their day.',
      how: 'All seven sample payments are tested one by one.',
      alternatives: 'Starting from a grouped list of daily maxima would need a join back to transactions.',
      tradeoff: 'Filtering raw rows avoids a derived table at the cost of a subquery per row.',
      when: 'Keeping whole rows that meet a per-group condition.',
    },
    {
      line: 3,
      what: 'Keeps a payment when its amount equals the largest amount taken on the same calendar date.',
      why: 'day is a timestamp, so it is cast to date to compare whole days, and every payment equal to the maximum survives, keeping ties.',
      how: 'Receipt 102 (1850) is the maximum of 2024-02-14 and is kept; 101 (420) and 103 (300) are not.',
      alternatives: 'rank() over (partition by day::date order by amount desc) = 1 keeps the same rows with a window.',
      tradeoff: 'The correlated MAX is drawable; the window reads the table once.',
      when: 'Top-row-per-group questions where ties must all be kept.',
    },
    {
      line: 4,
      what: 'Sorts the receipts in ascending order and ends the statement.',
      why: 'The answer must be ordered by transaction_id.',
      how: 'The sample answer comes out as 102, 106, 107.',
      alternatives: 'Ordering by day would also look natural but is not what is asked.',
      tradeoff: 'transaction_id is the key, so this order is fully deterministic.',
      when: 'Whenever the question names the output order.',
    },
  ],
  alternatives: [
    {
      name: 'RANK per calendar day',
      sql: `select transaction_id
from (
  select transaction_id,
         rank() over (partition by day::date order by amount desc) as rnk
  from transactions
) ranked
where rnk = 1
order by transaction_id;`,
      verdict: 'equivalent',
      explanation: 'Ranks each day’s payments from largest to smallest; RANK gives tied payments the same rank 1.',
      readability: 'The standard window pattern for “top per group, ties kept”.',
      performance: 'One sort by day and amount.',
      prefer: 'This for large tables; the correlated MAX when the steps should be traced.',
    },
    {
      name: 'ROW_NUMBER per calendar day',
      sql: `select transaction_id
from (
  select transaction_id,
         row_number() over (partition by day::date order by amount desc, transaction_id) as rn
  from transactions
) ranked
where rn = 1
order by transaction_id;`,
      verdict: 'differs',
      differsOn: ['midnight-ties'],
      explanation: 'ROW_NUMBER never repeats a number, so of two tied payments only the one with the smaller receipt survives.',
      readability: 'Looks almost the same as the RANK form.',
      performance: 'The same.',
      prefer: 'RANK, or the reference: ties must all be kept.',
    },
  ],
  debugging: [
    {
      name: 'MySQL DATE_FORMAT to get the day',
      sql: `select t.transaction_id
from transactions t
where t.amount = (select max(x.amount) from transactions x where date_format(x.day, '%Y-%m-%d') = date_format(t.day, '%Y-%m-%d'))
order by t.transaction_id;`,
      errorPattern: 'function date_format\\(timestamp without time zone, unknown\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`date_format(x.day, …)` in the subquery.',
      why: 'DATE_FORMAT is a MySQL function; PostgreSQL formats dates with to_char and truncates them with a cast or date_trunc.',
      diagnose: 'A “function date_format(timestamp without time zone, unknown) does not exist” error.',
      fix: 'Compare `x.day::date = t.day::date`.',
      prevent: 'Translate MySQL date functions before running a query on PostgreSQL.',
    },
    {
      name: 'Comparing whole timestamps',
      sql: `select t.transaction_id
from transactions t
where t.amount = (select max(x.amount) from transactions x where x.day = t.day)
order by t.transaction_id;`,
      errorPattern: null,
      differsOn: ['sample', 'midnight-ties'],
      what: 'No error; every payment is returned.',
      where: '`x.day = t.day` compares the full timestamp, time included.',
      why: 'Each payment has its own second, so its “group” is only itself and it is always its own maximum.',
      diagnose: 'The answer lists every receipt in the table.',
      fix: 'Cast both sides to date so the group is the calendar day.',
      prevent: 'When a column holds date and time, decide whether the question means the moment or the day.',
    },
  ],
  experiments: [
    {
      name: 'A matching big sale on 14 February',
      hypothesis: 'Another 1850 payment on 2024-02-14 ties with receipt 102, and both are listed.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into transactions (transaction_id, day, amount) values (108, '2024-02-14 18:30:00', 1850)"],
      why: 'Receipt 108 equals the day’s maximum, so the filter keeps it as well as 102.',
      conclusion: 'Comparing with the maximum keeps every tied row, which is what the question asks.',
      changesResult: true,
    },
    {
      name: 'date_trunc instead of a cast',
      hypothesis: 'Truncating timestamps to midnight groups payments into the same days as casting to date.',
      caseId: 'midnight-ties',
      before: REFERENCE,
      after: `select t.transaction_id
from transactions t
where t.amount = (select max(x.amount) from transactions x where date_trunc('day', x.day) = date_trunc('day', t.day))
order by t.transaction_id;`,
      why: 'date_trunc(\'day\', …) keeps the type timestamp but sets the time to 00:00:00, so two payments share a value exactly when they share a date.',
      conclusion: 'A cast and a truncation are two ways to say “the same calendar day”.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A farm shop’s owner wants a list of the single biggest card payment of every trading day, to check large sales against the stock book.',
    statement: 'Return the transaction_id of every payment whose amount is the largest amount taken on its calendar day. If several payments tie for the largest on a day, return all of them. Order the result by transaction_id.',
    objective: 'Group timestamps by calendar day and keep every row equal to its group’s maximum.',
    assumptions: ['A calendar day runs from 00:00:00 to 23:59:59 in the stored time, with no time-zone conversion.', 'amount is never NULL.'],
    intuition: 'For each payment, find the largest amount on the same date; if this payment matches it, it is a top payment of its day.',
    construction: ['Read every payment.', 'Cast its timestamp to a date.', 'Compare its amount with the correlated MAX for that date.', 'Return the receipts in ascending order.'],
    processing: 'FROM transactions → WHERE amount = correlated MAX over the same day::date → SELECT transaction_id → ORDER BY transaction_id.',
    complexity: 'O(n²) for the correlated form without an index on the day; the window form is one sort, O(n log n).',
    mistakes: ['Comparing full timestamps, which makes each payment its own day.', 'Using ROW_NUMBER and losing ties.', 'Using MySQL’s DATE_FORMAT or DATE() habits without checking PostgreSQL.'],
    hints: ['What part of the timestamp defines the day?', 'What happens if two payments on a day have the same top amount?', 'Which day does 23:59:59 belong to, and which 00:00:00?'],
    edgeCases: ['A day with one payment: it is the top.', 'Tied top amounts: all kept.', 'Payments at 23:59:59 and 00:00:00 land on different days.', 'No payments: empty.'],
    postgresNotes: ['MySQL’s DATE(day) becomes day::date (or date_trunc(\'day\', day)) in PostgreSQL; DATE_FORMAT does not exist and to_char is its counterpart.', 'MySQL’s DATETIME is TIMESTAMP (without time zone) in PostgreSQL.'],
    practice: 'Also return each day’s date and its top amount, one row per day.',
  },
};
