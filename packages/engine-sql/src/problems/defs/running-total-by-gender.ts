import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.gender, s.day,
       (select sum(t.score_points) from scores t where t.gender = s.gender and t.day <= s.day) as total
from scores s
order by s.gender, s.day;`;

export const runningTotalByGender: SqlProblemDef = {
  id: 'running-total-by-gender',
  title: 'Running points total for each team',
  catalogueIds: ['lc1308'],
  interpreted: false,
  area: 14,
  concepts: ['running total with a correlated SUM', 'a "same group, up to this day" condition', 'SUM() OVER (PARTITION BY … ORDER BY …) as the window version', 'ordering by two keys'],
  tables: [
    {
      name: 'scores',
      meaning: 'A two-team quiz league: each day one player from the women’s team and one from the men’s team may score points, and each team plays at most once per day.',
      columns: [
        { name: 'player_name', type: 'text', meaning: 'The player who scored for the team that day.' },
        { name: 'gender', type: 'text', primaryKey: true, meaning: "Which team scored: 'F' for the women’s team, 'M' for the men’s team." },
        { name: 'day', type: 'date', primaryKey: true, meaning: 'The quiz day the points were scored on.' },
        { name: 'score_points', type: 'integer', meaning: 'Points the team scored that day (zero is possible).' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Both teams play across New Year: the women reach 14, 23, 44 and 50, the men 11, 28 and 32, and 2026 days must keep adding to the 2025 totals.',
      rows: {
        scores: [
          ['Meera', 'F', '2025-12-29', 14],
          ['Ravi', 'M', '2025-12-30', 11],
          ['Ines', 'F', '2025-12-31', 9],
          ['Meera', 'F', '2026-01-01', 21],
          ['Jonas', 'M', '2026-01-01', 17],
          ['Ravi', 'M', '2026-01-02', 4],
          ['Tolu', 'F', '2026-01-03', 6],
        ],
      },
    },
    {
      id: 'leap-day-and-single-day',
      name: 'Leap day, a zero score, and a team with one day',
      why: 'The women play 28 Feb, the leap day 29 Feb with 0 points, and 1 Mar; the men play only once, so their running total is just that day’s points.',
      rows: {
        scores: [
          ['Anya', 'F', '2024-02-28', 12],
          ['Lena', 'F', '2024-02-29', 0],
          ['Anya', 'F', '2024-03-01', 8],
          ['Kofi', 'M', '2024-03-01', 5],
        ],
      },
    },
    {
      id: 'no-games',
      name: 'No games played',
      why: 'With no scoring days recorded there is no day to report a total for, so the answer is empty.',
      rows: { scores: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['gender', 'day', 'total'],
      rows: [['F', '2025-12-29', 14], ['F', '2025-12-31', 23], ['F', '2026-01-01', 44], ['F', '2026-01-03', 50], ['M', '2025-12-30', 11], ['M', '2026-01-01', 28], ['M', '2026-01-02', 32]],
    },
    'leap-day-and-single-day': {
      columns: ['gender', 'day', 'total'],
      rows: [['F', '2024-02-28', 12], ['F', '2024-02-29', 12], ['F', '2024-03-01', 20], ['M', '2024-03-01', 5]],
    },
    'no-games': {
      columns: ['gender', 'day', 'total'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the team and the day each output row describes.',
      why: 'The answer has one row per team per day it played, so these two columns identify the row.',
      how: "Each scores row gives one output row: ('F', 2025-12-29), ('M', 2025-12-30) and so on, seven in the sample.",
      alternatives: 'Selecting player_name too would add detail, but the question asks only for team, day and total.',
      tradeoff: 'Keeping the key columns only makes the running total the single computed value to check.',
      when: 'Any per-day running report where the day row itself is the unit of output.',
    },
    {
      line: 2,
      what: 'Adds up every score of the same team on this day or earlier.',
      why: 'A running total at a day is the sum of that team’s points up to and including that day.',
      how: "For ('F', 2026-01-01) the subquery sums 14 + 9 + 21 = 44; the men’s 17 points that day are not included because t.gender must match.",
      alternatives: 'sum(score_points) over (partition by gender order by day) gives the same value with a window function.',
      tradeoff: 'The subquery re-reads the team’s earlier rows for every row (quadratic), the window reads them once in order.',
      when: 'Running totals when window functions are unavailable or not yet taught.',
    },
    {
      line: 3,
      what: 'Reads every scoring day of both teams, calling the table `s`.',
      why: 'Every day a team played needs its own output row with its running total.',
      how: 'The sample has seven rows: four for the women and three for the men.',
      alternatives: 'Grouping first is unnecessary because (gender, day) is already the table’s key.',
      tradeoff: 'Reading the base table directly keeps one output row per key with no grouping step.',
      when: 'When the table already holds exactly one row per output row.',
    },
    {
      line: 4,
      what: 'Sorts by team and then by day, and ends the statement.',
      why: 'The question asks for gender ascending and then day ascending, and the key makes that order total.',
      how: "All 'F' rows come first, from 2025-12-29 up to 2026-01-03, then the 'M' rows from 2025-12-30.",
      alternatives: 'Ordering by day first would interleave the teams and make each running total harder to follow.',
      tradeoff: 'Since (gender, day) is unique there are no ties, so no extra tie-breaker is needed.',
      when: 'Whenever a running total is shown, sort by the group and then by the running order.',
    },
  ],
  alternatives: [
    {
      name: 'Window function SUM OVER',
      sql: `select gender, day,
       sum(score_points) over (partition by gender order by day) as total
