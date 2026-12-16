import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select u.user_id, u.user_name,
       u.credit + coalesce(sum(case when t.paid_to = u.user_id then t.amount else -t.amount end), 0) as credit,
       case when u.credit + coalesce(sum(case when t.paid_to = u.user_id then t.amount else -t.amount end), 0) < 0
            then 'Yes' else 'No' end as credit_limit_breached
from users u
left join transactions t on u.user_id in (t.paid_by, t.paid_to)
group by u.user_id, u.user_name, u.credit
order by u.user_id;`;

export const bankBalances: SqlProblemDef = {
  id: 'bank-balances',
  title: 'Updated bank balances after transactions',
  catalogueIds: [],
  extra: {
    kind: 'extra-practice',
    row: 'tuf64',
    note: "Odyssey extra practice, not a checklist row. Odyssey wrote it from the title of TakeUForward row 64 before that page was opened; the page turned out to pose a different task, so row 64 now opens a workspace that follows the page. This one is kept as further practice on the same topic; it is not TakeUForward's problem.",
  },
  interpreted: true,
  area: 10,
  concepts: ['signed sum by role', 'COALESCE a missing sum to 0', 'CASE on an aggregate', 'grouping by a column used outside the aggregate'],
  tables: [
    {
      name: 'users',
      meaning: 'One row per bank customer, with their starting credit.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The customer.' },
        { name: 'user_name', type: 'text', meaning: 'Their name.' },
        { name: 'credit', type: 'integer', meaning: 'Their balance before the transactions below.' },
      ],
    },
    {
      name: 'transactions',
      meaning: 'One row per transfer: paid_by sends amount to paid_to. A customer never pays themselves.',
      columns: [
        { name: 'trans_id', type: 'integer', primaryKey: true, meaning: 'The transfer.' },
        { name: 'paid_by', type: 'integer', references: 'users.user_id', meaning: 'Who sent the money.' },
        { name: 'paid_to', type: 'integer', references: 'users.user_id', meaning: 'Who received it.' },
        { name: 'amount', type: 'integer', meaning: 'How much.' },
        { name: 'transacted_on', type: 'date', meaning: 'When.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Money moves both ways; Moustafa and Bob end below zero and are flagged; Luis made no transfer and keeps his credit unchanged.',
      rows: {
        users: [
          [1, 'Moustafa', 100],
          [2, 'Jonathan', 200],
          [3, 'Winston', 10000],
          [4, 'Luis', 800],
          [5, 'Bob', 0],
        ],
        transactions: [
          [1, 1, 3, 400, '2026-08-01'],
          [2, 3, 2, 500, '2026-08-02'],
          [3, 2, 1, 200, '2026-08-03'],
          [4, 5, 2, 50, '2026-08-04'],
        ],
      },
    },
    {
      id: 'exactly-zero',
      name: 'Ending exactly at zero',
      why: 'A customer who spends exactly their credit ends at 0, which is NOT a breach: the test is “below zero”.',
      rows: {
        users: [
          [1, 'Asha', 50],
          [2, 'Ben', 0],
        ],
        transactions: [[1, 1, 2, 50, '2026-09-01']],
      },
    },
    {
      id: 'no-customers',
      name: 'No customers',
      why: 'With no customers there are no balances to report: an empty result.',
      rows: { users: [], transactions: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'user_name', 'credit', 'credit_limit_breached'],
      rows: [[1, 'Moustafa', -100, 'Yes'], [2, 'Jonathan', 550, 'No'], [3, 'Winston', 9900, 'No'], [4, 'Luis', 800, 'No'], [5, 'Bob', -50, 'Yes']],
    },
    'exactly-zero': {
      columns: ['user_id', 'user_name', 'credit', 'credit_limit_breached'],
      rows: [[1, 'Asha', 0, 'No'], [2, 'Ben', 50, 'No']],
    },
    'no-customers': {
      columns: ['user_id', 'user_name', 'credit', 'credit_limit_breached'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each customer’s id and name.',
      why: 'The report has one row per customer.',
      how: 'Both are grouping columns.',
      alternatives: 'Return the starting credit too, to show the change.',
      tradeoff: 'The question asks only for the new balance.',
      when: 'Statements with one row per customer.',
    },
    {
      line: 2,
      what: 'Computes the new balance: starting credit plus money received minus money sent.',
      why: 'Every transfer adds to the receiver and subtracts from the sender.',
      how: 'CASE gives +amount when the customer is the receiver and -amount otherwise (they were the sender). For Luis there is only a padded NULL row, so the SUM is NULL and COALESCE makes it 0. u.credit is in GROUP BY, so it can be used outside the aggregate.',
      alternatives: 'Two LEFT JOINs, one for money in and one for money out — but each multiplies the other’s rows, so the sums would be wrong without care.',
      tradeoff: 'One join on either role with a signed CASE avoids the double-join multiplication.',
      when: 'Balances from a ledger of transfers.',
    },
    {
      line: 3,
      what: 'Starts the breach flag: is the new balance below zero?',
      why: 'The bank wants to know who went over their limit.',
      how: 'The same expression as the balance is repeated, because a SELECT item cannot use another item’s alias in PostgreSQL.',
      alternatives: 'A subquery or CTE could compute the balance once and test it outside.',
      tradeoff: 'Repeating the expression is verbose but needs no subquery.',
      when: 'Labelling a computed value.',
    },
    {
      line: 4,
      what: 'Labels the result Yes or No.',
      why: 'The report wants a readable flag.',
      how: 'Bob ends at -50: Yes. Asha ends at exactly 0: No, because 0 is not below 0.',
      alternatives: 'Return a boolean, `… < 0 as breached`.',
      tradeoff: 'Text matches the requested output; a boolean is easier to filter on.',
      when: 'Two-way labels in a report.',
    },
    {
      line: 5,
      what: 'Starts from the customers.',
      why: 'Every customer must appear, with or without transfers.',
      how: 'Five customers in the sample.',
      alternatives: 'Starting from transactions would lose Luis.',
      tradeoff: 'Start from the table that lists everyone to report.',
      when: 'Reports that must include idle accounts.',
    },
    {
      line: 6,
      what: 'Attaches every transfer the customer sent or received.',
      why: 'Both directions change the balance.',
      how: 'The condition is TRUE when the customer is either side. Each transfer joins twice: once to its sender, once to its receiver.',
      alternatives: '`t.paid_by = u.user_id or t.paid_to = u.user_id`.',
      tradeoff: 'IN is shorter; OR spells out each side.',
      when: 'Ledgers with two parties per row.',
    },
    {
      line: 7,
      what: 'Makes one group per customer, including their starting credit.',
      why: 'credit is used outside the SUM, so it must be grouped (or depend on the key).',
      how: 'user_id is the key, so adding user_name and credit does not split any group.',
      alternatives: 'PostgreSQL accepts grouping by the key alone when the other columns depend on it — `group by u.user_id` — because user_id is the primary key.',
      tradeoff: 'Listing every used column is portable; grouping by the key alone relies on PostgreSQL knowing the primary key.',
      when: 'Using row columns next to aggregates.',
    },
    {
      line: 8,
      what: 'Sorts by customer id and ends the statement.',
      why: 'A stable order makes the result easy to check.',
      how: 'Applied to the five result rows.',
      alternatives: 'Sort by the new credit to see the lowest balances first.',
      tradeoff: 'Lookup order versus risk order.',
      when: 'Statements a person looks up by id.',
    },
  ],
  alternatives: [
    {
      name: 'Grouping by the key alone',
      sql: `select u.user_id, u.user_name,
       u.credit + coalesce(sum(case when t.paid_to = u.user_id then t.amount else -t.amount end), 0) as credit,
       case when u.credit + coalesce(sum(case when t.paid_to = u.user_id then t.amount else -t.amount end), 0) < 0
            then 'Yes' else 'No' end as credit_limit_breached
