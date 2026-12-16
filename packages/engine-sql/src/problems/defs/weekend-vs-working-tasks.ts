import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select sum(case when extract(isodow from submit_date) in (6, 7) then 1 else 0 end) as weekend_cnt,
       sum(case when extract(isodow from submit_date) in (6, 7) then 0 else 1 end) as working_cnt
from tasks;`;

export const weekendVsWorkingTasks: SqlProblemDef = {
  id: 'weekend-vs-working-tasks',
  title: 'Tasks handed in at the weekend versus on working days',
  catalogueIds: ['lc2298'],
  interpreted: false,
  area: 9,
  concepts: ['day of the week with EXTRACT(ISODOW …)', 'counting with SUM(CASE …)', 'aggregate with no GROUP BY returns one row', 'SUM of nothing is NULL'],
  tables: [
    {
      name: 'tasks',
      meaning: 'Assignments handed in by students of an online coding bootcamp; one row per submitted task.',
      columns: [
        { name: 'task_id', type: 'integer', primaryKey: true, meaning: 'Task number, unique for every submission.' },
        { name: 'assignee_id', type: 'integer', meaning: 'The student who submitted the task.' },
        { name: 'submit_date', type: 'date', meaning: 'The calendar day the task was handed in.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Eight submissions in November 2025: three on a Saturday or Sunday and five on Monday to Friday, including a Friday right before a weekend.',
      rows: {
        tasks: [
          [1, 14, '2025-11-01'],
          [2, 9, '2025-11-02'],
          [3, 14, '2025-11-03'],
          [4, 22, '2025-11-05'],
          [5, 9, '2025-11-07'],
          [6, 31, '2025-11-08'],
          [7, 22, '2025-11-12'],
          [8, 14, '2025-11-14'],
        ],
      },
    },
    {
      id: 'month-edges',
      name: 'Weekends across month ends',
      why: 'Saturday 29 and Sunday 30 November, then Monday 1 December; Saturday 28 February 2026 and Sunday 1 March. Only the Monday counts as a working day.',
      rows: {
        tasks: [
          [40, 5, '2025-11-29'],
          [41, 6, '2025-11-30'],
          [42, 5, '2025-12-01'],
          [43, 7, '2026-02-28'],
          [44, 6, '2026-03-01'],
        ],
      },
    },
    {
      id: 'no-tasks',
      name: 'Nothing submitted yet',
      why: 'With no tasks the aggregate still returns one row, but SUM over no rows is NULL, so both counts come back as NULL.',
      rows: { tasks: [] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['weekend_cnt', 'working_cnt'],
      rows: [[3, 5]],
    },
    'month-edges': {
      columns: ['weekend_cnt', 'working_cnt'],
      rows: [[4, 1]],
    },
    'no-tasks': {
      columns: ['weekend_cnt', 'working_cnt'],
      rows: [[null, null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Counts the tasks handed in on a Saturday or a Sunday.',
      why: 'Each weekend task should add 1 and every other task 0, so the sum is the weekend count.',
      how: 'ISODOW numbers Monday 1 to Sunday 7; 1 November 2025 is a Saturday (6) and 2 November a Sunday (7), so the sample sums to 3.',
      alternatives: 'count(*) filter (where extract(isodow from submit_date) in (6, 7)) counts the same rows, but gives 0 instead of NULL on an empty table.',
      tradeoff: 'SUM(CASE …) matches the source’s behaviour on an empty table; COUNT … FILTER is shorter and never NULL.',
      when: 'Counting rows that meet a condition while also counting other rows in the same pass.',
    },
    {
      line: 2,
      what: 'Counts the remaining tasks, the ones handed in Monday to Friday.',
      why: 'Every task is either weekend or working, so the CASE simply swaps the 1 and the 0.',
      how: 'In the sample tasks 3, 4, 5, 7 and 8 fall on Monday to Friday, so the sum is 5.',
      alternatives: 'extract(isodow from submit_date) between 1 and 5 spells out the working days directly.',
      tradeoff: 'Reusing the same test with swapped results guarantees the two counts always add up to the total.',
      when: 'Splitting rows into two complementary buckets.',
    },
    {
      line: 3,
      what: 'Reads every task and ends the statement, with no GROUP BY.',
      why: 'The answer is one row for the whole table, so all tasks form one group.',
      how: 'All eight sample tasks feed both sums, giving the single row (3, 5).',
      alternatives: 'GROUP BY on a weekend flag would give one row per bucket, as rows instead of columns.',
      tradeoff: 'No GROUP BY means exactly one row, even when the table is empty.',
      when: 'Summaries that must always return one row of totals.',
    },
  ],
  alternatives: [
    {
      name: 'COUNT with FILTER',
      sql: `select count(*) filter (where extract(isodow from submit_date) in (6, 7)) as weekend_cnt,
       count(*) filter (where extract(isodow from submit_date) not in (6, 7)) as working_cnt
from tasks;`,
      verdict: 'differs',
      differsOn: ['no-tasks'],
      explanation: 'COUNT of no rows is 0 while SUM of no rows is NULL, so on an empty table this returns (0, 0) instead of (NULL, NULL).',
      readability: 'Reads like the question: count the tasks where the day is a weekend day.',
      performance: 'The same single pass.',
      prefer: 'This when a zero is the more useful answer for an empty table; the reference to match the source exactly.',
    },
    {
      name: 'Day names with to_char',
      sql: `select sum(case when to_char(submit_date, 'ID') in ('6', '7') then 1 else 0 end) as weekend_cnt,
       sum(case when to_char(submit_date, 'ID') in ('6', '7') then 0 else 1 end) as working_cnt
