import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.user_id,
       round(avg(case when c.action = 'confirmed' then 1 else 0 end), 2) as confirmation_rate
from signups s
left join confirmations c on c.user_id = s.user_id
group by s.user_id
order by s.user_id;`;

export const confirmationRate: SqlProblemDef = {
  id: 'confirmation-rate',
  title: 'Confirmation rate per user',
  catalogueIds: ['lc1934'],
  interpreted: false,
  area: 11,
  concepts: ['LEFT JOIN keeps users with no requests', 'a rate as the average of 1s and 0s', 'CASE turns a missing match into 0', 'ROUND to two decimals'],
  tables: [
    {
      name: 'signups',
      meaning: 'People who signed up to a pharmacy’s delivery app.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'User number.' },
        { name: 'time_stamp', type: 'timestamp', meaning: 'When they signed up.' },
      ],
    },
    {
      name: 'confirmations',
      meaning: 'Each time the app sent a user a confirmation code, and whether they confirmed it or let it time out.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, references: 'signups.user_id', meaning: 'The user who was sent the code.' },
        { name: 'time_stamp', type: 'timestamp', primaryKey: true, meaning: 'When the code was sent.' },
        { name: 'action', type: 'text', meaning: "'confirmed' or 'timeout'." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 1 confirmed 1 of 3 codes (0.33), user 2 confirmed 2 of 3 (0.67), user 3 confirmed their only code (1.00) and user 4 was never sent one (0.00).',
      rows: {
        signups: [
          [1, '2024-03-01 09:00:00'],
          [2, '2024-03-02 18:30:00'],
          [3, '2024-03-02 21:15:00'],
          [4, '2024-03-05 07:45:00'],
        ],
        confirmations: [
          [1, '2024-03-01 09:01:00', 'timeout'],
          [1, '2024-03-01 09:06:00', 'timeout'],
          [1, '2024-03-01 09:12:00', 'confirmed'],
          [2, '2024-03-02 18:31:00', 'confirmed'],
          [2, '2024-03-09 10:00:00', 'timeout'],
          [2, '2024-03-20 16:20:00', 'confirmed'],
          [3, '2024-03-02 21:16:00', 'confirmed'],
        ],
      },
    },
    {
      id: 'zero-two-ways',
      name: 'Two ways to score 0',
      why: 'User 7 let every code time out and user 8 was never sent a code. Both show 0.00, and user 8 must not be lost by the join.',
      rows: {
        signups: [
          [7, '2024-04-01 12:00:00'],
          [8, '2024-04-02 12:00:00'],
        ],
        confirmations: [
          [7, '2024-04-01 12:01:00', 'timeout'],
          [7, '2024-04-01 12:30:00', 'timeout'],
        ],
      },
    },
    {
      id: 'no-signups',
      name: 'No sign-ups',
      why: 'With nobody signed up there is nobody to report, so the answer is empty.',
      rows: { signups: [], confirmations: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'confirmation_rate'],
      rows: [[1, '0.33'], [2, '0.67'], [3, '1.00'], [4, '0.00']],
    },
    'zero-two-ways': {
      columns: ['user_id', 'confirmation_rate'],
      rows: [[7, '0.00'], [8, '0.00']],
    },
    'no-signups': {
      columns: ['user_id', 'confirmation_rate'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each user’s number.',
      why: 'The answer has one row per signed-up user.',
      how: 'user_id comes from signups, so users with no codes are included.',
      alternatives: 'c.user_id would be NULL for users who were never sent a code.',
      tradeoff: 'Take the key from the table that has every user.',
      when: 'Per-user reports after a LEFT JOIN.',
    },
    {
      line: 2,
      what: 'Computes the share of codes that were confirmed, rounded to two decimals.',
      why: 'The rate is confirmed codes divided by all codes, and 0 for users with none.',
      how: "Each confirmed code counts 1 and anything else 0, so the average is the rate. User 1: (0 + 0 + 1) / 3 = 0.33. User 4’s single NULL row from the LEFT JOIN counts 0.",
      alternatives: "coalesce(count(*) filter (where c.action = 'confirmed')::numeric / nullif(count(c.user_id), 0), 0) spells out the division.",
      tradeoff: 'The average of 1s and 0s is shorter and never divides by zero.',
      when: 'Any rate of “yes” among attempts.',
    },
    {
      line: 3,
      what: 'Reads every signed-up user, calling the table `s`.',
      why: 'Every user must appear, even one who was never sent a code.',
      how: 'Four users in the sample, one of them with no codes.',
      alternatives: 'Starting from confirmations would lose user 4.',
      tradeoff: 'Start from the table that defines who is in the answer.',
      when: 'Reports that must include every member of a population.',
    },
    {
      line: 4,
      what: 'Attaches each user’s confirmation codes, keeping users who have none.',
      why: 'A LEFT JOIN keeps user 4 with one row of NULLs instead of dropping them.',
      how: 'User 1 gets three rows; user 4 gets one row where c.action is NULL.',
      alternatives: 'An inner join would drop user 4 entirely.',
      tradeoff: 'The NULL row is handled by the CASE, so no special case is needed.',
      when: 'Counting things per person when some people have none.',
    },
    {
      line: 5,
      what: 'Makes one group per signed-up user.',
      why: 'The confirmation rate is reported per user.',
      how: 'User 2’s three code rows form one group.',
      alternatives: 'Grouping by s.user_id and s.time_stamp would be the same, since user_id is the key.',
      tradeoff: 'Grouping by the key alone is enough and clearest.',
      when: 'Per-person aggregates after a join.',
    },
    {
      line: 6,
      what: 'Lists users by number and ends the statement.',
      why: 'Any order is accepted; user order makes checking easy.',
      how: 'Sorts the four groups by user_id.',
      alternatives: 'Ordering by the rate shows the least engaged users first.',
      tradeoff: 'Key order is the most neutral.',
      when: 'Presenting a per-user list.',
    },
  ],
  alternatives: [
    {
      name: 'Explicit division with FILTER',
      sql: `select s.user_id,
       round(coalesce(count(*) filter (where c.action = 'confirmed')::numeric / nullif(count(c.user_id), 0), 0), 2) as confirmation_rate
