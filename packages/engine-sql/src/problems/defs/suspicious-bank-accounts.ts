import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct a.account_id
from accounts a
join transactions t on t.account_id = a.account_id and t.type = 'Creditor'
where (select sum(x.amount) from transactions x
       where x.account_id = a.account_id and x.type = 'Creditor'
         and date_trunc('month', x.day) = date_trunc('month', t.day)) > a.max_income
  and (select sum(y.amount) from transactions y
       where y.account_id = a.account_id and y.type = 'Creditor'
         and date_trunc('month', y.day) = date_trunc('month', t.day) + interval '1 month') > a.max_income
order by a.account_id;`;

export const suspiciousBankAccounts: SqlProblemDef = {
  id: 'suspicious-bank-accounts',
  title: 'Accounts over their income limit two months running',
  catalogueIds: ['lc1843'],
  interpreted: false,
  area: 14,
  concepts: [
    'monthly totals with date_trunc',
    'the next calendar month as month + interval 1 month',
    'correlated SUM subqueries for this month and the next',
    'DISTINCT because each transaction can start the same pair of months',
    'a self-join of monthly totals as the CTE version',
  ],
  tables: [
    {
      name: 'accounts',
      meaning: 'Customer accounts at a small bank, each with the monthly income the bank considers normal for it.',
      columns: [
        { name: 'account_id', type: 'integer', primaryKey: true, meaning: 'The account’s number.' },
        { name: 'max_income', type: 'integer', meaning: 'The highest monthly income, in euros, expected for this account.' },
      ],
    },
    {
      name: 'transactions',
      meaning: 'Money moving into or out of the accounts.',
      columns: [
        { name: 'transaction_id', type: 'integer', primaryKey: true, meaning: 'The transaction’s number.' },
        { name: 'account_id', type: 'integer', references: 'accounts.account_id', meaning: 'The account the money moved into or out of.' },
        { name: 'type', type: 'text', meaning: "'Creditor' when money came into the account (income), 'Debtor' when it went out." },
        { name: 'amount', type: 'integer', meaning: 'The amount moved, in euros.' },
        { name: 'day', type: 'timestamp', meaning: 'Date and time of the transaction.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Account 1 earns 4500 in March and 4200 in April, both above its 4000 limit, so it is suspicious. Account 2 exceeds its limit in March and May but not April, and account 3’s large March payment is outgoing (Debtor), so neither is listed.',
      rows: {
        accounts: [
          [1, 4000],
          [2, 9000],
          [3, 2500],
        ],
        transactions: [
          [101, 1, 'Creditor', 3000, '2024-03-05 10:15:00'],
          [102, 1, 'Debtor', 2000, '2024-03-12 16:40:00'],
          [103, 1, 'Creditor', 1500, '2024-03-21 09:05:00'],
          [104, 1, 'Creditor', 4200, '2024-04-10 11:30:00'],
          [105, 2, 'Creditor', 9500, '2024-03-01 08:00:00'],
          [106, 2, 'Creditor', 8000, '2024-04-01 08:00:00'],
          [107, 2, 'Creditor', 9800, '2024-05-02 08:00:00'],
          [108, 3, 'Creditor', 2600, '2024-02-14 13:20:00'],
          [109, 3, 'Debtor', 3000, '2024-03-03 18:45:00'],
          [110, 3, 'Creditor', 1000, '2024-03-28 12:00:00'],
          [111, 3, 'Creditor', 2400, '2024-04-19 15:10:00'],
        ],
      },
    },
    {
      id: 'month-edges',
      name: 'Year ends, exact limits and split payments',
      why: 'Account 11 exceeds in December 2023 and January 2024, consecutive across the year end. Account 12 hits exactly 1000 in May, which does not exceed. Account 13 exceeds in July 2023 and August 2024, a year apart. Account 14 exceeds only by adding two February payments.',
      rows: {
        accounts: [
          [11, 1000],
          [12, 1000],
          [13, 1000],
          [14, 500],
        ],
        transactions: [
          [201, 11, 'Creditor', 1200, '2023-12-31 23:50:00'],
          [202, 11, 'Creditor', 1100, '2024-01-01 00:05:00'],
          [203, 12, 'Creditor', 1000, '2024-05-15 10:00:00'],
          [204, 12, 'Creditor', 1500, '2024-06-15 10:00:00'],
          [205, 13, 'Creditor', 1600, '2023-07-15 10:00:00'],
          [206, 13, 'Creditor', 1700, '2024-08-02 10:00:00'],
          [207, 14, 'Creditor', 400, '2024-02-03 09:00:00'],
          [208, 14, 'Creditor', 300, '2024-02-27 17:30:00'],
          [209, 14, 'Creditor', 600, '2024-03-08 11:45:00'],
        ],
      },
    },
    {
      id: 'no-suspicious-accounts',
      name: 'Nothing suspicious',
      why: 'Account 21 exceeds its limit in January and March but not February, and account 22’s large movements are outgoing, so no account qualifies and the answer is empty.',
      rows: {
        accounts: [
          [21, 3000],
          [22, 500],
        ],
        transactions: [
          [301, 21, 'Creditor', 3100, '2024-01-20 10:00:00'],
          [302, 21, 'Creditor', 2900, '2024-02-20 10:00:00'],
          [303, 21, 'Creditor', 3200, '2024-03-20 10:00:00'],
          [304, 22, 'Creditor', 100, '2024-05-05 10:00:00'],
          [305, 22, 'Debtor', 900, '2024-05-06 10:00:00'],
          [306, 22, 'Debtor', 800, '2024-06-06 10:00:00'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['account_id'],
      rows: [[1]],
    },
    'month-edges': {
      columns: ['account_id'],
      rows: [[11], [14]],
    },
    'no-suspicious-accounts': {
      columns: ['account_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each suspicious account once.',
      why: 'Several income transactions in the same month all start the same pair of months, so duplicates must be removed.',
      how: 'Account 1’s transactions 101 and 103 are both in March and both pass, but account 1 is listed once.',
      alternatives: 'Grouping by a.account_id instead of DISTINCT gives the same single row per account.',
      tradeoff: 'DISTINCT is the shortest way to collapse repeated matches.',
      when: 'Whenever a join can find the same qualifying fact more than once.',
    },
    {
      line: 2,
      what: 'Reads the accounts, calling the table a.',
      why: 'Each account brings its own max_income limit.',
      how: 'The sample has three accounts with limits 4000, 9000 and 2500.',
      alternatives: 'Starting from transactions and joining accounts afterwards gives the same rows.',
      tradeoff: 'Starting from accounts keeps the limit close to where it is compared.',
      when: 'Comparing activity against a per-entity threshold.',
    },
    {
      line: 3,
      what: 'Pairs each account with its incoming transactions, each of which marks a candidate first month.',
      why: 'A suspicious run must start in a month that has income, and every such month has at least one Creditor transaction.',
      how: 'Account 1 gets transactions 101, 103 (March) and 104 (April) as candidate starts; the outgoing 102 is skipped.',
      alternatives: 'A grouped table of monthly totals would give one row per month instead of per transaction.',
      tradeoff: 'Using raw transactions keeps one SELECT but repeats months, which line 1 cleans up.',
      when: 'When the candidate periods are exactly the periods with activity.',
    },
    {
      line: 4,
      what: 'Opens a subquery summing this account’s income ...',
      why: 'Monthly income is the sum of all Creditor amounts in the month, not a single payment.',
      how: 'For a March start of account 1 it will add transactions 101 and 103.',
      alternatives: 'A window sum partitioned by account and month would attach the total to every row.',
      tradeoff: 'A correlated subquery is drawable; the window form is not in this curriculum.',
      when: 'A per-group total needed next to individual rows.',
    },
    {
      line: 5,
      what: '... limited to the same account and to incoming money only ...',
      why: 'Debtor transactions are money leaving the account and are not income.',
      how: 'Account 1’s March Debtor transaction 102 for 2000 is left out of the total.',
      alternatives: "A CASE inside the sum (case when type = 'Creditor' then amount end) does the same filtering.",
      tradeoff: 'Filtering in WHERE is clearer than a conditional sum here.',
      when: 'Totals over one kind of movement in a mixed ledger.',
    },
    {
      line: 6,
      what: '... in the same calendar month as the starting transaction, and checks it exceeds the limit.',
      why: 'date_trunc maps every moment of a month to its first instant, so equal values mean the same month and year.',
      how: 'March for account 1 sums 3000 + 1500 = 4500, which is above 4000.',
      alternatives: "to_char(x.day, 'YYYY-MM') = to_char(t.day, 'YYYY-MM') compares month labels instead.",
      tradeoff: 'date_trunc keeps a timestamp, which line 9 can add an interval to.',
      when: 'Grouping or matching moments by calendar month.',
    },
    {
      line: 7,
      what: 'Requires a second total, for the following month, ...',
      why: 'Suspicion needs two consecutive months over the limit, so the next month is checked as well.',
      how: 'For account 1’s March start, this subquery looks at April.',
      alternatives: 'LEAD over monthly totals would bring the next month’s total onto the same row.',
      tradeoff: 'A second correlated subquery repeats work but stays a single drawable SELECT.',
      when: 'Comparing a period with the period right after it.',
    },
    {
      line: 8,
      what: '... again only this account’s incoming transactions ...',
      why: 'The next month’s income is defined the same way as this month’s.',
      how: 'Account 1’s April income is transaction 104 alone.',
      alternatives: 'Reusing one monthly-totals CTE twice would avoid writing the filter twice.',
      tradeoff: 'Repetition is the price of avoiding a CTE.',
      when: 'Any second look-up with the same filter.',
    },
    {
      line: 9,
      what: '... in the month after the starting month, and checks that total exceeds the limit too.',
      why: 'Adding one month to the truncated month gives the next calendar month, even across a year end.',
      how: 'April for account 1 is 4200 > 4000, so account 1 qualifies; account 11’s December start finds January 2024.',
      alternatives: 'Comparing month numbers (extract(month …) + 1) fails from December to January.',
      tradeoff: 'Interval arithmetic on dates handles year ends and month lengths correctly.',
      when: 'Finding the next or previous calendar period.',
    },
    {
      line: 10,
      what: 'Sorts the accounts by number and ends the statement.',
      why: 'Any order is accepted; key order makes checking easy.',
      how: 'The sample answer is the single account 1.',
      alternatives: 'Ordering by max_income would show low-limit accounts first.',
      tradeoff: 'Key order is the simplest deterministic choice.',
      when: 'Returning an id list where the order is not part of the question.',
    },
  ],
  alternatives: [
    {
      name: 'Monthly totals CTE joined to the next month',
      sql: `with monthly as (
  select t.account_id, date_trunc('month', t.day) as month, sum(t.amount) as income
  from transactions t
  where t.type = 'Creditor'
  group by t.account_id, date_trunc('month', t.day)
)
select distinct m1.account_id
from monthly m1
join monthly m2 on m2.account_id = m1.account_id and m2.month = m1.month + interval '1 month'
join accounts a on a.account_id = m1.account_id
where m1.income > a.max_income and m2.income > a.max_income
order by m1.account_id;`,
      verdict: 'equivalent',
      explanation: 'Monthly income is computed once per account and month; joining the table to itself on the next month finds every pair of consecutive months.',
      readability: 'The monthly totals have a name, which makes the rule easy to read.',
      performance: 'Sums each month once instead of once per transaction.',
      prefer: 'This for real data; the reference when one drawable SELECT is wanted.',
    },
    {
      name: 'Any two months over the limit',
      sql: `with monthly as (
  select t.account_id, date_trunc('month', t.day) as month, sum(t.amount) as income
  from transactions t
  where t.type = 'Creditor'
  group by t.account_id, date_trunc('month', t.day)
)
select m.account_id
from monthly m
join accounts a on a.account_id = m.account_id
where m.income > a.max_income
group by m.account_id
having count(*) >= 2
order by m.account_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'month-edges', 'no-suspicious-accounts'],
      explanation: 'Counts months over the limit without checking that they are next to each other, so accounts 2, 13 and 21 are wrongly listed.',
      readability: 'Simpler, because it drops the hardest part of the rule.',
      performance: 'Slightly cheaper: no self-join.',
      prefer: 'The reference: the months must be consecutive.',
    },
  ],
  debugging: [
    {
      name: 'Reaching the limit counted as exceeding it',
      sql: `select distinct a.account_id
from accounts a
join transactions t on t.account_id = a.account_id and t.type = 'Creditor'
where (select sum(x.amount) from transactions x
       where x.account_id = a.account_id and x.type = 'Creditor'
         and date_trunc('month', x.day) = date_trunc('month', t.day)) >= a.max_income
  and (select sum(y.amount) from transactions y
       where y.account_id = a.account_id and y.type = 'Creditor'
         and date_trunc('month', y.day) = date_trunc('month', t.day) + interval '1 month') >= a.max_income
order by a.account_id;`,
      errorPattern: null,
      differsOn: ['month-edges'],
      what: 'No error, but account 12, whose May income equals its limit exactly, is listed.',
      where: 'The two `>=` comparisons.',
      why: 'Income must exceed max_income; reaching it exactly is allowed.',
      diagnose: 'Check any listed account whose monthly income equals its limit.',
      fix: 'Use `>` in both comparisons.',
      prevent: 'Turn “exceeds” into > and “at least” into >=, and test the equal value.',
    },
    {
      name: 'Next month by month number only',
      sql: `select distinct a.account_id
from accounts a
join transactions t on t.account_id = a.account_id and t.type = 'Creditor'
where (select sum(x.amount) from transactions x
       where x.account_id = a.account_id and x.type = 'Creditor'
         and date_trunc('month', x.day) = date_trunc('month', t.day)) > a.max_income
  and (select sum(y.amount) from transactions y
       where y.account_id = a.account_id and y.type = 'Creditor'
         and extract(month from y.day) = extract(month from t.day) + 1) > a.max_income
order by a.account_id;`,
      errorPattern: null,
      differsOn: ['month-edges'],
      what: 'No error, but December→January runs are missed and July 2023 is linked to August 2024.',
      where: 'The month-number comparison in the second subquery.',
      why: 'Month 12 + 1 is 13, which never exists, and comparing month numbers ignores the year.',
      diagnose: 'Test an account whose run crosses a year end, and one with the same months in different years.',
      fix: "Compare whole months: date_trunc('month', y.day) = date_trunc('month', t.day) + interval '1 month'.",
      prevent: 'Do calendar arithmetic on dates or timestamps, never on extracted parts.',
    },
    {
      name: 'MySQL DATE_FORMAT',
      sql: `select t.account_id, date_format(t.day, '%Y-%m') as month, sum(t.amount) as income
from transactions t
where t.type = 'Creditor'
group by t.account_id, date_format(t.day, '%Y-%m');`,
      errorPattern: 'function date_format\\(timestamp without time zone, unknown\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The `date_format(…)` calls.',
      why: 'DATE_FORMAT is MySQL’s; PostgreSQL formats with to_char and truncates with date_trunc.',
      diagnose: 'The error names the missing function and its argument types.',
      fix: "Use date_trunc('month', t.day), or to_char(t.day, 'YYYY-MM') for a label.",
      prevent: 'Learn the PostgreSQL names of the date functions you use most.',
    },
  ],
  experiments: [
    {
      name: 'Account 2 gets a bonus in April',
      hypothesis: 'An extra 1200 of April income lifts account 2 to 9200, above its 9000 limit, making March–April a suspicious run.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into transactions (transaction_id, account_id, type, amount, day) values (112, 2, 'Creditor', 1200, '2024-04-25 14:00:00')"],
      changesResult: true,
      why: 'April’s total is now 8000 + 1200 = 9200, and March was already 9500.',
      conclusion: 'Income is a monthly total, so a small payment can push a whole month over the limit.',
    },
    {
      name: 'Without DISTINCT',
      hypothesis: 'Removing DISTINCT lists account 1 once for every March income transaction.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select a.account_id
from accounts a
join transactions t on t.account_id = a.account_id and t.type = 'Creditor'
where (select sum(x.amount) from transactions x
       where x.account_id = a.account_id and x.type = 'Creditor'
         and date_trunc('month', x.day) = date_trunc('month', t.day)) > a.max_income
  and (select sum(y.amount) from transactions y
       where y.account_id = a.account_id and y.type = 'Creditor'
         and date_trunc('month', y.day) = date_trunc('month', t.day) + interval '1 month') > a.max_income
order by a.account_id;`,
      changesResult: true,
      why: 'Transactions 101 and 103 are both in March, and each one starts the same March–April run.',
      conclusion: 'When candidate starts are raw rows rather than months, DISTINCT is what makes each account appear once.',
    },
  ],
  teaching: {
    scenario: 'A small bank flags accounts whose incoming money is unusually high for more than a single month, as a possible sign of money laundering.',
    statement: 'An account’s income in a calendar month is the sum of its Creditor transactions that month. Return the account_id of every account whose income exceeded its max_income in two or more consecutive months. Any order is accepted.',
    objective: 'Total amounts by calendar month and compare each month with the next one, handling year ends correctly.',
    assumptions: [
      '“Exceeds” is strict: income equal to max_income does not count.',
      'Consecutive months are adjacent calendar months, so December 2023 and January 2024 are consecutive.',
      'Debtor transactions are money leaving the account and never count as income.',
    ],
    intuition: 'Work out each account’s income per calendar month. A suspicious account has some month over its limit whose next month is also over the limit.',
    construction: [
      'Join accounts to their Creditor transactions; each one marks a candidate month.',
      'Sum the account’s Creditor amounts in that month and compare with max_income.',
      'Sum them in the month after and compare again.',
      'Keep accounts where both pass, once each.',
    ],
    processing: 'FROM accounts → JOIN Creditor transactions → WHERE this month’s total > limit AND next month’s total > limit (two correlated sums) → DISTINCT account_id → ORDER BY.',
    complexity: 'Each candidate transaction runs two sums over the account’s transactions: O(t²) per account without an index; the CTE version sums each month once.',
    mistakes: [
      'Counting any two months over the limit, not consecutive ones.',
      'Using >= where the rule says “exceeds”.',
      'Finding the next month by month number, which breaks at December.',
      'Including Debtor transactions in income.',
    ],
    hints: [
      'What single value represents “March 2024” for every moment in March 2024?',
      'How do you get the month after December 2023 without special cases?',
      'Can one account match the rule more than once?',
    ],
    edgeCases: [
      'December followed by January: consecutive.',
      'Income exactly equal to the limit: not suspicious.',
      'Income over the limit only when several payments are added: counts.',
      'Two months over the limit with a gap: not suspicious.',
    ],
    postgresNotes: [
      'MySQL date functions (DATE_FORMAT, DATEDIFF, DATE_SUB, YEAR, MONTH) become to_char, date subtraction, interval arithmetic and EXTRACT in PostgreSQL.',
      'MySQL ENUM columns become text with a CHECK constraint (or a PostgreSQL enum type); here type is plain text.',
      'type and day are not reserved words in PostgreSQL, so they work as column names unquoted.',
    ],
    practice: 'Also return the first month of each account’s earliest suspicious run.',
  },
};
