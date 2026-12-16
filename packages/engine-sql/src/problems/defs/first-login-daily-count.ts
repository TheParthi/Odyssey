import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select t.activity_date as login_date, count(distinct t.user_id) as user_count
from traffic t
where t.activity = 'login'
  and t.activity_date >= date '2019-06-30' - 90
  and t.activity_date = (select min(f.activity_date) from traffic f where f.user_id = t.user_id and f.activity = 'login')
group by t.activity_date
order by t.activity_date;`;

export const firstLoginDailyCount: SqlProblemDef = {
  id: 'first-login-daily-count',
  title: 'New users per day in the last 90 days',
  catalogueIds: ['lc1107'],
  interpreted: false,
  area: 10,
  concepts: [
    'first login as a correlated MIN subquery',
    'COUNT(DISTINCT) against duplicate rows',
    'date minus integer for a fixed window',
    'filtering the population before and after finding the first event',
  ],
  tables: [
    {
      name: 'traffic',
      meaning: 'A raw click log from a job-search website; the same event can be logged more than once.',
      columns: [
        { name: 'user_id', type: 'integer', meaning: 'The visitor’s account number.' },
        { name: 'activity', type: 'text', meaning: "What they did: 'login', 'logout', 'jobs', 'groups' or 'homepage'." },
        { name: 'activity_date', type: 'date', meaning: 'The day the event was logged.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Users 1 and 2 first log in on 2019-05-04 (user 1 twice that day), users 3 and 5 on 2019-06-21. User 3 browsed earlier without logging in, and user 4 first logged in back in January, so user 4 is not new.',
      rows: {
        traffic: [
          [1, 'login', '2019-05-04'],
          [1, 'homepage', '2019-05-04'],
          [1, 'login', '2019-05-04'],
          [1, 'logout', '2019-05-04'],
          [1, 'login', '2019-06-10'],
          [2, 'login', '2019-05-04'],
          [2, 'jobs', '2019-05-05'],
          [3, 'homepage', '2019-02-10'],
          [3, 'login', '2019-06-21'],
          [4, 'login', '2019-01-15'],
          [4, 'login', '2019-06-21'],
          [5, 'login', '2019-06-21'],
          [5, 'groups', '2019-06-22'],
        ],
      },
    },
    {
      id: 'window-edges',
      name: 'Day 90, today and duplicates',
      why: 'User 11 first logs in on 2019-04-01, exactly 90 days before today, so counts; user 12 first logged in on 2019-03-31, just outside. Users 13 and 14 first log in today, user 14 twice. User 15 logged out before ever logging in.',
      rows: {
        traffic: [
          [11, 'login', '2019-04-01'],
          [12, 'login', '2019-03-31'],
          [12, 'login', '2019-04-01'],
          [13, 'login', '2019-06-30'],
          [14, 'login', '2019-06-30'],
          [14, 'login', '2019-06-30'],
          [15, 'logout', '2019-03-20'],
          [15, 'login', '2019-04-02'],
        ],
      },
    },
    {
      id: 'no-new-users',
      name: 'Only returning visitors',
      why: 'User 21 first logged in before the window and user 22 only browsed the homepage, so no day has a first login to report.',
      rows: {
        traffic: [
          [21, 'login', '2018-12-01'],
          [21, 'login', '2019-06-15'],
          [22, 'homepage', '2019-06-20'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['login_date', 'user_count'],
      rows: [['2019-05-04', 2], ['2019-06-21', 2]],
    },
    'window-edges': {
      columns: ['login_date', 'user_count'],
      rows: [['2019-04-01', 1], ['2019-04-02', 1], ['2019-06-30', 2]],
    },
    'no-new-users': {
      columns: ['login_date', 'user_count'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Reports each day and how many different users logged in for the first time on it.',
      why: 'The log has duplicate rows, so the same user can appear twice on one day and must count once.',
      how: 'On 2019-05-04 user 1 has two login rows and user 2 has one: count(distinct) gives 2, not 3.',
      alternatives: 'select distinct user_id, activity_date first and then count(*), which needs a derived table.',
      tradeoff: 'count(distinct) handles duplicates in one place but needs a sort or hash per group.',
      when: 'Counting people in a log that may record the same event several times.',
    },
    {
      line: 2,
      what: 'Reads the click log, calling the outer copy `t`.',
      why: 'Every candidate first-login row comes from this one table.',
      how: 'All thirteen sample rows enter before filtering.',
      alternatives: 'A users table, if the site had one, could store the first login date directly.',
      tradeoff: 'Deriving the first login from the log is always correct but repeats the work every query.',
      when: 'Event-log analysis where state must be rebuilt from raw events.',
    },
    {
      line: 3,
      what: 'Keeps only login events from the mixed click log.',
      why: 'Browsing the homepage or logging out is not a login and must not count as joining.',
      how: 'User 3’s 2019-02-10 homepage row is dropped here; their 2019-06-21 login stays.',
      alternatives: "activity in ('login') is the same test written as a list.",
      tradeoff: 'Filtering early shrinks the rows the subquery is run for.',
      when: 'Any question about one kind of event in a mixed log.',
    },
    {
      line: 4,
      what: 'Keeps logins on or after 2019-04-01, which is 90 days before 2019-06-30.',
      why: 'The report covers at most 90 days back from today, with the 90th day included.',
      how: "date '2019-06-30' - 90 is 2019-04-01, so user 11’s first login on that day is counted.",
      alternatives: "t.activity_date >= date '2019-06-30' - interval '90 days' produces the same boundary.",
      tradeoff: 'This test must stay outside the subquery, or an old first login would be forgotten.',
      when: 'Fixed-length look-back windows measured in whole days.',
    },
    {
      line: 5,
      what: 'Keeps a login only if it is on the user’s first-ever login date.',
      why: 'A user is new on the day of their very first login, judged over the whole history, not just the window.',
      how: 'User 4’s first login is 2019-01-15, so their 2019-06-21 row fails this test and is not counted.',
      alternatives: 'NOT EXISTS (an earlier login by the same user) selects the same rows.',
      tradeoff: 'A correlated subquery is easy to trace but runs per row; a window MIN scans once.',
      when: 'Finding the first occurrence of an event per entity without window functions.',
    },
    {
      line: 6,
      what: 'Makes one group per first-login date.',
      why: 'The answer has one row per day that has at least one new user.',
      how: 'The sample leaves rows on 2019-05-04 and 2019-06-21, so there are two groups.',
      alternatives: 'Grouping by the alias login_date is accepted by PostgreSQL too.',
      tradeoff: 'Grouping by the real column is portable and unambiguous.',
      when: 'Daily counts from an event log.',
    },
    {
      line: 7,
      what: 'Lists the days in date order and ends the statement.',
      why: 'Any order is accepted; chronological order is the natural way to read a daily series.',
      how: '2019-05-04 is listed before 2019-06-21.',
      alternatives: 'Ordering by user_count desc shows the busiest sign-up days first.',
      tradeoff: 'Date order is deterministic because each date appears once.',
      when: 'Presenting a daily time series to a reader.',
    },
  ],
  alternatives: [
    {
      name: 'Window MIN in a CTE',
      sql: `with firsts as (
  select user_id, activity_date,
         min(activity_date) over (partition by user_id) as first_login
  from traffic
  where activity = 'login'
)
select first_login as login_date, count(distinct user_id) as user_count
from firsts
where first_login >= date '2019-06-30' - 90
group by first_login
order by first_login;`,
      verdict: 'equivalent',
      explanation: 'Each login row is labelled with its user’s first login date; filtering and counting distinct users per first date gives the same answer.',
      readability: 'Clear once window functions are known, and the window filter is visibly applied after the first date is found.',
      performance: 'One scan and sort instead of a subquery per row.',
      prefer: 'This on large logs; the reference while learning, because the trace can draw it.',
    },
    {
      name: 'First activity of any kind',
      sql: `select t.activity_date as login_date, count(distinct t.user_id) as user_count