from signups s
left join confirmations c on c.user_id = s.user_id
group by s.user_id
order by s.user_id;`,
      verdict: 'equivalent',
      explanation: 'Confirmed codes over all codes; nullif turns 0 codes into NULL so nothing divides by zero, and coalesce turns that NULL into 0.',
      readability: 'Shows the numerator and denominator separately.',
      performance: 'The same single pass.',
      prefer: 'This when the two counts are also needed; the average when only the rate is.',
    },
    {
      name: 'Inner join',
      sql: `select s.user_id,
       round(avg(case when c.action = 'confirmed' then 1 else 0 end), 2) as confirmation_rate
from signups s
join confirmations c on c.user_id = s.user_id
group by s.user_id
order by s.user_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'zero-two-ways'],
      explanation: 'Users who were never sent a code have no matching row and vanish instead of showing 0.00.',
      readability: 'Looks the same.',
      performance: 'Slightly cheaper.',
      prefer: 'The reference: every user must appear.',
    },
  ],
  debugging: [
    {
      name: 'Integer division',
      sql: `select s.user_id,
       round(count(*) filter (where c.action = 'confirmed') / count(*), 2) as confirmation_rate
from signups s
left join confirmations c on c.user_id = s.user_id
group by s.user_id
order by s.user_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; every partial rate becomes 0, and only users who confirmed everything show 1.',
      where: '`count(…) / count(*)` divides two integers.',
      why: 'Dividing integers in PostgreSQL drops the fraction: 1 / 3 is 0.',
      diagnose: 'Rates come out as only 0.00 or 1.00.',
      fix: 'Cast one side to numeric, or average 1s and 0s.',
      prevent: 'Whenever you divide counts, make one side numeric.',
    },
    {
      name: 'Averaging a condition, MySQL style',
      sql: `select s.user_id,
       ifnull(round(avg(c.action = 'confirmed'), 2), 0) as confirmation_rate
from signups s
left join confirmations c on c.user_id = s.user_id
group by s.user_id;`,
      errorPattern: 'function avg\\(boolean\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: "`avg(c.action = 'confirmed')`.",
      why: 'MySQL treats true/false as 1/0; PostgreSQL has a real boolean type that cannot be averaged. (IFNULL would fail next: PostgreSQL uses COALESCE.)',
      diagnose: 'A “function avg(boolean) does not exist” error.',
      fix: "Use `avg(case when c.action = 'confirmed' then 1 else 0 end)` and COALESCE.",
      prevent: 'Turn conditions into numbers with CASE before aggregating.',
    },
  ],
  experiments: [
    {
      name: 'User 4 finally gets a code and confirms it',
      hypothesis: 'One confirmed code moves user 4 from 0.00 to 1.00.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into confirmations (user_id, time_stamp, action) values (4, '2024-03-06 08:00:00', 'confirmed')"],
      why: 'User 4 now has one code, confirmed: 1 / 1.',
      conclusion: 'The LEFT JOIN’s NULL row is replaced by a real row, and the rate is computed the same way.',
      changesResult: true,
    },
    {
      name: 'Show the rows behind each rate',
      hypothesis: 'Listing the joined rows with their 1/0 value shows what the average sees, including user 4’s NULL row.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select s.user_id, c.action,
       case when c.action = 'confirmed' then 1 else 0 end as counts_as
from signups s
left join confirmations c on c.user_id = s.user_id
order by s.user_id, c.time_stamp;`,
      why: 'User 4 appears once with action NULL and counts_as 0, so their average is 0.',
      conclusion: 'The CASE handles “no codes” and “timed out” the same way: both count 0.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A pharmacy delivery app sends confirmation codes. The product team wants each user’s confirmation rate to find people who never complete sign-in.',
    statement: 'Return user_id and confirmation_rate for every signed-up user: the number of confirmed codes divided by the number of codes sent, rounded to two decimals. A user who was never sent a code has a rate of 0. Any order is accepted.',
    objective: 'Keep every user with a LEFT JOIN and compute a rate as the average of 1s and 0s.',
    assumptions: ["action is always 'confirmed' or 'timeout'.", 'Codes belong only to signed-up users.'],
    intuition: 'Give each code a 1 if confirmed and a 0 otherwise; a user’s average of those is their rate, and a user with no codes averages a single 0.',
    construction: ['Start from signups.', 'LEFT JOIN confirmations.', 'Turn each row into 1 or 0 with CASE.', 'Average per user and round to 2 decimals.'],
    processing: 'FROM signups → LEFT JOIN confirmations → GROUP BY user → AVG(CASE …) → ROUND → SELECT → ORDER BY.',
    complexity: 'One join and one grouping pass: about O(s + c).',
    mistakes: ['An inner join that loses users with no codes.', 'Integer division of two counts.', 'Averaging a boolean as in MySQL.'],
    hints: ['Which users have no rows in confirmations?', 'What is the average of 0, 0 and 1?', 'What does 1 / 3 give with integers?'],
    edgeCases: ['A user with no codes: 0.', 'A user whose codes all timed out: 0.', 'Repeating decimals like 1/3 and 2/3.', 'No users: empty.'],
    postgresNotes: ["MySQL can average a condition directly (AVG(action = 'confirmed')); PostgreSQL needs CASE because booleans are not numbers.", 'MySQL’s / always gives a decimal; PostgreSQL’s / on two integers drops the fraction.', 'MySQL’s IFNULL becomes COALESCE.'],
    practice: 'Also return how many codes each user was sent.',
  },
};
