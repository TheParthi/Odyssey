import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select event_day as day, emp_id,
       sum(out_time - in_time) as total_time
from employees
group by event_day, emp_id
order by event_day, emp_id;`;

export const workTime: SqlProblemDef = {
  id: 'work-time',
  title: 'Time each employee spent in the office per day',
  catalogueIds: ['tuf69', 'lc1741'],
  interpreted: true,
  area: 9,
  concepts: ['arithmetic inside an aggregate', 'SUM per group', 'GROUP BY two columns', 'renaming a column'],
  tables: [
    {
      name: 'employees',
      meaning: 'One row per visit to the office: an employee enters at in_time and leaves at out_time, both in minutes after midnight. An employee may visit several times a day.',
      columns: [
        { name: 'emp_id', type: 'integer', meaning: 'The employee.' },
        { name: 'event_day', type: 'date', meaning: 'The day of the visit.' },
        { name: 'in_time', type: 'integer', meaning: 'Minute of the day they came in.' },
        { name: 'out_time', type: 'integer', meaning: 'Minute of the day they left; always later than in_time.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Employee 1 visits twice on 2026-11-28, so the two visits’ durations must be added: 28 + 145 = 173 minutes.',
      rows: {
        employees: [
          [1, '2026-11-28', 4, 32],
          [1, '2026-11-28', 55, 200],
          [1, '2026-12-03', 1, 42],
          [2, '2026-11-28', 3, 33],
          [2, '2026-12-09', 47, 74],
        ],
      },
    },
    {
      id: 'same-day',
      name: 'Two people, one day',
      why: 'Two employees on the same day must stay separate rows, even though their visits overlap in time.',
      rows: {
        employees: [
          [7, '2026-12-01', 540, 600],
          [8, '2026-12-01', 550, 610],
          [7, '2026-12-01', 660, 720],
        ],
      },
    },
    {
      id: 'empty',
      name: 'Nobody came in',
      why: 'No visits were recorded, so there is nothing to sum: an empty result.',
      rows: { employees: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['day', 'emp_id', 'total_time'],
      rows: [['2026-11-28', 1, 173], ['2026-11-28', 2, 30], ['2026-12-03', 1, 41], ['2026-12-09', 2, 27]],
    },
    'same-day': {
      columns: ['day', 'emp_id', 'total_time'],
      rows: [['2026-12-01', 7, 120], ['2026-12-01', 8, 60]],
    },
    empty: {
      columns: ['day', 'emp_id', 'total_time'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the day (renamed to day) and the employee.',
      why: 'The report is per employee per day, and calls the date column day.',
      how: '`as day` only changes the output column’s name; the grouping still uses event_day.',
      alternatives: 'Keep the name event_day if nothing asks for another.',
      tradeoff: 'An alias costs nothing and matches the requested output exactly.',
      when: 'Whenever the output must use a particular column name.',
    },
    {
      line: 2,
      what: 'Adds up the minutes of every visit in the group.',
      why: 'Total time is the sum of each visit’s length.',
      how: 'out_time - in_time is computed for each row first, then SUM adds those per group. Employee 1 on 2026-11-28: (32 - 4) + (200 - 55) = 28 + 145 = 173.',
      alternatives: '`sum(out_time) - sum(in_time)` gives the same number, because subtraction distributes over a sum.',
      tradeoff: 'Subtracting per row says what is meant (“length of each visit”); the other form is a correct algebra trick.',
      when: 'Totals of a value computed from each row.',
    },
    {
      line: 3,
      what: 'Reads every recorded visit.',
      why: 'Each visit contributes its own duration.',
      how: 'All five sample rows reach grouping.',
      alternatives: 'A WHERE could restrict to one week.',
      tradeoff: 'Filtering first gives a smaller, period-specific report.',
      when: 'Summaries over event rows.',
    },
    {
      line: 4,
      what: 'Makes one group per day and employee.',
      why: 'Visits of the same person on the same day must be added together.',
      how: 'The sample’s five rows become four groups: employee 1 has two visits on 2026-11-28 in one group.',
      alternatives: 'Group by emp_id only for a total over all days.',
      tradeoff: 'Group at the level the report is read at.',
      when: 'Per-entity-per-period totals.',
    },
    {
      line: 5,
      what: 'Sorts by day, then employee, and ends the statement.',
      why: 'A chronological report is easiest to read.',
      how: 'Applied to the four grouped rows.',
      alternatives: 'Sort by total_time descending to see the longest days first.',
      tradeoff: 'Chronological versus ranked.',
      when: 'Daily reports read in time order.',
    },
  ],
  alternatives: [
    {
      name: 'Subtract the sums',
      sql: `select event_day as day, emp_id,
       sum(out_time) - sum(in_time) as total_time
