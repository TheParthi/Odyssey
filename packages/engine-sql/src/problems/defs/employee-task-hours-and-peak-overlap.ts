import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with points as (
  select employee_id, start_time as t from tasks
  union
  select employee_id, end_time from tasks
),
segments as (
  select employee_id, t as seg_start,
         lead(t) over (partition by employee_id order by t) as seg_end
  from points
),
covered as (
  select s.employee_id, s.seg_start, s.seg_end, count(*) as running
  from segments s
  join tasks k on k.employee_id = s.employee_id
   and k.start_time <= s.seg_start and k.end_time >= s.seg_end
  where s.seg_end is not null
  group by s.employee_id, s.seg_start, s.seg_end
)
select employee_id,
       floor(extract(epoch from sum(seg_end - seg_start)) / 3600)::integer as total_task_hours,
       max(running) as max_concurrent_tasks
from covered
group by employee_id
order by employee_id;`;

const PEAKS_HALF_OPEN = `select t.employee_id,
       max((select count(*) from tasks t2
            where t2.employee_id = t.employee_id
              and t2.start_time <= t.start_time and t2.end_time > t.start_time)) as max_concurrent_tasks
from tasks t
group by t.employee_id
order by t.employee_id;`;

export const employeeTaskHoursAndPeakOverlap: SqlProblemDef = {
  id: 'employee-task-hours-and-peak-overlap',
  title: 'Hours on task and peak overlapping tasks per employee',
  catalogueIds: ['lc3156'],
  interpreted: false,
  area: 13,
  concepts: ['cut time into elementary segments at every start and end', 'LEAD pairs each point with the next', 'overlapping time counted once', 'half-open intervals: back-to-back tasks do not overlap', 'floor to whole hours'],
  tables: [
    {
      name: 'tasks',
      meaning: 'Work tasks logged by the staff of a support centre, with when each started and finished.',
      columns: [
        { name: 'task_id', type: 'integer', primaryKey: true, meaning: 'Task number.' },
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'The employee who worked on the task.' },
        { name: 'start_time', type: 'timestamp', meaning: 'When work on the task began.' },
        { name: 'end_time', type: 'timestamp', meaning: 'When work on the task ended; always after start_time.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Employee 1001 has two overlapping tasks, 1002 has two back-to-back tasks that never overlap, and 1003 has three tasks running together for half an hour.',
      rows: {
        tasks: [
          [1, 1001, '2025-06-02 09:00:00', '2025-06-02 11:30:00'],
          [2, 1001, '2025-06-02 10:30:00', '2025-06-02 12:00:00'],
          [3, 1001, '2025-06-02 14:00:00', '2025-06-02 15:10:00'],
          [4, 1002, '2025-06-02 08:00:00', '2025-06-02 10:00:00'],
          [5, 1002, '2025-06-02 10:00:00', '2025-06-02 12:45:00'],
          [6, 1003, '2025-06-03 13:00:00', '2025-06-03 18:40:00'],
          [7, 1003, '2025-06-03 13:30:00', '2025-06-03 14:30:00'],
          [8, 1003, '2025-06-03 14:00:00', '2025-06-03 16:00:00'],
        ],
      },
    },
    {
      id: 'midnight-and-nesting',
      name: 'Midnight, nesting, duplicates and under an hour',
      why: 'A task crossing a month end contains a shorter one; a 59-minute task floors to 0 hours; two identical tasks plus a third make three at once, with a gap before a task on the next day.',
      rows: {
        tasks: [
          [11, 2001, '2025-01-31 22:00:00', '2025-02-01 02:30:00'],
          [12, 2001, '2025-02-01 01:00:00', '2025-02-01 01:30:00'],
          [13, 2002, '2025-03-10 09:00:00', '2025-03-10 09:59:00'],
          [14, 2003, '2025-03-11 10:00:00', '2025-03-11 12:00:00'],
          [15, 2003, '2025-03-11 10:00:00', '2025-03-11 12:00:00'],
          [16, 2003, '2025-03-11 11:00:00', '2025-03-11 13:00:00'],
          [17, 2003, '2025-03-12 09:00:00', '2025-03-12 10:00:00'],
        ],
      },
    },
    {
      id: 'no-tasks',
      name: 'No tasks logged',
      why: 'With no tasks there are no employees to report, so the answer has no rows.',
      rows: { tasks: [] },
    },
  ],
  orderMatters: true,
  traceRefused: 'Window functions are outside the first-release curriculum',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id', 'total_task_hours', 'max_concurrent_tasks'],
      rows: [[1001, 4, 2], [1002, 4, 1], [1003, 5, 3]],
    },
    'midnight-and-nesting': {
      columns: ['employee_id', 'total_task_hours', 'max_concurrent_tasks'],
      rows: [[2001, 4, 2], [2002, 0, 1], [2003, 4, 3]],
    },
    'no-tasks': {
      columns: ['employee_id', 'total_task_hours', 'max_concurrent_tasks'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a named step, points, that lists every moment where something changes for an employee.',
      why: 'Concurrency and covered time can only change at a task start or end, so those moments are all we need.',
      how: 'For employee 1001 the points are 09:00, 10:30, 11:30, 12:00, 14:00 and 15:10.',
      alternatives: 'A derived table in FROM could hold the same rows, but a CTE names the step for the reader.',
      tradeoff: 'CTEs make the pipeline readable; Odyssey’s trace cannot draw them, so the result is shown without a picture.',
      when: 'Multi-step interval problems where each step builds on the last.',
    },
    {
      line: 2,
      what: 'Takes every task start time as a point, naming the column t.',
      why: 'A start is a moment when one more task begins to run.',
      how: 'Employee 1003 contributes 13:00, 13:30 and 14:00.',
      alternatives: 'start_time and end_time could also be unpacked from one row with a VALUES list joined laterally.',
      tradeoff: 'Two simple SELECTs joined by UNION are the easiest form to read.',
      when: 'Turning intervals into their boundary points.',
    },
    {
      line: 3,
      what: 'Combines the starts and the ends and removes duplicate points.',
      why: 'A moment that is both an end and a start, or the start of two tasks, must appear once, or it would create a zero-length segment.',
      how: 'Employee 1002’s 10:00 is the end of task 4 and the start of task 5 but becomes a single point.',
      alternatives: 'UNION ALL followed by DISTINCT in the next step would do the same work in two places.',
      tradeoff: 'UNION sorts or hashes to remove duplicates, which is a small cost for clean segments.',
      when: 'Whenever duplicate boundary points would produce empty pieces.',
    },
    {
      line: 4,
      what: 'Takes every task end time as a point.',
      why: 'An end is a moment when one task stops running.',
      how: 'Employee 1003 contributes 18:40, 14:30 and 16:00.',
      alternatives: 'Without the end points, the last segment of each task would have no end.',
      tradeoff: 'Column names come from the first SELECT, so this one needs no alias.',
      when: 'The second half of turning intervals into boundary points.',
    },
    {
      line: 6,
      what: 'Starts a named step, segments, that cuts time into pieces between consecutive points.',
      why: 'Within one piece the set of running tasks never changes, so each piece can be counted once.',
      how: 'Employee 1001’s points give the pieces 09:00–10:30, 10:30–11:30, 11:30–12:00, 12:00–14:00 and 14:00–15:10.',
      alternatives: 'A self-join that finds, for each point, the smallest later point gives the same pieces without a window.',
      tradeoff: 'The window is shorter and runs in one sorted pass; the self-join is quadratic.',
      when: 'Sweep-line style questions over time.',
    },
    {
      line: 7,
      what: 'Keeps the employee and uses each point as the start of a segment.',
      why: 'Each point opens a segment that runs until the next point of the same employee.',
      how: 'For employee 1002 the points 08:00, 10:00 and 12:45 open three segments, the last with no end.',
      alternatives: 'seg_start could keep the name t, but a clear name helps in the later steps.',
      tradeoff: 'Renaming costs nothing and makes the join conditions easy to read.',
      when: 'Building start/end pairs from a list of moments.',
    },
    {
      line: 8,
      what: 'Finds the next point of the same employee, which ends the segment.',
      why: 'LEAD looks one row ahead within the employee’s points in time order.',
      how: 'For employee 1002, 08:00 gets 10:00 and 10:00 gets 12:45; 12:45 gets NULL because nothing follows.',
      alternatives: '(select min(p2.t) from points p2 where p2.employee_id = p.employee_id and p2.t > p.t) does the same without a window.',
      tradeoff: 'LEAD is one pass over sorted rows; the subquery is easier for the trace but slower.',
      when: 'Pairing each row with the next one in an order.',
    },
    {
      line: 9,
      what: 'Reads the points built in the first step.',
      why: 'Segments are built from the de-duplicated points, not from the raw tasks.',
      how: 'Employee 1003 has six points: 13:00, 13:30, 14:00, 14:30, 16:00 and 18:40.',
      alternatives: 'Reading tasks directly would miss the end points and repeat shared moments.',
      tradeoff: 'Each CTE reads only the step before it, which keeps every step small.',
      when: 'Pipelines of CTEs where each step reads the one before.',
    },
    {
      line: 11,
      what: 'Starts a named step, covered, that counts how many tasks run during each segment.',
      why: 'Both answers come from these counts: covered time sums the segments, and the peak is the largest count.',
      how: 'Employee 1003’s segment 14:00–14:30 is covered by tasks 6, 7 and 8, so its count is 3.',
      alternatives: 'A correlated count in the SELECT of segments would give the same numbers row by row.',
      tradeoff: 'The join plus GROUP BY also drops segments no task covers, such as a lunch gap.',
      when: 'Counting overlapping intervals at each point of a timeline.',
    },
    {
      line: 12,
      what: 'Returns each covered segment with the number of tasks running in it.',
      why: 'The segment ends are needed for its length and the count for the peak.',
      how: 'Employee 1001’s 10:30–11:30 segment has running = 2 because tasks 1 and 2 both cover it.',
      alternatives: 'Returning only the length and count would also be enough for the final step.',
      tradeoff: 'Keeping the ends makes the step easy to inspect while debugging.',
      when: 'Intermediate results that later steps aggregate again.',
    },
    {
      line: 13,
      what: 'Reads the segments, calling them s.',
      why: 'Every segment must be checked against the tasks of the same employee.',
      how: 'Employee 1001 has five segments with an end, plus one open one at 15:10.',
      alternatives: 'Joining from tasks to segments gives the same pairs in a different order.',
      tradeoff: 'Starting from segments matches the “one row per segment” result.',
      when: 'The driving table of a coverage join.',
    },
    {
      line: 14,
      what: 'Pairs each segment with the same employee’s tasks.',
      why: 'Only that employee’s own tasks can make the segment busy.',
      how: 'Employee 1002’s segment 08:00–10:00 is paired with tasks 4 and 5, then the next line keeps only task 4.',
      alternatives: 'Joining on employee only and filtering later in WHERE would be the same for an inner join.',
      tradeoff: 'Putting the time test in ON keeps all join logic together.',
      when: 'Interval containment joins.',
    },
    {
      line: 15,
      what: 'Keeps a task only if it runs for the whole segment.',
      why: 'A segment lies entirely inside or entirely outside each task, so containment equals overlap here.',
      how: 'Task 5 starts at 10:00, after 08:00, so it does not cover 08:00–10:00; back-to-back tasks therefore never share a segment.',
      alternatives: 'k.start_time < s.seg_end and k.end_time > s.seg_start is the general overlap test and gives the same rows here.',
      tradeoff: 'Because segments are cut at every boundary, the simpler containment test is safe.',
      when: 'Coverage tests after cutting time at every boundary.',
    },
    {
      line: 16,
      what: 'Drops the last, open-ended point of each employee.',
      why: 'The final point has no next point, so it is not a segment with a length.',
      how: 'Employee 1001’s 15:10 has seg_end NULL and is removed.',
      alternatives: 'The comparison with NULL in the join would already fail, but saying it outright is clearer.',
      tradeoff: 'The explicit filter documents the intent at no cost.',
      when: 'After LEAD or LAG, where the edge rows have NULL neighbours.',
    },
    {
      line: 17,
      what: 'Makes one group per segment so the covering tasks can be counted.',
      why: 'count(*) must count tasks per segment, not per employee.',
      how: 'Employee 2003’s segment 11:00–12:00 groups tasks 14, 15 and 16 together.',
      alternatives: 'Grouping by employee and seg_start alone would be enough, since seg_end follows from them.',
      tradeoff: 'Listing every selected column keeps the grouping explicit and portable.',
      when: 'Counting matches per row of a driving table.',
    },
    {
      line: 19,
      what: 'Returns the employee number in the final result.',
      why: 'The report has one row per employee.',
      how: 'The sample gives employees 1001, 1002 and 1003.',
      alternatives: 'Joining an employees table here could add names, if one existed.',
      tradeoff: 'Employees with no tasks are simply absent, which matches the question.',
      when: 'Per-employee summaries of time or workload.',
    },
    {
      line: 20,
      what: 'Adds up the covered segments, converts them to hours and rounds down.',
      why: 'Overlapping time is counted once because each segment appears once, and the question wants whole hours rounded down.',
      how: 'Employee 1001 is covered 09:00–12:00 and 14:00–15:10, 4 hours 10 minutes, so 4; employee 1002 has 4 hours 45 minutes, also floored to 4.',
      alternatives: 'extract(hour from …) would ignore whole days in long intervals; floor of epoch seconds over 3600 does not.',
      tradeoff: 'floor returns numeric here, so the cast to integer gives a clean whole number.',
      when: 'Turning summed intervals into whole hours.',
    },
    {
      line: 21,
      what: 'Takes the busiest segment as the peak number of tasks at once.',
      why: 'The largest segment count is the most tasks running at the same moment.',
      how: 'Employee 1003 peaks at 3 during 14:00–14:30; employee 1002 never exceeds 1.',
      alternatives: 'Counting tasks running at each task’s start time gives the same peak with a correlated subquery.',
      tradeoff: 'Reusing the segment counts avoids a second pass over the tasks.',
      when: 'Peak load, peak occupancy and similar maximum-overlap questions.',
    },
    {
      line: 22,
      what: 'Reads the covered segments built in the previous step.',
      why: 'Both final numbers are aggregates of these segments.',
      how: 'The sample has eleven covered segments: four for 1001, two for 1002 and five for 1003.',
      alternatives: 'Joining back to tasks is unnecessary because covered already has everything.',
      tradeoff: 'The final SELECT stays a plain grouping query.',
      when: 'The last step of a CTE pipeline.',
    },
    {
      line: 23,
      what: 'Makes one group per employee.',
      why: 'Total hours and peak concurrency are per employee.',
      how: 'Employee 1001’s four covered segments form one group.',
      alternatives: 'Grouping by employee and day would give a per-day report instead.',
      tradeoff: 'Grouping by employee alone matches the required output exactly.',
      when: 'Rolling segments up to the entity being reported.',
    },
    {
      line: 24,
      what: 'Sorts the employees by number and ends the statement.',
      why: 'The question asks for ascending employee_id order.',
      how: 'Employee 1001 comes first, then 1002 and 1003.',
      alternatives: 'ORDER BY 1 sorts by the first output column too, less readably.',
      tradeoff: 'Naming the column keeps the sort correct if columns are added.',
      when: 'Whenever the output order is part of the specification.',
    },
  ],
  alternatives: [
    {
      name: 'Peak from task start times',
      sql: `with points as (
  select employee_id, start_time as t from tasks
  union
  select employee_id, end_time from tasks
),
segments as (
  select employee_id, t as seg_start,
         lead(t) over (partition by employee_id order by t) as seg_end
  from points
),
hours as (
  select s.employee_id,
         floor(extract(epoch from sum(s.seg_end - s.seg_start)) / 3600)::integer as total_task_hours
  from segments s
  where s.seg_end is not null
    and exists (select 1 from tasks k
                where k.employee_id = s.employee_id
                  and k.start_time <= s.seg_start and k.end_time >= s.seg_end)
  group by s.employee_id
),
peaks as (
  select t.employee_id,
         max((select count(*) from tasks t2
              where t2.employee_id = t.employee_id
                and t2.start_time <= t.start_time and t2.end_time > t.start_time)) as max_concurrent_tasks
  from tasks t
  group by t.employee_id
)
select h.employee_id, h.total_task_hours, p.max_concurrent_tasks
from hours h
join peaks p on p.employee_id = h.employee_id
order by h.employee_id;`,
      verdict: 'equivalent',
      explanation: 'The peak always happens at some task’s start, so counting tasks running at each start (start included, end excluded) gives the same maximum.',
      readability: 'Splits the two answers into two clear steps.',
      performance: 'The peak step is quadratic per employee; fine for a day’s tasks.',
      prefer: 'This to explain why the peak sits at a start time; the reference for one sweep.',
    },
    {
      name: 'Adding task lengths without merging overlaps',
      sql: `select employee_id,
       floor(extract(epoch from sum(end_time - start_time)) / 3600)::integer as total_task_hours,
       max((select count(*) from tasks t2
            where t2.employee_id = t.employee_id
              and t2.start_time <= t.start_time and t2.end_time > t.start_time)) as max_concurrent_tasks
