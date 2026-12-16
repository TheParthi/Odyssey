import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select user_id,
       round(avg(case when activity_type = 'free_trial' then activity_duration end), 2) as trial_avg_duration,
       round(avg(case when activity_type = 'paid' then activity_duration end), 2) as paid_avg_duration
from user_activity
group by user_id
having count(case when activity_type = 'free_trial' then 1 end) > 0
   and count(case when activity_type = 'paid' then 1 end) > 0
order by user_id;`;

export const trialToPaidUsage: SqlProblemDef = {
  id: 'trial-to-paid-usage',
  title: 'Average daily use before and after converting to paid',
  catalogueIds: ['lc3497'],
  interpreted: false,
  area: 10,
  concepts: ['conditional averages with CASE and no ELSE', 'AVG ignores NULL', 'HAVING keeps groups that contain both kinds of row', 'ROUND on numeric'],
  tables: [
    {
      name: 'user_activity',
      meaning: 'Daily usage of a language-learning app: one row per user, day and kind of plan the user was on that day.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'Learner number.' },
        { name: 'activity_date', type: 'date', primaryKey: true, meaning: 'Day the activity was recorded.' },
        { name: 'activity_type', type: 'text', primaryKey: true, meaning: "Plan state that day: 'free_trial', 'paid' or 'cancelled'." },
        { name: 'activity_duration', type: 'integer', meaning: 'Minutes the learner spent in the app that day.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Users 101 and 103 went from trial to paid; 102 cancelled after the trial and 104 paid without a trial, so both are left out. User 103’s cancelled day must not enter the paid average.',
      rows: {
        user_activity: [
          [101, '2024-05-01', 'free_trial', 45],
          [101, '2024-05-02', 'free_trial', 30],
          [101, '2024-05-03', 'free_trial', 50],
          [101, '2024-05-04', 'paid', 60],
          [101, '2024-05-05', 'paid', 75],
          [102, '2024-05-02', 'free_trial', 20],
          [102, '2024-05-03', 'free_trial', 25],
          [102, '2024-05-04', 'cancelled', 0],
          [103, '2024-05-01', 'free_trial', 90],
          [103, '2024-05-02', 'paid', 40],
          [103, '2024-05-03', 'paid', 44],
          [103, '2024-05-04', 'paid', 47],
          [103, '2024-05-05', 'cancelled', 5],
          [104, '2024-05-01', 'paid', 35],
          [104, '2024-05-02', 'paid', 38],
        ],
      },
    },
    {
      id: 'rounding-edges',
      name: 'Thirds, halves and single days',
      why: 'User 201’s trial averages 23/3 = 7.666… and must round to 7.67, its paid days to 12.50; user 202 has one trial day and one paid day on the same date; user 203 never paid.',
      rows: {
        user_activity: [
          [201, '2024-06-01', 'free_trial', 7],
          [201, '2024-06-02', 'free_trial', 8],
          [201, '2024-06-03', 'free_trial', 8],
          [201, '2024-06-04', 'paid', 12],
          [201, '2024-06-05', 'paid', 13],
          [202, '2024-06-10', 'free_trial', 30],
          [202, '2024-06-10', 'paid', 41],
          [203, '2024-06-01', 'free_trial', 15],
          [203, '2024-06-02', 'cancelled', 2],
        ],
      },
    },
    {
      id: 'no-conversions',
      name: 'Nobody converted',
      why: 'One learner only tried, one only paid and one tried and cancelled, so no user has both a trial and a paid day and the answer is empty.',
      rows: {
        user_activity: [
          [301, '2024-07-01', 'free_trial', 22],
          [302, '2024-07-01', 'paid', 50],
          [303, '2024-07-02', 'free_trial', 18],
          [303, '2024-07-03', 'cancelled', 0],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'trial_avg_duration', 'paid_avg_duration'],
      rows: [[101, '41.67', '67.50'], [103, '90.00', '43.67']],
    },
    'rounding-edges': {
      columns: ['user_id', 'trial_avg_duration', 'paid_avg_duration'],
      rows: [[201, '7.67', '12.50'], [202, '30.00', '41.00']],
    },
    'no-conversions': {
      columns: ['user_id', 'trial_avg_duration', 'paid_avg_duration'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the learner number as the first column.',
      why: 'The report has one row per converted learner, identified by user_id.',
      how: 'The sample answer starts with 101 and 103.',
      alternatives: 'Joining a users table would add names, but none exists here.',
      tradeoff: 'The key alone keeps the report minimal and unambiguous.',
      when: 'Any per-user summary keyed by the user number.',
    },
    {
      line: 2,
      what: 'Averages the minutes of the trial days only, rounded to two decimals.',
      why: 'The CASE leaves NULL for non-trial rows, and AVG skips NULLs, so only trial days are averaged.',
      how: 'User 101: (45 + 30 + 50) / 3 = 41.666…, shown as 41.67.',
      alternatives: "avg(activity_duration) filter (where activity_type = 'free_trial') says the same thing more directly.",
      tradeoff: 'CASE works in every database; FILTER is clearer but PostgreSQL-flavoured.',
      when: 'Several averages over different subsets of one group.',
    },
    {
      line: 3,
      what: 'Averages the minutes of the paid days only, rounded to two decimals.',
      why: 'The paid period is the paid days alone; cancelled days must not be mixed in.',
      how: 'User 103: (40 + 44 + 47) / 3 = 43.666…, shown as 43.67; the cancelled day with 5 minutes is ignored.',
      alternatives: "Using else 0 in the CASE would count other days as zero minutes and drag the average down.",
      tradeoff: 'No ELSE means NULL, which is exactly what AVG should skip.',
      when: 'Conditional averages where other rows must not count at all.',
    },
    {
      line: 4,
      what: 'Reads every daily activity row.',
      why: 'Trial days, paid days and cancelled days all live in this single table.',
      how: 'The sample has fifteen rows for four learners.',
      alternatives: 'A WHERE keeping only trial and paid rows would make no difference to the answer.',
      tradeoff: 'Leaving cancelled rows in costs a little but keeps the query simple.',
      when: 'Summaries over an event log.',
    },
    {
      line: 5,
      what: 'Makes one group per learner.',
      why: 'Both averages and the conversion test are per learner.',
      how: 'User 103’s five rows form one group.',
      alternatives: 'Grouping by user and type would give one row per plan state, which needs pivoting afterwards.',
      tradeoff: 'One group per user lets both averages sit on one row.',
      when: 'Pivoting a few categories into columns.',
    },
    {
      line: 6,
      what: 'Keeps only learners who have at least one trial day.',
      why: 'A conversion needs a trial to convert from.',
      how: 'User 104 has no trial row, so this count is 0 and the group is dropped.',
      alternatives: "bool_or(activity_type = 'free_trial') is a boolean way to ask the same question.",
      tradeoff: 'Counting a CASE works in every database; bool_or is shorter in PostgreSQL.',
      when: 'Requiring that a group contains a certain kind of row.',
    },
    {
      line: 7,
      what: 'And at least one paid day.',
      why: 'A conversion also needs a paid period; trial-only learners did not convert.',
      how: 'User 102 has trial and cancelled rows but no paid row, so the group is dropped.',
      alternatives: 'Checking that the paid average is not NULL gives the same result.',
      tradeoff: 'An explicit count states the rule; the NULL check relies on how AVG behaves.',
      when: 'Groups that must contain two kinds of row.',
    },
    {
      line: 8,
      what: 'Lists converted learners by number and ends the statement.',
      why: 'The question fixes user_id order, so the order is part of the answer.',
      how: 'User 101 comes before user 103.',
      alternatives: 'Ordering by the paid average would show the heaviest users first.',
      tradeoff: 'The key is unique, so the order is fully determined.',
      when: 'Any per-user report with a fixed order.',
    },
  ],
  alternatives: [
    {
      name: 'FILTER clauses',
      sql: `select user_id,
       round(avg(activity_duration) filter (where activity_type = 'free_trial'), 2) as trial_avg_duration,
       round(avg(activity_duration) filter (where activity_type = 'paid'), 2) as paid_avg_duration
