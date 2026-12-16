import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select to_char(trans_date, 'YYYY-MM') as month, country,
       count(*) as trans_count,
       sum(case when state = 'approved' then 1 else 0 end) as approved_count,
       sum(amount) as trans_total_amount,
       sum(case when state = 'approved' then amount else 0 end) as approved_total_amount
from transactions
group by to_char(trans_date, 'YYYY-MM'), country
order by month, country;`;

export const monthlyTransactions: SqlProblemDef = {
  id: 'monthly-transactions',
  title: 'Monthly transactions per country',
  catalogueIds: ['lc1193'],
  interpreted: false,
  area: 10,
  concepts: ['grouping by a formatted month', 'conditional counts and sums', 'ELSE 0 so a group with no approvals shows 0', 'NULL as its own group'],
  tables: [
    {
      name: 'transactions',
      meaning: 'Card transactions at a payment company: country, whether it was approved, amount and day.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Transaction number.' },
        { name: 'country', type: 'text', nullable: true, meaning: 'Two-letter country code, or NULL when unknown.' },
        { name: 'state', type: "text check (state in ('approved', 'declined'))", meaning: 'Whether the transaction went through.' },
        { name: 'amount', type: 'integer', meaning: 'Amount, in whole currency units.' },
        { name: 'trans_date', type: 'date', meaning: 'Day of the transaction.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'January has three IN transactions (two approved) and one AE; February has one IN transaction, declined, so its approved count and total are 0, not NULL.',
      rows: {
        transactions: [
          [1, 'IN', 'approved', 1200, '2026-01-04'],
          [2, 'IN', 'declined', 300, '2026-01-09'],
          [3, 'AE', 'approved', 5000, '2026-01-20'],
          [4, 'IN', 'approved', 800, '2026-01-31'],
          [5, 'IN', 'declined', 450, '2026-02-01'],
        ],
      },
    },
    {
      id: 'unknown-country',
      name: 'Unknown country and month ends',
      why: 'Two transactions have no country: they form their own group. 31 March and 1 April fall in different months.',
      rows: {
        transactions: [
          [1, null, 'approved', 100, '2026-03-31'],
          [2, null, 'approved', 250, '2026-03-02'],
          [3, 'SG', 'declined', 70, '2026-04-01'],
        ],
      },
    },
    {
      id: 'empty',
      name: 'No transactions',
      why: 'An empty table has no months and no countries, so the answer is empty.',
      rows: { transactions: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['month', 'country', 'trans_count', 'approved_count', 'trans_total_amount', 'approved_total_amount'],
      rows: [['2026-01', 'AE', 1, 1, 5000, 5000], ['2026-01', 'IN', 3, 2, 2300, 2000], ['2026-02', 'IN', 1, 0, 450, 0]],
    },
    'unknown-country': {
      columns: ['month', 'country', 'trans_count', 'approved_count', 'trans_total_amount', 'approved_total_amount'],
      rows: [['2026-03', null, 2, 2, 350, 350], ['2026-04', 'SG', 1, 0, 70, 0]],
    },
    empty: {
      columns: ['month', 'country', 'trans_count', 'approved_count', 'trans_total_amount', 'approved_total_amount'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the month as text like 2026-01, and the country.',
      why: 'The report is per month and country, and the month is shown as year and month only.',
      how: "to_char(date, 'YYYY-MM') formats the date; every day of January gives the same text.",
      alternatives: "date_trunc('month', trans_date) keeps a date (the 1st of the month) instead of text.",
      tradeoff: 'Text matches the requested format; a date sorts and computes better.',
      when: 'Monthly reports grouped by a formatted date.',
    },
    {
      line: 2,
      what: 'Counts all transactions in the group.',
      why: 'trans_count includes approved and declined ones.',
      how: 'count(*) counts the rows in the group, whatever they hold.',
      alternatives: 'count(id) gives the same, as id is never NULL.',
      tradeoff: 'count(*) says “all rows” most clearly.',
      when: 'Row totals per group in any report.',
    },
    {
      line: 3,
      what: 'Counts only the approved transactions.',
      why: 'approved_count is a subset of the group.',
      how: 'Each approved row adds 1 and each declined row adds 0; the sum is the count.',
      alternatives: "count(*) filter (where state = 'approved') in PostgreSQL.",
      tradeoff: 'SUM(CASE …) works in every database; FILTER is clearer but PostgreSQL-specific.',
      when: 'Conditional counts beside a total.',
    },
    {
      line: 4,
      what: 'Adds up the amounts of all transactions in the group.',
      why: 'trans_total_amount includes declined ones too.',
      how: 'A plain SUM over the group.',
      alternatives: 'There is no simpler form for an unconditional total.',
      tradeoff: 'None; it is the plain total.',
      when: 'Amount totals per group in any report.',
    },
    {
      line: 5,
      what: 'Adds up the amounts of approved transactions only.',
      why: 'approved_total_amount is the money that actually moved.',
      how: 'Declined rows add 0. ELSE 0 matters: without it a group with no approvals would give NULL.',
      alternatives: "sum(amount) filter (where state = 'approved'), wrapped in coalesce(…, 0).",
      tradeoff: 'ELSE 0 gives 0 for free; FILTER needs COALESCE to do the same.',
      when: 'Conditional totals where none must read 0.',
    },
    {
      line: 6,
      what: 'Reads the transactions, one row each.',
      why: 'All figures come from this table.',
      how: 'Five rows in the sample, in two months.',
      alternatives: 'No other table is needed for this report.',
      tradeoff: 'One table and one grouping keep the query flat.',
      when: 'Single-table reports with several measures.',
    },
    {
      line: 7,
      what: 'Makes one group per month and country.',
      why: 'The report has one row per (month, country) pair that has transactions.',
      how: 'Grouping by the same to_char expression as in SELECT; NULL countries form one group of their own.',
      alternatives: 'PostgreSQL also allows `group by month, country` using the output name.',
      tradeoff: 'Repeating the expression works in every database and avoids confusion with a column named month.',
      when: 'Grouping by a computed value.',
    },
    {
      line: 8,
      what: 'Orders by month, then country, and ends the statement.',
      why: 'Any order is accepted; this one reads like a calendar.',
      how: 'Text months like 2026-01 sort in time order; NULL countries sort last.',
      alternatives: 'Order by approved_total_amount to see the biggest groups first.',
      tradeoff: 'Calendar order suits a report.',
      when: 'Monthly reports read like a calendar.',
    },
  ],
  alternatives: [
    {
      name: 'FILTER clauses',
      sql: `select to_char(trans_date, 'YYYY-MM') as month, country,
       count(*) as trans_count,
       count(*) filter (where state = 'approved') as approved_count,
       sum(amount) as trans_total_amount,
       coalesce(sum(amount) filter (where state = 'approved'), 0) as approved_total_amount
