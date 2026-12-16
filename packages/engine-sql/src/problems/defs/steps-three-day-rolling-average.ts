import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select d.user_id, d.steps_date,
       round((d.steps_count + p1.steps_count + p2.steps_count) / 3.0, 2) as rolling_average
from steps d
join steps p1 on p1.user_id = d.user_id and p1.steps_date = d.steps_date - 1
join steps p2 on p2.user_id = d.user_id and p2.steps_date = d.steps_date - 2
order by d.user_id, d.steps_date;`;

export const stepsThreeDayRollingAverage: SqlProblemDef = {
  id: 'steps-three-day-rolling-average',
  title: 'Three-day rolling average of daily steps',
  catalogueIds: ['lc2854'],
  interpreted: false,
  area: 12,
  concepts: ['self-join on date arithmetic', 'date minus integer is a date', 'only complete three-day windows', 'numeric division and ROUND'],
  tables: [
    {
      name: 'steps',
      meaning: 'Daily step totals synced from the wristbands of a workplace fitness challenge; a missing date means the band did not sync that day.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The participant whose band recorded the steps.' },
        { name: 'steps_count', type: 'integer', meaning: 'Total steps the participant walked that day.' },
        { name: 'steps_date', type: 'date', primaryKey: true, meaning: 'The calendar day the total belongs to.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 11 has five days in a row across the March–April edge, user 12 misses 30 March so only 2 April has a full window, and user 13 has just two days and gets nothing.',
      rows: {
        steps: [
          [11, 8200, '2025-03-29'],
          [11, 10450, '2025-03-30'],
          [11, 6900, '2025-03-31'],
          [11, 12010, '2025-04-01'],
          [11, 9300, '2025-04-02'],
          [12, 4300, '2025-03-28'],
          [12, 5100, '2025-03-29'],
          [12, 6200, '2025-03-31'],
          [12, 5850, '2025-04-01'],
          [12, 7000, '2025-04-02'],
          [13, 3000, '2025-04-01'],
          [13, 3500, '2025-04-02'],
        ],
      },
    },
    {
      id: 'calendar-edges',
      name: 'Year end, leap day and a non-leap February',
      why: 'User 21 crosses New Year and rounds 5925.666… up to 5925.67; in 2023 27 Feb, 28 Feb and 1 Mar are consecutive for user 22, but in 2024 user 23 is missing 29 Feb, so that window is incomplete.',
      rows: {
        steps: [
          [21, 7000, '2024-12-30'],
          [21, 7001, '2024-12-31'],
          [21, 7003, '2025-01-01'],
          [21, 11111, '2024-02-28'],
          [21, 2222, '2024-02-29'],
          [21, 4444, '2024-03-01'],
          [22, 5000, '2023-02-27'],
          [22, 5000, '2023-02-28'],
          [22, 5000, '2023-03-01'],
          [23, 9000, '2024-02-27'],
          [23, 9000, '2024-02-28'],
          [23, 9000, '2024-03-01'],
        ],
      },
    },
    {
      id: 'no-complete-window',
      name: 'Nobody synced three days in a row',
      why: 'User 31 synced every other day and user 32 only twice, so although each has three or more rows, no day has both previous days: the answer is empty.',
      rows: {
        steps: [
          [31, 6400, '2025-05-01'],
          [31, 7100, '2025-05-03'],
          [31, 6900, '2025-05-05'],
          [31, 7300, '2025-05-07'],
          [32, 2500, '2025-05-10'],
          [32, 2700, '2025-05-11'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'steps_date', 'rolling_average'],
      rows: [[11, '2025-03-31', '8516.67'], [11, '2025-04-01', '9786.67'], [11, '2025-04-02', '9403.33'], [12, '2025-04-02', '6350.00']],
    },
    'calendar-edges': {
      columns: ['user_id', 'steps_date', 'rolling_average'],
      rows: [[21, '2024-03-01', '5925.67'], [21, '2025-01-01', '7001.33'], [22, '2023-03-01', '5000.00']],
    },
    'no-complete-window': {
      columns: ['user_id', 'steps_date', 'rolling_average'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the participant and the day the three-day window ends on.',
      why: 'Each answer row is one user and one day whose window is complete, so both come from the alias d.',
      how: 'For user 11 the rows end on 2025-03-31, 2025-04-01 and 2025-04-02; 29 and 30 March lack two earlier days.',
      alternatives: 'p2.steps_date + 2 would name the same day, but d.steps_date says plainly that d is the last day.',
      tradeoff: 'Taking the columns from the window’s last day keeps the reading simple and the join roles clear.',
      when: 'Any report keyed on the end of a trailing window.',
    },
    {
      line: 2,
      what: 'Averages the three daily totals and rounds the average to two decimals.',
      why: 'The rolling average is the sum of the three days divided by three; 3.0 makes the division numeric.',
      how: 'User 11 on 2025-03-31: (6900 + 10450 + 8200) / 3.0 = 8516.666…, rounded to 8516.67.',
      alternatives: 'avg(steps_count) over a three-row window does the averaging, but then a date check is still needed.',
      tradeoff: 'Spelling out three columns is explicit and exact; a window function scales to longer windows more easily.',
      when: 'Short, fixed windows where each day can be joined in by name.',
    },
    {
      line: 3,
      what: 'Reads each daily row as the candidate last day d of a window.',
      why: 'Every day could close a window; the joins that follow decide whether its window is complete.',
      how: 'The sample has twelve rows, so twelve candidate window ends before the joins filter them.',
      alternatives: 'Starting from the earliest day and joining the next two forward would give the same windows, keyed differently.',
      tradeoff: 'Anchoring on the last day matches the output’s steps_date column directly.',
      when: 'Trailing windows reported against the day they end.',
    },
    {
      line: 4,
      what: 'Finds the same user’s row for the day before d.',
      why: 'An inner join drops d when the previous calendar day has no row, which enforces consecutive days.',
      how: 'd.steps_date − 1 is a date in PostgreSQL: 2025-04-01 − 1 is 2025-03-31, so month ends need no special case. User 12’s 31 March finds no 30 March and is dropped.',
      alternatives: "d.steps_date - interval '1 day' gives a timestamp that also compares correctly with a date column.",
      tradeoff: 'Integer subtraction keeps the date type; the interval form is more portable to other databases.',
      when: 'Matching a row with its neighbour on a calendar, not on row position.',
    },
    {
      line: 5,
      what: 'Finds the same user’s row for two days before d.',
      why: 'The window is only complete when the day two days earlier exists too.',
      how: 'User 12’s 2 April finds 31 March here, so it passes with (7000 + 5850 + 6200) / 3.0 = 6350.00; its 1 April is dropped because 30 March is missing.',
      alternatives: 'A correlated count of rows between d.steps_date − 2 and d.steps_date equal to 3 expresses the same test.',
      tradeoff: 'Two joins are cheap for a three-day window but grow awkward for seven or thirty days.',
      when: 'Fixed small windows where completeness matters.',
    },
    {
      line: 6,
      what: 'Sorts by user and then by day, and ends the statement.',
      why: 'The question fixes this order, and the key (user_id, steps_date) makes it fully deterministic.',
      how: 'User 11’s three rows come first in date order, then user 12’s single row for 2025-04-02.',
      alternatives: 'order by 1, 2 sorts by column position, which is shorter but breaks if the select list changes.',
      tradeoff: 'Named columns are clearer and survive edits to the select list.',
      when: 'Whenever the expected output order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'Window average with a date check',
      sql: `select user_id, steps_date, rolling_average
