import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select user_id, max(time_stamp) as last_stamp
from logins
where time_stamp >= timestamp '2020-01-01' and time_stamp < timestamp '2021-01-01'
group by user_id
order by user_id;`;

export const latestLogin2020: SqlProblemDef = {
  id: 'latest-login-2020',
  title: 'Each user’s last login of 2020',
  catalogueIds: ['lc1890'],
  interpreted: false,
  area: 10,
  concepts: ['MAX on timestamps', 'a year as a half-open range', 'filter before grouping', 'users with nothing left drop out'],
  tables: [
    {
      name: 'logins',
      meaning: 'One row per login to a web app: who logged in and exactly when.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'Who logged in.' },
        { name: 'time_stamp', type: 'timestamp', primaryKey: true, meaning: 'Date and time of the login; a user never has two logins at the same moment.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 11 logged in three times in 2020 plus once each in 2019 and 2021; user 14 twice in 2020, the last on the afternoon of 31 December; user 17 only in 2019, so 17 is left out.',
      rows: {
        logins: [
          [11, '2020-04-14 09:12:40'],
          [11, '2021-02-03 18:25:00'],
          [11, '2019-11-30 22:05:11'],
          [11, '2020-09-08 07:45:30'],
          [14, '2020-01-20 13:00:02'],
          [14, '2020-12-31 16:40:09'],
          [17, '2019-07-19 10:10:10'],
          [11, '2020-10-21 20:01:59'],
        ],
      },
    },
    {
      id: 'year-edges',
      name: 'Midnight on New Year',
      why: 'Logins at exactly 2020-01-01 00:00:00 count, logins at 2021-01-01 00:00:00 do not, and one second before midnight on 31 December still counts.',
      rows: {
        logins: [
          [1, '2020-01-01 00:00:00'],
          [1, '2019-12-31 23:59:59'],
          [2, '2020-12-31 23:59:59'],
          [2, '2021-01-01 00:00:00'],
          [3, '2021-01-01 00:00:00'],
        ],
      },
    },
    {
      id: 'no-2020',
      name: 'Nobody in 2020',
      why: 'Every login falls in 2019 or 2021, so no user qualifies and the answer is empty.',
      rows: {
        logins: [
          [4, '2019-05-05 10:00:00'],
          [5, '2021-02-02 09:30:00'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'last_stamp'],
      rows: [[11, '2020-10-21 20:01:59'], [14, '2020-12-31 16:40:09']],
    },
    'year-edges': {
      columns: ['user_id', 'last_stamp'],
      rows: [[1, '2020-01-01 00:00:00'], [2, '2020-12-31 23:59:59']],
    },
    'no-2020': {
      columns: ['user_id', 'last_stamp'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each user and the latest of their remaining login times, named last_stamp.',
      why: 'The question asks for the last login, and the latest timestamp is the largest one.',
      how: 'MAX compares timestamps by time, so the latest moment wins within each user’s group.',
      alternatives: 'Ordering and taking the first row per user (DISTINCT ON) gives the same values.',
      tradeoff: 'MAX is the simplest when only the time is needed, not the whole row.',
      when: 'Latest or earliest event per person, device or account.',
    },
    {
      line: 2,
      what: 'Reads the whole login log, one row per login.',
      why: 'Everything needed is in this one table.',
      how: 'Eight rows in the sample, for three users.',
      alternatives: 'No other table is involved, so there is nothing to join.',
      tradeoff: 'One table keeps the query to a filter and a grouping.',
      when: 'Per-user summaries over an event log.',
    },
    {
      line: 3,
      what: 'Keeps only logins from the first moment of 2020 up to, but not including, the first moment of 2021.',
      why: 'Only 2020 logins may count; a later 2021 login must not become the “last” one.',
      how: 'A half-open range: `>=` the start and `<` the next start catches every second of 31 December.',
      alternatives: '`extract(year from time_stamp) = 2020` gives the same rows but cannot use an index on time_stamp.',
      tradeoff: 'The range is index-friendly; EXTRACT reads more naturally.',
      when: 'Any filter on a calendar period over a timestamp column.',
    },
    {
      line: 4,
      what: 'Makes one group per user out of the 2020 logins that are left.',
      why: 'The answer has one row per user.',
      how: 'A user with no 2020 login has no rows left after WHERE, so no group is formed for them.',
      alternatives: 'Filtering with HAVING after grouping would let 2021 logins into MAX first.',
      tradeoff: 'Filtering before grouping is both correct here and cheaper.',
      when: 'Whenever rows must be excluded before they are summarised.',
    },
    {
      line: 5,
      what: 'Lists users by id and ends the statement.',
      why: 'Any order is accepted; sorting makes the output easy to check.',
      how: 'Sorts the groups by user_id.',
      alternatives: 'Ordering by last_stamp would show the most recent users first.',
      tradeoff: 'Sorting by id is stable and easy to compare by eye.',
      when: 'Presenting a per-user list.',
    },
  ],
  alternatives: [
    {
      name: 'EXTRACT the year',
      sql: `select user_id, max(time_stamp) as last_stamp
