import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select u.username, u.activity, u.start_date as "startDate", u.end_date as "endDate"
from user_activity u
where (select count(*) from user_activity n where n.username = u.username and n.start_date > u.start_date) = 1
   or (select count(*) from user_activity a where a.username = u.username) = 1
order by u.username;`;

export const secondLatestUserActivity: SqlProblemDef = {
  id: 'second-latest-user-activity',
  title: 'Each user’s second most recent activity',
  catalogueIds: ['lc1369'],
  interpreted: false,
  area: 14,
  concepts: ['“second latest” as “exactly one later row”', 'correlated COUNT subqueries', 'OR keeps users with a single row', 'ROW_NUMBER and COUNT OVER as the window version', 'quoted output names with capitals'],
  tables: [
    {
      name: 'user_activity',
      meaning: 'Hobby blocks members logged in a habit-tracking app. A member’s blocks never overlap in time.',
      columns: [
        { name: 'username', type: 'text', meaning: 'The member who logged the block.' },
        { name: 'activity', type: 'text', meaning: 'What the member did during the block.' },
        { name: 'start_date', type: 'date', meaning: 'First day of the block.' },
        { name: 'end_date', type: 'date', meaning: 'Last day of the block.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Nadia has three blocks, so her second latest is Sketching; Owen has two, so it is his earlier one, Running; Lucia has only Chess, which is returned as it is.',
      rows: {
        user_activity: [
          ['nadia', 'Pilates', '2025-03-01', '2025-03-07'],
          ['nadia', 'Sketching', '2025-03-10', '2025-03-15'],
          ['nadia', 'Climbing', '2025-03-20', '2025-03-28'],
          ['owen', 'Running', '2025-02-14', '2025-02-20'],
          ['owen', 'Pottery', '2025-02-25', '2025-03-02'],
          ['lucia', 'Chess', '2025-04-01', '2025-04-05'],
        ],
      },
    },
    {
      id: 'year-boundary',
      name: 'Blocks across New Year, out of insertion order',
      why: 'Kai’s blocks are stored out of order and the latest starts in January 2025, so the second latest is December’s Swimming; Mara’s only block spans New Year and is returned.',
      rows: {
        user_activity: [
          ['kai', 'Skiing', '2025-01-02', '2025-01-09'],
          ['kai', 'Yoga', '2024-11-01', '2024-11-05'],
          ['kai', 'Swimming', '2024-12-20', '2024-12-30'],
          ['mara', 'Fencing', '2024-12-31', '2025-01-03'],
        ],
      },
    },
    {
      id: 'no-activity',
      name: 'Nothing logged',
      why: 'With no blocks logged there is no user to report, so the answer is empty.',
      rows: { user_activity: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['username', 'activity', 'startDate', 'endDate'],
      rows: [['lucia', 'Chess', '2025-04-01', '2025-04-05'], ['nadia', 'Sketching', '2025-03-10', '2025-03-15'], ['owen', 'Running', '2025-02-14', '2025-02-20']],
    },
    'year-boundary': {
      columns: ['username', 'activity', 'startDate', 'endDate'],
      rows: [['kai', 'Swimming', '2024-12-20', '2024-12-30'], ['mara', 'Fencing', '2024-12-31', '2025-01-03']],
    },
    'no-activity': {
      columns: ['username', 'activity', 'startDate', 'endDate'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the whole activity row, renaming the dates to startDate and endDate.',
      why: 'The answer repeats the chosen row, and the source names its date columns in camelCase.',
      how: 'For Nadia it returns nadia, Sketching, 2025-03-10, 2025-03-15.',
      alternatives: 'Without the double quotes PostgreSQL would fold the names to startdate and enddate.',
      tradeoff: 'Quoted names keep the capitals but must be quoted every time they are referred to later.',
      when: 'Whenever an output column name needs capital letters in PostgreSQL.',
    },
    {
      line: 2,
      what: 'Reads every activity block, calling the table `u`.',
      why: 'Each block is a candidate, and the WHERE tests decide which one per user to keep.',
      how: 'Six blocks in the sample, belonging to three users.',
      alternatives: 'A ranked derived table would need a subquery in FROM, which the trace does not draw.',
      tradeoff: 'Filtering the base table row by row keeps it a single drawable SELECT.',
      when: 'Picking one specific row per group without window functions.',
    },
    {
      line: 3,
      what: 'Keeps a block when exactly one block of the same user starts later.',
      why: 'The second most recent block is the one with exactly one more recent block after it.',
      how: 'Nadia’s Sketching (2025-03-10) has one later block, Climbing, so the count is 1; Pilates has two later and Climbing none.',
      alternatives: 'row_number() over (partition by username order by start_date desc) = 2 says the same with a window.',
      tradeoff: 'The count is re-run per row (quadratic) but needs no window functions.',
      when: 'Finding the N-th latest row per group for a small N.',
    },
    {
      line: 4,
      what: 'Also keeps a block when it is the user’s only block.',
      why: 'A user with a single activity has no second most recent, so the question asks for that one instead.',
      how: 'Lucia has one block in total, so the count is 1 and Chess is kept.',
      alternatives: 'not exists (select 1 from user_activity a where a.username = u.username and a.start_date <> u.start_date) tests “only one” too.',
      tradeoff: 'Counting all the user’s rows is the most literal reading of “only one activity”.',
      when: 'Fallback rules for groups too small for the main rule.',
    },
    {
      line: 5,
      what: 'Lists users alphabetically and ends the statement.',
      why: 'Any order is accepted; a stable order makes the result easy to compare.',
      how: 'lucia, nadia, owen in the sample.',
      alternatives: 'Omitting ORDER BY is allowed, since the answer is compared without order.',
      tradeoff: 'Sorting costs little here and makes the output predictable.',
      when: 'Presenting one row per user.',
    },
  ],
  alternatives: [
    {
      name: 'ROW_NUMBER and COUNT OVER',
      sql: `select username, activity, start_date as "startDate", end_date as "endDate"