from traffic t
where t.activity = 'login'
  and t.activity_date >= date '2019-06-30' - 90
  and t.activity_date = (select min(f.activity_date) from traffic f where f.user_id = t.user_id)
group by t.activity_date
order by t.activity_date;`,
      verdict: 'differs',
      differsOn: ['sample', 'window-edges'],
      explanation: 'The subquery finds the first event of any kind. User 3 browsed on 2019-02-10 and user 15 logged out on 2019-03-20, so their real first logins no longer match and they disappear.',
      readability: 'Only one condition shorter, which makes the difference easy to overlook.',
      performance: 'The same.',
      prefer: 'The reference: “first login” must look only at logins.',
    },
  ],
  debugging: [
    {
      name: 'Counting rows instead of users',
      sql: `select t.activity_date as login_date, count(*) as user_count
from traffic t
where t.activity = 'login'
  and t.activity_date >= date '2019-06-30' - 90
  and t.activity_date = (select min(f.activity_date) from traffic f where f.user_id = t.user_id and f.activity = 'login')
group by t.activity_date
order by t.activity_date;`,
      errorPattern: null,
      differsOn: ['sample', 'window-edges'],
      what: 'No error, but 2019-05-04 shows 3 and 2019-06-30 shows 3 instead of 2.',
      where: '`count(*)` on line 1.',
      why: 'The log repeats some login rows, and count(*) counts each copy.',
      diagnose: 'Counts are higher than the number of different user ids on that day.',
      fix: 'Use `count(distinct t.user_id)`.',
      prevent: 'When a table may contain duplicates, count the thing you mean, not the rows.',
    },
    {
      name: 'Windowing before finding the first login',
      sql: `select t.activity_date as login_date, count(distinct t.user_id) as user_count
