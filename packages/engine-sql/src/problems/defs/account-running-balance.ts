import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select t.account_id, t.day,
       (select sum(case when x.type = 'Deposit' then x.amount else -x.amount end)
        from transactions x
        where x.account_id = t.account_id
          and x.day <= t.day) as balance
from transactions t
order by t.account_id, t.day;`;

export const accountRunningBalance: SqlProblemDef = {
  id: 'account-running-balance',
  title: 'Running balance after every transaction',
  catalogueIds: ['lc2066'],
  interpreted: false,
  area: 14,
  concepts: ['running total', 'correlated subquery as a running SUM', 'CASE turns a withdrawal into a negative amount', 'window SUM with PARTITION BY and ORDER BY'],
  tables: [
    {
      name: 'transactions',
      meaning: 'Money paid into or taken out of the wallets of a cooperative savings club, at most one movement per wallet per day.',
      columns: [
        { name: 'account_id', type: 'integer', primaryKey: true, meaning: 'The savings wallet the money moved in or out of.' },
        { name: 'day', type: 'date', primaryKey: true, meaning: 'The calendar day of the movement; each wallet has at most one movement per day.' },
        { name: 'type', type: 'text', meaning: "'Deposit' when money was paid in, 'Withdraw' when it was taken out." },
        { name: 'amount', type: 'integer', meaning: 'How much money moved, in whole rupees, always positive.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two wallets with deposits and withdrawals on several days; wallet 31 goes 400, 250, 900 and wallet 47 goes 1200, 1200 minus 700 and so on, each wallet counted on its own.',
      rows: {
        transactions: [
          [31, '2025-02-03', 'Deposit', 400],
          [47, '2025-02-04', 'Deposit', 1200],
          [31, '2025-02-10', 'Withdraw', 150],
          [47, '2025-02-11', 'Withdraw', 700],
          [31, '2025-02-17', 'Deposit', 650],
          [47, '2025-02-20', 'Deposit', 80],
        ],
      },
    },
    {
      id: 'year-edge-to-zero',
      name: 'Across a month and a year edge, down to zero',
      why: 'Wallet 8 moves on 31 January, 1 February, 31 December and 1 January of the next year, and its balance falls to exactly 0; the running sum must follow date order, not insertion order, and a one-row wallet must show its own amount.',
      rows: {
        transactions: [
          [8, '2025-01-01', 'Deposit', 300],
          [8, '2024-12-31', 'Deposit', 500],
          [8, '2024-01-31', 'Deposit', 200],
          [8, '2024-02-01', 'Withdraw', 200],
          [8, '2025-01-02', 'Withdraw', 800],
          [12, '2024-12-31', 'Deposit', 75],
        ],
      },
    },
    {
      id: 'no-transactions',
      name: 'No transactions',
      why: 'With no money moved there is no balance to report after any transaction, so the answer is empty.',
      rows: { transactions: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['account_id', 'day', 'balance'],
      rows: [[31, '2025-02-03', 400], [31, '2025-02-10', 250], [31, '2025-02-17', 900], [47, '2025-02-04', 1200], [47, '2025-02-11', 500], [47, '2025-02-20', 580]],
    },
    'year-edge-to-zero': {
      columns: ['account_id', 'day', 'balance'],
      rows: [[8, '2024-01-31', 200], [8, '2024-02-01', 0], [8, '2024-12-31', 500], [8, '2025-01-01', 800], [8, '2025-01-02', 0], [12, '2024-12-31', 75]],
    },
    'no-transactions': {
      columns: ['account_id', 'day', 'balance'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the wallet and the day of each transaction, one output row per transaction.',
      why: 'The question asks for the balance right after every single transaction, so each row of the table becomes one row of the answer.',
      how: 'The sample has six transactions, so the answer has six rows, starting with wallet 31 on 2025-02-03.',
      alternatives: 'Grouping a self-join by account_id and day gives the same rows, one group per transaction.',
      tradeoff: 'Reading the outer table once and computing the balance per row keeps one row per transaction without any grouping.',
      when: 'Whenever the answer keeps the grain of the original rows and adds a computed column.',
    },
    {
      line: 2,
      what: 'Computes the balance: deposits added and withdrawals subtracted, over the chosen rows.',
      why: 'A balance is the signed sum of every movement so far, and a withdrawal must lower it rather than raise it.',
      how: "For wallet 31 on 2025-02-17 the signed amounts are +400, -150 and +650, so the sum is 900.",
      alternatives: 'sum(x.amount) filter (where type = Deposit) minus the same for Withdraw, wrapped in coalesce, spells out the two totals.',
      tradeoff: 'One CASE inside one SUM is short; two filtered sums need coalesce because a wallet may have no withdrawals yet.',
      when: 'Any ledger where a type column says whether the amount adds or subtracts.',
    },
    {
      line: 3,
      what: 'The subquery reads the same transactions table again under the name x.',
      why: 'For every outer transaction it needs that wallet’s earlier and same-day movements, which live in the same table.',
      how: 'When the outer row is wallet 47 on 2025-02-11, x scans the six sample rows to find the ones that belong in the sum.',
      alternatives: 'A window function, sum(...) over (partition by account_id order by day), reads the table once.',
      tradeoff: 'The correlated form can be drawn step by step; the window is faster on large tables because it does not rescan.',
      when: 'Running totals in a dialect or teaching setting without window functions.',
    },
    {
      line: 4,
      what: 'Keeps only movements of the same wallet as the outer row.',
      why: 'Each wallet has its own balance, so another wallet’s deposits must never leak into it.',
      how: 'For wallet 31 the 1200 deposited into wallet 47 is ignored, which keeps wallet 31 at 400 on its first day.',
      alternatives: 'In the window form this is PARTITION BY account_id; leaving it out mixes the wallets together.',
      tradeoff: 'Correlating on the key is cheap with an index on (account_id, day), which the primary key provides.',
      when: 'Any per-entity running figure: per customer, per account, per product.',
    },
    {
      line: 5,
      what: 'Keeps movements up to and including the outer row’s day, and names the result balance.',
      why: 'The balance after a transaction includes that transaction itself, so the comparison must be <= and not <.',
      how: 'For wallet 47 on 2025-02-11 the rows of 02-04 and 02-11 qualify: 1200 - 700 = 500.',
      alternatives: 'In the window form the default frame, RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW, does the same.',
      tradeoff: 'Comparing date values is safe across month and year edges; comparing formatted text would not be.',
      when: 'Cumulative totals where the current row belongs to its own total.',
    },
    {
      line: 6,
      what: 'Reads every transaction as the outer row, calling it t.',
      why: 'Every transaction needs its own output row with the balance right after it.',
      how: 'Six outer rows in the sample, each sending one lookup into the subquery.',
      alternatives: 'Starting from a list of wallets would lose the per-transaction grain the question asks for.',
      tradeoff: 'The outer read is a plain scan; the cost sits in the subquery that runs once per row.',
      when: 'Adding a running figure to each row of an event table.',
    },
    {
      line: 7,
      what: 'Sorts by wallet and then by day, which the question requires.',
      why: 'The answer must list each wallet’s balances in date order, wallets in ascending number.',
      how: 'Wallet 31’s three days come first in date order, then wallet 47’s three.',
      alternatives: 'Ordering only by day would interleave the wallets, which breaks the required order.',
      tradeoff: 'The pair (account_id, day) is the key, so this order is fully deterministic.',
      when: 'Whenever a running total is shown: it only reads correctly in the order it was summed.',
    },
  ],
  alternatives: [
    {
      name: 'Window SUM per wallet',
      sql: `select account_id, day,
       sum(case when type = 'Deposit' then amount else -amount end)
         over (partition by account_id order by day) as balance