from (
  select u.*,
         row_number() over (partition by username order by start_date desc) as rn,
         count(*) over (partition by username) as cnt
  from user_activity u
) r
where rn = 2 or cnt = 1
order by username;`,
      verdict: 'equivalent',
      explanation: 'Numbers each user’s blocks from newest to oldest and counts them; keeps number 2, or the only block.',
      readability: 'The usual window-function solution: the rule reads directly as rn = 2 or cnt = 1.',
      performance: 'One sort per user instead of a subquery per row.',
      prefer: 'This in production; the reference to see what the window computes.',
    },
    {
      name: 'Second latest only',
      sql: `select u.username, u.activity, u.start_date as "startDate", u.end_date as "endDate"
from user_activity u
where (select count(*) from user_activity n where n.username = u.username and n.start_date > u.start_date) = 1
order by u.username;`,
      verdict: 'differs',
      differsOn: ['sample', 'year-boundary'],
      explanation: 'Without the single-activity rule, users with just one block (Lucia, Mara) disappear.',
      readability: 'Shorter, and right whenever every user has at least two blocks.',
      performance: 'One subquery per row instead of two.',
      prefer: 'The reference: the question asks for the only activity of single-activity users.',
    },
  ],
  debugging: [
    {
      name: 'Counting later-or-equal blocks',
      sql: `select u.username, u.activity, u.start_date as "startDate", u.end_date as "endDate"
from user_activity u
where (select count(*) from user_activity n where n.username = u.username and n.start_date >= u.start_date) = 1
   or (select count(*) from user_activity a where a.username = u.username) = 1
