import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select u.name, sum(t.amount) as balance
from users u
join transactions t on t.account = u.account
group by u.account, u.name
having sum(t.amount) > 10000
order by u.name;`;

export const richAccounts: SqlProblemDef = {
  id: 'rich-accounts',
  title: 'Accounts with a balance over 10,000',
  catalogueIds: ['lc1587', 'tuf64'],
  interpreted: false,
  area: 10,
  concepts: ['SUM of signed amounts', 'GROUP BY the key, not the name', 'HAVING', 'strict threshold'],
  tables: [
    {
      name: 'users',
      meaning: 'One row per bank account and its holder. Every balance starts at 0.',
      columns: [
        { name: 'account', type: 'integer', primaryKey: true, meaning: 'Account number.' },
        { name: 'name', type: 'text', meaning: 'Account holder. Two accounts can have holders with the same name.' },
      ],
    },
    {
      name: 'transactions',
      meaning: 'Every money movement: positive amounts are deposits, negative amounts withdrawals.',
      columns: [
        { name: 'trans_id', type: 'integer', primaryKey: true, meaning: 'Transaction number.' },
        { name: 'account', type: 'integer', references: 'users.account', meaning: 'Account the money moved in or out of.' },
        { name: 'amount', type: 'integer', meaning: 'Signed amount in rupees.' },
        { name: 'transacted_on', type: 'date', meaning: 'Day of the transaction.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Alice’s withdrawals bring her below the line; Bob ends above it. Two different people are called Chen: one account is over 10,000 and one is not, so grouping by name alone would merge them.',
      rows: {
        users: [
          [900001, 'Alice'],
          [900002, 'Bob'],
          [900003, 'Chen'],
          [900004, 'Chen'],
        ],
        transactions: [
          [1, 900001, 7000, '2026-08-01'],
          [2, 900001, 7000, '2026-09-01'],
          [3, 900001, -4000, '2026-09-15'],
          [4, 900002, 10000, '2026-08-02'],
          [5, 900002, 1000, '2026-08-03'],
          [6, 900003, 6000, '2026-08-04'],
          [7, 900003, 6000, '2026-08-05'],
          [8, 900004, 3000, '2026-08-06'],
        ],
      },
    },
    {
      id: 'exactly-limit',
      name: 'Exactly 10,000',
      why: '“Over 10,000” excludes a balance of exactly 10,000, so the answer is empty.',
      rows: {
        users: [[900010, 'Dana']],
        transactions: [
          [20, 900010, 12000, '2026-10-01'],
          [21, 900010, -2000, '2026-10-02'],
        ],
      },
    },
    {
      id: 'single-deposit',
      name: 'One large deposit',
      why: 'A single deposit is enough; an account with no transactions has balance 0 and is not reported.',
      rows: {
        users: [
          [900020, 'Esha'],
          [900021, 'Femi'],
        ],
        transactions: [[30, 900020, 25000, '2026-10-05']],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['name', 'balance'],
      rows: [
        ['Bob', 11000],
        ['Chen', 12000],
      ],
    },
    'exactly-limit': { columns: ['name', 'balance'], rows: [] },
    'single-deposit': { columns: ['name', 'balance'], rows: [['Esha', 25000]] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying holder’s name and the account’s final balance.',
      why: 'The report names the customer and shows how much they hold.',
      how: 'The balance is the sum of every signed amount on the account, because each balance starts at 0.',
      alternatives: 'Add `u.account` to tell two holders with the same name apart in the output.',
      tradeoff: 'The account number makes the result unambiguous; the question asks for the name.',
      when: 'Deriving a current balance from a ledger of movements.',
    },
    {
      line: 2,
      what: 'Starts from the accounts and their holders.',
      why: 'The holder’s name lives here.',
      how: 'Every account goes into the join.',
      alternatives: 'Start from transactions and join users; the rows are the same.',
      tradeoff: 'Starting from the entity being reported on reads naturally.',
      when: 'Per-entity summaries such as balances.',
    },
    {
      line: 3,
      what: 'Attaches each account’s transactions.',
      why: 'The balance is computed from them.',
      how: 'An inner join: an account with no transactions disappears, which is fine because its balance of 0 cannot be over 10,000.',
      alternatives: 'A LEFT JOIN keeps empty accounts with a NULL sum; they would then fail HAVING anyway.',
      tradeoff: 'The inner join is simpler and loses only rows that could never qualify.',
      when: 'Joining a ledger to its accounts.',
    },
    {
      line: 4,
      what: 'Makes one group per account.',
      why: 'Balances belong to accounts, not to names: the two Chens are different accounts.',
      how: 'Grouping by the key u.account separates them; u.name is listed too so it can be selected.',
      alternatives: '`group by u.account` alone also works in PostgreSQL, because name depends on the primary key.',
      tradeoff: 'Listing both columns is explicit and works in every database.',
      when: 'Any per-entity aggregate where display names may repeat.',
    },
    {
      line: 5,
      what: 'Keeps accounts whose total is strictly more than 10,000.',
      why: 'The question asks for balances over 10,000.',
      how: 'HAVING tests each group after summing: Alice’s 10,000 and Dana’s 10,000 fail, Bob’s 11,000 passes.',
      alternatives: 'Compute the balance in a subquery and filter it with WHERE in the outer query.',
      tradeoff: 'HAVING is the direct tool for a condition on an aggregate.',
      when: 'Thresholds on totals, counts or averages.',
    },
    {
      line: 6,
      what: 'Sorts by name and ends the statement.',
      why: 'A stable order; any order is accepted.',
      how: 'Ascending name, alphabetical.',
      alternatives: 'Sort by balance, highest first, for a ranking.',
      tradeoff: 'Name order helps lookup; balance order helps comparison.',
      when: 'Any report read by a person.',
    },
  ],
  alternatives: [
    {
      name: 'Filter a computed balance',
      sql: `select name, balance
