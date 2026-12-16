import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select u.user_id, u.user_name,
       u.credit + coalesce(sum(case when t.paid_to = u.user_id then t.amount else -t.amount end), 0) as credit,
       case when u.credit + coalesce(sum(case when t.paid_to = u.user_id then t.amount else -t.amount end), 0) < 0
            then 'Yes' else 'No' end as credit_limit_breached
from users u
left join transactions t on u.user_id in (t.paid_by, t.paid_to)
group by u.user_id, u.user_name, u.credit
order by u.user_id;`;

export const userCreditAfterTransfers: SqlProblemDef = {
  id: 'user-credit-after-transfers',
  title: 'Credit after all transfers, and who went below zero',
  catalogueIds: ['lc1555'],
  interpreted: false,
  area: 11,
  concepts: [
    'LEFT JOIN with IN matches a user on either side of a transfer',
    'a signed amount: plus when received, minus when paid',
    'COALESCE turns “no transfers” into 0',
    'CASE builds a Yes/No flag from the balance',
  ],
  tables: [
    {
      name: 'users',
      meaning: 'Members of a shared-expenses app, with the credit each started with.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'Member number.' },
        { name: 'user_name', type: 'text', meaning: 'The member’s name.' },
        { name: 'credit', type: 'integer', meaning: 'The member’s starting credit, before any transfer.' },
      ],
    },
    {
      name: 'transactions',
      meaning: 'Transfers of credit from one member to another.',
      columns: [
        { name: 'trans_id', type: 'integer', primaryKey: true, meaning: 'Transfer number.' },
        { name: 'paid_by', type: 'integer', references: 'users.user_id', meaning: 'The member who sent the credit.' },
        { name: 'paid_to', type: 'integer', references: 'users.user_id', meaning: 'The member who received it; never the sender.' },
        { name: 'amount', type: 'integer', meaning: 'How much credit moved.' },
        { name: 'transacted_on', type: 'date', meaning: 'The day of the transfer.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Kofi ends with 200 − 80 + 30 = 150, Elena with 50 + 80 − 150 = −20 (breached), Ravi with 0 + 150 − 30 = 120, and Maya made no transfers but must still appear with her 120.',
      rows: {
        users: [
          [1, 'Kofi Mensah', 200],
          [2, 'Elena Petrova', 50],
          [3, 'Ravi Menon', 0],
          [4, 'Maya Cohen', 120],
        ],
        transactions: [
          [101, 1, 2, 80, '2024-05-02'],
          [102, 2, 3, 150, '2024-05-04'],
          [103, 3, 1, 30, '2024-05-09'],
        ],
      },
    },
    {
      id: 'zero-and-one-sided',
      name: 'Exactly zero, and one-sided members',
      why: 'Anna sends all her 100 and ends at exactly 0, which is not a breach. Bilal only receives (160). Chen only sends, 60 out of 40, and ends at −20, which is a breach.',
      rows: {
        users: [
          [10, 'Anna Weber', 100],
          [11, 'Bilal Khan', 0],
          [12, 'Chen Wei', 40],
        ],
        transactions: [
          [201, 10, 11, 100, '2024-06-01'],
          [202, 12, 11, 60, '2024-06-03'],
        ],
      },
    },
    {
      id: 'no-members',
      name: 'No members',
      why: 'With no members there is nobody to report on, so the answer has no rows.',
      rows: { users: [], transactions: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'user_name', 'credit', 'credit_limit_breached'],
      rows: [[1, 'Kofi Mensah', 150, 'No'], [2, 'Elena Petrova', -20, 'Yes'], [3, 'Ravi Menon', 120, 'No'], [4, 'Maya Cohen', 120, 'No']],
    },
    'zero-and-one-sided': {
      columns: ['user_id', 'user_name', 'credit', 'credit_limit_breached'],
      rows: [[10, 'Anna Weber', 0, 'No'], [11, 'Bilal Khan', 160, 'No'], [12, 'Chen Wei', -20, 'Yes']],
    },
    'no-members': {
      columns: ['user_id', 'user_name', 'credit', 'credit_limit_breached'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each member’s number and name.',
      why: 'The answer has one row per member, whether or not they made transfers.',
      how: 'Four members in the sample, including Maya, who has no transfers.',
      alternatives: 'Taking the id from transactions would lose Maya, whose transfer columns are NULL.',
      tradeoff: 'Take identity columns from the table that lists every member.',
      when: 'Per-member reports after a LEFT JOIN.',
    },
    {
      line: 2,
      what: 'Computes the final credit: starting credit plus everything received minus everything paid.',
      why: 'Each transfer moves credit away from paid_by and towards paid_to.',
      how: 'Elena: 50 + (80 received) − (150 paid) = −20. Maya’s single NULL row sums to NULL, and coalesce turns it into 0.',
      alternatives: 'Two correlated subqueries, one summing amounts received and one summing amounts paid, give the same total.',
      tradeoff: 'One signed sum reads each transfer once; the subqueries are easier to read separately.',
      when: 'Any running balance built from incoming and outgoing movements.',
    },
    {
      line: 3,
      what: 'Starts the breach flag by testing whether that final credit is below zero.',
      why: 'A member has breached the limit only when the balance is negative.',
      how: 'Elena’s −20 is below 0; Kofi’s 150 is not.',
      alternatives: 'The balance could be computed once in a derived table or CTE and tested in the outer query.',
      tradeoff: 'Repeating the expression keeps a single drawable SELECT at the cost of some length.',
      when: 'Flags derived from a computed amount.',
    },
    {
      line: 4,
      what: 'Writes Yes for a negative balance and No otherwise.',
      why: 'The answer uses the words Yes and No rather than a boolean.',
      how: 'Elena gets Yes; Kofi, Ravi and Maya get No.',
      alternatives: "MySQL would write IF(balance < 0, 'Yes', 'No'); PostgreSQL needs CASE.",
      tradeoff: 'CASE is standard SQL and works in every database.',
      when: 'Turning a condition into display text.',
    },
    {
      line: 5,
      what: 'Reads every member, calling the table u.',
      why: 'Every member must be reported, even one with no transfers.',
      how: 'Kofi, Elena, Ravi and Maya.',
      alternatives: 'Starting from transactions would drop members who never sent or received anything.',
      tradeoff: 'Start from the table that defines who belongs in the answer.',
      when: 'Reports over a full population.',
    },
    {
      line: 6,
      what: 'Attaches every transfer the member sent or received, keeping members with none.',
      why: 'Both directions change the balance, and the LEFT JOIN keeps Maya with a row of NULLs.',
      how: 'Kofi matches transfer 101 (sent) and 103 (received); Maya matches nothing and keeps one NULL row.',
      alternatives: 'on t.paid_by = u.user_id or t.paid_to = u.user_id is the same condition.',
      tradeoff: 'Each transfer joins to two members, which is exactly what the signed sum needs.',
      when: 'Ledgers where a row affects two parties.',
    },
    {
      line: 7,
      what: 'Makes one group per member.',
      why: 'The transfers are summed per member, and u.credit is used outside the sum.',
      how: 'Kofi’s group holds transfers 101 (−80) and 103 (+30).',
      alternatives: 'Grouping by u.user_id alone is valid PostgreSQL because it is the key.',
      tradeoff: 'Listing user_name and credit as well is what the trace can draw.',
      when: 'Per-member aggregates that also use member columns.',
    },
    {
      line: 8,
      what: 'Lists members by number and ends the statement.',
      why: 'Any order is accepted; member order makes checking easy.',
      how: 'Members 1, 2, 3 and 4 in that order.',
      alternatives: 'Ordering by credit would show the most indebted members first.',
      tradeoff: 'Key order is neutral and stable.',
      when: 'Presenting a member list where no ranking is asked for.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated sums in and out',
      sql: `select u.user_id, u.user_name,
       u.credit
         + coalesce((select sum(t.amount) from transactions t where t.paid_to = u.user_id), 0)
         - coalesce((select sum(t.amount) from transactions t where t.paid_by = u.user_id), 0) as credit,
       case when u.credit
                 + coalesce((select sum(t.amount) from transactions t where t.paid_to = u.user_id), 0)
                 - coalesce((select sum(t.amount) from transactions t where t.paid_by = u.user_id), 0) < 0
            then 'Yes' else 'No' end as credit_limit_breached