from transactions
order by account_id, day;`,
      verdict: 'equivalent',
      explanation: 'The window adds the signed amounts of each wallet in day order; its default frame ends at the current row, so each row gets its balance after the movement.',
      readability: 'The usual way to write a running total; PARTITION BY and ORDER BY say exactly what the correlated subquery spells out.',
      performance: 'One sort and one pass instead of one subquery per row.',
      prefer: 'This in production; the correlated form when learning how a running total is built.',
    },
    {
      name: 'Self-join grouped per transaction',
      sql: `select t.account_id, t.day,
       sum(case when x.type = 'Deposit' then x.amount else -x.amount end) as balance
from transactions t
join transactions x on x.account_id = t.account_id and x.day <= t.day
group by t.account_id, t.day
order by t.account_id, t.day;`,
      verdict: 'equivalent',
      explanation: 'Each transaction is paired with every earlier or same-day movement of its wallet, and the pairs are summed per transaction.',
      readability: 'Makes the pairs visible, which helps explain the subquery.',
      performance: 'The number of pairs grows with the square of a wallet’s transactions.',
      prefer: 'The window form for size; this one to see the pairs.',
    },
    {
      name: 'Window without PARTITION BY',
      sql: `select account_id, day,
       sum(case when type = 'Deposit' then amount else -amount end)
         over (order by day) as balance
from transactions
order by account_id, day;`,
      verdict: 'differs',
      differsOn: ['sample', 'year-edge-to-zero'],
      explanation: 'Without a partition the running sum runs across all wallets in day order, so one wallet’s deposits inflate another’s balance.',
      readability: 'Looks almost the same, which is why the mistake is easy to make.',
      performance: 'Same as the partitioned window.',
      prefer: 'The partitioned window: balances belong to one wallet.',
    },
  ],
  debugging: [
    {
      name: 'Strictly earlier days only',
      sql: `select t.account_id, t.day,
       (select sum(case when x.type = 'Deposit' then x.amount else -x.amount end)
        from transactions x
        where x.account_id = t.account_id
          and x.day < t.day) as balance