from tasks t
group by employee_id
order by employee_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'midnight-and-nesting'],
      explanation: 'Overlapping time is counted once per task: employee 1001 gets 5 hours instead of 4, and 2001 gets 5 instead of 4.',
      readability: 'Much shorter, and drawable without windows.',
      performance: 'A single grouping pass plus the peak subquery.',
      prefer: 'The reference: the question counts time on tasks, not the sum of task lengths.',
    },
  ],
  debugging: [
    {
      name: 'TIMESTAMPDIFF from MySQL',
      sql: `select employee_id,
       floor(sum(timestampdiff(second, start_time, end_time)) / 3600) as total_task_hours
from tasks
group by employee_id
order by employee_id;`,
      errorPattern: 'column "second" does not exist|function timestampdiff',
      what: 'PostgreSQL refuses the statement.',
      where: '`timestampdiff(second, start_time, end_time)` on the second line.',
      why: 'TIMESTAMPDIFF is MySQL only; PostgreSQL reads second as a column name and knows no such function.',
      diagnose: 'The error names a column “second” that does not exist.',
      fix: 'Subtract the timestamps and use extract(epoch from …) to get seconds.',
      prevent: 'In PostgreSQL, timestamp minus timestamp is an interval.',
    },
    {
      name: 'Rounding instead of rounding down',
      sql: REFERENCE.replace('floor(extract(epoch from sum(seg_end - seg_start)) / 3600)::integer', 'round(extract(epoch from sum(seg_end - seg_start)) / 3600)::integer'),
      errorPattern: null,
      differsOn: ['sample', 'midnight-and-nesting'],
      what: 'No error, but some employees get one hour too many.',
      where: 'round(…) in the total_task_hours expression.',
      why: 'round goes up from half an hour: employee 1002’s 4 h 45 min becomes 5 and employee 2002’s 59 minutes becomes 1.',
      diagnose: 'Look for employees whose leftover minutes are 30 or more.',
      fix: 'Use floor to keep only completed hours.',
      prevent: 'Read “rounded down” as floor, “rounded” as round and “rounded up” as ceil.',
    },
  ],
  experiments: [
    {
      name: 'Employee 1002 picks up an overlapping task',
      hypothesis: 'A new task from 09:00 to 11:00 raises employee 1002’s peak to 2 but leaves their hours at 4.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into tasks (task_id, employee_id, start_time, end_time) values (9, 1002, '2025-06-02 09:00:00', '2025-06-02 11:00:00')"],
      changesResult: true,
      why: 'The new task lies inside 08:00–12:45, which was already covered, but overlaps both existing tasks.',
      conclusion: 'Merged time and peak overlap are independent: extra overlap can raise the peak without adding hours.',
    },
    {
      name: 'Treat task ends as still running',
      hypothesis: 'Counting a task as running at its own end moment makes back-to-back tasks look concurrent.',
      caseId: 'sample',
      before: PEAKS_HALF_OPEN,
      after: PEAKS_HALF_OPEN.replace('t2.end_time > t.start_time', 't2.end_time >= t.start_time'),
      changesResult: true,
      why: 'Task 4 ends at 10:00 exactly when task 5 starts, so with >= employee 1002’s peak becomes 2.',
      conclusion: 'Intervals are half-open: a task covers its start but not its end, so a hand-over is not an overlap.',
    },
  ],
  teaching: {
    scenario: 'A support centre logs every task its staff work on. Managers want to know how many hours each person was actually busy and how many tasks they juggled at their busiest moment.',
    statement: 'For each employee return employee_id, total_task_hours (the time covered by at least one of their tasks, with overlaps counted once, rounded down to whole hours) and max_concurrent_tasks (the most of their tasks running at the same moment). Order by employee_id ascending.',
    objective: 'Cut a timeline at every boundary and aggregate the pieces to get both merged duration and peak overlap.',
    assumptions: [
      'Time where two tasks overlap is counted once.',
      'A task that ends exactly when another starts does not overlap it (half-open intervals).',
      'Total hours are floored after adding up the covered time, not per task.',
      'Every task ends after it starts.',
    ],
    intuition: 'Mark every start and end on a timeline. Between two marks nothing changes, so count the tasks running there; add up the busy pieces for hours and take the biggest count for the peak.',
    construction: ['Collect each employee’s distinct start and end points.', 'Pair each point with the next one using LEAD to form segments.', 'Join segments to the tasks that contain them and count.', 'Sum segment lengths, convert to hours and floor; take the maximum count.', 'Order by employee_id.'],
    processing: 'points (UNION) → segments (LEAD window) → covered (JOIN tasks, WHERE, GROUP BY segment) → GROUP BY employee → SUM, MAX → SELECT → ORDER BY.',
    complexity: 'Sorting the points is O(n log n) per employee; the coverage join is O(segments × tasks) per employee, small for a day of work.',
    mistakes: ['Summing task lengths, which counts overlaps twice.', 'Rounding instead of flooring.', 'Treating back-to-back tasks as overlapping.', 'Using TIMESTAMPDIFF or TIME_TO_SEC from MySQL.'],
    hints: ['Where can the number of running tasks change?', 'What is LEAD(t) for the last point of an employee?', 'Why does a segment lie entirely inside or outside each task?'],
    edgeCases: ['Back-to-back tasks: no overlap.', 'A task nested inside another.', 'Two identical tasks.', 'A task crossing midnight and a month end.', 'Less than an hour of work: 0 hours.', 'No tasks: empty.'],
    postgresNotes: [
      "MySQL's TIMESTAMPDIFF and TIME_TO_SEC(TIMEDIFF(…)) become extract(epoch from end - start) in PostgreSQL.",
      'extract returns numeric from PostgreSQL 14, so floor(…) gives numeric; cast to integer for a whole-number column.',
      'PostgreSQL supports LEAD and CTEs the same way MySQL 8 does; MySQL 5.7 has neither.',
    ],
    practice: 'Also return each employee’s idle time between their first task start and last task end, in whole minutes.',
  },
};