from users u
order by u.user_id;`,
      verdict: 'equivalent',
      explanation: 'Adds what each member received and subtracts what they paid, each from its own subquery; no join or grouping needed.',
      readability: 'Money in and money out are visibly separate.',
      performance: 'Several lookups per member instead of one join.',
      prefer: 'This when explaining the idea; the join when tables are large.',
    },
    {
      name: 'Zero counted as a breach',
      sql: `select u.user_id, u.user_name,
       u.credit + coalesce(sum(case when t.paid_to = u.user_id then t.amount else -t.amount end), 0) as credit,
       case when u.credit + coalesce(sum(case when t.paid_to = u.user_id then t.amount else -t.amount end), 0) <= 0
            then 'Yes' else 'No' end as credit_limit_breached
from users u
left join transactions t on u.user_id in (t.paid_by, t.paid_to)
group by u.user_id, u.user_name, u.credit
order by u.user_id;`,
      verdict: 'differs',
      differsOn: ['zero-and-one-sided'],
      explanation: 'With <= 0, Anna’s balance of exactly 0 is flagged Yes, but the rule is “less than 0”.',
      readability: 'One character away from the reference.',
      performance: 'The same.',
      prefer: 'The reference: zero is not below zero.',
    },
  ],
  debugging: [
    {
      name: 'Inner join',
      sql: `select u.user_id, u.user_name,
       u.credit + sum(case when t.paid_to = u.user_id then t.amount else -t.amount end) as credit,
       case when u.credit + sum(case when t.paid_to = u.user_id then t.amount else -t.amount end) < 0
            then 'Yes' else 'No' end as credit_limit_breached