from (
  select user_id, steps_date,
         round(avg(steps_count) over (partition by user_id order by steps_date rows between 2 preceding and current row), 2) as rolling_average,
         lag(steps_date, 2) over (partition by user_id order by steps_date) as two_rows_back
  from steps
) t
where steps_date - two_rows_back = 2
order by user_id, steps_date;`,
      verdict: 'equivalent',
      explanation: 'The window averages each row with the two rows before it; the row two back must be exactly two calendar days earlier, which proves the three rows are consecutive days.',
      readability: 'Scales to longer windows by changing two numbers, but needs a derived table to filter on the window results.',
      performance: 'One sort per user instead of two index lookups per row.',
      prefer: 'For long windows (7 or 30 days); the self-join for a short window that the trace can draw.',
    },
    {
      name: 'Three rows instead of three days',
      sql: `select user_id, steps_date, rolling_average
from (
  select user_id, steps_date,
         round(avg(steps_count) over (partition by user_id order by steps_date rows between 2 preceding and current row), 2) as rolling_average,
         lag(steps_date, 2) over (partition by user_id order by steps_date) as two_rows_back
  from steps
) t
where two_rows_back is not null
order by user_id, steps_date;`,
      verdict: 'differs',
      differsOn: ['sample', 'calendar-edges', 'no-complete-window'],
      explanation: 'It only checks that two earlier rows exist, so a window that skips a missing day is averaged as if it were complete.',
      readability: 'Simpler, and wrong whenever a band failed to sync.',
      performance: 'Same as the window version.',
      prefer: 'The reference: the source defines the window on calendar days.',
    },
  ],
  debugging: [
    {
      name: 'Integer division',
      sql: `select d.user_id, d.steps_date,
       round((d.steps_count + p1.steps_count + p2.steps_count) / 3, 2) as rolling_average
from steps d
join steps p1 on p1.user_id = d.user_id and p1.steps_date = d.steps_date - 1
join steps p2 on p2.user_id = d.user_id and p2.steps_date = d.steps_date - 2
order by d.user_id, d.steps_date;`,
      errorPattern: null,
      differsOn: ['sample', 'calendar-edges'],
      what: 'No error; averages lose their fractions, so 8516.67 becomes 8516.00.',
      where: '`/ 3` divides an integer sum by an integer.',
      why: 'PostgreSQL integer division truncates before ROUND ever sees the decimals.',
      diagnose: 'Every average ends in .00 even when the sum is not a multiple of three.',
      fix: 'Divide by 3.0 or cast the sum to numeric.',
      prevent: 'Make one side of every average-by-hand division numeric.',
    },
    {
      name: 'MySQL DATEDIFF',
      sql: `select d.user_id, d.steps_date,
       round((d.steps_count + p1.steps_count + p2.steps_count) / 3.0, 2) as rolling_average
