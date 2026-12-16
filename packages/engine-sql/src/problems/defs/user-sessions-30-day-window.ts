import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select coalesce(round(count(distinct session_id)::numeric
                      / nullif(count(distinct user_id), 0), 2), 0) as average_sessions_per_user
from activity
where activity_date between date '2019-06-28' and date '2019-07-27';`;

export const userSessions30DayWindow: SqlProblemDef = {
  id: 'user-sessions-30-day-window',
  title: 'Average sessions per active user over a 30-day window',
  catalogueIds: ['lc1142'],
  interpreted: false,
  area: 9,
  concepts: ['COUNT(DISTINCT) of sessions and of users', 'an inclusive 30-day date window', 'decimal division guarded by NULLIF', 'COALESCE turns “no activity” into 0'],
  tables: [
    {
      name: 'activity',
      meaning: 'Events logged by a language-learning app. Each session belongs to one user, and the log may hold duplicate rows.',
      columns: [
        { name: 'user_id', type: 'integer', meaning: 'The learner who produced the event.' },
        { name: 'session_id', type: 'integer', meaning: 'The app session the event belongs to; a session never spans two users.' },
        { name: 'activity_date', type: 'date', meaning: 'The day the event happened.' },
        { name: 'activity_type', type: 'text', meaning: "'open_session', 'end_session', 'scroll_down' or 'send_message'." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Users 7, 8 and 9 have 2, 1 and 2 sessions inside the window, 5 sessions over 3 users = 1.67. User 10 was only active in mid-June and is not counted.',
      rows: {
        activity: [
          [7, 301, '2019-07-02', 'open_session'],
          [7, 301, '2019-07-02', 'send_message'],
          [7, 301, '2019-07-02', 'end_session'],
          [7, 302, '2019-07-19', 'open_session'],
          [7, 302, '2019-07-19', 'scroll_down'],
          [8, 303, '2019-07-11', 'open_session'],
          [8, 303, '2019-07-11', 'scroll_down'],
          [8, 303, '2019-07-11', 'scroll_down'],
          [9, 304, '2019-07-05', 'open_session'],
          [9, 305, '2019-07-24', 'open_session'],
          [9, 305, '2019-07-24', 'send_message'],
          [10, 307, '2019-06-15', 'open_session'],
          [10, 307, '2019-06-15', 'end_session'],
        ],
      },
    },
    {
      id: 'window-edges',
      name: 'Activity on both edges of the window',
      why: 'The first day (28 June) and last day (27 July) are inside; 27 June and 28 July are outside. Session 401 crosses 27/28 June and counts once. 4 sessions over users 21, 22 and 24 = 1.33.',
      rows: {
        activity: [
          [21, 401, '2019-06-27', 'open_session'],
          [21, 401, '2019-06-28', 'end_session'],
          [22, 402, '2019-07-27', 'open_session'],
          [22, 403, '2019-07-28', 'open_session'],
          [23, 404, '2019-06-27', 'open_session'],
          [23, 404, '2019-06-27', 'end_session'],
          [24, 405, '2019-07-10', 'open_session'],
          [24, 406, '2019-07-10', 'open_session'],
          [24, 406, '2019-07-10', 'open_session'],
        ],
      },
    },
    {
      id: 'all-outside',
      name: 'Every event falls outside the window',
      why: 'The only activity is in May and in August, so no session counts and the average is reported as 0, not NULL.',
      rows: {
        activity: [
          [31, 501, '2019-05-20', 'open_session'],
          [32, 502, '2019-08-02', 'open_session'],
        ],
      },
    },
    {
      id: 'empty-log',
      name: 'Empty log',
      why: 'With no activity at all the answer is still one row, holding 0 sessions per user.',
      rows: { activity: [] },
    },
  ],
  fixedRows: 1,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['average_sessions_per_user'],
      rows: [['1.67']],
    },
    'window-edges': {
      columns: ['average_sessions_per_user'],
      rows: [['1.33']],
    },
    'all-outside': {
      columns: ['average_sessions_per_user'],
      rows: [['0']],
    },
    'empty-log': {
      columns: ['average_sessions_per_user'],
      rows: [['0']],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Counts the distinct sessions in the window, as a decimal, and starts the rounding and the fallback to 0.',
      why: 'The average per user is total sessions divided by users; the cast keeps the fraction.',
      how: 'The sample window holds sessions 301, 302, 303, 304 and 305: five distinct sessions.',
      alternatives: 'A CTE with one row per user and avg(sessions) over it computes the same average in two steps.',
      tradeoff: 'One pass is shorter; it relies on each session belonging to exactly one user.',
      when: 'An average of per-group counts where the groups do not share items.',
    },
    {
      line: 2,
      what: 'Divides by the number of distinct active users, rounds to 2 decimals, and uses 0 when nobody was active.',
      why: 'NULLIF turns a zero count into NULL so nothing divides by zero, and COALESCE turns the NULL into 0.',
      how: 'Users 7, 8 and 9 were active in the sample window: 5 / 3 = 1.666…, rounded to 1.67.',
      alternatives: 'A CASE WHEN count(distinct user_id) = 0 THEN 0 ELSE … END spells the guard out.',
      tradeoff: 'NULLIF plus COALESCE is compact; the CASE is easier to read for a beginner.',
      when: 'Any ratio whose denominator can be zero.',
    },
    {
      line: 3,
      what: 'Reads the app’s activity log, one row per event.',
      why: 'Sessions, users and dates all come from this one table.',
      how: 'Thirteen event rows in the sample, several per session.',
      alternatives: 'There is no other source; a sessions table, if one existed, could replace the DISTINCT.',
      tradeoff: 'Counting from an event log needs DISTINCT because events repeat per session.',
      when: 'Usage statistics built from raw event logs.',
    },
    {
      line: 4,
      what: 'Keeps events from 28 June to 27 July 2019, both days included.',
      why: 'That is exactly 30 days ending 27 July; BETWEEN includes both ends.',
      how: 'User 10’s events on 15 June are dropped; in window-edges 27 June and 28 July are dropped.',
      alternatives: "activity_date > date '2019-07-27' - 30 and activity_date <= date '2019-07-27' is the same window.",
      tradeoff: 'Literal end dates are easy to check; date arithmetic makes the 30 visible.',
      when: 'Any report over a fixed inclusive period.',
    },
  ],
  alternatives: [
    {
      name: 'Count per user first, then average',
      sql: `with per_user as (
  select user_id, count(distinct session_id) as sessions
  from activity
  where activity_date between date '2019-06-28' and date '2019-07-27'
  group by user_id
)
select coalesce(round(avg(sessions), 2), 0) as average_sessions_per_user
from per_user;`,
      verdict: 'equivalent',
      explanation: 'One row per active user with their session count, then the average of those counts. avg of no rows is NULL, which COALESCE turns into 0.',
      readability: 'Follows the wording of the question literally.',
      performance: 'An extra grouping step; the same on small data.',
      prefer: 'This when sessions could be shared between users; the reference otherwise.',
    },
    {
      name: 'A 31-day window by mistake',
      sql: `select coalesce(round(count(distinct session_id)::numeric
                      / nullif(count(distinct user_id), 0), 2), 0) as average_sessions_per_user