from transactions
group by to_char(trans_date, 'YYYY-MM'), country
order by month, country;`,
      verdict: 'equivalent',
      explanation: 'FILTER limits each aggregate to approved rows; COALESCE turns a NULL sum into 0.',
      readability: 'Reads well in PostgreSQL.',
      performance: 'Same.',
      prefer: 'Either; FILTER does not exist in MySQL.',
    },
    {
      name: 'No ELSE in the approved total',
      sql: `select to_char(trans_date, 'YYYY-MM') as month, country,
       count(*) as trans_count,
       sum(case when state = 'approved' then 1 else 0 end) as approved_count,
       sum(amount) as trans_total_amount,
       sum(case when state = 'approved' then amount end) as approved_total_amount
from transactions
group by to_char(trans_date, 'YYYY-MM'), country
order by month, country;`,
      verdict: 'differs',
      differsOn: ['sample', 'unknown-country'],
      explanation: 'A group with no approved transactions gets NULL instead of 0.',
      readability: 'One word shorter.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Counting approvals with COUNT(CASE … ELSE 0)',
      sql: `select to_char(trans_date, 'YYYY-MM') as month, country,
       count(*) as trans_count,
       count(case when state = 'approved' then 1 else 0 end) as approved_count,
       sum(amount) as trans_total_amount,
       sum(case when state = 'approved' then amount else 0 end) as approved_total_amount