from logins
where extract(year from time_stamp) = 2020
group by user_id
order by user_id;`,
      verdict: 'equivalent',
      explanation: 'EXTRACT(YEAR …) is PostgreSQL’s form of MySQL’s YEAR(); it keeps exactly the 2020 logins.',
      readability: 'Reads closest to the question.',
      performance: 'Computes the year on every row; an index on time_stamp cannot be used.',
      prefer: 'The range on large tables; either on small ones.',
    },
    {
      name: 'BETWEEN with a date as the end',
      sql: `select user_id, max(time_stamp) as last_stamp
from logins
where time_stamp between '2020-01-01' and '2020-12-31'
group by user_id
order by user_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'year-edges'],
      explanation: "'2020-12-31' as a timestamp means midnight at the start of 31 December, so every login later that day is lost.",
      readability: 'Looks right, which is the danger.',
      performance: 'Same as the reference.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Filtering in HAVING',
      sql: `select user_id, max(time_stamp) as last_stamp
from logins
group by user_id
having max(time_stamp) < timestamp '2021-01-01'
order by user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'year-edges', 'no-2020'],
      what: 'No error; users whose overall last login is in 2021 vanish, and users seen only in 2019 appear.',
      where: 'The year condition sits in HAVING, after MAX has already looked at every year.',
      why: 'HAVING judges the finished group; by then the 2021 login has become the maximum.',
      diagnose: 'Check a user with logins in both 2020 and 2021: do they appear?',
      fix: 'Move the year condition into WHERE so only 2020 rows reach MAX.',
      prevent: 'Decide whether a condition is about rows or about groups before writing it.',
    },
    {
      name: 'MySQL’s YEAR() function',
      sql: `select user_id, max(time_stamp) as last_stamp
from logins
where year(time_stamp) = 2020
group by user_id;`,
      errorPattern: 'function year\\(timestamp without time zone\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`year(time_stamp)`.',
      why: 'YEAR() is MySQL; PostgreSQL uses EXTRACT(YEAR FROM …) or date_part.',
      diagnose: 'An error saying a function “does not exist” with a date type usually means a MySQL date function.',
      fix: 'Write `extract(year from time_stamp) = 2020`, or use the range from the reference.',
      prevent: 'Keep a short list of MySQL-to-PostgreSQL date functions to hand.',
    },
  ],
  experiments: [
    {
      name: 'Drop the year filter',
      hypothesis: 'Without the filter, user 11’s answer moves to 2021 and user 17 appears.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select user_id, max(time_stamp) as last_stamp
from logins
group by user_id
order by user_id;`,
      why: 'MAX now looks at every year: user 11’s last login is in February 2021, and user 17’s 2019 login forms a group.',
      conclusion: 'The filter decides which rows MAX sees; it must come before grouping.',
      changesResult: true,
    },
    {
      name: 'A New Year’s Eve login',
      hypothesis: 'A login one second before 2021 becomes user 11’s last login.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into logins (user_id, time_stamp) values (11, '2020-12-31 23:59:59')"],
      why: 'It is inside the half-open range and later than 21 October, so MAX picks it for user 11.',
      conclusion: 'The `<` next-year end keeps every second of the last day.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A web app keeps a log of every login. For a year-end report it needs the last time each user logged in during 2020.',
    statement: 'For each user with at least one login in 2020, return user_id and last_stamp, the latest 2020 login time. Users with no 2020 login are not listed. Any order is accepted.',
    objective: 'Filter a timestamp column to one calendar year without losing its last day, then take MAX per user.',
    assumptions: ['A user never has two logins with the same timestamp.', 'Times are in one time zone; time zones are out of scope here.'],
    intuition: 'Throw away every login that is not in 2020, then for each user keep the largest time that is left.',
    construction: ['Filter time_stamp to [2020-01-01, 2021-01-01).', 'Group by user_id.', 'Take MAX(time_stamp) as last_stamp.'],
    processing: 'FROM logins → WHERE keeps 2020 rows → GROUP BY user_id → SELECT max per group → ORDER BY user_id.',
    complexity: 'One pass over the logins to filter and group: about O(n); with an index on time_stamp the filter reads only 2020.',
    mistakes: ['BETWEEN ... \'2020-12-31\', which stops at midnight on 31 December.', 'Filtering in HAVING, after MAX has seen 2021.', 'Using MySQL’s YEAR() in PostgreSQL.'],
    hints: ['Which logins should MAX be allowed to see?', 'What exact moment does \'2020-12-31\' mean for a timestamp?', 'Where does a row filter belong: WHERE or HAVING?'],
    edgeCases: ['A login at exactly 2020-01-01 00:00:00 counts.', 'A login at 2021-01-01 00:00:00 does not.', 'A user with logins only outside 2020 is left out.'],
    postgresNotes: [
      'MySQL’s YEAR(x) is EXTRACT(YEAR FROM x) in PostgreSQL.',
      'MySQL’s DATETIME is TIMESTAMP (without time zone) in PostgreSQL.',
      'Odyssey shows timestamps exactly as PostgreSQL stores them, for example 2020-12-31 16:40:09.',
    ],
    practice: 'Return each user’s first login of 2020 and the number of 2020 logins they made.',
  },
};