from tasks;`,
      verdict: 'equivalent',
      explanation: "to_char with the 'ID' pattern gives the ISO day number as text, 6 for Saturday and 7 for Sunday.",
      readability: 'Less obvious than EXTRACT, because the result is text.',
      performance: 'Formatting text is a little slower than extracting a number.',
      prefer: 'EXTRACT; to_char is useful when the day name itself is wanted.',
    },
  ],
  debugging: [
    {
      name: 'MySQL WEEKDAY()',
      sql: `select sum(case when weekday(submit_date) in (5, 6) then 1 else 0 end) as weekend_cnt,
       sum(case when weekday(submit_date) in (5, 6) then 0 else 1 end) as working_cnt
from tasks;`,
      errorPattern: 'function weekday\\(date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`weekday(submit_date)`.',
      why: 'WEEKDAY() is a MySQL function (Monday 0 to Sunday 6); PostgreSQL has no function by that name.',
      diagnose: 'An error saying function weekday(date) does not exist.',
      fix: 'Use extract(isodow from submit_date) and test for 6 and 7.',
      prevent: 'Translate MySQL date helpers to EXTRACT, and check which numbering each one uses.',
    },
    {
      name: 'Mixing up day numbering',
      sql: `select sum(case when extract(dow from submit_date) in (5, 6) then 1 else 0 end) as weekend_cnt,
       sum(case when extract(dow from submit_date) in (5, 6) then 0 else 1 end) as working_cnt
from tasks;`,
      errorPattern: null,
      differsOn: ['sample', 'month-edges'],
      what: 'No error, but Fridays count as weekend and Sundays as working days.',
      where: '`extract(dow …) in (5, 6)`.',
      why: 'DOW numbers Sunday 0 to Saturday 6, so 5 is Friday; the numbers were copied from MySQL’s WEEKDAY, which starts at Monday 0.',
      diagnose: 'The counts look plausible, so check a known Sunday: 2 November 2025 is counted as a working day.',
      fix: 'With DOW use (0, 6); with ISODOW use (6, 7).',
      prevent: 'Check one Saturday and one Sunday by hand whenever you write a day-of-week test.',
    },
  ],
  experiments: [
    {
      name: 'A Sunday submission arrives',
      hypothesis: 'Adding a task dated Sunday 9 November 2025 raises weekend_cnt from 3 to 4 and leaves working_cnt at 5.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into tasks (task_id, assignee_id, submit_date) values (9, 31, '2025-11-09')"],
      changesResult: true,
      why: 'ISODOW of a Sunday is 7, so the new row adds 1 to the weekend sum and 0 to the working sum.',
      conclusion: 'Each task lands in exactly one of the two counts.',
    },
    {
      name: 'DOW with (0, 6) instead of ISODOW with (6, 7)',
      hypothesis: 'Both numberings pick out Saturday and Sunday, so the result does not change.',
      caseId: 'month-edges',
      before: REFERENCE,
      after: `select sum(case when extract(dow from submit_date) in (0, 6) then 1 else 0 end) as weekend_cnt,
       sum(case when extract(dow from submit_date) in (0, 6) then 0 else 1 end) as working_cnt
from tasks;`,
      changesResult: false,
      why: 'DOW calls Sunday 0 and Saturday 6; ISODOW calls them 7 and 6. The same days are selected either way.',
      conclusion: 'Any numbering works as long as the numbers match it.',
    },
  ],
  teaching: {
    scenario: 'A coding bootcamp wants to know how much of its students’ work is handed in at the weekend, to decide whether mentors should be on call on Saturdays and Sundays.',
    statement: 'Return one row with two columns: weekend_cnt, the number of tasks submitted on a Saturday or Sunday, and working_cnt, the number of tasks submitted on any other day.',
    objective: 'Find the day of the week of a date in PostgreSQL and count two complementary buckets in one aggregate row.',
    assumptions: ['Saturday and Sunday are the weekend; Monday to Friday are working days, holidays ignored.', 'With no tasks, both sums are NULL, as SUM over no rows is in both MySQL and PostgreSQL.'],
    intuition: 'Look at each task’s date, decide weekend or not, and add 1 to the right counter. SUM of a 1-or-0 CASE does exactly that.',
    construction: ['Get the ISO day number with extract(isodow from submit_date).', 'Turn "is 6 or 7" into 1 or 0 with CASE.', 'Sum it for weekend_cnt.', 'Sum the opposite for working_cnt.'],
    processing: 'FROM tasks → no WHERE or GROUP BY, so all rows form one group → the two SUM(CASE …) values → SELECT returns one row.',
    complexity: 'One pass over the table: O(n), with constant work per row.',
    mistakes: ['Using MySQL WEEKDAY() or DAYOFWEEK().', 'Mixing DOW numbering (Sunday 0) with ISODOW numbering (Sunday 7).', 'Expecting 0 rather than NULL from SUM on an empty table.'],
    hints: ['What number does extract(isodow …) give for a Sunday?', 'How can a CASE turn a condition into something SUM can add?', 'What does SUM return when there are no rows at all?'],
    edgeCases: ['Weekends that straddle a month end.', 'A Friday right before a weekend is a working day.', 'All tasks on working days: weekend_cnt is 0.', 'No tasks: one row of NULLs.'],
    postgresNotes: ['MySQL’s WEEKDAY(d) (Monday 0) and DAYOFWEEK(d) (Sunday 1) become extract(isodow from d) (Monday 1 … Sunday 7) or extract(dow from d) (Sunday 0 … Saturday 6).', 'MySQL can sum a condition directly, as in SUM(WEEKDAY(d) IN (5, 6)); PostgreSQL needs CASE because booleans are not numbers.'],
    practice: 'Also return the share of tasks handed in at the weekend, as a percentage rounded to one decimal.',
  },
};
