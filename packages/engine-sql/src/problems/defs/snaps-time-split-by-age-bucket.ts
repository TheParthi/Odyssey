import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select g.age_bucket,
       round(100 * sum(case when a.activity_type = 'send' then a.time_spent else 0 end) / sum(a.time_spent), 2) as send_perc,
       round(100 * sum(case when a.activity_type = 'open' then a.time_spent else 0 end) / sum(a.time_spent), 2) as open_perc
from activities a
join age g on g.user_id = a.user_id
group by g.age_bucket
order by g.age_bucket;`;

export const snapsTimeSplitByAgeBucket: SqlProblemDef = {
  id: 'snaps-time-split-by-age-bucket',
  title: 'Share of snap time spent sending and opening, per age bucket',
  catalogueIds: ['lc3056'],
  interpreted: false,
  area: 10,
  concepts: ['conditional SUM with CASE', 'a percentage of a group total', 'ROUND on numeric', 'INNER JOIN drops users with no activity'],
  tables: [
    {
      name: 'age',
      meaning: 'The age bracket of each user of a photo-messaging app.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'User number.' },
        { name: 'age_bucket', type: 'text', meaning: "Age bracket: '21-25', '26-30' or '31-35'." },
      ],
    },
    {
      name: 'activities',
      meaning: 'Each session in which a user sent or opened snaps, with how long it lasted.',
      columns: [
        { name: 'activity_id', type: 'integer', primaryKey: true, meaning: 'Activity number.' },
        { name: 'user_id', type: 'integer', references: 'age.user_id', meaning: 'The user who did it.' },
        { name: 'activity_type', type: 'text', meaning: "'send' or 'open'." },
        { name: 'time_spent', type: 'numeric(6,2)', meaning: 'Minutes the activity lasted; always more than 0.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: '21-25 spends 4.50 of 9.75 minutes sending (46.15 %); 26-30 spends 10.00 of 12.00 (83.33 / 16.67, a rounding check); 31-35 spends 1.50 of 7.50 (20.00 / 80.00).',
      rows: {
        age: [
          [1, '21-25'],
          [2, '21-25'],
          [3, '26-30'],
          [4, '31-35'],
        ],
        activities: [
          [1, 1, 'send', 4.5],
          [2, 1, 'open', 2.0],
          [3, 2, 'open', 3.25],
          [4, 3, 'send', 10.0],
          [5, 3, 'open', 1.2],
          [6, 3, 'open', 0.8],
          [7, 4, 'send', 1.5],
          [8, 4, 'open', 6.0],
        ],
      },
    },
    {
      id: 'one-sided-buckets',
      name: 'Buckets that only send or only open',
      why: '26-30 only sends (100.00 / 0.00) and 31-35 only opens (0.00 / 100.00); the 21-25 user did nothing, so that bucket is not listed at all.',
      rows: {
        age: [
          [11, '26-30'],
          [12, '31-35'],
          [13, '21-25'],
        ],
        activities: [
          [21, 11, 'send', 2.25],
          [22, 11, 'send', 3.75],
          [23, 12, 'open', 5.0],
        ],
      },
    },
    {
      id: 'no-activity',
      name: 'Users but no activity',
      why: 'Users are registered but none has sent or opened a snap, so there is no time to split and the correct answer is empty.',
      rows: {
        age: [
          [31, '21-25'],
          [32, '31-35'],
        ],
        activities: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['age_bucket', 'send_perc', 'open_perc'],
      rows: [['21-25', '46.15', '53.85'], ['26-30', '83.33', '16.67'], ['31-35', '20.00', '80.00']],
    },
    'one-sided-buckets': {
      columns: ['age_bucket', 'send_perc', 'open_perc'],
      rows: [['26-30', '100.00', '0.00'], ['31-35', '0.00', '100.00']],
    },
    'no-activity': {
      columns: ['age_bucket', 'send_perc', 'open_perc'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the age bucket each row of the answer describes.',
      why: 'The answer has one row per age bucket that has activity.',
      how: 'The sample returns 21-25, 26-30 and 31-35.',
      alternatives: 'a.user_id would give a per-user split instead of a per-bucket one.',
      tradeoff: 'Grouping by the bucket merges all its users into one total.',
      when: 'Reports per category of a joined lookup table.',
    },
    {
      line: 2,
      what: 'Works out sending time as a percentage of the bucket’s total, to 2 decimals.',
      why: 'The question asks what share of the time went on sending.',
      how: '21-25: 100 × 4.50 / 9.75 = 46.153… which rounds to 46.15.',
      alternatives: "sum(a.time_spent) filter (where a.activity_type = 'send') is the PostgreSQL FILTER form.",
      tradeoff: 'CASE … ELSE 0 works in every database; FILTER is shorter but returns NULL for no rows.',
      when: 'A share of a total within each group.',
    },
    {
      line: 3,
      what: 'Works out opening time as a percentage of the same total.',
      why: 'The second share the question asks for.',
      how: '21-25: 100 × 5.25 / 9.75 = 53.846… which rounds to 53.85.',
      alternatives: '100 - send_perc would be shorter but can disagree by 0.01 after rounding.',
      tradeoff: 'Computing each share on its own rounds each correctly.',
      when: 'Several shares of the same total.',
    },
    {
      line: 4,
      what: 'Reads every activity, calling the table a.',
      why: 'Activities hold the time that is being split.',
      how: 'Eight sample activities, three of them by user 3.',
      alternatives: 'Starting from age with a LEFT JOIN would also list buckets with no activity.',
      tradeoff: 'Starting from activities lists only buckets that have time to split.',
      when: 'When the measured rows define what appears.',
    },
    {
      line: 5,
      what: 'Attaches each activity’s user age bucket.',
      why: 'Activities only carry a user_id; the bucket lives in the age table.',
      how: 'Activity 4 belongs to user 3, who is in 26-30.',
      alternatives: 'join age using (user_id) is the shorter MySQL-style form, and valid here too.',
      tradeoff: 'An explicit ON states which columns match.',
      when: 'Looking up a category for each fact row.',
    },
    {
      line: 6,
      what: 'Makes one group per age bucket.',
      why: 'The shares are reported per bucket, across all its users.',
      how: 'Users 1 and 2 both fall into the single 21-25 group.',
      alternatives: 'group by 1 uses the column position, which is shorter but fragile.',
      tradeoff: 'Naming the column keeps the query clear when the SELECT changes.',
      when: 'Every per-category aggregate.',
    },
    {
      line: 7,
      what: 'Lists buckets from youngest to oldest and ends the statement.',
      why: 'Any order is accepted; bucket order is easiest to read.',
      how: '21-25, 26-30, 31-35 sort as text in the same order as by age.',
      alternatives: 'Ordering by send_perc desc would show the most active senders first.',
      tradeoff: 'Text order works only because the buckets have the same width.',
      when: 'Presenting a short list of categories.',
    },
  ],
  alternatives: [
    {
      name: 'FILTER clauses',
      sql: `select g.age_bucket,
       round(100 * coalesce(sum(a.time_spent) filter (where a.activity_type = 'send'), 0) / sum(a.time_spent), 2) as send_perc,
       round(100 * coalesce(sum(a.time_spent) filter (where a.activity_type = 'open'), 0) / sum(a.time_spent), 2) as open_perc