from activity
where activity_date between date '2019-07-27' - 30 and date '2019-07-27';`,
      verdict: 'differs',
      differsOn: ['window-edges'],
      explanation: '27 July minus 30 days is 27 June, and BETWEEN includes it, so the window is 31 days long. User 23’s session on 27 June is counted: 5 / 4 = 1.25.',
      readability: 'Looks right, which is why it is a classic off-by-one.',
      performance: 'Identical.',
      prefer: 'The reference: count the days of the window explicitly.',
    },
  ],
  debugging: [
    {
      name: 'DATEDIFF from MySQL',
      sql: `select round(count(distinct session_id) / count(distinct user_id), 2) as average_sessions_per_user
from activity
where datediff('2019-07-27', activity_date) < 30;`,
      errorPattern: 'function datediff\\(unknown, date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: "`datediff('2019-07-27', activity_date)`.",
      why: 'PostgreSQL has no DATEDIFF; subtracting two dates gives the number of days directly.',
      diagnose: 'A “function datediff(unknown, date) does not exist” error.',
      fix: "Write date '2019-07-27' - activity_date < 30, or compare against the two end dates.",
      prevent: 'Translate MySQL date functions to date arithmetic and intervals.',
    },
    {
      name: 'Integer division',
      sql: `select coalesce(round(count(distinct session_id)
                      / nullif(count(distinct user_id), 0), 2), 0) as average_sessions_per_user