from users u
left join transactions t on u.user_id in (t.paid_by, t.paid_to)
group by u.user_id
order by u.user_id;`,
      verdict: 'equivalent',
      explanation: 'user_id is the primary key of users, so PostgreSQL knows user_name and credit have one value per group.',
      readability: 'Shorter GROUP BY.',
      performance: 'Same.',
      prefer: 'Either in PostgreSQL; list the columns for portability.',
    },
    {
      name: 'Breach at zero or below',
      sql: `select u.user_id, u.user_name,
       u.credit + coalesce(sum(case when t.paid_to = u.user_id then t.amount else -t.amount end), 0) as credit,
       case when u.credit + coalesce(sum(case when t.paid_to = u.user_id then t.amount else -t.amount end), 0) <= 0
            then 'Yes' else 'No' end as credit_limit_breached
from users u
left join transactions t on u.user_id in (t.paid_by, t.paid_to)
group by u.user_id, u.user_name, u.credit
order by u.user_id;`,
      verdict: 'differs',
      differsOn: ['exactly-zero'],
      explanation: 'Flags a balance of exactly 0 as a breach.',
      readability: 'One character different.',
      performance: 'Same.',
      prefer: 'The reference: a breach is going below zero.',
    },
  ],
  debugging: [
    {
      name: 'Credit not grouped',
      sql: `select u.user_id, u.credit + coalesce(sum(t.amount), 0) as credit