from activities a
join age g on g.user_id = a.user_id
group by g.age_bucket
order by g.age_bucket;`,
      verdict: 'equivalent',
      explanation: 'FILTER restricts each SUM to one activity type; COALESCE turns the NULL of an empty filter into 0.',
      readability: 'Reads like the question: sum of time where the type is send.',
      performance: 'The same single pass.',
      prefer: 'Either; CASE ports to MySQL, FILTER does not.',
    },
    {
      name: 'Every bucket, even without activity',
      sql: `select g.age_bucket,
       round(100 * sum(case when a.activity_type = 'send' then a.time_spent else 0 end) / sum(a.time_spent), 2) as send_perc,
       round(100 * sum(case when a.activity_type = 'open' then a.time_spent else 0 end) / sum(a.time_spent), 2) as open_perc
from age g
left join activities a on a.user_id = g.user_id
group by g.age_bucket
order by g.age_bucket;`,
      verdict: 'differs',
      differsOn: ['one-sided-buckets', 'no-activity'],
      explanation: 'A bucket whose users did nothing appears with NULL percentages, because its total time is NULL.',
      readability: 'Looks like a safer join.',
      performance: 'The same.',
      prefer: 'The reference: a bucket with no time has no split to report.',
    },
  ],
  debugging: [
    {
      name: 'Counting activities instead of summing time',
      sql: `select g.age_bucket,
       round(100.0 * count(case when a.activity_type = 'send' then 1 end) / count(*), 2) as send_perc,
       round(100.0 * count(case when a.activity_type = 'open' then 1 end) / count(*), 2) as open_perc