from traffic t
where t.activity = 'login'
  and t.activity_date >= date '2019-06-30' - 90
  and t.activity_date = (select min(f.activity_date) from traffic f where f.user_id = t.user_id and f.activity = 'login' and f.activity_date >= date '2019-06-30' - 90)
group by t.activity_date
order by t.activity_date;`,
      errorPattern: null,
      differsOn: ['sample', 'window-edges', 'no-new-users'],
      what: 'No error, but returning users count as new: user 4 on 2019-06-21, user 12 on 2019-04-01 and user 21 on 2019-06-15.',
      where: 'The extra date test inside the subquery.',
      why: 'The subquery then finds the first login inside the window, forgetting logins that happened before it.',
      diagnose: 'Users with older logins show up as new on their first day inside the window.',
      fix: 'Find the first login over the whole history; apply the 90-day test only to that date.',
      prevent: 'Decide which filters define the entity (whole history) and which define the report (the window).',
    },
    {
      name: 'MySQL DATEDIFF',
      sql: `select t.activity_date as login_date, count(distinct t.user_id) as user_count
from traffic t
where t.activity = 'login'
  and datediff('2019-06-30', t.activity_date) <= 90
  and t.activity_date = (select min(f.activity_date) from traffic f where f.user_id = t.user_id and f.activity = 'login')