from (select u.name, sum(t.amount) as balance
      from users u
      join transactions t on t.account = u.account
      group by u.account, u.name) as b
where balance > 10000
order by name;`,
      verdict: 'equivalent',
      explanation: 'The inner query computes every balance; the outer WHERE keeps the large ones.',
      readability: 'Longer, but names the balance before testing it.',
      performance: 'Planned much like the reference.',
      prefer: 'The reference; the subquery form is useful when the balance is reused.',
    },
    {
      name: 'Grouping by name',
      sql: `select u.name, sum(t.amount) as balance
from users u
join transactions t on t.account = u.account
group by u.name
having sum(t.amount) > 10000
order by u.name;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'The two Chens are summed together (12,000 + 3,000 = 15,000), so a wrong balance is reported for a person who does not exist.',
      readability: 'Looks simpler, and hides the merge.',
      performance: 'Similar.',
      prefer: 'The reference: group by the key.',
    },
  ],
  debugging: [
    {
      name: 'Aggregate in WHERE',
      sql: `select u.name, sum(t.amount) as balance
from users u
join transactions t on t.account = u.account
where sum(t.amount) > 10000
group by u.account, u.name;`,
      errorPattern: 'aggregate functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: 'WHERE: `sum(t.amount)`.',
      why: 'WHERE runs on single rows before any sum exists.',
      diagnose: 'An aggregate named in an error about WHERE.',
      fix: 'Move the test to HAVING.',
      prevent: 'Row tests in WHERE, group tests in HAVING.',
    },
    {
      name: 'At least 10,000',
      sql: `select u.name, sum(t.amount) as balance
from users u
join transactions t on t.account = u.account
group by u.account, u.name
having sum(t.amount) >= 10000
order by u.name;`,
      errorPattern: null,
      differsOn: ['sample', 'exactly-limit'],
      what: 'No error; balances of exactly 10,000 are reported.',
      where: 'HAVING: `>=`.',
      why: '“Over 10,000” is strict.',
      diagnose: 'Test an account sitting exactly on the threshold.',
      fix: 'Use `> 10000`.',
      prevent: 'Decide the boundary case before writing the comparison.',
    },
  ],
  experiments: [
    {
      name: 'Every balance',
      hypothesis: 'Without HAVING, every account with a transaction is listed with its balance.',
      caseId: 'sample',
      before: `select u.account, u.name, sum(t.amount) as balance
from users u
join transactions t on t.account = u.account
group by u.account, u.name
order by u.account;`,
      after: REFERENCE,
      why: 'Seeing Alice at exactly 10,000 and the two Chens apart explains the final answer.',
      conclusion: 'HAVING is the last filter, applied to totals.',
      changesResult: true,
    },
    {
      name: 'Alice deposits one rupee',
      hypothesis: 'A deposit of 1 lifts Alice from 10,000 to 10,001 and into the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into transactions (trans_id, account, amount, transacted_on) values (9, 900001, 1, '2026-10-01')"],
      why: 'Her balance is now strictly over the line.',
      conclusion: 'The boundary is exactly where the comparison says.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A bank wants the names of customers whose account balance is above 10,000 rupees, for a premium-service offer.',
    statement: 'Return the holder’s name and the balance of every account whose balance — the sum of all its transactions, starting from 0 — is over 10,000. Any order is accepted.',
    objective: 'Group by an entity’s key, sum signed amounts, and filter totals with HAVING.',
    assumptions: ['Every balance starts at 0.', 'Deposits are positive, withdrawals negative.', 'Names are not unique.'],
    intuition: 'Add up each account’s movements, then keep the large totals.',
    construction: ['Join accounts to transactions.', 'Group by account.', 'Sum the amounts.', 'Keep totals over 10,000 with HAVING.'],
    processing: 'Logically: FROM users → JOIN transactions → GROUP BY account → HAVING sum > 10000 → SELECT name, sum → ORDER BY name.',
    complexity: 'One join and one grouping: about O(n log n).',
    mistakes: ['Grouping by name and merging namesakes.', 'Putting the sum in WHERE.', 'Using >= 10000.'],
    hints: ['What is an account’s balance if it starts at 0?', 'Are the two Chens one customer?', 'Is exactly 10,000 “over” 10,000?'],
    edgeCases: ['Exactly 10,000 is excluded.', 'Namesakes stay separate.', 'An account with no transactions has balance 0.'],
    practice: 'Return every account whose balance went below zero at any point — hint: that needs a running total, which comes later.',
  },
};