from activities a
join age g on g.user_id = a.user_id
group by g.age_bucket
order by g.age_bucket;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but 21-25 shows 33.33 % sending instead of 46.15 %.',
      where: 'count(...) / count(*) measures how many activities, not how long they took.',
      why: 'The question splits time spent; one long send outweighs two short opens.',
      diagnose: 'Percentages that are always simple fractions like 1/3 or 1/2.',
      fix: 'Sum time_spent in both the numerator and the denominator.',
      prevent: 'Check which column the question measures before choosing COUNT or SUM.',
    },
    {
      name: 'MySQL IF() inside SUM',
      sql: `select g.age_bucket,
       round(100 * sum(if(a.activity_type = 'send', a.time_spent, 0)) / sum(a.time_spent), 2) as send_perc
from activities a
join age g on g.user_id = a.user_id
group by g.age_bucket;`,
      errorPattern: 'function if\\(.*\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'if(a.activity_type = ..., a.time_spent, 0)',
      why: 'IF() exists only in MySQL; PostgreSQL uses CASE WHEN.',
      diagnose: 'A “function if(...) does not exist” error.',
      fix: "sum(case when a.activity_type = 'send' then a.time_spent else 0 end).",
      prevent: 'Use CASE for conditional sums; it works in both databases.',
    },
  ],
  experiments: [
    {
      name: 'The 31-35 user opens one more snap',
      hypothesis: 'Another 2.50 minutes of opening lowers 31-35’s sending share from 20.00 to 15.00.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into activities (activity_id, user_id, activity_type, time_spent) values (9, 4, 'open', 2.50)"],
      why: 'Sending stays 1.50 but the total becomes 10.00, so the share is 15.00 % and opening 85.00 %.',
      conclusion: 'A share changes when either its part or the total changes.',
      changesResult: true,
    },
    {
      name: 'Double every duration',
      hypothesis: 'If every activity took twice as long, the percentages would not move.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update activities set time_spent = time_spent * 2'],
      why: 'Numerator and denominator both double, so their ratio is unchanged.',
      conclusion: 'Percentages measure proportions, not amounts.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A photo-messaging app wants to know whether older or younger users spend more of their time sending snaps or opening them.',
    statement: 'For each age_bucket with activity, return send_perc and open_perc: the percentage of the bucket’s total time_spent that went on sending and on opening snaps, each rounded to 2 decimals. Any order is accepted.',
    objective: 'Split a group total into shares with conditional sums, and round a numeric percentage.',
    assumptions: [
      'Percentages are 100 × part / (send time + open time) for the bucket, as the doocs page defines.',
      'A bucket whose users have no activity is not listed.',
      'time_spent is always more than 0, so a listed bucket never has a zero total.',
    ],
    intuition: 'Add up each bucket’s sending minutes and opening minutes, and divide each by the bucket’s total minutes.',
    construction: [
      'Join activities to age for the bucket.',
      'Group by age_bucket.',
      'Sum time with CASE for each activity type.',
      'Divide by the total, multiply by 100 and round to 2 decimals.',
    ],
    processing: 'FROM activities → JOIN age → GROUP BY age_bucket → SUM(CASE …) and SUM(time_spent) per group → ROUND → SELECT → ORDER BY.',
    complexity: 'One join and one grouping pass: about O(a + u).',
    mistakes: [
      'Counting activities instead of summing their time.',
      'Using MySQL’s IF() inside SUM.',
      'A LEFT JOIN from age that shows idle buckets with NULLs.',
    ],
    hints: [
      'What is the total time of the 21-25 bucket?',
      'How do you sum only the send rows inside one GROUP BY?',
      'Does 100 × 10 / 12 need rounding?',
    ],
    edgeCases: [
      'A bucket that only sends: 100.00 and 0.00.',
      'A bucket whose users did nothing: not listed.',
      'Shares that round, such as 83.33 and 16.67.',
      'No activity at all: empty.',
    ],
    postgresNotes: [
      'PostgreSQL ROUND(x, n) needs a numeric argument; time_spent is numeric here, so it works directly — a double precision value would need ::numeric first.',
      'PostgreSQL integer / integer truncates (5/2 = 2) while MySQL returns a decimal; with numeric time_spent the division keeps its fraction.',
      'The source’s ENUM columns are text here; a CHECK constraint or a PostgreSQL enum type could restrict the values.',
      'MySQL IF() becomes CASE WHEN.',
    ],
    practice: 'Also return the average minutes per activity in each bucket.',
  },
};