from steps d
join steps p1 on p1.user_id = d.user_id and datediff(d.steps_date, p1.steps_date) = 1
join steps p2 on p2.user_id = d.user_id and datediff(d.steps_date, p2.steps_date) = 2
order by d.user_id, d.steps_date;`,
      errorPattern: 'function datediff\\(date, date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`datediff(d.steps_date, p1.steps_date)`.',
      why: 'DATEDIFF is MySQL’s; in PostgreSQL subtracting two dates already gives the number of days.',
      diagnose: 'An error saying function datediff(date, date) does not exist.',
      fix: 'Write `p1.steps_date = d.steps_date - 1` (or `d.steps_date - p1.steps_date = 1`).',
      prevent: 'Use date arithmetic directly in PostgreSQL.',
    },
  ],
  experiments: [
    {
      name: 'User 12’s missing day finally syncs',
      hypothesis: 'Adding 30 March for user 12 completes three more windows, ending 30 March, 31 March and 1 April.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into steps (user_id, steps_count, steps_date) values (12, 4800, '2025-03-30')"],
      why: 'Both joins now succeed for 30 March (29 and 28 March), 31 March (30 and 29 March) and 1 April (31 and 30 March).',
      conclusion: 'A single missing day removes every window that would have covered it.',
      changesResult: true,
    },
    {
      name: 'Interval arithmetic instead of integer days',
      hypothesis: "Using - interval '1 day' and '2 days' gives the same rows, because a timestamp at midnight compares equal to the date.",
      caseId: 'calendar-edges',
      before: REFERENCE,
      after: `select d.user_id, d.steps_date,
       round((d.steps_count + p1.steps_count + p2.steps_count) / 3.0, 2) as rolling_average
from steps d
join steps p1 on p1.user_id = d.user_id and p1.steps_date = d.steps_date - interval '1 day'
join steps p2 on p2.user_id = d.user_id and p2.steps_date = d.steps_date - interval '2 days'
order by d.user_id, d.steps_date;`,
      why: 'Both forms step back by whole calendar days, including over New Year and leap day.',
      conclusion: 'Date minus integer and date minus interval agree; pick whichever reads better.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A company fitness challenge wants to smooth out noisy daily step counts, so each participant’s dashboard shows a three-day rolling average once three days in a row have synced.',
    statement: 'For each user and day, return user_id, steps_date and rolling_average: the average of that day’s steps and the two previous calendar days’ steps, rounded to two decimals. Only report days where all three days exist. Order by user_id and then steps_date.',
    objective: 'Join each day to the two calendar days before it, so only complete windows survive, and average the three totals with numeric division.',
    assumptions: ['The three days must be consecutive calendar days, not merely three consecutive rows (confirmed on the doocs page’s example).', 'Rounding is to two decimals, half away from zero, as PostgreSQL’s numeric ROUND does.', 'Each user has at most one row per day (the key).'],
    intuition: 'A day has a rolling average only if “yesterday” and “the day before yesterday” are also on file; an inner join to each of those days throws away every incomplete window for free.',
    construction: ['Call the steps table d for the last day of the window.', 'Inner-join the same user’s row for d.steps_date − 1.', 'Inner-join the same user’s row for d.steps_date − 2.', 'Add the three counts, divide by 3.0 and round to 2 decimals.', 'Order by user_id, steps_date.'],
    processing: 'FROM steps d → JOIN the previous day → JOIN the day before that (rows without both vanish) → SELECT the rounded average → ORDER BY user and date.',
    complexity: 'With the (user_id, steps_date) key each join is an index lookup: about O(n log n) for n rows.',
    mistakes: ['Treating three rows as three days, ignoring gaps.', 'Integer division that drops the decimals.', 'Using MySQL’s DATEDIFF or DATE_SUB.'],
    hints: ['Which two other rows must exist for a day to have an average?', 'What is DATE \'2025-04-01\' − 1 in PostgreSQL?', 'What does 25550 / 3 give with integers?'],
    edgeCases: ['A gap of one day breaks every window over it.', 'Month and year ends and 29 February.', 'Users with fewer than three days: no rows.', 'Sums that are not multiples of three: rounding.'],
    postgresNotes: ['MySQL’s DATEDIFF and DATE_SUB become plain date subtraction in PostgreSQL: date − integer is a date and date − date is a number of days.', 'PostgreSQL ROUND(x, n) needs a numeric argument, and integer / integer truncates; divide by 3.0 so the average is numeric.'],
    practice: 'Change the window to seven days and report the weekly rolling average only for complete weeks.',
  },
};