from activity
where activity_date between date '2019-06-28' and date '2019-07-27';`,
      errorPattern: null,
      differsOn: ['sample', 'window-edges'],
      what: 'No error, but 5 sessions over 3 users gives 1.00 instead of 1.67.',
      where: 'count(distinct session_id) / count(distinct user_id) divides two integers.',
      why: 'PostgreSQL drops the fraction when both sides of / are integers.',
      diagnose: 'An average that is always a whole number.',
      fix: 'Cast the numerator to numeric.',
      prevent: 'Make one side of every division of counts a decimal.',
    },
    {
      name: 'IFNULL from MySQL',
      sql: `select ifnull(round(count(distinct session_id)::numeric
                    / nullif(count(distinct user_id), 0), 2), 0) as average_sessions_per_user
from activity
where activity_date between date '2019-06-28' and date '2019-07-27';`,
      errorPattern: 'function ifnull\\(numeric, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`ifnull(…, 0)` around the rounded average.',
      why: 'IFNULL is MySQL’s two-argument fallback; PostgreSQL only has the standard COALESCE.',
      diagnose: 'A “function ifnull(numeric, integer) does not exist” error.',
      fix: 'Replace IFNULL with COALESCE; the arguments stay the same.',
      prevent: 'Use COALESCE everywhere: it is standard SQL and works in MySQL too.',
    },
  ],
  experiments: [
    {
      name: 'More events in an existing session',
      hypothesis: 'Another scroll in session 301 does not change the average, because sessions are counted, not events.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into activity (user_id, session_id, activity_date, activity_type) values (7, 301, '2019-07-02', 'scroll_down')"],
      changesResult: false,
      why: 'count(distinct session_id) still sees five sessions over three users.',
      conclusion: 'DISTINCT makes the count depend on sessions, however busy each one is.',
    },
    {
      name: 'User 8 opens a second session',
      hypothesis: 'One new session for an already active user raises the average from 1.67 to 2.00.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into activity (user_id, session_id, activity_date, activity_type) values (8, 308, '2019-07-20', 'open_session')"],
      changesResult: true,
      why: 'Six sessions over the same three users is exactly 2.',
      conclusion: 'The numerator grows by one while the denominator stays, so the average rises by a third.',
    },
  ],
  teaching: {
    scenario: 'A language-learning app logs every event of every session. The growth team wants to know how many sessions a typical active learner had in the 30 days up to 27 July 2019.',
    statement: 'Over the 30 days ending 27 July 2019 (inclusive), count for each user the distinct sessions with at least one event in that period, and return average_sessions_per_user: the average over those users, rounded to two decimals. If nobody was active, return 0.',
    objective: 'Count distinct things in an event log, build an inclusive date window correctly, and divide safely.',
    assumptions: ['A session belongs to exactly one user.', 'A session counts if any of its events falls in the window, even if others fall outside it.', 'Only users with activity in the window are averaged over.'],
    intuition: 'Because no session is shared between users, the average of per-user session counts is simply all sessions divided by all users seen in the window.',
    construction: ['Keep events between 28 June and 27 July 2019.', 'Count distinct sessions and distinct users.', 'Divide as decimals, guarding against zero users.', 'Round to 2 decimals and fall back to 0.'],
    processing: 'FROM activity → WHERE date in window → aggregate COUNT(DISTINCT) twice over all rows → divide, ROUND, COALESCE → SELECT.',
    complexity: 'One pass over the log plus the work to find distinct values, about O(n log n).',
    mistakes: ['A 31-day window from subtracting 30 and using an inclusive start.', 'Integer division of the two counts.', 'Dividing by zero when the window is empty.'],
    hints: ['Which is the first day of a 30-day window ending 27 July?', 'How many sessions does one user with three events in one session have?', 'What should the answer be if nobody used the app?'],
    edgeCases: ['Events on 28 June and 27 July count; 27 June and 28 July do not.', 'A session crossing the window start counts once.', 'Duplicate events.', 'No activity in the window: 0.'],
    postgresNotes: [
      "MySQL's DATEDIFF and DATE_SUB become date subtraction and interval arithmetic in PostgreSQL: date '2019-07-27' - activity_date is a number of days.",
      'PostgreSQL ROUND(x, 2) needs numeric; avg of integers is numeric, but a double precision value needs ::numeric.',
      'In PostgreSQL integer / integer drops the fraction; MySQL returns a decimal.',
      'The MySQL ENUM activity_type is a text column here.',
    ],
    practice: 'Change the query to report the average number of sessions per user for each calendar week inside the window.',
  },
};