group by t.activity_date;`,
      errorPattern: 'function datediff\\(unknown, date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: "`datediff('2019-06-30', t.activity_date)`.",
      why: 'DATEDIFF is MySQL; PostgreSQL subtracts one date from another and gets whole days.',
      diagnose: 'A “function datediff(unknown, date) does not exist” error.',
      fix: "Write `date '2019-06-30' - t.activity_date <= 90`, or compare with `date '2019-06-30' - 90`.",
      prevent: 'Translate MySQL date helpers into date arithmetic before running on PostgreSQL.',
    },
  ],
  experiments: [
    {
      name: 'A brand-new user joins on 2019-06-21',
      hypothesis: 'A first login by user 6 on 2019-06-21 raises that day from 2 to 3.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into traffic (user_id, activity, activity_date) values (6, 'login', '2019-06-21')"],
      why: 'User 6 has no earlier login, so 2019-06-21 is their first, inside the window.',
      conclusion: 'Only users whose whole history starts on that day add to its count.',
      changesResult: true,
    },
    {
      name: 'Write the window with an interval',
      hypothesis: "Using interval '90 days' instead of subtracting the integer 90 keeps day 90 in the window.",
      caseId: 'window-edges',
      before: REFERENCE,
      after: `select t.activity_date as login_date, count(distinct t.user_id) as user_count
from traffic t
where t.activity = 'login'
  and t.activity_date >= date '2019-06-30' - interval '90 days'
  and t.activity_date = (select min(f.activity_date) from traffic f where f.user_id = t.user_id and f.activity = 'login')
group by t.activity_date
order by t.activity_date;`,
      why: "date '2019-06-30' - interval '90 days' is midnight on 2019-04-01, and a date on 2019-04-01 is equal to it.",
      conclusion: 'Both spellings give the same inclusive edge; the integer form keeps the type a plain date.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A job-search website keeps a raw click log. The growth team wants a daily count of brand-new users over the last 90 days, with today taken to be 2019-06-30.',
    statement: 'For each date from 2019-04-01 to 2019-06-30, return login_date and user_count: the number of different users whose very first login ever happened on that date. Dates with no new users are not listed. Any order is accepted.',
    objective: 'Find each user’s first login over the whole history, apply the 90-day window to that date, and count distinct users per day despite duplicate log rows.',
    assumptions: [
      'Today is fixed at 2019-06-30 and no event is logged after it.',
      '“At most 90 days from today” includes 2019-04-01, exactly 90 days back.',
      'Only rows with activity = \'login\' count as logins; other activities never make a user new.',
    ],
    intuition: 'A user is new on one day only: the date of their earliest login row. Find that date for each user, keep the ones inside the window, and count users per date.',
    construction: [
      'Keep login rows only.',
      'Keep a row only if its date equals the user’s earliest login date (correlated MIN over the whole log).',
      'Keep dates on or after 2019-06-30 minus 90 days.',
      'Group by date and count distinct users.',
    ],
    processing: 'FROM traffic → WHERE login, inside the window and equal to the user’s first login → GROUP BY date → COUNT(DISTINCT user) → SELECT → ORDER BY.',
    complexity: 'The correlated MIN runs once per surviving login row: about O(n²) without an index on user_id, close to O(n log n) with one.',
    mistakes: [
      'Counting rows instead of distinct users, so duplicate log lines inflate the count.',
      'Applying the window before finding the first login, which turns returning users into new ones.',
      'Taking the first activity of any kind instead of the first login.',
      'Using MySQL’s DATEDIFF.',
    ],
    hints: [
      'Which single date makes a user “new”?',
      'Should the 90-day filter apply before or after you find that date?',
      'What does count(*) do with two identical rows?',
    ],
    edgeCases: [
      'A first login exactly 90 days ago: counted.',
      'A first login 91 days ago, followed by a login inside the window: never counted.',
      'Duplicate login rows on the same day: one user.',
      'A user who only browsed: never counted.',
      'No new users at all: an empty result.',
    ],
    postgresNotes: [
      "MySQL’s DATEDIFF('2019-06-30', d) becomes date '2019-06-30' - d in PostgreSQL, which returns whole days.",
      'In PostgreSQL date - integer returns a date, while date - interval returns a timestamp.',
      'MySQL ENUM columns become text here (a CHECK constraint or a PostgreSQL enum type could restrict the values).',
    ],
    practice: 'Change the report to count new users per week (Monday to Sunday) over the same 90-day window.',
  },
};
