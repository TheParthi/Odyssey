import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with daily as (
  select a.action_date,
         count(distinct r.post_id) * 100.0 / count(distinct a.post_id) as percent
  from actions a
  left join removals r on r.post_id = a.post_id
  where a.action = 'report' and a.extra = 'spam'
  group by a.action_date
)
select round(avg(percent), 2) as average_daily_percent
from daily;`;

export const reportedSpamDailyRemoval: SqlProblemDef = {
  id: 'reported-spam-daily-removal',
  title: 'Average daily share of spam reports that led to removal',
  catalogueIds: ['lc1132'],
  interpreted: false,
  area: 14,
  concepts: ['a per-day percentage computed first, then averaged', 'LEFT JOIN keeps reported posts that were never removed', 'COUNT(DISTINCT) ignores duplicate rows', 'decimal division and ROUND'],
  tables: [
    {
      name: 'actions',
      meaning: 'Everything members of a hobby-photography forum did to posts. The log can hold exact duplicate rows.',
      columns: [
        { name: 'user_id', type: 'integer', meaning: 'The member who acted on the post.' },
        { name: 'post_id', type: 'integer', meaning: 'The post that was acted on.' },
        { name: 'action_date', type: 'date', meaning: 'The day the action happened.' },
        { name: 'action', type: 'text', meaning: "What the member did: 'view', 'like', 'reaction', 'comment', 'report' or 'share'." },
        { name: 'extra', type: 'text', nullable: true, meaning: "Optional detail, such as the reason for a report ('spam', 'abuse') or the kind of reaction." },
      ],
    },
    {
      name: 'removals',
      meaning: 'Posts the moderators took down, one row per post.',
      columns: [
        { name: 'post_id', type: 'integer', primaryKey: true, meaning: 'The post that was removed.' },
        { name: 'remove_date', type: 'date', meaning: 'The day it was removed.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three days with spam reports: 1 of 2 posts removed (50%), 2 of 3 removed (66.67%) and 1 of 1 removed (100%). Their average is 72.22. An abuse report and likes are ignored.',
      rows: {
        actions: [
          [5, 41, '2025-02-03', 'view', null],
          [5, 41, '2025-02-03', 'report', 'spam'],
          [8, 41, '2025-02-03', 'report', 'spam'],
          [9, 42, '2025-02-03', 'report', 'spam'],
          [6, 47, '2025-02-03', 'report', 'abuse'],
          [3, 43, '2025-02-04', 'report', 'spam'],
          [3, 44, '2025-02-04', 'report', 'spam'],
          [7, 45, '2025-02-04', 'report', 'spam'],
          [7, 44, '2025-02-04', 'like', null],
          [2, 46, '2025-02-05', 'report', 'spam'],
          [4, 46, '2025-02-05', 'reaction', 'laugh'],
        ],
        removals: [
          [41, '2025-02-04'],
          [43, '2025-02-06'],
          [45, '2025-02-05'],
          [46, '2025-02-07'],
          [47, '2025-02-04'],
        ],
      },
    },
    {
      id: 'duplicates-and-zero-day',
      name: 'Duplicate reports, a repeat post and a day with no removals',
      why: 'Post 51 is reported three times on 10 March (exact duplicates) and again on 11 March; it counts once per day. 12 March has a spam report and no removal, so it contributes 0%. Average (50 + 33.33 + 0) / 3 = 27.78.',
      rows: {
        actions: [
          [12, 51, '2025-03-10', 'report', 'spam'],
          [12, 51, '2025-03-10', 'report', 'spam'],
          [12, 51, '2025-03-10', 'report', 'spam'],
          [14, 52, '2025-03-10', 'report', 'spam'],
          [15, 51, '2025-03-11', 'report', 'spam'],
          [15, 53, '2025-03-11', 'report', 'spam'],
          [16, 54, '2025-03-11', 'report', 'spam'],
          [17, 55, '2025-03-12', 'report', 'spam'],
          [17, 55, '2025-03-12', 'comment', null],
        ],
        removals: [
          [51, '2025-03-12'],
        ],
      },
    },
    {
      id: 'no-spam-reports',
      name: 'No spam reports at all',
      why: 'There are likes, a share and an abuse report but no spam report, so there are no days to average and the single row holds NULL.',
      rows: {
        actions: [
          [21, 61, '2025-04-01', 'like', null],
          [22, 61, '2025-04-01', 'share', null],
          [23, 62, '2025-04-02', 'report', 'abuse'],
        ],
        removals: [
          [62, '2025-04-03'],
        ],
      },
    },
  ],
  singleRow: true,
  orderMatters: false,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['average_daily_percent'],
      rows: [['72.22']],
    },
    'duplicates-and-zero-day': {
      columns: ['average_daily_percent'],
      rows: [['27.78']],
    },
    'no-spam-reports': {
      columns: ['average_daily_percent'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a named intermediate result, daily, holding one percentage per day.',
      why: 'The answer is an average of per-day figures, so the per-day figures must exist first as rows.',
      how: 'daily ends up with three rows for the sample: 3 February, 4 February and 5 February.',
      alternatives: 'A subquery in FROM, select round(avg(percent), 2) from (…) d, does exactly the same.',
      tradeoff: 'The CTE reads top to bottom; the derived table keeps everything in one statement.',
      when: 'Whenever one aggregate must be taken over the results of another aggregate.',
    },
    {
      line: 2,
      what: 'Keeps the day so each output row of daily stands for one day.',
      why: 'The day is the grouping key of the first step and documents what each percent row means.',
      how: 'The sample groups give the three dates 2025-02-03, 2025-02-04 and 2025-02-05.',
      alternatives: 'The date could be left out of the SELECT; the GROUP BY alone still makes one row per day.',
      tradeoff: 'Keeping it costs nothing and makes the intermediate rows easy to inspect.',
      when: 'Any two-step aggregation where the first step is per period.',
    },
    {
      line: 3,
      what: 'Computes the share of distinct reported posts that were removed, as a percentage.',
      why: 'Duplicate report rows must not inflate either count, and 100.0 forces decimal division.',
      how: 'On 4 February posts 43, 44 and 45 were reported and 43 and 45 removed: 2 * 100.0 / 3 = 66.67.',
      alternatives: 'count(distinct r.post_id)::numeric / count(distinct a.post_id) * 100 gives the same value.',
      tradeoff: 'Multiplying by 100.0 first is short; an explicit cast states the intent more loudly.',
      when: 'Any percentage built from two counts of distinct things.',
    },
    {
      line: 4,
      what: 'Reads the action log, calling it a.',
      why: 'Spam reports, and their days, come from the actions table.',
      how: 'The sample log has eleven rows, seven of them spam reports.',
      alternatives: 'Starting from removals would lose reported posts that were never removed.',
      tradeoff: 'Start from the table that defines the population being measured, the reports.',
      when: 'Rates where the denominator lives in one table and the numerator in another.',
    },
    {
      line: 5,
      what: 'Attaches the removal of each reported post when there is one, keeping the rest.',
      why: 'Posts that stayed up must still count in the denominator of their day.',
      how: 'Post 42 has no removal, so its row keeps r.post_id NULL, which count(distinct r.post_id) skips.',
      alternatives: 'An EXISTS test inside a CASE could flag removed posts without joining.',
      tradeoff: 'removals has one row per post, so the join cannot multiply report rows.',
      when: 'Counting how many of a set also appear in another table.',
    },
    {
      line: 6,
      what: 'Keeps only reports whose reason is spam.',
      why: 'The question is about spam reports; abuse reports, likes and views are not part of it.',
      how: 'The abuse report on post 47 and the view, like and reaction rows drop out of the sample.',
      alternatives: "extra = 'spam' alone gives the same rows here, because only reports carry a reason.",
      tradeoff: 'Testing both columns is stricter and cannot pick up a reaction named spam.',
      when: 'Filtering an event log to one event type and one reason.',
    },
    {
      line: 7,
      what: 'Makes one group per day that had at least one spam report.',
      why: 'The percentage is defined per reporting day, and days without spam reports do not count.',
      how: 'The seven sample spam rows fall into three day groups of 3, 3 and 1 rows.',
      alternatives: 'Grouping by date_trunc on a timestamp column would be needed if the log kept times.',
      tradeoff: 'Grouping by the plain date is exact because action_date has no time part.',
      when: 'Per-day metrics from a dated log.',
    },
    {
      line: 9,
      what: 'Averages the daily percentages and rounds to two decimals.',
      why: 'Each day weighs the same in the answer, however many posts were reported on it.',
      how: 'The sample averages 50, 66.67 and 100 to 72.22; with no days the average is NULL.',
      alternatives: 'sum(percent) / count(*) gives the same, but fails with division by zero when daily is empty.',
      tradeoff: 'avg is shorter and returns NULL rather than an error on an empty input.',
      when: 'Averages of rates, where every period should count equally.',
    },
    {
      line: 10,
      what: 'Reads the per-day rows produced by the first step.',
      why: 'The outer query aggregates over daily, not over the raw log.',
      how: 'Three rows in the sample, one in each later case per spam day.',
      alternatives: 'A derived table in FROM would replace the name daily with the whole subquery.',
      tradeoff: 'A named step can be read and tested on its own.',
      when: 'The second step of any two-level aggregation.',
    },
  ],
  alternatives: [
    {
      name: 'Derived table instead of a CTE',
      sql: `select round(avg(percent), 2) as average_daily_percent
