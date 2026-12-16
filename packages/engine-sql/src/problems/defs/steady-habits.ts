import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with single as (
  select user_id, action_date, min(action) as action from activity group by user_id, action_date having count(*) = 1
), islands as (
  select user_id, action, action_date, action_date - (row_number() over (partition by user_id, action order by action_date))::int as grp from single
), runs as (
  select user_id, action, count(*) as streak_length, min(action_date) as start_date, max(action_date) as end_date
  from islands group by user_id, action, grp having count(*) >= 5
), best as (
  select runs.*, row_number() over (partition by user_id order by streak_length desc, action, start_date desc) as pick from runs
)
select user_id, action, streak_length, start_date, end_date
from best
where pick = 1
order by streak_length desc, user_id;`;

export const steadyHabits: SqlProblemDef = {
  id: 'steady-habits',
  title: 'Users with a steady daily habit',
  catalogueIds: ['lc3832'],
  interpreted: false,
  area: 14,
  concepts: ['islands and gaps with date − row_number', 'days with exactly one action', 'CTEs as named steps', 'longest run per user with ROW_NUMBER and tie-breaks'],
  tables: [
    {
      name: 'activity',
      meaning: 'A habit-tracking app’s log: each row is one action a user logged on a day. A user can log several different actions on the same day.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The user.' },
        { name: 'action_date', type: 'date', primaryKey: true, meaning: 'The day.' },
        { name: 'action', type: 'text', primaryKey: true, meaning: 'What they logged, such as walk or read.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 1 walked 1–6 May (6 days); user 2 read 1–4 May only (4 days, too short); user 3 ran 1–7 May but also stretched on 4 May, which splits the run into 3 + 3.',
      rows: {
        activity: [
          [1, '2026-05-01', 'walk'],
          [1, '2026-05-02', 'walk'],
          [1, '2026-05-03', 'walk'],
          [1, '2026-05-04', 'walk'],
          [1, '2026-05-05', 'walk'],
          [1, '2026-05-06', 'walk'],
          [2, '2026-05-01', 'read'],
          [2, '2026-05-02', 'read'],
          [2, '2026-05-03', 'read'],
          [2, '2026-05-04', 'read'],
          [3, '2026-05-01', 'run'],
          [3, '2026-05-02', 'run'],
          [3, '2026-05-03', 'run'],
          [3, '2026-05-04', 'run'],
          [3, '2026-05-04', 'stretch'],
          [3, '2026-05-05', 'run'],
          [3, '2026-05-06', 'run'],
          [3, '2026-05-07', 'run'],
        ],
      },
    },
    {
      id: 'ties',
      name: 'Two runs of the same length',
      why: 'User 4 has two five-day runs across a month end: yoga 27–31 January and dance 2–6 February. The tie is broken by the alphabetically smaller action, dance. User 5 has two five-day runs of the same action; the later start wins.',
      rows: {
        activity: [
          [4, '2026-01-27', 'yoga'],
          [4, '2026-01-28', 'yoga'],
          [4, '2026-01-29', 'yoga'],
          [4, '2026-01-30', 'yoga'],
          [4, '2026-01-31', 'yoga'],
          [4, '2026-02-02', 'dance'],
          [4, '2026-02-03', 'dance'],
          [4, '2026-02-04', 'dance'],
          [4, '2026-02-05', 'dance'],
          [4, '2026-02-06', 'dance'],
          [5, '2026-03-01', 'swim'],
          [5, '2026-03-02', 'swim'],
          [5, '2026-03-03', 'swim'],
          [5, '2026-03-04', 'swim'],
          [5, '2026-03-05', 'swim'],
          [5, '2026-03-10', 'swim'],
          [5, '2026-03-11', 'swim'],
          [5, '2026-03-12', 'swim'],
          [5, '2026-03-13', 'swim'],
          [5, '2026-03-14', 'swim'],
        ],
      },
    },
    {
      id: 'no-habit',
      name: 'Nobody is steady',
      why: 'User 6 walks two days, reads one, then walks three — five walks, but not in a row; user 7 skips a day after four. Nobody qualifies and the answer is empty.',
      rows: {
        activity: [
          [6, '2026-06-01', 'walk'],
          [6, '2026-06-02', 'walk'],
          [6, '2026-06-03', 'read'],
          [6, '2026-06-04', 'walk'],
          [6, '2026-06-05', 'walk'],
          [6, '2026-06-06', 'walk'],
          [7, '2026-06-01', 'read'],
          [7, '2026-06-02', 'read'],
          [7, '2026-06-03', 'read'],
          [7, '2026-06-04', 'read'],
          [7, '2026-06-06', 'read'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  traceRefused: 'Window functions are outside the first-release curriculum',
  expected: {
    sample: {
      columns: ['user_id', 'action', 'streak_length', 'start_date', 'end_date'],
      rows: [[1, 'walk', 6, '2026-05-01', '2026-05-06']],
    },
    ties: {
      columns: ['user_id', 'action', 'streak_length', 'start_date', 'end_date'],
      rows: [[4, 'dance', 5, '2026-02-02', '2026-02-06'], [5, 'swim', 5, '2026-03-10', '2026-03-14']],
    },
    'no-habit': {
      columns: ['user_id', 'action', 'streak_length', 'start_date', 'end_date'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a chain of named steps (CTEs); the first, single, will hold the days a user logged exactly one action.',
      why: 'The problem has several stages; naming each one keeps the query readable from top to bottom.',
      how: '`with name as (…)` defines a temporary result the later steps can read like a table.',
      alternatives: 'Nested subqueries in FROM would do the same, read inside out.',
      tradeoff: 'CTEs read in order; PostgreSQL usually plans them as if they were subqueries.',
      when: 'Multi-step analytics queries.',
    },
    {
      line: 2,
      what: 'Keeps each (user, day) where exactly one action was logged, and that action.',
      why: 'A day with two different actions is not a steady day, so it must break any run.',
      how: 'Group by user and day; `having count(*) = 1` keeps single-action days; min(action) is then simply that one action.',
      alternatives: 'A NOT EXISTS test for a second action on the same day.',
      tradeoff: 'Grouping removes the double days and keeps the action in one step.',
      when: 'Filtering days, users or orders by how many rows they have.',
    },
    {
      line: 3,
      what: 'Closes single and starts islands, which labels each run of consecutive days.',
      why: 'Consecutive days of the same action must end up with the same label.',
      how: 'The next line computes the label.',
      alternatives: 'A self-join on day + 1 can link neighbours, but cannot find runs of any length.',
      tradeoff: 'The labelling trick finds runs of any length in one pass.',
      when: 'Islands-and-gaps problems.',
    },
    {
      line: 4,
      what: 'Gives every single-action day a run label: its date minus its position among that user’s days with that action.',
      why: 'Inside a run of consecutive dates both the date and the position go up by 1 each day, so the difference stays the same; a gap changes it.',
      how: 'User 1’s walks on 1–6 May are positions 1–6, so date − position is 30 April for all six. User 3’s runs: 1–3 May give 30 April; 5–7 May (positions 4–6) give 1 May — two islands.',
      alternatives: 'LAG(action_date) to flag where a new run starts, then a running SUM of the flags.',
      tradeoff: 'date − row_number is shorter; the LAG version is easier to explain step by step.',
      when: 'Grouping consecutive dates or numbers.',
    },
    {
      line: 5,
      what: 'Closes islands and starts runs, one row per island.',
      why: 'Each island becomes a candidate streak with its length and dates.',
      how: 'The next two lines build it.',
      alternatives: 'The island columns could be aggregated directly in the final query.',
      tradeoff: 'A separate step keeps each idea on its own lines.',
      when: 'Turning labelled rows into one row per group.',
    },
    {
      line: 6,
      what: 'For each island: the user, the action, how many days, and its first and last day.',
      why: 'These are the answer’s columns for a streak.',
      how: 'count(*) is the number of days, min and max the start and end.',
      alternatives: 'end_date could be computed as start_date + count − 1.',
      tradeoff: 'MAX is direct and cannot be off by one.',
      when: 'Summarising runs into one row each.',
    },
    {
      line: 7,
      what: 'Groups the labelled days by user, action and label, and keeps islands of at least five days.',
      why: 'Only runs of five or more days make a user stable.',
      how: 'User 2’s four reading days fail; user 1’s six walks pass.',
      alternatives: 'Filtering after the final pick would choose a short run and then drop the user.',
      tradeoff: 'Filtering runs first means the pick is always among qualifying runs.',
      when: 'Minimum-length conditions on groups.',
    },
    {
      line: 8,
      what: 'Closes runs and starts best, which picks one run per user.',
      why: 'A user can have several qualifying runs; the answer shows only one.',
      how: 'The next line numbers each user’s runs in preference order.',
      alternatives: 'DISTINCT ON (user_id) with the same ORDER BY.',
      tradeoff: 'ROW_NUMBER works in every database; DISTINCT ON is PostgreSQL-only.',
      when: 'Top-1 per group with tie-breaks.',
    },
    {
      line: 9,
      what: 'Numbers each user’s runs: longest first, then the alphabetically smallest action, then the latest start.',
      why: 'These are the problem’s tie-break rules for choosing one run per user.',
      how: 'User 4’s two five-day runs tie on length; dance comes before yoga, so dance gets 1. User 5’s two swim runs tie on both; the later start (10 March) gets 1.',
      alternatives: 'RANK would give tied runs the same number and keep both.',
      tradeoff: 'ROW_NUMBER guarantees exactly one row per user.',
      when: 'Choosing one row per group by several criteria.',
    },
    {
      line: 11,
      what: 'Returns the chosen streak’s five columns.',
      why: 'These are the columns the question asks for.',
      how: 'The helper column pick is not shown.',
      alternatives: '`select *` would also show pick.',
      tradeoff: 'Naming the columns keeps helper columns out.',
      when: 'The final projection of a multi-step query.',
    },
    {
      line: 12,
      what: 'Reads the numbered runs from the step before.',
      why: 'best holds every qualifying run with its preference number.',
      how: 'Two runs for user 4, two for user 5, in the ties dataset.',
      alternatives: 'Reading runs and doing the ranking here would merge two steps.',
      tradeoff: 'One step per idea keeps each easy to test.',
      when: 'The last step of a CTE chain.',
    },
    {
      line: 13,
      what: 'Keeps only each user’s preferred run.',
      why: 'The answer has one row per stable user.',
      how: '`pick = 1` is the first run in the preference order.',
      alternatives: 'A window cannot be filtered in the query that computes it, which is why best is a separate step.',
      tradeoff: 'The extra step is required by SQL’s order of evaluation.',
      when: 'Filtering on a window result.',
    },
    {
      line: 14,
      what: 'Orders by streak length, longest first, then by user, and ends the statement.',
      why: 'The question fixes this order, so it is part of the answer.',
      how: 'Ties in length are ordered by user_id ascending.',
      alternatives: 'There is no freedom here; the order is specified.',
      tradeoff: 'Required by the question, so not a choice.',
      when: 'Leaderboards of streaks or scores.',
    },
  ],
  alternatives: [
    {
      name: 'DISTINCT ON for the final pick',
      sql: `with single as (
  select user_id, action_date, min(action) as action from activity group by user_id, action_date having count(*) = 1
), islands as (
  select user_id, action, action_date, action_date - (row_number() over (partition by user_id, action order by action_date))::int as grp from single
), runs as (
  select user_id, action, count(*) as streak_length, min(action_date) as start_date, max(action_date) as end_date
  from islands group by user_id, action, grp having count(*) >= 5
), best as (
  select distinct on (user_id) user_id, action, streak_length, start_date, end_date
  from runs
  order by user_id, streak_length desc, action, start_date desc
)
select user_id, action, streak_length, start_date, end_date
from best
order by streak_length desc, user_id;`,
      verdict: 'equivalent',
      explanation: 'DISTINCT ON keeps the first row per user in the given order — the same choice ROW_NUMBER = 1 makes.',
      readability: 'Shorter; PostgreSQL-only.',
      performance: 'Similar.',
      prefer: 'Either in PostgreSQL; ROW_NUMBER when the query must also run in MySQL.',
    },
    {
      name: 'Ignoring days with two actions',
      sql: `with islands as (
  select user_id, action, action_date, action_date - (row_number() over (partition by user_id, action order by action_date))::int as grp from activity
), runs as (
  select user_id, action, count(*) as streak_length, min(action_date) as start_date, max(action_date) as end_date
  from islands group by user_id, action, grp having count(*) >= 5
), best as (
  select runs.*, row_number() over (partition by user_id order by streak_length desc, action, start_date desc) as pick from runs
)
select user_id, action, streak_length, start_date, end_date
from best
where pick = 1
order by streak_length desc, user_id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'User 3’s 4 May has run and stretch; without the single-action step that day still counts for run, giving a seven-day streak that the rules forbid.',
      readability: 'One step shorter, and wrong.',
      performance: 'Slightly cheaper.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Labelling by user only',
      sql: `with single as (
  select user_id, action_date, min(action) as action from activity group by user_id, action_date having count(*) = 1
), islands as (
  select user_id, action, action_date, action_date - (row_number() over (partition by user_id order by action_date))::int as grp from single
), runs as (
  select user_id, action, count(*) as streak_length, min(action_date) as start_date, max(action_date) as end_date
  from islands group by user_id, action, grp having count(*) >= 5
), best as (
  select runs.*, row_number() over (partition by user_id order by streak_length desc, action, start_date desc) as pick from runs
)
select user_id, action, streak_length, start_date, end_date
from best
where pick = 1
order by streak_length desc, user_id;`,
      errorPattern: null,
      differsOn: ['no-habit'],
      what: 'No error; user 6’s two short walking runs, split by one reading day, are glued into one five-day run.',
      where: '`partition by user_id` without action.',
      why: 'Positions must restart for each action; otherwise the date − position labels no longer match runs of one action.',
      diagnose: 'Look at the grp values for a user whose run of one action is interrupted by another action.',
      fix: 'Partition by user_id and action.',
      prevent: 'Partition the row number by everything that defines “the same run”.',
    },
    {
      name: 'Filtering the window in WHERE',
      sql: `with single as (
  select user_id, action_date, min(action) as action from activity group by user_id, action_date having count(*) = 1
)
select user_id, action
from single
where row_number() over (partition by user_id order by action_date) = 1;`,
      errorPattern: 'window functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: 'ROW_NUMBER() inside WHERE.',
      why: 'Window functions are computed after WHERE, so WHERE cannot see them.',
      diagnose: 'The error names WHERE and window functions.',
      fix: 'Compute the number in one step (a CTE) and filter it in the next.',
      prevent: 'Window results are filtered one level up.',
    },
  ],
  experiments: [
    {
      name: 'User 2 reads one more day',
      hypothesis: 'A fifth reading day on 5 May makes user 2 stable.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into activity (user_id, action_date, action) values (2, '2026-05-05', 'read')"],
      why: 'Their run becomes 1–5 May, five days, so they join the answer after user 1.',
      conclusion: 'The five-day threshold is inclusive.',
      changesResult: true,
    },
    {
      name: 'Show the island labels',
      hypothesis: 'Every day of one run shares a label; a gap or a double day starts a new one.',
      caseId: 'sample',
      before: REFERENCE,
      after: `with single as (
  select user_id, action_date, min(action) as action from activity group by user_id, action_date having count(*) = 1
)
select user_id, action, action_date,
       action_date - (row_number() over (partition by user_id, action order by action_date))::int as grp
from single
order by user_id, action_date;`,
      why: 'User 3’s runs show 30 April for 1–3 May and 1 May for 5–7 May; 4 May is missing because it had two actions.',
      conclusion: 'The label is the whole trick: same label, same run.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A habit-tracking app wants to recognise users with a steady habit: five or more days in a row doing exactly one thing, the same thing each day.',
    statement: 'A user is stable if they have a run of at least 5 consecutive days, each with exactly one logged action, the same action every day. For each stable user return their longest such run as user_id, action, streak_length, start_date, end_date. If runs tie on length, take the alphabetically smallest action, then the latest start. Order by streak_length descending, then user_id.',
    objective: 'Solve an islands-and-gaps problem with date − row_number, and pick one row per group with ROW_NUMBER and tie-breaks.',
    assumptions: ['Dates have no time part.', 'A day with two or more different actions is not a steady day.'],
    intuition: 'Throw away busy days, label each run of consecutive days of the same action, measure the runs, keep long ones, and pick each user’s best.',
    construction: ['Keep days with exactly one action.', 'Label runs with date − row_number per user and action.', 'Group by the label; keep runs of 5+ days.', 'Rank each user’s runs and keep the first.', 'Order the answer.'],
    processing: 'single (GROUP BY, HAVING) → islands (window) → runs (GROUP BY, HAVING) → best (window) → final SELECT with WHERE pick = 1 → ORDER BY.',
    complexity: 'A few sorts and groupings over the log: O(n log n).',
    mistakes: ['Counting days with two actions as steady.', 'Partitioning the row number by user only.', 'Filtering a window function in WHERE.', 'Picking the run before dropping short ones.'],
    hints: ['What happens to date − position across consecutive days?', 'Which days must be removed first?', 'How do you keep exactly one run per user?'],
    edgeCases: ['A run across a month end still counts.', 'Exactly five days qualifies.', 'Ties: smallest action, then latest start.', 'Nobody stable: empty.'],
    postgresNotes: [
      'date − integer is a date in PostgreSQL; MySQL needs DATE_SUB(d, INTERVAL n DAY).',
      'row_number() returns bigint; the ::int cast lets it be subtracted from a date.',
    ],
    practice: 'Return every stable run, not just the best one, with a column numbering each user’s runs.',
  },
};
