import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select r.contest_id,
       round(count(distinct r.user_id) * 100.0 / count(distinct u.user_id), 2) as percentage
from register r
cross join users u
group by r.contest_id
order by percentage desc, r.contest_id;`;

export const contestParticipation: SqlProblemDef = {
  id: 'contest-participation',
  title: 'Percentage of users registered for each contest',
  catalogueIds: ['lc1633'],
  interpreted: true,
  area: 9,
  concepts: ['a percentage with a denominator from another table', 'CROSS JOIN with COUNT(DISTINCT)', 'ORDER BY two keys', 'exact division'],
  tables: [
    {
      name: 'users',
      meaning: 'One row per user of a programming-contest site.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The user.' },
        { name: 'user_name', type: 'text', meaning: 'Their name.' },
      ],
    },
    {
      name: 'register',
      meaning: 'One row per registration: a user signed up for a contest.',
      columns: [
        { name: 'contest_id', type: 'integer', meaning: 'The contest.' },
        { name: 'user_id', type: 'integer', references: 'users.user_id', meaning: 'Who registered.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three users; contests 208 and 209 have everyone (100.00), contests 210 and 215 have two (66.67) and 207 has one (33.33) — ties are broken by contest id.',
      rows: {
        users: [
          [6, 'Alice'],
          [2, 'Bob'],
          [7, 'Alex'],
        ],
        register: [
          [215, 6],
          [209, 2],
          [208, 2],
          [210, 6],
          [208, 6],
          [209, 7],
          [209, 6],
          [215, 7],
          [208, 7],
          [210, 2],
          [207, 2],
        ],
      },
    },
    {
      id: 'quiet-users',
      name: 'Users who never register',
      why: 'Four users but only one ever registers: the denominator is all users, so each contest shows 25.00, not 100.00.',
      rows: {
        users: [
          [1, 'Ana'],
          [2, 'Ben'],
          [3, 'Cai'],
          [4, 'Dee'],
        ],
        register: [
          [1, 1],
          [2, 1],
        ],
      },
    },
    {
      id: 'no-registrations',
      name: 'No registrations',
      why: 'Users exist but nobody registered for anything, so there is no contest to report: an empty result.',
      rows: { users: [[1, 'Ana']], register: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['contest_id', 'percentage'],
      rows: [[208, '100.00'], [209, '100.00'], [210, '66.67'], [215, '66.67'], [207, '33.33']],
    },
    'quiet-users': {
      columns: ['contest_id', 'percentage'],
      rows: [[1, '25.00'], [2, '25.00']],
    },
    'no-registrations': {
      columns: ['contest_id', 'percentage'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the contest id of each result row.',
      why: 'The answer has one row per contest.',
      how: 'contest_id is the grouping column.',
      alternatives: 'Join a contests table to show names, if one existed.',
      tradeoff: 'The id is enough for this question.',
      when: 'Any report with one row per contest.',
    },
    {
      line: 2,
      what: 'Divides the contest’s registered users by ALL users, as a percentage with two decimals.',
      why: 'The percentage is “registered users out of every user on the site”.',
      how: 'Within a contest’s group, count(distinct r.user_id) is the number registered; because every registration was paired with every user, count(distinct u.user_id) is the total number of users. `* 100.0` makes the division exact.',
      alternatives: 'The usual form takes the total from a scalar subquery: `… / (select count(*) from users)`. Subqueries come later in this curriculum, and the trace cannot draw them.',
      tradeoff: 'The CROSS JOIN multiplies rows (registrations × users) only to count users back; it is fine for small tables and wasteful for large ones.',
      when: 'A percentage whose denominator lives in another table.',
    },
    {
      line: 3,
      what: 'Starts from the registrations.',
      why: 'Only contests with at least one registration appear in the answer.',
      how: 'Contest 207 has one registration, so it appears; a contest with none could not.',
      alternatives: 'Starting from a contests table with a LEFT JOIN would list empty contests at 0.00.',
      tradeoff: 'There is no contests table here, so registrations define the contests.',
      when: 'Reports over things that exist only through their events.',
    },
    {
      line: 4,
      what: 'Pairs every registration with every user.',
      why: 'So that each contest’s group contains every user, and can count them.',
      how: 'CROSS JOIN has no condition: 11 registrations × 3 users = 33 rows in the sample. DISTINCT inside the counts undoes the multiplication.',
      alternatives: 'A scalar subquery for the total avoids the multiplication.',
      tradeoff: 'This shape needs only joins; the subquery is cheaper.',
      when: 'Rarely — understand it, and prefer a subquery once you know them.',
    },
    {
      line: 5,
      what: 'Makes one group per contest.',
      why: 'The percentage is computed per contest.',
      how: 'Contest 210’s group holds its two registrations, each paired with all three users: six rows, two distinct registered users, three distinct users.',
      alternatives: 'No other grouping answers per contest.',
      tradeoff: 'Group by the level the answer reports.',
      when: 'Ratios computed separately for each contest.',
    },
    {
      line: 6,
      what: 'Sorts by percentage, highest first, then by contest id, and ends the statement.',
      why: 'The question ranks contests by participation, and breaks ties by id.',
      how: 'Contests 208 and 209 tie at 100.00, so contest_id decides: 208 first.',
      alternatives: 'Without the second key, tied contests come back in any order.',
      tradeoff: 'A tie-breaker makes the order fully determined.',
      when: 'Every ranking where ties are possible.',
    },
  ],
  alternatives: [
    {
      name: 'Scalar subquery for the total',
      sql: `select contest_id,
       round(count(distinct user_id) * 100.0 / (select count(*) from users), 2) as percentage