from (
  select a.action_date,
         count(distinct r.post_id) * 100.0 / count(distinct a.post_id) as percent
  from actions a
  left join removals r on r.post_id = a.post_id
  where a.action = 'report' and a.extra = 'spam'
  group by a.action_date
) d;`,
      verdict: 'equivalent',
      explanation: 'The same per-day step, written inside FROM instead of before the main query.',
      readability: 'Reads inside out; the CTE reads in order.',
      performance: 'PostgreSQL plans both the same way.',
      prefer: 'Either; the CTE when the per-day step deserves a name.',
    },
    {
      name: 'One overall ratio instead of an average of days',
      sql: `select round(count(distinct r.post_id) * 100.0 / nullif(count(distinct a.post_id), 0), 2) as average_daily_percent
from actions a
left join removals r on r.post_id = a.post_id
where a.action = 'report' and a.extra = 'spam';`,
      verdict: 'differs',
      differsOn: ['sample', 'duplicates-and-zero-day'],
      explanation: 'This pools all days together, so busy days weigh more and a post reported on two days counts once. The sample gives 66.67 instead of 72.22.',
      readability: 'Simpler, but it answers a different question.',
      performance: 'One pass instead of two.',
      prefer: 'The reference: the question asks for the average of daily percentages.',
    },
  ],
  debugging: [
    {
      name: 'Counting rows instead of distinct posts',
      sql: `with daily as (
  select a.action_date,
         count(r.post_id) * 100.0 / count(*) as percent
  from actions a
  left join removals r on r.post_id = a.post_id
  where a.action = 'report' and a.extra = 'spam'
  group by a.action_date
)
select round(avg(percent), 2) as average_daily_percent
from daily;`,
      errorPattern: null,
      differsOn: ['sample', 'duplicates-and-zero-day'],
      what: 'No error, but posts reported by several members, or logged twice, are counted several times.',
      where: '`count(r.post_id) * 100.0 / count(*)`.',
      why: 'Post 41 was reported twice on 3 February, so that day becomes 2 of 3 rows (66.67%) instead of 1 of 2 posts (50%).',
      diagnose: 'Compare the per-day counts with the number of distinct posts reported that day.',
      fix: 'Count distinct post ids on both sides.',
      prevent: 'When a log may repeat rows, decide what you are counting (rows or things) before writing COUNT.',
    },
    {
      name: 'Integer percentage',
      sql: `with daily as (
  select a.action_date,
         count(distinct r.post_id) * 100 / count(distinct a.post_id) as percent
  from actions a
  left join removals r on r.post_id = a.post_id
  where a.action = 'report' and a.extra = 'spam'
  group by a.action_date
)
select round(avg(percent), 2) as average_daily_percent
from daily;`,
      errorPattern: null,
      differsOn: ['sample', 'duplicates-and-zero-day'],
      what: 'No error, but each daily percentage loses its fraction before averaging.',
      where: '`count(…) * 100 / count(…)` divides two integers.',
      why: 'In PostgreSQL 200 / 3 is 66, not 66.67, so the sample average becomes 72.00.',
      diagnose: 'Daily percentages that are always whole numbers.',
      fix: 'Multiply by 100.0, or cast one count to numeric.',
      prevent: 'Make one side of every division of counts a decimal.',
    },
    {
      name: 'Rounding a double precision value',
      sql: `with daily as (
  select a.action_date,
         count(distinct r.post_id) * 100.0 / count(distinct a.post_id) as percent
  from actions a
  left join removals r on r.post_id = a.post_id
  where a.action = 'report' and a.extra = 'spam'
  group by a.action_date
)
select round(avg(percent)::float, 2) as average_daily_percent
from daily;`,
      errorPattern: 'function round\\(double precision, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`round(avg(percent)::float, 2)`.',
      why: 'PostgreSQL has a two-argument ROUND only for numeric; MySQL accepts any number.',
      diagnose: 'A “function round(double precision, integer) does not exist” error.',
      fix: 'Keep the value numeric, or cast it with ::numeric before rounding.',
      prevent: 'Use numeric for percentages you intend to round.',
    },
  ],
  experiments: [
    {
      name: 'Moderators remove post 44',
      hypothesis: 'Removing the one post left up on 4 February lifts that day to 100% and the average to 83.33.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into removals (post_id, remove_date) values (44, '2025-02-10')"],
      changesResult: true,
      why: 'The days are now 50%, 100% and 100%, whose average is 83.33.',
      conclusion: 'One removal changes one day, and that day moves the average by a third of its change.',
    },
    {
      name: 'A duplicate spam report for post 42',
      hypothesis: 'Logging the same report for post 42 again does not change anything, because posts are counted once per day.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into actions (user_id, post_id, action_date, action, extra) values (9, 42, '2025-02-03', 'report', 'spam')"],
      changesResult: false,
      why: 'count(distinct a.post_id) still sees posts 41 and 42 on 3 February.',
      conclusion: 'COUNT(DISTINCT) makes the answer immune to duplicate log rows.',
    },
  ],
  teaching: {
    scenario: 'A photography forum lets members report posts as spam. The trust team wants to know, on a typical day, what share of the posts reported as spam were later taken down.',
    statement: 'For each day with at least one spam report, take the distinct posts reported as spam that day and the percentage of them that appear in removals. Return average_daily_percent: the average of those daily percentages, rounded to two decimals.',
    objective: 'Aggregate in two steps (a percentage per day, then an average of the days) and count distinct posts in the presence of duplicate rows.',
    assumptions: [
      "A spam report is a row with action 'report' and extra 'spam'.",
      'A post counts as removed if it appears in removals at all; the removal date is not compared with the report date.',
      'Days with no spam report are not part of the average.',
      'With no spam reports at all, the average is NULL.',
    ],
    intuition: 'First turn the log into one percentage per day, then treat those percentages as ordinary numbers and average them, so a quiet day weighs as much as a busy one.',
    construction: ['Filter the log to spam reports.', 'LEFT JOIN removals so unremoved posts stay.', 'Per day, divide distinct removed posts by distinct reported posts, times 100.0.', 'Average the daily values and round to 2 decimals.'],
    processing: 'Inside daily: FROM actions → LEFT JOIN removals → WHERE spam reports → GROUP BY day → SELECT the percent. Outside: FROM daily → AVG → ROUND → SELECT.',
    complexity: 'One join and one grouping pass over the log, about O(a + r), then a pass over at most one row per day.',
    mistakes: ['Pooling all days into one ratio instead of averaging per day.', 'Counting report rows instead of distinct posts.', 'Integer division, which drops the fraction of each day.'],
    hints: ['What should each row of the first step stand for?', 'If post 41 is reported twice on one day, how many posts were reported?', 'What does 200 / 3 give in PostgreSQL?'],
    edgeCases: ['Exact duplicate report rows.', 'A post reported on two different days counts on both.', 'A day with spam reports and no removals: 0%.', 'No spam reports at all: NULL.'],
    postgresNotes: [
      'PostgreSQL ROUND(x, 2) exists only for numeric; cast a double precision value with ::numeric first.',
      'In PostgreSQL integer / integer drops the fraction (2 / 3 is 0), while MySQL returns a decimal; write 100.0 or cast before dividing.',
      'The MySQL ENUM for action is a plain text column here; a CHECK constraint or a PostgreSQL enum type could restrict its values.',
    ],
    practice: 'Change the query so a post only counts as removed if it was removed on or after the day it was reported.',
  },
};