from scores
order by gender, day;`,
      verdict: 'equivalent',
      explanation: 'The window restarts for each team and, ordered by day, sums from the team’s first day up to the current row.',
      readability: 'Shorter and says “running total” directly to anyone who knows window functions.',
      performance: 'One sorted pass instead of one subquery per row.',
      prefer: 'The window in production; the correlated subquery to understand what the window computes.',
    },
    {
      name: 'Strictly earlier days only',
      sql: `select s.gender, s.day,
       (select sum(t.score_points) from scores t where t.gender = s.gender and t.day < s.day) as total
from scores s
order by s.gender, s.day;`,
      verdict: 'differs',
      differsOn: ['sample', 'leap-day-and-single-day'],
      explanation: 'With < instead of <= each total leaves out the day itself, and a team’s first day shows NULL because nothing came before it.',
      readability: 'Differs from the reference by one character, which is exactly why it is easy to get wrong.',
      performance: 'The same.',
      prefer: 'The reference: the question says up to and including the day.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting to match the team',
      sql: `select s.gender, s.day,
       (select sum(t.score_points) from scores t where t.day <= s.day) as total
from scores s
order by s.gender, s.day;`,
      errorPattern: null,
      differsOn: ['sample', 'leap-day-and-single-day'],
      what: 'No error, but each total mixes both teams’ points.',
      where: 'The subquery’s WHERE has only the day condition.',
      why: 'Without t.gender = s.gender the subquery sums every team’s points up to that day.',
      diagnose: 'On the sample the women’s 2026-01-01 total is 72 instead of 44, which is more than the women ever scored.',
      fix: 'Add t.gender = s.gender to the subquery.',
      prevent: 'In a correlated running total, correlate on every grouping column, not only the order column.',
    },
    {
      name: 'Grouping by team only',
      sql: `select gender, day, sum(score_points) as total
from scores
group by gender
order by gender, day;`,
      errorPattern: 'column "scores\\.day" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`day` in the SELECT list with `group by gender`.',
      why: 'GROUP BY gender collapses each team to one row, so there is no single day to show; and a group total is not a running total anyway.',
      diagnose: 'An error saying day must appear in the GROUP BY clause or be used in an aggregate.',
      fix: 'Keep one row per day and compute the running total with a correlated subquery or a window.',
      prevent: 'A running total keeps every row; reach for a per-row computation, not GROUP BY.',
    },
  ],
  experiments: [
    {
      name: 'The men play one more day',
      hypothesis: 'A new men’s day adds one row whose total is 32 plus the new points, and the women’s totals do not move.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into scores (player_name, gender, day, score_points) values ('Jonas', 'M', '2026-01-04', 10)"],
      why: 'Only rows with gender M and day on or after 2026-01-04 include the new points, and only the new row qualifies.',
      conclusion: 'A running total changes only for the same group on or after the changed day.',
      changesResult: true,
    },
    {
      name: 'Swap the subquery for the window',
      hypothesis: 'SUM() OVER (PARTITION BY gender ORDER BY day) returns exactly the same totals.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select gender, day,
       sum(score_points) over (partition by gender order by day) as total
from scores
order by gender, day;`,
      why: 'The default window frame runs from the partition’s first row to the current row, which is the <= day condition.',
      conclusion: 'The correlated subquery is the long-hand meaning of the windowed SUM.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A quiz league pits a women’s team against a men’s team. The scoreboard wants each team’s cumulative points after every day it played.',
    statement: 'Return gender, day and total, where total is the sum of that team’s score_points on all its days up to and including that day. Order by gender ascending, then day ascending.',
    objective: 'Build a running total per group with a correlated subquery and recognise it as the windowed SUM.',
    assumptions: ['Each team plays at most once per day, since (gender, day) is the key.', 'Up to and including the day: the day’s own points are part of its total.'],
    intuition: 'For each row, look back over the same team’s rows with a day on or before this one and add their points.',
    construction: ['Read every scores row.', 'For each row, sum score_points of rows with the same gender and day <= this day.', 'Select gender, day and that sum.', 'Order by gender, then day.'],
    processing: 'FROM scores → for each row, run the correlated subquery (same gender, earlier or same day) → SELECT → ORDER BY gender, day.',
    complexity: 'The subquery scans the table per row: O(n²) without an index; the window form sorts once, O(n log n).',
    mistakes: ['Using < instead of <= and leaving the day itself out.', 'Not correlating on gender, which mixes both teams.', 'Using GROUP BY, which gives one total per team instead of one per day.'],
    hints: ['Which rows of the table contribute to the women’s total on their third day?', 'What two conditions pick exactly those rows?', 'What window frame does SUM OVER (ORDER BY day) use by default?'],
    edgeCases: ['A team with only one day: total equals that day’s points.', 'A day with 0 points: total repeats the previous one.', 'Days across a month or year boundary keep accumulating.', 'No games: empty.'],
    postgresNotes: ['MySQL 8 and PostgreSQL both support SUM() OVER; older MySQL solutions used user variables (@total := @total + x), which PostgreSQL does not have.', 'day is not a reserved word in PostgreSQL, so the column needs no quoting.'],
    practice: 'Also return each team’s running total of days played, using the same correlated pattern with count(*).',
  },
};
