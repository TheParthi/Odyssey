import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct e.user_id
from emails e
join texts t on t.email_id = e.email_id
where t.signup_action = 'Verified'
  and t.action_date::date = e.signup_date::date + 1
order by e.user_id;`;

export const verifiedOnDayAfterSignup: SqlProblemDef = {
  id: 'verified-on-day-after-signup',
  title: 'Users who verified on the day after signing up',
  catalogueIds: ['lc3172'],
  interpreted: false,
  area: 11,
  concepts: ['inner join on a shared key', 'casting a timestamp to a calendar date', 'date plus an integer is the next day', 'DISTINCT so each user appears once'],
  tables: [
    {
      name: 'emails',
      meaning: 'Sign-up emails a language-learning app sent, one per sign-up, with the moment the account was created.',
      columns: [
        { name: 'email_id', type: 'integer', primaryKey: true, meaning: 'Number of the sign-up email.' },
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The user who signed up and received this email.' },
        { name: 'signup_date', type: 'timestamp', meaning: 'Date and time the user signed up.' },
      ],
    },
    {
      name: 'texts',
      meaning: 'Follow-up text messages tied to a sign-up email, each recording whether the user verified their account.',
      columns: [
        { name: 'text_id', type: 'integer', primaryKey: true, meaning: 'Number of the text message.' },
        { name: 'email_id', type: 'integer', primaryKey: true, meaning: 'The sign-up email this text follows up on.' },
        { name: 'signup_action', type: 'text', meaning: "Either 'Verified' or 'Not Verified'." },
        { name: 'action_date', type: 'timestamp', meaning: 'Date and time the user acted on the text.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 7001 verifies the next morning and 7003 the next day; 7002 verifies only on day three and 7004 on the same day, so neither counts.',
      rows: {
        emails: [
          [301, 7001, '2025-02-10 09:15:00'],
          [302, 7002, '2025-02-11 22:40:00'],
          [303, 7003, '2025-02-12 14:00:00'],
          [304, 7004, '2025-02-12 18:30:00'],
        ],
        texts: [
          [9001, 301, 'Verified', '2025-02-11 10:02:00'],
          [9002, 302, 'Not Verified', '2025-02-12 08:00:00'],
          [9003, 302, 'Verified', '2025-02-13 09:00:00'],
          [9004, 303, 'Verified', '2025-02-13 07:45:00'],
          [9005, 304, 'Verified', '2025-02-12 18:45:00'],
        ],
      },
    },
    {
      id: 'day-boundaries',
      name: 'Month, year and leap-day edges',
      why: 'Calendar days, not 24-hour windows: 15 minutes across midnight counts, 39 hours across New Year counts, and 28 Feb 2024 to 1 Mar 2024 is two days because 2024 is a leap year.',
      rows: {
        emails: [
          [411, 7101, '2025-01-31 23:50:00'],
          [412, 7102, '2024-12-31 06:00:00'],
          [413, 7103, '2024-02-28 10:00:00'],
          [414, 7104, '2025-02-28 10:00:00'],
          [415, 7105, '2025-04-04 12:00:00'],
        ],
        texts: [
          [9101, 411, 'Verified', '2025-02-01 00:05:00'],
          [9102, 412, 'Verified', '2025-01-01 21:30:00'],
          [9103, 413, 'Verified', '2024-03-01 09:00:00'],
          [9104, 414, 'Verified', '2025-03-01 09:00:00'],
          [9105, 415, 'Not Verified', '2025-04-05 12:00:00'],
        ],
      },
    },
    {
      id: 'nobody-in-time',
      name: 'Nobody verifies on day two',
      why: 'One user verifies on the sign-up day and the other answers on day two but declines, so no user qualifies and the answer is empty.',
      rows: {
        emails: [
          [501, 7201, '2025-06-01 08:00:00'],
          [502, 7202, '2025-06-01 09:00:00'],
        ],
        texts: [
          [9201, 501, 'Verified', '2025-06-01 08:20:00'],
          [9202, 502, 'Not Verified', '2025-06-02 10:00:00'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id'],
      rows: [[7001], [7003]],
    },
    'day-boundaries': {
      columns: ['user_id'],
      rows: [[7101], [7102], [7104]],
    },
    'nobody-in-time': {
      columns: ['user_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying user number exactly once.',
      why: 'The answer is a list of users, and a user with two qualifying texts must not be listed twice.',
      how: 'In the sample the surviving joined rows belong to users 7001 and 7003, one row each, so DISTINCT keeps both.',
      alternatives: 'GROUP BY e.user_id gives the same single row per user without the DISTINCT keyword.',
      tradeoff: 'DISTINCT is shortest; GROUP BY is better when you later want a count per user as well.',
      when: 'Whenever a join can repeat the entity you are listing and the question wants each one once.',
    },
    {
      line: 2,
      what: 'Reads the sign-up emails, calling the table e.',
      why: 'The sign-up time and the user number both live on the email row, so it is the natural starting table.',
      how: 'The sample has four emails, 301 to 304, one per user 7001 to 7004.',
      alternatives: 'Starting from texts and joining emails gives the same rows because the join is an inner join.',
      tradeoff: 'For an inner join the order of the two tables does not change the result, only readability.',
      when: 'Pick the table that holds the entity you report as the first table in FROM.',
    },
    {
      line: 3,
      what: 'Pairs each email with the follow-up texts sent for it.',
      why: 'The verification moment is on texts while the sign-up moment is on emails; the shared email_id links them.',
      how: 'Email 302 pairs with texts 9002 and 9003; every other sample email pairs with one text.',
      alternatives: 'An EXISTS subquery on texts avoids the join and the need for DISTINCT.',
      tradeoff: 'The join shows both timestamps side by side, which is easier to inspect while learning.',
      when: 'Comparing a column from one table with a column from a related table row by row.',
    },
    {
      line: 4,
      what: "Keeps only texts where the user actually verified.",
      why: "A 'Not Verified' reply on the second day is still not a verification and must not count.",
      how: "Text 9002 for user 7002 is 'Not Verified' and is dropped here; the four 'Verified' texts survive.",
      alternatives: "signup_action <> 'Not Verified' would work only while the column never holds other values.",
      tradeoff: 'Testing for the wanted value directly is safer than excluding the unwanted one.',
      when: 'Filtering on a status column with a small fixed set of values.',
    },
    {
      line: 5,
      what: 'Keeps only texts dated on the calendar day right after the sign-up day.',
      why: 'The second day is about dates, so the time of day must be thrown away before comparing.',
      how: 'User 7001 signed up on 2025-02-10 and verified on 2025-02-11, which equals 2025-02-10 + 1; user 7004 verified on 2025-02-12, the same day, so is dropped.',
      alternatives: "A half-open range on the timestamp: action_date >= date_trunc('day', signup_date) + interval '1 day' and before + interval '2 days'.",
      tradeoff: 'The cast is shortest to read; the range keeps action_date bare, so an index on it can be used.',
      when: 'Any question about “the next day”, “the same day” or “within N calendar days”.',
    },
    {
      line: 6,
      what: 'Sorts the users by number and ends the statement.',
      why: 'The question asks for the user numbers in ascending order.',
      how: 'The sample answer lists 7001 before 7003.',
      alternatives: 'ORDER BY 1 sorts by the first output column, but naming the column reads better.',
      tradeoff: 'Naming the column survives a later change to the select list; a position number does not.',
      when: 'Every time the question fixes the order of the output rows.',
    },
  ],
  alternatives: [
    {
      name: 'Half-open timestamp range',
      sql: `select distinct e.user_id