from register
group by contest_id
order by percentage desc, contest_id;`,
      verdict: 'equivalent',
      explanation: 'The subquery returns the number of users once; each contest divides by it. This is the common way to write it.',
      readability: 'Clearer: the denominator is said directly.',
      performance: 'Better: no multiplied rows.',
      prefer: 'This once subqueries are taught. Odyssey cannot draw its trace yet.',
    },
    {
      name: 'Registered users only as the denominator',
      sql: `select r.contest_id,
       round(count(distinct r.user_id) * 100.0 / count(distinct x.user_id), 2) as percentage
from register r
cross join register x
group by r.contest_id
order by percentage desc, r.contest_id;`,
      verdict: 'differs',
      differsOn: ['quiet-users'],
      explanation: 'Divides by users who registered for anything, not by all users; when some users never register, every percentage is too high.',
      readability: 'Same shape, wrong denominator.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Integer division',
      sql: `select r.contest_id,
       round(count(distinct r.user_id) * 100 / count(distinct u.user_id), 2) as percentage
from register r
cross join users u
group by r.contest_id
order by percentage desc, r.contest_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; 66.67 becomes 66.00 and 33.33 becomes 33.00.',
      where: '`* 100` instead of `* 100.0`.',
      why: 'Both counts are integers, so the division drops the fraction.',
      diagnose: 'A percentage that is always whole.',
      fix: '`* 100.0`.',
      prevent: 'Make one operand exact before dividing integers.',
    },
    {
      name: 'Counting without DISTINCT',
      sql: `select r.contest_id,
       round(count(r.user_id) * 100.0 / count(u.user_id), 2) as percentage
from register r
cross join users u
group by r.contest_id
order by percentage desc, r.contest_id;`,
      errorPattern: null,
      differsOn: ['sample', 'quiet-users'],
      what: 'No error; every contest shows 100.00.',
      where: '`count(r.user_id)` and `count(u.user_id)`.',
      why: 'After the CROSS JOIN both counts are the number of rows in the group, so the ratio is always 1.',
      diagnose: 'Identical percentages for very different contests.',
      fix: 'Count DISTINCT users on each side.',
      prevent: 'After a join that multiplies rows, count distinct things, not rows.',
    },
  ],
  experiments: [
    {
      name: 'What CROSS JOIN builds',
      hypothesis: 'Each contest group has registrations × users rows.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select r.contest_id, count(*) as group_rows, count(distinct r.user_id) as registered, count(distinct u.user_id) as all_users
from register r
cross join users u
group by r.contest_id
order by r.contest_id;`,
      why: 'Contest 208 has 3 registrations × 3 users = 9 rows, 3 registered, 3 users.',
      conclusion: 'DISTINCT recovers the two real counts from the multiplied rows.',
      changesResult: true,
    },
    {
      name: 'A new user joins the site',
      hypothesis: 'One more user, who registers for nothing, lowers every percentage.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into users (user_id, user_name) values (9, 'Zoe')"],
      why: '100.00 becomes 75.00, 66.67 becomes 50.00.',
      conclusion: 'The denominator is all users, so it moves for everyone.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A programming-contest site wants to know what share of its users signed up for each contest.',
    statement: 'For each contest with at least one registration, return the contest id and the percentage of all users who registered for it, rounded to two places, sorted by percentage descending and then by contest id.',
    objective: 'Compute a percentage whose denominator comes from another table, and order by two keys.',
    assumptions: ['A user registers for a contest at most once.', 'Every registration refers to an existing user.'],
    intuition: 'For each contest: registered users divided by all users, times 100.',
    construction: ['Count distinct registered users per contest.', 'Get the number of all users (here via CROSS JOIN and COUNT(DISTINCT)).', 'Divide with 100.0 and round.', 'Order by percentage desc, contest_id.'],
    processing: 'Logically: FROM register CROSS JOIN users → GROUP BY contest_id → SELECT the ratio of two distinct counts → ORDER BY percentage DESC, contest_id.',
    complexity: 'The CROSS JOIN builds registrations × users rows: O(r·u). The subquery form is O(r + u).',
    mistakes: ['Integer division.', 'Counting rows after the join instead of distinct users.', 'Dividing by registered users only.'],
    hints: ['What is the denominator: registered users or all users?', 'How many rows does CROSS JOIN produce?', 'What breaks a tie at 100.00?'],
    edgeCases: ['Ties broken by contest id.', 'Users who never register.', 'No registrations: empty result.'],
    practice: 'Return only the contests that more than half of all users registered for.',
  },
};