from transactions t
order by t.account_id, t.day;`,
      errorPattern: null,
      differsOn: ['sample', 'year-edge-to-zero'],
      what: 'No error, but every balance is the one before the transaction, and each wallet’s first row is NULL.',
      where: 'The comparison `x.day < t.day`.',
      why: 'The balance after a transaction must include that transaction; < leaves the current day out.',
      diagnose: 'A first row of NULL and every later row one movement behind are the giveaway.',
      fix: 'Use `x.day <= t.day`.',
      prevent: 'Check the first row of each group by hand: after one deposit the balance equals that deposit.',
    },
    {
      name: 'MySQL IF() for the sign',
      sql: `select t.account_id, t.day,
       (select sum(if(x.type = 'Deposit', x.amount, -x.amount))
        from transactions x
        where x.account_id = t.account_id
          and x.day <= t.day) as balance
from transactions t
order by t.account_id, t.day;`,
      errorPattern: 'function if\\(boolean, integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: "`if(x.type = 'Deposit', x.amount, -x.amount)`.",
      why: 'IF() as a function is a MySQL extension; PostgreSQL has no such function and treats the call as an unknown function.',
      diagnose: 'The error names a function if(boolean, integer, integer) that does not exist.',
      fix: "Write `case when x.type = 'Deposit' then x.amount else -x.amount end`.",
      prevent: 'Use CASE for conditional values: it is standard SQL and works in every database.',
    },
  ],
  experiments: [
    {
      name: 'A back-dated deposit',
      hypothesis: 'Adding a deposit to wallet 31 on a day between its existing ones raises every later balance of that wallet but not wallet 47’s.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into transactions (account_id, day, type, amount) values (31, '2025-02-12', 'Deposit', 100)"],
      why: 'The new row is included in the sums of 2025-02-12 and 2025-02-17, so wallet 31 now ends at 1000 instead of 900.',
      conclusion: 'A running total depends on everything up to the row, so inserting earlier history shifts every later value.',
      changesResult: true,
    },
    {
      name: 'Order of insertion does not matter',
      hypothesis: 'Deleting and re-adding wallet 47’s first deposit (so it is inserted last) leaves every balance unchanged.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: [
        "delete from transactions where account_id = 47 and day = '2025-02-04'",
        "insert into transactions (account_id, day, type, amount) values (47, '2025-02-04', 'Deposit', 1200)",
      ],
      why: 'The subquery chooses rows by their day value, not by the physical order they were stored in.',
      conclusion: 'Running totals must be defined by a column, never by the order rows happen to be stored.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A cooperative savings club records every deposit into and withdrawal from members’ wallets, and the treasurer wants a statement showing each wallet’s balance after every movement.',
    statement: 'Every wallet starts at 0 and its balance never goes below 0. For every transaction return account_id, day and balance, the wallet’s balance right after that transaction, ordered by account_id and then day.',
    objective: 'Build a per-entity running total, turning withdrawals into negative amounts with CASE.',
    assumptions: ["type is always 'Deposit' or 'Withdraw'.", 'Each wallet has at most one transaction per day (the key is account_id plus day).', 'Amounts are positive and no withdrawal takes a wallet below 0.'],
    intuition: 'A wallet’s balance on a day is all its deposits so far minus all its withdrawals so far, including the movement of that day.',
    construction: ['Read every transaction as an outer row.', 'For each, sum the signed amounts of the same wallet up to and including that day.', 'Sign each amount with CASE: deposits plus, withdrawals minus.', 'Order by account_id and day.'],
    processing: 'FROM transactions t → for each row, the subquery filters the same wallet up to that day and sums the signed amounts → SELECT → ORDER BY account_id, day.',
    complexity: 'The correlated form rescans a wallet’s rows for every transaction, O(n²) in the worst case; the window form is one sort, O(n log n).',
    mistakes: ['Using < instead of <=, which gives the balance before the movement.', 'Forgetting PARTITION BY or the account condition, which mixes wallets.', 'Adding withdrawals instead of subtracting them.'],
    hints: ['Which rows make up the balance after wallet 47’s second movement?', 'How can one CASE make a withdrawal count as a negative number?', 'Should the current day be inside or outside the sum?'],
    edgeCases: ['A wallet with one transaction: the balance is that deposit.', 'A balance falling to exactly 0.', 'Days across month and year edges.', 'No transactions: empty.'],
    postgresNotes: ['The source stores type as a MySQL ENUM; Odyssey uses text, which in PostgreSQL could also be a CHECK constraint or a CREATE TYPE … AS ENUM.', 'MySQL’s IF(cond, a, b) does not exist in PostgreSQL; use CASE.'],
    practice: 'Also show, for each transaction, the highest balance the wallet had reached so far.',
  },
};
