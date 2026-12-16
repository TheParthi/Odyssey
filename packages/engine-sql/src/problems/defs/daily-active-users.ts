import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select activity_date as day, count(distinct user_id) as active_users
from activity
where activity_date > date '2019-07-27' - 30 and activity_date <= date '2019-07-27'
group by activity_date
order by day;`;

export const dailyActiveUsers: SqlProblemDef = {
  id: 'daily-active-users',
  title: 'Daily active users over 30 days',
  catalogueIds: ['lc1141'],
  interpreted: false,
  area: 10,
  concepts: ['COUNT(DISTINCT …) per day', 'a 30-day window ending on a date, inclusive', 'date minus a number of days', 'days with no rows are not listed'],
  tables: [
    {
      name: 'activity',
      meaning: 'An event log of a social app: one row per action a user took in a session. The table has no key, so identical rows can appear.',
      columns: [
        { name: 'user_id', type: 'integer', meaning: 'Who acted.' },
        { name: 'session_id', type: 'integer', meaning: 'The session the action belongs to.' },
        { name: 'activity_date', type: 'date', meaning: 'Day of the action.' },
        { name: 'activity_type', type: "text check (activity_type in ('open_session', 'end_session', 'scroll_down', 'send_message'))", meaning: 'What the user did.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 1 does three things on 20 July but counts once; 21 July has two users; a 20 June action is outside the window.',
      rows: {
        activity: [
          [1, 10, '2019-07-20', 'open_session'],
          [1, 10, '2019-07-20', 'scroll_down'],
          [1, 10, '2019-07-20', 'end_session'],
          [2, 11, '2019-07-21', 'open_session'],
          [3, 12, '2019-07-21', 'send_message'],
          [3, 12, '2019-07-21', 'send_message'],
          [4, 13, '2019-06-20', 'open_session'],
        ],
      },
    },
    {
      id: 'window-edges',
      name: 'The window’s two edges',
      why: '28 June is the first day of the 30-day window and 27 July the last; 27 June and 28 July fall just outside.',
      rows: {
        activity: [
          [1, 1, '2019-06-27', 'open_session'],
          [2, 2, '2019-06-28', 'open_session'],
          [3, 3, '2019-07-27', 'scroll_down'],
          [4, 4, '2019-07-28', 'end_session'],
        ],
      },
    },
    {
      id: 'outside',
      name: 'Nothing in the window',
      why: 'All activity is from August, after the window ends, so no day is listed and the answer is empty.',
      rows: {
        activity: [
          [1, 1, '2019-08-02', 'open_session'],
          [2, 2, '2019-08-03', 'send_message'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['day', 'active_users'],
      rows: [['2019-07-20', 1], ['2019-07-21', 2]],
    },
    'window-edges': {
      columns: ['day', 'active_users'],
      rows: [['2019-06-28', 1], ['2019-07-27', 1]],
    },
    outside: {
      columns: ['day', 'active_users'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each day and how many different users were active on it.',
      why: 'A user with many actions on one day is still one active user.',
      how: '`count(distinct user_id)` counts each user once per group (day).',
      alternatives: '`count(*)` would count actions, not users.',
      tradeoff: 'DISTINCT costs a little but is what “active users” means.',
      when: 'Daily, weekly or monthly active user counts.',
    },
    {
      line: 2,
      what: 'Reads the event log, one row per action.',
      why: 'Every action is evidence that a user was active that day.',
      how: 'Seven events in the sample, some of them identical.',
      alternatives: 'A pre-aggregated table of one row per user per day would be smaller.',
      tradeoff: 'Reading raw events is simplest; summaries are faster at scale.',
      when: 'Activity analytics on raw logs.',
    },
    {
      line: 3,
      what: 'Keeps actions from the 30 days ending on 27 July 2019, both ends included.',
      why: '“30 days ending on 27 July” means 28 June to 27 July.',
      how: '`date - 30` is 27 June; `>` excludes it and `<=` includes 27 July: exactly 30 days.',
      alternatives: '`between date \'2019-06-28\' and date \'2019-07-27\'` with the start worked out by hand.',
      tradeoff: 'Writing the arithmetic keeps the 30 visible; the literal start is easier to read.',
      when: 'Rolling windows that end on a given day.',
    },
    {
      line: 4,
      what: 'Makes one group per day that has at least one action left.',
      why: 'The answer has one row per active day; days with no activity are not listed.',
      how: 'A day appears only if some row survived WHERE.',
      alternatives: 'generate_series over the 30 days with a LEFT JOIN would list empty days with 0.',
      tradeoff: 'The question asks to leave empty days out.',
      when: 'Per-day summaries of an event log.',
    },
    {
      line: 5,
      what: 'Lists the days in date order and ends the statement.',
      why: 'Any order is accepted; date order reads naturally.',
      how: '`day` is the output name of activity_date.',
      alternatives: 'Ordering by active_users shows the busiest days first.',
      tradeoff: 'Date order suits a report.',
      when: 'Time series output read in date order.',
    },
  ],
  alternatives: [
    {
      name: 'BETWEEN with the start day written out',
      sql: `select activity_date as day, count(distinct user_id) as active_users
from activity
where activity_date between date '2019-06-28' and date '2019-07-27'
group by activity_date
order by day;`,
      verdict: 'equivalent',
      explanation: 'The same 30 days, with the first day computed by hand.',
      readability: 'Easier to read, but the 30 is hidden.',
      performance: 'Same.',
      prefer: 'Either; check the start day carefully.',
    },
    {
      name: 'Counting actions instead of users',
      sql: `select activity_date as day, count(*) as active_users
from activity
where activity_date > date '2019-07-27' - 30 and activity_date <= date '2019-07-27'
group by activity_date
order by day;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Counts every action, so user 1’s three actions on 20 July make 3.',
      readability: 'Shorter, and answers a different question.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'A 31-day window',
      sql: `select activity_date as day, count(distinct user_id) as active_users
from activity
where activity_date >= date '2019-07-27' - 30 and activity_date <= date '2019-07-27'
group by activity_date
order by day;`,
      errorPattern: null,
      differsOn: ['window-edges'],
      what: 'No error; 27 June is included, which is one day too many.',
      where: '`>=` on the start.',
      why: '27 July minus 30 days is 27 June; including both ends gives 31 days.',
      diagnose: 'Count the days in your range, including both ends.',
      fix: 'Use `>` for the start, or start at 28 June with `>=`.',
      prevent: 'For “N days ending on D, inclusive”, the range is (D − N, D].',
    },
    {
      name: 'MySQL DATE_SUB',
      sql: `select activity_date as day, count(distinct user_id) as active_users
from activity
where activity_date > date_sub('2019-07-27', interval 30 day)
group by activity_date;`,
      errorPattern: 'syntax error at or near "30"',
      what: 'PostgreSQL refuses the statement.',
      where: '`date_sub(…, interval 30 day)`.',
      why: 'DATE_SUB and INTERVAL 30 DAY are MySQL syntax.',
      diagnose: 'A syntax error at the number inside an INTERVAL.',
      fix: 'Write `date \'2019-07-27\' - 30`.',
      prevent: 'Subtract whole days from a date with − in PostgreSQL.',
    },
  ],
  experiments: [
    {
      name: 'User 2 also scrolls on 21 July',
      hypothesis: 'Another action by a user already counted that day changes nothing.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into activity (user_id, session_id, activity_date, activity_type) values (2, 11, '2019-07-21', 'scroll_down')"],
      why: 'User 2 was already counted on 21 July; DISTINCT counts them once.',
      conclusion: 'Active-user counts ignore how much a user did.',
      changesResult: false,
    },
    {
      name: 'User 4 comes back on 1 July',
      hypothesis: 'An action inside the window adds a new day to the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into activity (user_id, session_id, activity_date, activity_type) values (4, 14, '2019-07-01', 'open_session')"],
      why: '1 July is between 28 June and 27 July, so it appears with 1 active user.',
      conclusion: 'Only days with activity appear; a new active day adds a row.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A social app tracks engagement. Product managers want the number of distinct active users for each day in the 30 days up to and including 27 July 2019.',
    statement: 'For every day from 2019-06-28 to 2019-07-27 that has activity, return day and active_users, the number of distinct users with any activity that day. Days with no activity are not listed. Any order is accepted.',
    objective: 'Count distinct users per day inside an inclusive window computed with date arithmetic.',
    assumptions: ['Any activity type means the user was active.', 'The log may contain repeated rows.'],
    intuition: 'Keep the 30 days, group by day, count each user once.',
    construction: ['Filter to (27 July − 30, 27 July].', 'Group by activity_date.', 'Count distinct user_id.'],
    processing: 'FROM activity → WHERE window → GROUP BY activity_date → SELECT count(distinct user_id) → ORDER BY day.',
    complexity: 'One pass to filter and group: O(n), plus the distinct counting inside each day.',
    mistakes: ['count(*) instead of count(distinct user_id).', 'A 31-day window from >= on both ends.', 'MySQL DATE_SUB syntax.'],
    hints: ['Which day is 30 days before 27 July?', 'Is that day inside or outside a 30-day window?', 'What counts as one active user?'],
    edgeCases: ['The window’s first and last days are included.', 'Repeated actions count one user.', 'No activity in the window: empty.'],
    postgresNotes: ['MySQL’s DATE_SUB(d, INTERVAL 30 DAY) and DATEDIFF become d − 30 and d2 − d1 in PostgreSQL.', 'The source’s ENUM column is text with a CHECK constraint here.'],
    practice: 'Return the average number of sessions per user over the same 30 days.',
  },
};
