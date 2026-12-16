import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select user_id
from loans
group by user_id
having sum(case when loan_type = 'Refinance' then 1 else 0 end) > 0
   and sum(case when loan_type = 'Mortgage' then 1 else 0 end) > 0
order by user_id;`;

export const refinanceAndMortgageUsers: SqlProblemDef = {
  id: 'refinance-and-mortgage-users',
  title: 'Customers holding both a refinance and a mortgage loan',
  catalogueIds: ['lc2990'],
  interpreted: false,
  area: 10,
  concepts: ['GROUP BY per customer', 'HAVING with two conditional counts', 'CASE turns a condition into 1 or 0', 'why one row cannot match two values'],
  tables: [
    {
      name: 'loans',
      meaning: 'Loans issued by a regional credit union, one row per loan.',
      columns: [
        { name: 'loan_id', type: 'integer', primaryKey: true, meaning: 'Number of the loan.' },
        { name: 'user_id', type: 'integer', meaning: 'The customer who took out the loan.' },
        { name: 'loan_type', type: 'text', meaning: "Kind of loan, such as 'Mortgage', 'Refinance', 'Personal' or 'Auto'." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Users 9 and 14 hold both kinds; user 22 has a mortgage and a personal loan, and user 31 has two refinance loans but no mortgage.',
      rows: {
        loans: [
          [501, 14, 'Mortgage'],
          [502, 14, 'Refinance'],
          [503, 22, 'Personal'],
          [504, 22, 'Mortgage'],
          [505, 31, 'Refinance'],
          [506, 31, 'Refinance'],
          [507, 9, 'Refinance'],
          [508, 9, 'Mortgage'],
          [509, 9, 'Auto'],
        ],
      },
    },
    {
      id: 'repeats-and-near-misses',
      name: 'Repeated loans and near misses',
      why: 'User 40 has three refinances and one mortgage but must appear once; user 41 has two mortgages only and user 42 one refinance only, so neither qualifies.',
      rows: {
        loans: [
          [601, 40, 'Refinance'],
          [602, 40, 'Refinance'],
          [603, 40, 'Refinance'],
          [604, 40, 'Mortgage'],
          [605, 41, 'Mortgage'],
          [606, 41, 'Mortgage'],
          [607, 42, 'Refinance'],
          [608, 43, 'Mortgage'],
          [609, 43, 'Auto'],
          [610, 43, 'Refinance'],
        ],
      },
    },
    {
      id: 'no-pairs',
      name: 'Nobody holds both',
      why: 'User 50 has two refinances, user 51 a mortgage and a personal loan and user 52 a car loan, so the correct answer is empty.',
      rows: {
        loans: [
          [701, 50, 'Refinance'],
          [702, 50, 'Refinance'],
          [703, 51, 'Mortgage'],
          [704, 51, 'Personal'],
          [705, 52, 'Auto'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id'],
      rows: [[9], [14]],
    },
    'repeats-and-near-misses': {
      columns: ['user_id'],
      rows: [[40], [43]],
    },
    'no-pairs': {
      columns: ['user_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the customer number of each customer who passes both checks.',
      why: 'The question only asks which customers hold both loan types, so the id is the whole answer.',
      how: 'In the sample the groups that survive HAVING are users 9 and 14.',
      alternatives: 'select distinct user_id with two EXISTS subqueries would return the same customers without grouping.',
      tradeoff: 'Grouping returns each customer once by construction, so no DISTINCT is needed.',
      when: 'Per-entity yes/no questions answered with the entity id.',
    },
    {
      line: 2,
      what: 'Reads every loan from the loans table.',
      why: 'A customer’s mix of loan types is spread across several rows that must be looked at together.',
      how: 'All nine sample loans are read, including user 22’s personal loan and user 9’s car loan.',
      alternatives: "where loan_type in ('Refinance', 'Mortgage') could drop irrelevant loans early without changing the answer.",
      tradeoff: 'Filtering early saves work on big tables; leaving it out keeps the query focused on the HAVING logic.',
      when: 'Questions about combinations of values across rows of the same entity.',
    },
    {
      line: 3,
      what: 'Makes one group per customer, collecting all of their loans.',
      why: 'Both conditions are about the same customer, so their loans must sit in one group.',
      how: 'User 9’s group holds a refinance, a mortgage and a car loan; user 31’s group holds two refinances.',
      alternatives: 'A self-join of a refinance row to a mortgage row of the same user would pair them instead of grouping.',
      tradeoff: 'Grouping scales to any number of required types by adding conditions; a self-join needs another join per type.',
      when: 'Testing several properties of the same entity at once.',
    },
    {
      line: 4,
      what: 'Counts the customer’s refinance loans and requires at least one.',
      why: 'CASE turns each refinance row into 1 and every other row into 0, so the sum is the number of refinances.',
      how: 'User 14 has one refinance (sum 1, passes); user 22 has none (sum 0, fails).',
      alternatives: "count(*) filter (where loan_type = 'Refinance') > 0 counts the same rows more directly in PostgreSQL.",
      tradeoff: 'SUM of CASE works in every database; FILTER is clearer but PostgreSQL-specific.',
      when: 'Conditional counts inside a group.',
    },
    {
      line: 5,
      what: 'Also counts the customer’s mortgage loans and requires at least one.',
      why: 'Both conditions must hold for the same group, so they are joined with AND inside HAVING.',
      how: 'User 31 has two refinances but a mortgage count of 0, so the AND fails and user 31 is left out.',
      alternatives: "bool_or(loan_type = 'Mortgage') would express “has at least one” as a boolean aggregate.",
      tradeoff: 'Two separate counts make each requirement visible and easy to extend to a third loan type.',
      when: 'Requiring several different kinds of rows in the same group.',
    },
    {
      line: 6,
      what: 'Sorts the qualifying customers by number and ends the statement.',
      why: 'The question asks for user_id in ascending order.',
      how: 'User 9 comes before user 14; each user appears once, so the order is fully determined.',
      alternatives: 'Ordering by the number of loans would rank the busiest borrowers first.',
      tradeoff: 'The requested order is by id; any other order would fail an ordered check.',
      when: 'Presenting a list of customer ids in a stable, requested order.',
    },
  ],
  alternatives: [
    {
      name: 'FILTER counts',
      sql: `select user_id
