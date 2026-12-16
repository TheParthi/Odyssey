import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select extra as report_reason, count(distinct post_id) as report_count
from actions
where action = 'report'
  and action_date = date '2019-07-05' - 1
group by extra
order by extra;`;

export const yesterdayReportReasons: SqlProblemDef = {
  id: 'yesterday-report-reasons',
  title: 'Posts reported yesterday, per reason',
  catalogueIds: ['lc1113'],
  interpreted: false,
  area: 13,
  concepts: [
    'COUNT(DISTINCT) on a log with duplicate rows',
    'filtering one kind of event',
    'yesterday as date minus 1',
    'GROUP BY a text column',
  ],
  tables: [
    {
      name: 'actions',
      meaning: 'Everything users did to posts on a photo-sharing app, logged once per action; identical rows can occur.',
      columns: [
        { name: 'user_id', type: 'integer', meaning: 'The user who acted.' },
        { name: 'post_id', type: 'integer', meaning: 'The post they acted on.' },
        { name: 'action_date', type: 'date', meaning: 'The day of the action.' },
        { name: 'action', type: 'text', meaning: "One of 'view', 'like', 'reaction', 'comment', 'report' or 'share'." },
        { name: 'extra', type: 'text', nullable: true, meaning: 'Optional detail: for a report, the reason chosen; for a comment, its text; otherwise often NULL.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'On 2019-07-04 post 7 is reported as a scam by two users and post 12 by one, so scam counts 2 posts; post 9 is reported for harassment. Reports on 2019-07-03 and 2019-07-05 are not yesterday.',
      rows: {
        actions: [
          [101, 7, '2019-07-04', 'view', null],
          [101, 7, '2019-07-04', 'report', 'scam'],
          [102, 7, '2019-07-04', 'report', 'scam'],
          [103, 9, '2019-07-04', 'report', 'harassment'],
          [104, 9, '2019-07-04', 'like', null],
          [104, 12, '2019-07-04', 'report', 'scam'],
          [105, 12, '2019-07-04', 'share', null],
          [106, 15, '2019-07-03', 'report', 'misinformation'],
          [107, 15, '2019-07-05', 'report', 'harassment'],
          [108, 18, '2019-07-04', 'comment', 'lovely light in this one'],
        ],
      },
    },
    {
      id: 'duplicates-and-edges',
      name: 'Repeated rows and two reasons for one post',
      why: 'User 201’s spam report on post 30 is logged twice but post 30 counts once; the same post also counts under hate speech. A reaction tagged spam is not a report, and reports on the 3rd and 5th fall outside yesterday.',
      rows: {
        actions: [
          [201, 30, '2019-07-04', 'report', 'spam'],
          [201, 30, '2019-07-04', 'report', 'spam'],
          [202, 30, '2019-07-04', 'report', 'hate speech'],
          [203, 31, '2019-07-04', 'reaction', 'spam'],
          [204, 32, '2019-07-05', 'report', 'spam'],
          [205, 33, '2019-07-03', 'report', 'hate speech'],
        ],
      },
    },
    {
      id: 'quiet-yesterday',
      name: 'No reports yesterday',
      why: 'Yesterday only had views and likes, and the reports were filed on other days, so no reason has a count to show.',
      rows: {
        actions: [
          [301, 40, '2019-07-04', 'view', null],
          [302, 40, '2019-07-04', 'like', null],
          [303, 41, '2019-07-02', 'report', 'spam'],
          [304, 42, '2019-07-05', 'report', 'scam'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['report_reason', 'report_count'],
      rows: [['harassment', 1], ['scam', 2]],
    },
    'duplicates-and-edges': {
      columns: ['report_reason', 'report_count'],
      rows: [['hate speech', 1], ['spam', 1]],
    },
    'quiet-yesterday': {
      columns: ['report_reason', 'report_count'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Reports each reason and how many different posts were reported for it.',
      why: 'The question counts posts, and the log can hold several reports of one post, so DISTINCT is needed.',
      how: 'Scam has three report rows in the sample (two on post 7, one on post 12), which are two different posts.',
      alternatives: 'count(*) would count report rows, giving scam 3; count(distinct user_id) would count reporters.',
      tradeoff: 'count(distinct) costs a sort or hash per group, which is the price of answering the real question.',
      when: 'Counting distinct things in a log that repeats them.',
    },
    {
      line: 2,
      what: 'Reads the action log, the only table in this problem.',
      why: 'Reports, views, likes and shares all live in the same table, told apart by the action column.',
      how: 'All ten sample rows enter, of all six action kinds.',
      alternatives: 'A separate reports table would make the action filter unnecessary, but this schema has none.',
      tradeoff: 'One wide log is simple to write to but every question must filter it first.',
      when: 'Analysing a single event log with mixed event types.',
    },
    {
      line: 3,
      what: 'Keeps only report actions from the mixed log.',
      why: 'Comments also fill extra, and a reaction can carry a word like spam, but neither is a report.',
      how: 'The comment by user 108 and the like by user 104 are dropped; five report rows stay.',
      alternatives: "Writing the value in double quotes, \"report\", would make PostgreSQL look for a column instead.",
      tradeoff: 'Without this test, comment texts would appear as if they were report reasons.',
      when: 'Any question about a single event type in a mixed log.',
    },
    {
      line: 4,
      what: 'Keeps actions dated yesterday, which is 2019-07-04 when today is 2019-07-05.',
      why: 'The report is about the previous day only, not a range.',
      how: "date '2019-07-05' - 1 is 2019-07-04, so the 2019-07-03 and 2019-07-05 reports are dropped.",
      alternatives: "action_date = date '2019-07-04' or date '2019-07-05' - interval '1 day' give the same rows.",
      tradeoff: 'Subtracting from today keeps the rule visible; a literal is shorter but hides why that date.',
      when: 'Daily reports about “yesterday” relative to a fixed or current date.',
    },
    {
      line: 5,
      what: 'Makes one group per report reason.',
      why: 'The answer has one row for each reason that had at least one report yesterday.',
      how: 'The four remaining sample rows form two groups: scam (three rows) and harassment (one row).',
      alternatives: 'group by 1 refers to the first select column and works in PostgreSQL as well.',
      tradeoff: 'Naming the column is clearer than a position, which breaks if columns are reordered.',
      when: 'Breaking a count down by a category column.',
    },
    {
      line: 6,
      what: 'Lists reasons alphabetically and ends the statement.',
      why: 'Any order is accepted; alphabetical order makes the short list easy to scan.',
      how: 'harassment comes before scam in the sample output.',
      alternatives: 'order by report_count desc puts the most common reason first.',
      tradeoff: 'Alphabetical order is deterministic because each reason appears once.',
      when: 'Presenting a small categorical breakdown.',
    },
  ],
  alternatives: [
    {
      name: 'Literal date with an interval',
      sql: `select extra as report_reason, count(distinct post_id) as report_count