from employees
group by event_day, emp_id
order by event_day, emp_id;`,
      verdict: 'equivalent',
      explanation: 'Adding the leave times and subtracting the added arrival times gives the same total as adding each visit’s length.',
      readability: 'Correct, but hides the idea of “length of a visit”.',
      performance: 'Two sums instead of one; no practical difference.',
      prefer: 'The reference for clarity.',
    },
    {
      name: 'Longest visit instead of total',
      sql: `select event_day as day, emp_id,
       max(out_time - in_time) as total_time
from employees
group by event_day, emp_id
order by event_day, emp_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'same-day'],
      explanation: 'Returns the longest single visit. It agrees only where a person visited once that day; employee 1 on 2026-11-28 and employee 7 on 2026-12-01 visited twice.',
      readability: 'Same shape, a different question.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Grouping by the alias of an expression',
      sql: `select event_day as day, emp_id, sum(out_time - in_time) as total_time
from employees
group by day, emp_id, total_time;`,
      errorPattern: 'aggregate functions are not allowed in GROUP BY',
      what: 'PostgreSQL refuses the statement.',
      where: 'GROUP BY `total_time`.',
      why: 'total_time is the SUM; grouping by an aggregate is circular, because the sum is computed from the groups.',
      diagnose: 'The message says aggregates are not allowed in GROUP BY.',
      fix: 'Group by event_day, emp_id only.',
      prevent: 'Group by the columns that identify a row of the answer, never by what you compute from them.',
    },
    {
      name: 'Only the first visit counted',
      sql: `select event_day as day, emp_id,
       min(out_time) - min(in_time) as total_time
from employees
group by event_day, emp_id
order by event_day, emp_id;`,
      errorPattern: null,
      differsOn: ['sample', 'same-day'],
      what: 'No error; days with two visits come out too short.',
      where: '`min(out_time) - min(in_time)`.',
      why: 'MIN keeps only the earliest times, so the later visit is dropped.',
      diagnose: 'Check a group with two visits by hand.',
      fix: 'Sum the per-visit durations.',
      prevent: 'Ask which aggregate matches the question: “total” is SUM.',
    },
  ],
  experiments: [
    {
      name: 'Per visit, before grouping',
      hypothesis: 'Without GROUP BY, each visit appears with its own duration.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select event_day as day, emp_id, out_time - in_time as minutes
from employees
order by event_day, emp_id, in_time;`,
      why: 'Five rows instead of four: employee 1’s two visits on 2026-11-28 show 28 and 145.',
      conclusion: 'Grouping adds the visits together.',
      changesResult: true,
    },
    {
      name: 'A third visit',
      hypothesis: 'Another 10-minute visit for employee 2 on 2026-11-28 adds 10 to that one total.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employees (emp_id, event_day, in_time, out_time) values (2, '2026-11-28', 100, 110)"],
      why: 'Employee 2 on 2026-11-28 goes from 30 to 40 minutes.',
      conclusion: 'Each visit contributes exactly its own length.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'An office badge system records every entry and exit; HR wants each employee’s total time in the building per day.',
    statement: 'For every employee and day, return the day (named day), the employee id and the total minutes spent in the office (named total_time), sorted by day then employee.',
    objective: 'Compute a value per row, then add it up per group of two columns.',
    assumptions: ['out_time is always later than in_time on the same row.', 'Times are minutes after midnight.'],
    intuition: 'Work out how long each visit lasted, then add up the visits of the same person on the same day.',
    construction: ['Compute out_time - in_time per row.', 'Group by event_day, emp_id.', 'SUM the durations.', 'Rename and sort.'],
    processing: 'Logically: FROM employees → GROUP BY event_day, emp_id → SELECT keys and SUM(out_time - in_time), computed row by row inside each group → ORDER BY.',
    complexity: 'One grouping pass, sorting or hashing the rows by the group key: about O(n log n).',
    mistakes: ['Grouping by the employee only.', 'Using MIN or MAX where the question says total.', 'Grouping by the computed total.'],
    hints: ['How long did one visit last?', 'Which visits belong together?', 'Which aggregate adds?'],
    edgeCases: ['Several visits on one day.', 'Two employees on the same day.', 'No visits: empty result.'],
    practice: 'Return each employee’s total minutes for the whole period and the number of days they came in.',
  },
};