from loans
group by user_id
having count(*) filter (where loan_type = 'Refinance') > 0
   and count(*) filter (where loan_type = 'Mortgage') > 0
order by user_id;`,
      verdict: 'equivalent',
      explanation: 'count(*) filter (where ...) counts only the rows that match, the same numbers as the SUM of CASE.',
      readability: 'Reads almost like English; PostgreSQL-specific.',
      performance: 'The same single grouping pass.',
      prefer: 'This in PostgreSQL code; SUM(CASE ...) when the query must also run on MySQL.',
    },
    {
      name: 'Two matching loans of any kind',
      sql: `select user_id
from loans
where loan_type in ('Refinance', 'Mortgage')
group by user_id
having count(*) >= 2
order by user_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'repeats-and-near-misses', 'no-pairs'],
      explanation: 'Two refinances, or two mortgages, also make two matching rows, so users 31, 41 and 50 slip in.',
      readability: 'Short, and the bug hides in the assumption that the two rows are of different kinds.',
      performance: 'Slightly cheaper because irrelevant loans are filtered first.',
      prefer: 'The reference: each kind must be present at least once.',
    },
  ],
  debugging: [
    {
      name: 'Summing a boolean, MySQL style',
      sql: `select user_id
from loans
group by user_id
having sum(loan_type = 'Refinance') > 0
   and sum(loan_type = 'Mortgage') > 0
order by user_id;`,
      errorPattern: 'function sum\\(boolean\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: "sum(loan_type = 'Refinance') in HAVING.",
      why: 'MySQL treats true and false as 1 and 0; PostgreSQL has a real boolean type that SUM does not accept.',
      diagnose: 'The error says function sum(boolean) does not exist.',
      fix: 'Wrap the condition in CASE WHEN ... THEN 1 ELSE 0 END, or use count(*) filter (where ...).',
      prevent: 'Turn conditions into numbers explicitly before adding them up.',
    },
    {
      name: 'Both types on one row',
      sql: `select distinct user_id
from loans
where loan_type = 'Refinance' and loan_type = 'Mortgage'
order by user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'repeats-and-near-misses'],
      what: 'No error, but the result is always empty.',
      where: "where loan_type = 'Refinance' and loan_type = 'Mortgage'.",
      why: 'WHERE looks at one row at a time, and a single loan cannot have two types at once.',
      diagnose: 'Customers you can see holding both loans never appear.',
      fix: 'Group by customer and test each type with a conditional count in HAVING.',
      prevent: 'When a condition spans several rows of the same entity, think in groups, not rows.',
    },
  ],
  experiments: [
    {
      name: 'User 22 refinances',
      hypothesis: 'A refinance loan for user 22, who already has a mortgage, adds user 22 to the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into loans (loan_id, user_id, loan_type) values (510, 22, 'Refinance')"],
      changesResult: true,
      why: 'User 22’s group now has a refinance count of 1 and a mortgage count of 1.',
      conclusion: 'Each new row only affects its own customer’s group.',
    },
    {
      name: 'Two different kinds of any loan',
      hypothesis: 'Asking for at least two distinct loan types also lets in user 22 (personal and mortgage).',
      caseId: 'sample',
      before: REFERENCE,
      after: `select user_id
from loans
group by user_id
having count(distinct loan_type) >= 2
order by user_id;`,
      changesResult: true,
      why: 'Counting distinct types does not care which types they are, so any mix of two qualifies.',
      conclusion: 'The question names two specific types, so each must be checked by name.',
    },
  ],
  teaching: {
    scenario: 'A credit union wants to contact customers who have both a mortgage and a refinance loan, to offer them a combined repayment plan.',
    statement: "Return the user_id of every customer with at least one loan of type 'Refinance' and at least one of type 'Mortgage', each customer once, ordered by user_id ascending.",
    objective: 'Group rows per customer and require two different kinds of row in the same group with conditional counts in HAVING.',
    assumptions: ["loan_type values are stored exactly as 'Refinance' and 'Mortgage', with that capitalisation.", 'A customer may hold several loans of the same type.', 'Other loan types are allowed and do not matter.'],
    intuition: 'For each customer, count their refinances and count their mortgages; keep the customer if both counts are above zero.',
    construction: ['Group the loans by user_id.', 'Count refinance loans with SUM(CASE ...).', 'Count mortgage loans the same way.', 'Keep groups where both counts are positive and order by user_id.'],
    processing: 'FROM loans → GROUP BY user_id → conditional SUMs per group → HAVING both > 0 → SELECT user_id → ORDER BY user_id.',
    complexity: 'One grouping pass over the loans: O(n) with hashing, or O(n log n) with sorting.',
    mistakes: ['Testing both types in WHERE on a single row.', 'Counting two matching rows without checking they are of different types.', 'Summing a boolean as in MySQL.'],
    hints: ['Can one loan row be both a refinance and a mortgage?', 'How can you count only the refinance rows inside a group?', 'What does a customer with two refinances and no mortgage look like?'],
    edgeCases: ['Several loans of the same type for one customer.', 'Customers with only one of the two types.', 'Customers with other loan types mixed in.', 'Nobody qualifying, giving an empty answer.'],
    postgresNotes: ["MySQL can sum a condition directly (SUM(loan_type = 'Refinance')); PostgreSQL needs CASE or FILTER because booleans are not numbers.", 'PostgreSQL string comparison with = is case-sensitive, as in the source solution.'],
    practice: "Change the query to find customers who have a 'Mortgage' but no 'Refinance' loan.",
  },
};