from actions
where action = 'report'
  and action_date = date '2019-07-05' - interval '1 day'
group by extra
order by extra;`,
      verdict: 'equivalent',
      explanation: 'Subtracting an interval gives midnight on 2019-07-04 as a timestamp, which equals every date of 2019-07-04.',
      readability: 'Reads closest to “one day before today”.',
      performance: 'The same; the boundary is computed once.',
      prefer: 'Either; the integer form keeps the comparison between two dates.',
    },
    {
      name: 'Counting reporters instead of posts',
      sql: `select extra as report_reason, count(distinct user_id) as report_count
from actions
where action = 'report'
  and action_date = date '2019-07-05' - 1
group by extra
order by extra;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'This answers “how many people reported for this reason”. Post 7 was reported as a scam by two users, so scam becomes 3. In the duplicates case each post had one reporter per reason, so the numbers happen to agree.',
      readability: 'Identical shape, different question.',
      performance: 'The same.',
      prefer: 'The reference: the question counts posts.',
    },
  ],
  debugging: [
    {
      name: 'Counting rows',
      sql: `select extra as report_reason, count(*) as report_count
from actions
where action = 'report'
  and action_date = date '2019-07-05' - 1
group by extra
order by extra;`,
      errorPattern: null,
      differsOn: ['sample', 'duplicates-and-edges'],
      what: 'No error, but scam shows 3 in the sample and spam shows 2 in the duplicates case.',
      where: '`count(*)` on line 1.',
      why: 'Every report row is counted, including a second report of the same post and an exact duplicate log line.',
      diagnose: 'A reason’s count is larger than the number of different post ids reported for it.',
      fix: 'Use `count(distinct post_id)`.',
      prevent: 'Ask what one unit of the answer is (here a post) and count that.',
    },
    {
      name: 'Double-quoted string, MySQL style',
      sql: `select extra as report_reason, count(distinct post_id) as report_count
from actions
where action = "report"
  and action_date = date '2019-07-05' - 1
group by extra;`,
      errorPattern: 'column "report" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`action = "report"`.',
      why: 'In PostgreSQL double quotes name an identifier such as a column; only single quotes make a string. MySQL accepts both by default.',
      diagnose: 'A “column "report" does not exist” error naming your text value.',
      fix: "Write `action = 'report'`.",
      prevent: 'Use single quotes for every string literal, in every database.',
    },
  ],
  experiments: [
    {
      name: 'A third user reports post 7 as a scam',
      hypothesis: 'Another scam report on an already reported post does not change the count.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into actions (user_id, post_id, action_date, action, extra) values (109, 7, '2019-07-04', 'report', 'scam')"],
      why: 'Post 7 is already counted under scam; count(distinct post_id) still sees posts 7 and 12.',
      conclusion: 'The count measures posts, so more reports of the same post change nothing.',
      changesResult: false,
    },
    {
      name: 'Forget the action filter',
      hypothesis: 'Without the report test, comment texts and NULL extras appear as reasons.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select extra as report_reason, count(distinct post_id) as report_count
from actions
where action_date = date '2019-07-05' - 1
group by extra
order by extra;`,
      why: 'The comment “lovely light in this one” becomes a reason, and views, likes and shares form a NULL group.',
      conclusion: 'The extra column means different things for different actions, so the action filter is essential.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A photo-sharing app logs every view, like, reaction, comment, report and share. The trust-and-safety team wants yesterday’s reported posts broken down by the reason users chose. Today is taken to be 2019-07-05.',
    statement: 'For each report reason (the extra column of report actions) return report_reason and report_count: the number of different posts reported for that reason on 2019-07-04. Reasons with no reports yesterday are not listed. Any order is accepted.',
    objective: 'Filter a mixed event log to one action and one day, then count distinct posts per category.',
    assumptions: [
      'Today is fixed at 2019-07-05, so yesterday is 2019-07-04.',
      'A post reported several times for the same reason counts once; the same post reported for two reasons counts under each.',
      'Report rows always carry a reason in extra.',
    ],
    intuition: 'Throw away everything that is not a report from yesterday, then for each reason count how many different posts are left.',
    construction: [
      "Keep rows with action = 'report'.",
      'Keep rows dated 2019-07-05 minus one day.',
      'Group by extra.',
      'Count distinct post_id per group.',
    ],
    processing: 'FROM actions → WHERE report and yesterday → GROUP BY extra → COUNT(DISTINCT post_id) → SELECT → ORDER BY.',
    complexity: 'One scan to filter and one grouping pass with a distinct count per group: about O(n log n) for the distinct step.',
    mistakes: [
      'Counting rows, so repeated reports of one post inflate the count.',
      'Forgetting the action filter, so comment text appears as a reason.',
      'Using double quotes around the string value.',
      'Picking the wrong day by subtracting from the wrong date.',
    ],
    hints: [
      'What is one unit of the answer: a report, a reporter or a post?',
      'Which other actions also put text in extra?',
      'What is 2019-07-05 minus 1 as a date?',
    ],
    edgeCases: [
      'The same post reported by several users for one reason: counted once.',
      'The same post reported for two reasons: counted under both.',
      'Exact duplicate log rows.',
      'Reports on the day before yesterday or today: excluded.',
      'No reports yesterday: an empty result.',
    ],
    postgresNotes: [
      "MySQL’s DATE_SUB('2019-07-05', INTERVAL 1 DAY) becomes date '2019-07-05' - 1 (or - interval '1 day') in PostgreSQL.",
      'MySQL ENUM columns become text here; a CHECK constraint or PostgreSQL enum type could restrict the values.',
      'Double quotes mean identifiers in PostgreSQL, so string values need single quotes.',
    ],
    practice: 'Report, for each reason, the share of yesterday’s reported posts that it accounts for, rounded to two decimals.',
  },
};