from users u
join transactions t on u.user_id in (t.paid_by, t.paid_to)
group by u.user_id, u.user_name, u.credit;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but Maya, who made no transfers, disappears.',
      where: '`join transactions` instead of `left join`.',
      why: 'A member with no transfers has no row to join to, so the inner join drops her.',
      diagnose: 'Count the rows: there should be one per member in users.',
      fix: 'Use LEFT JOIN and wrap the sum in coalesce(…, 0).',
      prevent: 'When every member must appear, start from members and LEFT JOIN their activity.',
    },
    {
      name: 'Left join without COALESCE',
      sql: `select u.user_id, u.user_name,
       u.credit + sum(case when t.paid_to = u.user_id then t.amount else -t.amount end) as credit,
       case when u.credit + sum(case when t.paid_to = u.user_id then t.amount else -t.amount end) < 0
            then 'Yes' else 'No' end as credit_limit_breached
from users u
left join transactions t on u.user_id in (t.paid_by, t.paid_to)
group by u.user_id, u.user_name, u.credit;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but Maya’s credit comes out NULL instead of 120.',
      where: '`u.credit + sum(…)` with no coalesce.',
      why: 'Her only row has NULL amounts, the sum of nothing is NULL, and 120 + NULL is NULL.',
      diagnose: 'Look for NULL balances on members with no transfers.',
      fix: 'Wrap the sum in coalesce(…, 0).',
      prevent: 'After a LEFT JOIN, assume every aggregate can be NULL.',
    },
    {
      name: 'MySQL IFNULL',
      sql: `select u.user_id, u.user_name,
       u.credit + ifnull(sum(case when t.paid_to = u.user_id then t.amount else -t.amount end), 0) as credit
from users u
left join transactions t on u.user_id in (t.paid_by, t.paid_to)
group by u.user_id, u.user_name, u.credit;`,
      errorPattern: 'function ifnull\\(bigint, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`ifnull(sum(…), 0)`.',
      why: 'IFNULL is a MySQL function; PostgreSQL uses the standard COALESCE.',
      diagnose: 'A “function ifnull(bigint, integer) does not exist” error.',
      fix: 'Replace ifnull with coalesce.',
      prevent: 'Use COALESCE everywhere: it is standard and works in MySQL too.',
    },
  ],
  experiments: [
    {
      name: 'Maya pays Elena back into the black',
      hypothesis: 'A transfer of 30 from Maya to Elena lifts Elena to 10 and clears her breach.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into transactions (trans_id, paid_by, paid_to, amount, transacted_on) values (104, 4, 2, 30, '2024-05-12')"],
      changesResult: true,
      why: 'Elena becomes −20 + 30 = 10 (No) and Maya, now with a transfer, becomes 120 − 30 = 90.',
      conclusion: 'One transfer always changes two balances, in opposite directions.',
    },
    {
      name: 'A round trip changes nothing',
      hypothesis: 'If Kofi sends Ravi 40 and Ravi sends it straight back, nobody’s balance moves.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: [
        "insert into transactions (trans_id, paid_by, paid_to, amount, transacted_on) values (104, 1, 3, 40, '2024-05-10')",
        "insert into transactions (trans_id, paid_by, paid_to, amount, transacted_on) values (105, 3, 1, 40, '2024-05-11')",
      ],
      changesResult: false,
      why: 'Each member gets −40 from one transfer and +40 from the other, so the signed sums are unchanged.',
      conclusion: 'Balances depend on the net flow, not on how many transfers there were.',
    },
  ],
  teaching: {
    scenario: 'A shared-expenses app gives each member some starting credit and lets members transfer credit to each other. Support wants to see who has gone into debt.',
    statement: 'For every member return user_id, user_name, credit (their starting credit plus everything received minus everything paid) and credit_limit_breached: Yes if that credit is below 0, otherwise No. Members with no transfers appear with their starting credit. Any order is accepted.',
    objective: 'Combine both sides of each transfer into one signed sum per member, keep members with no transfers, and derive a Yes/No flag.',
    assumptions: [
      'A balance of exactly 0 is not a breach (“below 0” means strictly less than 0).',
      'Every transfer is counted regardless of its date.',
      'paid_by and paid_to are always different members.',
    ],
    intuition: 'Walk through the ledger: for each transfer, take the amount off the sender and give it to the receiver; add what is left to each member’s starting credit.',
    construction: [
      'Start from users and LEFT JOIN transactions where the member is the sender or the receiver.',
      'Sum +amount when the member received it and −amount when they sent it.',
      'Add the starting credit, with coalesce for members who have no transfers.',
      'Compare the result with 0 in a CASE to write Yes or No.',
    ],
    processing: 'FROM users → LEFT JOIN transactions (either side) → GROUP BY member → signed SUM → COALESCE → add credit → CASE → SELECT → ORDER BY.',
    complexity: 'Each transfer joins to two members, then one grouping pass: about O(users + transfers).',
    mistakes: [
      'An inner join that drops members without transfers.',
      'Forgetting coalesce, so those members get a NULL credit.',
      'Treating a balance of 0 as a breach.',
      'Using MySQL’s IFNULL or IF().',
    ],
    hints: [
      'Which members have no rows in transactions?',
      'How can one SUM both add and subtract?',
      'What is 120 + NULL?',
    ],
    edgeCases: [
      'A member with no transfers.',
      'A member who only sends or only receives.',
      'A final balance of exactly 0.',
      'No members: empty answer.',
    ],
    postgresNotes: [
      'MySQL IFNULL / IF become COALESCE / CASE in PostgreSQL.',
      'In PostgreSQL sum() of integers is a bigint, so it is shown as a whole number like the starting credit.',
    ],
    practice: 'Also return how many transfers each member took part in, sent or received.',
  },
};