order by u.username;`,
      errorPattern: null,
      differsOn: ['sample', 'year-boundary'],
      what: 'No error, but the most recent block is returned instead of the second most recent.',
      where: 'The >= in the first subquery.',
      why: 'With >= each block counts itself, so a count of 1 means “nothing later”: the latest block.',
      diagnose: 'Nadia’s answer is Climbing, her newest block, rather than Sketching.',
      fix: 'Use strict > so the block itself is not counted.',
      prevent: 'When counting rows “after” this one, ask whether the row itself is included.',
    },
    {
      name: 'Unquoted camelCase column',
      sql: `select u.username, u.activity, u.startDate, u.endDate
from user_activity u;`,
      errorPattern: 'column u\\.startdate does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`u.startDate` in the SELECT list.',
      why: 'PostgreSQL folds unquoted names to lower case, so it looks for startdate, which is not a column; the stored columns are start_date and end_date.',
      diagnose: 'An error saying column u.startdate does not exist, in lower case.',
      fix: 'Select u.start_date and alias it as "startDate" in double quotes.',
      prevent: 'Use snake_case for stored names, and quote any output name that needs capitals.',
    },
  ],
  experiments: [
    {
      name: 'Lucia starts a second hobby',
      hypothesis: 'With a newer block, Lucia’s answer becomes her older block, Chess, through the main rule instead of the fallback.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into user_activity (username, activity, start_date, end_date) values ('lucia', 'Baking', '2025-04-08', '2025-04-12')"],
      why: 'Chess now has exactly one later block (Baking), and Lucia no longer has a single block.',
      conclusion: 'The row returned is the same, but a different part of the WHERE clause now keeps it.',
      changesResult: false,
    },
    {
      name: 'Owen logs a newer block',
      hypothesis: 'A third, newest block makes Pottery Owen’s second latest instead of Running.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into user_activity (username, activity, start_date, end_date) values ('owen', 'Kayaking', '2025-03-05', '2025-03-09')"],
      why: 'Pottery now has exactly one later block, while Running has two.',
      conclusion: '“Second latest” is relative: a new latest block shifts the answer by one.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A habit-tracking app wants to remind members of the hobby they did just before their current one.',
    statement: 'For each user return username, activity, startDate and endDate of their second most recent activity (by start date). A user with only one activity gets that activity instead. Any order is accepted.',
    objective: 'Pick the N-th latest row per group with a correlated count, plus a fallback for groups with one row.',
    assumptions: ['Most recent is decided by start_date; since a user’s blocks never overlap, end_date gives the same order.', 'A user never has two blocks with the same start date, because blocks do not overlap.'],
    intuition: 'The second latest block is the one that has exactly one block after it; a lone block has nothing to compete with and is taken as is.',
    construction: ['Read every block.', 'Count the same user’s blocks that start later.', 'Keep a block when that count is 1.', 'Also keep it when the user has only one block.', 'Rename the dates to "startDate" and "endDate".'],
    processing: 'FROM user_activity → WHERE (count of later blocks = 1 OR count of the user’s blocks = 1), each a correlated subquery → SELECT with quoted aliases → ORDER BY username.',
    complexity: 'Two correlated counts per row: O(n²) without an index; the window version sorts once, O(n log n).',
    mistakes: ['Using >= so the block counts itself and the latest is returned.', 'Forgetting users with only one activity.', 'Writing u.startDate unquoted in PostgreSQL.'],
    hints: ['How many of Nadia’s blocks start after Sketching?', 'What should happen for a user with one block?', 'What does PostgreSQL do with capital letters in an unquoted name?'],
    edgeCases: ['A user with one activity: that activity.', 'A user with exactly two: the older one.', 'Rows stored out of date order.', 'No activity logged: empty.'],
    postgresNotes: ['Output column names with capitals need double quotes in PostgreSQL, which folds unquoted names to lower case; MySQL keeps the case as written.', 'Both MySQL 8 and PostgreSQL support ROW_NUMBER() and COUNT(*) OVER for the window version.'],
    practice: 'Return each user’s third most recent activity, falling back to their oldest one when they have fewer than three.',
  },
};