from users u
left join transactions t on t.paid_to = u.user_id
group by u.user_name;`,
      errorPattern: 'must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses the statement.',
      where: 'SELECT `u.user_id` (and `u.credit`).',
      why: 'Grouped by name only, PostgreSQL cannot know a group has one id and one credit.',
      diagnose: 'The message names a column outside the aggregate.',
      fix: 'Group by u.user_id (and the other used columns).',
      prevent: 'Group by the key.',
    },
    {
      name: 'No COALESCE',
      sql: `select u.user_id, u.user_name,
       u.credit + sum(case when t.paid_to = u.user_id then t.amount else -t.amount end) as credit,
       case when u.credit + sum(case when t.paid_to = u.user_id then t.amount else -t.amount end) < 0
            then 'Yes' else 'No' end as credit_limit_breached
from users u
left join transactions t on u.user_id in (t.paid_by, t.paid_to)
group by u.user_id, u.user_name, u.credit
order by u.user_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; Luis’s credit becomes NULL.',
      where: 'The SUM without COALESCE.',
      why: 'Luis has only the padded row, whose amount is NULL, so the SUM is NULL and credit + NULL is NULL.',
      diagnose: 'A NULL balance for an account that exists.',
      fix: 'Wrap the SUM in `coalesce(…, 0)`.',
      prevent: 'After a LEFT JOIN, a SUM can be NULL; decide what it should be.',
    },
  ],
  experiments: [
    {
      name: 'The ledger seen from each side',
      hypothesis: 'Each transfer appears twice: once signed + for the receiver and once signed - for the sender.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select u.user_name, t.trans_id,
       case when t.paid_to = u.user_id then t.amount else -t.amount end as change
from users u
left join transactions t on u.user_id in (t.paid_by, t.paid_to)
order by u.user_id, t.trans_id;`,
      why: 'Transfer 1 shows -400 for Moustafa and +400 for Winston; Luis has one row with NULL.',
      conclusion: 'The SUM adds exactly these changes per customer.',
      changesResult: true,
    },
    {
      name: 'Bob is paid back',
      hypothesis: 'A transfer of 50 from Jonathan to Bob brings Bob back to 0 and clears his flag.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into transactions (trans_id, paid_by, paid_to, amount, transacted_on) values (5, 2, 5, 50, '2026-08-05')"],
      why: 'Bob: 0 - 50 + 50 = 0, not below zero; Jonathan loses 50.',
      conclusion: 'Each transfer moves two balances in opposite directions.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A bank applies a day’s transfers to each customer’s starting credit and flags anyone who went below zero.',
    statement: 'For every customer, return the id, the name, the credit after all transactions (named credit) and Yes if that credit is below zero or No otherwise (named credit_limit_breached), sorted by id.',
    objective: 'Total a signed amount per customer across two roles, keep customers with no transactions, and label the result with CASE.',
    assumptions: ['Nobody pays themselves.', 'No column is NULL.'],
    intuition: 'Money in is plus, money out is minus; add them to the starting credit and check the sign.',
    construction: ['LEFT JOIN transactions where the customer is sender or receiver.', 'Sign each amount by role with CASE.', 'SUM, COALESCE to 0, add to credit.', 'Label below zero as Yes.', 'Group and sort.'],
    processing: 'Logically: FROM users → LEFT JOIN transactions (each transfer twice) → GROUP BY customer → SELECT credit + signed sum, and a CASE on the same value → ORDER BY user_id.',
    complexity: 'Each transfer joins to its two customers: O(u + t) rows, then one grouping pass.',
    mistakes: ['Forgetting COALESCE for idle customers.', 'Using <= 0 for the breach.', 'Not grouping credit.'],
    hints: ['Which sign does a transfer have for its receiver?', 'What is the SUM for a customer with no transfers?', 'Is a balance of 0 a breach?'],
    edgeCases: ['No transfers: unchanged credit.', 'Ending at exactly 0: No.', 'Below zero: Yes.'],
    practice: 'Return only the customers whose balance changed, with the size of the change.',
  },
};