from user_activity
group by user_id
having bool_or(activity_type = 'free_trial') and bool_or(activity_type = 'paid')
order by user_id;`,
      verdict: 'equivalent',
      explanation: 'FILTER restricts each aggregate to its own rows, and bool_or asks whether any row in the group is of that type.',
      readability: 'Reads closer to the question in plain words.',
      performance: 'The same single grouping pass.',
      prefer: 'This in PostgreSQL code; the CASE form when the query must also run on MySQL.',
    },
    {
      name: 'Everything after the trial counted as paid',
      sql: `select user_id,
       round(avg(case when activity_type = 'free_trial' then activity_duration end), 2) as trial_avg_duration,
       round(avg(case when activity_type <> 'free_trial' then activity_duration end), 2) as paid_avg_duration
from user_activity
group by user_id
having count(case when activity_type = 'free_trial' then 1 end) > 0
   and count(case when activity_type = 'paid' then 1 end) > 0
order by user_id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'User 103’s cancelled day (5 minutes) is averaged into the paid period: 136 / 4 = 34.00 instead of 43.67.',
      readability: 'Looks reasonable because most non-trial rows are paid.',
      performance: 'The same.',
      prefer: 'The reference: only paid days make up the paid period.',
    },
  ],
  debugging: [
    {
      name: 'Rounding a double precision value',
      sql: `select user_id,
       round(avg(case when activity_type = 'free_trial' then activity_duration end)::float, 2) as trial_avg_duration,
       round(avg(case when activity_type = 'paid' then activity_duration end)::float, 2) as paid_avg_duration
from user_activity
group by user_id
having count(case when activity_type = 'free_trial' then 1 end) > 0
   and count(case when activity_type = 'paid' then 1 end) > 0
order by user_id;`,
      errorPattern: 'function round\\(double precision, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'round(avg(...)::float, 2).',
      why: 'PostgreSQL only has a two-argument ROUND for numeric; there is no ROUND(double precision, integer).',
      diagnose: 'A "function round(double precision, integer) does not exist" error.',
      fix: 'Leave the average as numeric (AVG of integers already is), or cast to numeric before rounding.',
      prevent: 'Keep averages and money in numeric when they will be rounded to decimals.',
    },
    {
      name: 'Integer division of sum by count',
      sql: `select user_id,
       round(sum(case when activity_type = 'free_trial' then activity_duration end) / count(case when activity_type = 'free_trial' then 1 end), 2) as trial_avg_duration,
       round(sum(case when activity_type = 'paid' then activity_duration end) / count(case when activity_type = 'paid' then 1 end), 2) as paid_avg_duration
from user_activity
group by user_id
having count(case when activity_type = 'free_trial' then 1 end) > 0
   and count(case when activity_type = 'paid' then 1 end) > 0
order by user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'rounding-edges'],
      what: 'No error, but averages lose their fraction: 125 / 3 shows as 41.00 instead of 41.67.',
      where: 'The sum(...) / count(...) on the average lines.',
      why: 'Both sides are integers (bigint), so PostgreSQL divides as integers and drops the remainder before ROUND sees it.',
      diagnose: 'Every average ends in .00 even when the minutes do not divide evenly.',
      fix: 'Use AVG, which returns numeric for integers, or cast the sum to numeric.',
      prevent: 'Whenever you divide two counts or sums, make one side numeric first.',
    },
  ],
  experiments: [
    {
      name: 'User 102 buys a plan',
      hypothesis: 'One paid day for user 102 makes them a converted learner and adds a row with their trial and paid averages.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into user_activity (user_id, activity_date, activity_type, activity_duration) values (102, '2024-05-05', 'paid', 55)"],
      changesResult: true,
      why: 'User 102 now has both a trial row and a paid row, so both HAVING conditions hold.',
      conclusion: 'Membership in the answer depends only on having both kinds of day, not on their order or number.',
    },
    {
      name: 'bool_or in the HAVING',
      hypothesis: 'Replacing the two counts with bool_or tests keeps the same learners.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select user_id,
       round(avg(case when activity_type = 'free_trial' then activity_duration end), 2) as trial_avg_duration,
       round(avg(case when activity_type = 'paid' then activity_duration end), 2) as paid_avg_duration
from user_activity
group by user_id
having bool_or(activity_type = 'free_trial') and bool_or(activity_type = 'paid')
order by user_id;`,
      changesResult: false,
      why: 'A count above zero and “some row is true” are the same question about a group.',
      conclusion: 'Existence inside a group can be asked with COUNT, bool_or or max(CASE); pick the clearest.',
    },
  ],
  teaching: {
    scenario: 'A language-learning app offers a free trial before a paid plan. Product wants to compare how much converted learners used the app during the trial with how much they use it after paying.',
    statement: 'Return user_id, trial_avg_duration and paid_avg_duration for every user who has at least one free_trial day and at least one paid day. Each value is the average of activity_duration over that user’s days of that type, rounded to two decimals. Cancelled days count in neither. Order by user_id.',
    objective: 'Compute two conditional averages per group and keep only groups that contain both kinds of row.',
    assumptions: ['activity_type is one of free_trial, paid and cancelled.', 'Having both a trial day and a paid day counts as converting.', 'Each average is over days, one row per day and type.'],
    intuition: 'Group by learner; inside each group, average only the trial rows for one column and only the paid rows for the other, then drop learners missing either kind.',
    construction: ['Group user_activity by user_id.', 'Average activity_duration over trial rows with a CASE that yields NULL otherwise.', 'Do the same for paid rows.', 'Keep groups with at least one of each in HAVING.', 'Round to two decimals and order by user_id.'],
    processing: 'FROM user_activity → GROUP BY user_id → HAVING (trial count > 0 and paid count > 0) → SELECT with two rounded AVG(CASE …) → ORDER BY user_id.',
    complexity: 'One scan and one grouping pass over the activity rows: about O(n).',
    mistakes: ['Writing ELSE 0 in the CASE, which counts other days as zero minutes.', 'Averaging every non-trial day as paid.', 'Dividing integer sums by integer counts.', 'Rounding a float with a two-argument ROUND.'],
    hints: ['What does AVG do with a NULL?', 'How can a HAVING clause check that a group contains a paid row?', 'What type does AVG return for integers in PostgreSQL?'],
    edgeCases: ['A cancelled day after paying: excluded from both averages.', 'Repeating decimals such as 23/3.', 'A trial and a paid row on the same date.', 'Nobody converted: empty result.'],
    postgresNotes: ['PostgreSQL ROUND(x, n) needs a numeric x; AVG of integers is numeric already, but AVG of a float or a ::float cast is not.', 'Dividing two integers in PostgreSQL drops the fraction; MySQL’s / always returns a decimal.', "PostgreSQL's FILTER (WHERE …) is a clean alternative to CASE inside aggregates; MySQL has no FILTER."],
    practice: 'Also return the number of trial days and paid days for each converted learner.',
  },
};