from emails e
join texts t on t.email_id = e.email_id
where t.signup_action = 'Verified'
  and t.action_date >= date_trunc('day', e.signup_date) + interval '1 day'
  and t.action_date < date_trunc('day', e.signup_date) + interval '2 days'
order by e.user_id;`,
      verdict: 'equivalent',
      explanation: 'The next calendar day is every moment from midnight after the sign-up day up to, but not including, the midnight after that.',
      readability: 'Longer, and the reader has to check both ends of the range.',
      performance: 'action_date is left untouched, so an index on texts(action_date) could be used.',
      prefer: 'This on large tables with an index on the timestamp; the cast for clarity.',
    },
    {
      name: 'Verified at any time after signing up',
      sql: `select distinct e.user_id
from emails e
join texts t on t.email_id = e.email_id
where t.signup_action = 'Verified'
  and t.action_date > e.signup_date
order by e.user_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'day-boundaries', 'nobody-in-time'],
      explanation: 'Dropping the day rule lets same-day and third-day verifications in, such as users 7002 and 7004 in the sample.',
      readability: 'Simpler, but answers a different question: who verified at all.',
      performance: 'The same join and filter cost.',
      prefer: 'The reference: the question is about the second day only.',
    },
  ],
  debugging: [
    {
      name: 'DATEDIFF from MySQL',
      sql: `select distinct e.user_id
from emails e
join texts t on t.email_id = e.email_id
where t.signup_action = 'Verified'
  and datediff(t.action_date, e.signup_date) = 1
order by e.user_id;`,
      errorPattern: 'function datediff\\(',
      what: 'PostgreSQL refuses the statement with a “function datediff(...) does not exist” error.',
      where: '`datediff(t.action_date, e.signup_date)` on the last filter line.',
      why: 'DATEDIFF is a MySQL function; PostgreSQL has no function of that name.',
      diagnose: 'The error names the function and the argument types it could not match.',
      fix: 'Cast both sides to date and subtract, or compare action_date::date with signup_date::date + 1.',
      prevent: 'In PostgreSQL, date minus date is already a whole number of days.',
    },
    {
      name: 'A 24-to-48-hour window instead of the next day',
      sql: `select distinct e.user_id
from emails e
join texts t on t.email_id = e.email_id
where t.signup_action = 'Verified'
  and t.action_date - e.signup_date between interval '1 day' and interval '2 days'
order by e.user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'day-boundaries'],
      what: 'No error, but users are kept or lost depending on the hour they signed up.',
      where: 'The interval comparison on the last filter line.',
      why: 'User 7003 verified 17 hours later on the next calendar day and is lost; user 7103 verified 47 hours later across a leap day and is wrongly kept.',
      diagnose: 'Check one user who signed up late in the evening and one who verified late at night.',
      fix: 'Compare calendar dates: action_date::date = signup_date::date + 1.',
      prevent: 'Decide whether a rule is about elapsed hours or calendar days before writing the comparison.',
    },
  ],
  experiments: [
    {
      name: 'User 7004 verifies again the next day',
      hypothesis: 'A second, next-day verification for user 7004 adds them to the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into texts (text_id, email_id, signup_action, action_date) values (9006, 304, 'Verified', '2025-02-13 12:00:00')"],
      changesResult: true,
      why: 'Text 9006 is on 2025-02-13, the day after 7004 signed up, so their email now has a qualifying text.',
      conclusion: 'A user qualifies as soon as any one of their texts meets both rules; the same-day text does not matter.',
    },
    {
      name: 'Remove DISTINCT',
      hypothesis: 'Without DISTINCT the sample answer stays the same, because no user has two qualifying texts.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.user_id
from emails e
join texts t on t.email_id = e.email_id
where t.signup_action = 'Verified'
  and t.action_date::date = e.signup_date::date + 1
order by e.user_id;`,
      changesResult: false,
      why: 'Each of users 7001 and 7003 has exactly one text that passes the filter.',
      conclusion: 'DISTINCT is a guard for data that could repeat a user; on this sample it changes nothing, but it costs little.',
    },
  ],
  teaching: {
    scenario: 'A language-learning app sends a text after every sign-up. Growth analysts want the users who confirmed their account on the day after joining, a sign of steady interest.',
    statement: "Return the user_id of every user who has a 'Verified' text dated on the calendar day right after their sign-up date, ordered by user_id ascending.",
    objective: 'Join two tables on a key and compare calendar dates extracted from timestamps.',
    assumptions: [
      'The second day is the next calendar date, whatever the time of day: dates are compared, not elapsed hours.',
      'Each user is listed once even if several texts qualify.',
      "signup_action only ever holds 'Verified' or 'Not Verified'.",
    ],
    intuition: 'Line each text up with the email it follows; keep it if it says Verified and its date is the sign-up date plus one day.',
    construction: ['Join texts to emails on email_id.', "Keep only 'Verified' texts.", 'Cast both timestamps to date and require action date = sign-up date + 1.', 'Return distinct user numbers in order.'],
    processing: 'FROM emails → JOIN texts → WHERE action and date rule → SELECT DISTINCT user_id → ORDER BY user_id.',
    complexity: 'One hash join of emails and texts and a filter: roughly O(e + t), plus sorting the few results.',
    mistakes: ['Using a 24-hour window, which depends on the sign-up hour.', 'Forgetting the Verified filter, so a Not Verified reply counts.', 'Calling MySQL’s DATEDIFF in PostgreSQL.'],
    hints: ['What is 2025-02-10 plus 1 as a date in PostgreSQL?', 'Should 23:50 on one day and 00:05 on the next count as the next day?', 'Which table holds the user number?'],
    edgeCases: ['Sign-up late at night, verification just after midnight: counts.', 'Month and year ends.', 'Leap day: 28 Feb 2024 to 1 Mar 2024 is two days.', 'A Not Verified reply on day two: does not count.', 'Nobody qualifies: empty.'],
    postgresNotes: [
      'MySQL’s DATEDIFF(a, b) becomes a::date - b::date in PostgreSQL, which returns an integer number of days.',
      'A date plus an integer is a date in PostgreSQL, so signup_date::date + 1 is the next day.',
      "MySQL’s ENUM('Verified','Not Verified') becomes a text column here; a CHECK constraint or a PostgreSQL enum type could enforce the values.",
      "String literals need single quotes: \"Verified\" in double quotes is a column name in PostgreSQL.",
    ],
    practice: 'Change the query to list the users who verified within the first three calendar days, including the sign-up day.',
  },
};
