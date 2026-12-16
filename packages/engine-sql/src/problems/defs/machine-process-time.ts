import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.machine_id, round(avg(e.ts - s.ts), 3) as processing_time
from activity s
join activity e on e.machine_id = s.machine_id and e.process_id = s.process_id
where s.activity_type = 'start' and e.activity_type = 'end'
group by s.machine_id
order by s.machine_id;`;

export const machineProcessTime: SqlProblemDef = {
  id: 'machine-process-time',
  title: 'Average processing time per machine',
  catalogueIds: ['lc1661'],
  interpreted: false,
  area: 12,
  concepts: ['self-join to pair two events', 'AVG of a difference', 'ROUND on numeric', 'filtering both sides of a self-join'],
  tables: [
    {
      name: 'activity',
      meaning: 'A factory log: each process on a machine writes one start row and one end row, with a timestamp in seconds.',
      columns: [
        { name: 'machine_id', type: 'integer', meaning: 'The machine.' },
        { name: 'process_id', type: 'integer', meaning: 'The process on that machine.' },
        { name: 'activity_type', type: 'text', meaning: 'start or end.' },
        { name: 'ts', type: 'numeric(6,3)', meaning: 'Time of the event in seconds, to the millisecond.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two machines with two processes each. Machine 0 takes 0.808 s and 0.980 s, averaging 0.894; machine 1 takes 1.000 s and 0.990 s, averaging 0.995.',
      rows: {
        activity: [
          [0, 0, 'start', 0.712],
          [0, 0, 'end', 1.52],
          [0, 1, 'start', 3.14],
          [0, 1, 'end', 4.12],
          [1, 0, 'start', 0.55],
          [1, 0, 'end', 1.55],
          [1, 1, 'start', 0.43],
          [1, 1, 'end', 1.42],
        ],
      },
    },
    {
      id: 'rounding',
      name: 'Rounding a half',
      why: 'Machine 6’s average is exactly 0.0015 s; ROUND on numeric rounds a half away from zero, to 0.002. Machine 5 has a single process.',
      rows: {
        activity: [
          [5, 0, 'start', 1],
          [5, 0, 'end', 3.333],
          [6, 0, 'start', 2],
          [6, 0, 'end', 2.001],
          [6, 1, 'start', 4],
          [6, 1, 'end', 4.002],
        ],
      },
    },
    {
      id: 'no-activity',
      name: 'Empty log',
      why: 'No events, no machines to report: the answer is empty.',
      rows: { activity: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['machine_id', 'processing_time'],
      rows: [
        [0, '0.894'],
        [1, '0.995'],
      ],
    },
    rounding: {
      columns: ['machine_id', 'processing_time'],
      rows: [
        [5, '2.333'],
        [6, '0.002'],
      ],
    },
    'no-activity': { columns: ['machine_id', 'processing_time'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each machine and its average process duration, rounded to three decimals.',
      why: 'The question asks for one average time per machine.',
      how: 'Each joined row holds a start time (s.ts) and its end time (e.ts); e.ts − s.ts is that process’s duration, and AVG takes the mean per machine.',
      alternatives: '`sum(case when activity_type = \'end\' then ts else -ts end) / count(distinct process_id)` computes the same without a join.',
      tradeoff: 'The self-join shows each duration explicitly; conditional sums are shorter but harder to check by eye.',
      when: 'Measuring the time between two events of the same thing.',
    },
    {
      line: 2,
      what: 'Reads the log once under the name s, for the start rows.',
      why: 'A duration needs two rows of the same table side by side.',
      how: 'The alias s lets the second copy of the table be told apart.',
      alternatives: 'Two subqueries, one of starts and one of ends, joined together.',
      tradeoff: 'Aliases keep it to one statement; subqueries name the two roles more explicitly.',
      when: 'Every self-join, where one table plays two roles.',
    },
    {
      line: 3,
      what: 'Reads the log a second time as e, pairing rows of the same machine and process.',
      why: 'A process’s start and end share machine_id and process_id.',
      how: 'Before the WHERE, each start row pairs with both rows of its process (its start and its end).',
      alternatives: 'Put the activity_type tests in this ON clause instead of WHERE; for an inner join the result is the same.',
      tradeoff: 'Keeping the type tests in WHERE makes the pairing and the filtering separate steps in the trace.',
      when: 'Pairing events by a shared identifier.',
    },
    {
      line: 4,
      what: 'Keeps only the pairs whose first row is a start and second row an end.',
      why: 'Without both tests, start-start and end-end pairs would add zero durations and drag the average down.',
      how: 'Of the four pairs each process makes, exactly one survives.',
      alternatives: 'Filter each copy in its own subquery before joining.',
      tradeoff: 'Testing both sides is easy to forget; filtering first makes it impossible to forget.',
      when: 'Any self-join where the two copies play different roles.',
    },
    {
      line: 5,
      what: 'Makes one group per machine.',
      why: 'The average is per machine, so each machine needs its own group.',
      how: 'Each group holds that machine’s process durations.',
      alternatives: 'Group by machine and process first to see each duration, then average in an outer query.',
      tradeoff: 'One grouping is enough here; the two-step form is easier to inspect.',
      when: 'Per-entity averages of derived values.',
    },
    {
      line: 6,
      what: 'Sorts by machine and ends the statement.',
      why: 'A stable order; the question accepts any order.',
      how: 'Ascending machine_id, applied to the grouped rows.',
      alternatives: 'Sort by processing_time to rank machines.',
      tradeoff: 'Id order is easy to look up; time order shows the slowest machines.',
      when: 'Any report read by a person.',
    },
  ],
  alternatives: [
    {
      name: 'Conditional sums, no join',
      sql: `select machine_id,
       round(sum(case when activity_type = 'end' then ts else -ts end) / count(distinct process_id), 3) as processing_time
from activity
group by machine_id
order by machine_id;`,
      verdict: 'equivalent',
      explanation: 'Adding end times and subtracting start times gives the total duration; dividing by the number of processes gives the average.',
      readability: 'Compact; the trick needs explaining.',
      performance: 'One pass over the table instead of a join.',
      prefer: 'The reference while learning; this one for large logs.',
    },
  ],
  debugging: [
    {
      name: 'Only one side filtered',
      sql: `select s.machine_id, round(avg(e.ts - s.ts), 3) as processing_time
from activity s
join activity e on e.machine_id = s.machine_id and e.process_id = s.process_id
where s.activity_type = 'start'
group by s.machine_id
order by s.machine_id;`,
      errorPattern: null,
      differsOn: ['sample', 'rounding'],
      what: 'No error; every average is about half what it should be.',
      where: 'WHERE: the test on e.activity_type is missing.',
      why: 'Each start now also pairs with itself, adding a duration of 0 for every process.',
      diagnose: 'Run the join without GROUP BY and look for durations of 0.',
      fix: 'Add `and e.activity_type = \'end\'`.',
      prevent: 'In a self-join, state the role of each copy explicitly.',
    },
    {
      name: 'Column outside GROUP BY',
      sql: `select s.machine_id, s.process_id, round(avg(e.ts - s.ts), 3) as processing_time
from activity s
join activity e on e.machine_id = s.machine_id and e.process_id = s.process_id
where s.activity_type = 'start' and e.activity_type = 'end'
group by s.machine_id;`,
      errorPattern: 'must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: 'The select list: `s.process_id`.',
      why: 'A machine group holds several processes, so there is no single process_id to show.',
      diagnose: 'The message names the column that is neither grouped nor aggregated.',
      fix: 'Remove it, or group by it as well to see one row per process.',
      prevent: 'Every selected column of a grouped query must be a group key or an aggregate.',
    },
  ],
  experiments: [
    {
      name: 'See each duration',
      hypothesis: 'Before grouping, each process contributes exactly one paired row.',
      caseId: 'sample',
      before: `select s.machine_id, s.process_id, e.ts - s.ts as duration
from activity s
join activity e on e.machine_id = s.machine_id and e.process_id = s.process_id
where s.activity_type = 'start' and e.activity_type = 'end'
order by s.machine_id, s.process_id;`,
      after: REFERENCE,
      why: 'The four durations are visible before AVG folds them into two numbers.',
      conclusion: 'The self-join turns two rows per process into one row with both times.',
      changesResult: true,
    },
    {
      name: 'A slow process',
      hypothesis: 'A third process of 2 seconds on machine 0 raises its average.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into activity (machine_id, process_id, activity_type, ts) values (0, 2, 'start', 5), (0, 2, 'end', 7)"],
      why: 'Machine 0 now averages (0.808 + 0.980 + 2) / 3.',
      conclusion: 'Each new pair is one more value in the average.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A factory logs when each process starts and ends on each machine and wants each machine’s average processing time.',
    statement: 'For every machine, return the machine id and the average time its processes took (end minus start), rounded to 3 decimal places, as processing_time. Any order is accepted.',
    objective: 'Pair two events of the same thing with a self-join, and average the differences.',
    assumptions: ['Every process has exactly one start and one end.', 'The end is later than the start.'],
    intuition: 'Put each start next to its end, subtract, then average per machine.',
    construction: ['Self-join activity on machine and process.', 'Keep start-on-the-left, end-on-the-right pairs.', 'Compute e.ts − s.ts.', 'Average per machine and round.'],
    processing: 'Logically: FROM activity s → JOIN activity e on machine and process → WHERE s is a start and e an end → GROUP BY machine → SELECT round(avg(…), 3) → ORDER BY machine.',
    complexity: 'A self-join on two keys: about O(n log n) with sorting or hashing.',
    mistakes: ['Filtering only one copy of the table.', 'Selecting process_id while grouping by machine.', 'Forgetting to round.'],
    hints: ['Which two rows belong to one process?', 'How many pairs does the join make per process before filtering?', 'What is the role of each copy?'],
    edgeCases: ['A machine with one process.', 'A half at the rounding digit rounds away from zero.', 'Empty log: empty answer.'],
    practice: 'Return each machine’s longest process duration, using the same self-join.',
  },
};