from transactions
group by to_char(trans_date, 'YYYY-MM'), country
order by month, country;`,
      errorPattern: null,
      differsOn: ['sample', 'unknown-country'],
      what: 'No error; approved_count equals trans_count in every group.',
      where: '`count(case … else 0 end)`.',
      why: 'COUNT counts non-NULL values, and 0 is not NULL, so every row is counted.',
      diagnose: 'Compare approved_count with trans_count: they are always equal.',
      fix: 'Use SUM with 1/0, or COUNT with no ELSE (so non-approved rows are NULL).',
      prevent: 'COUNT counts presence; SUM adds values. Pick one deliberately.',
    },
    {
      name: 'MySQL DATE_FORMAT',
      sql: `select date_format(trans_date, '%Y-%m') as month, count(*)
from transactions
group by month;`,
      errorPattern: 'function date_format\\(date, unknown\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`date_format(…)`.',
      why: 'DATE_FORMAT is MySQL; PostgreSQL uses to_char with its own pattern letters.',
      diagnose: 'A “function does not exist” error naming a date function.',
      fix: "Write to_char(trans_date, 'YYYY-MM').",
      prevent: 'PostgreSQL patterns: YYYY, MM, DD, HH24, MI, SS.',
    },
  ],
  experiments: [
    {
      name: 'February’s transaction gets approved',
      hypothesis: 'Approving transaction 5 changes February’s approved columns from 0 to 1 and 450.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update transactions set state = 'approved' where id = 5"],
      why: 'The group (2026-02, IN) now has one approved row of 450.',
      conclusion: 'Conditional aggregates react to the condition column only.',
      changesResult: true,
    },
    {
      name: 'Group by the day instead of the month',
      hypothesis: 'Grouping by the date splits January into one row per day.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select trans_date, country, count(*) as trans_count
from transactions
group by trans_date, country
order by trans_date, country;`,
      why: 'Every transaction is on a different day, so every row becomes its own group.',
      conclusion: 'The grouping expression decides the reporting period.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A payment company reports, for every month and country, how many card transactions there were and how many went through, with the amounts.',
    statement: 'For each month (as YYYY-MM) and country, return month, country, trans_count, approved_count, trans_total_amount and approved_total_amount. A NULL country is its own group. Any order is accepted.',
    objective: 'Group by a formatted date and compute totals and conditional totals side by side.',
    assumptions: ['state is approved or declined.', 'Amounts are whole numbers.'],
    intuition: 'Put each transaction in its (month, country) bucket; count and sum everything, and separately only the approved ones.',
    construction: ["Format the month with to_char(…, 'YYYY-MM').", 'Group by month and country.', 'count(*) and sum(amount) for all.', 'SUM(CASE … ELSE 0) for approved count and amount.'],
    processing: 'FROM transactions → GROUP BY formatted month, country → SELECT four aggregates per group → ORDER BY.',
    complexity: 'One grouping pass over the transactions: O(n).',
    mistakes: ['COUNT(CASE … ELSE 0 END), which counts every row.', 'No ELSE 0, giving NULL instead of 0.', 'MySQL DATE_FORMAT in PostgreSQL.'],
    hints: ['What text does to_char give for 4 and 31 January?', 'What does COUNT do with a 0?', 'What should approved_total_amount be for a month with no approvals?'],
    edgeCases: ['A group with no approvals shows 0 and 0.', 'NULL countries are one group.', 'Month boundaries split groups.'],
    postgresNotes: [
      "MySQL’s DATE_FORMAT(d, '%Y-%m') is to_char(d, 'YYYY-MM') in PostgreSQL.",
      'The source’s ENUM column is text with a CHECK constraint here.',
    ],
    practice: 'Add an approval_rate column: approved_count divided by trans_count, rounded to two decimals.',
  },
};
