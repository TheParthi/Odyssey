import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.employee_id,
       max((select count(*)
            from employee_shifts x
            where x.employee_id = e.employee_id
              and x.start_time <= e.start_time
              and x.end_time > e.start_time)) as max_overlapping_shifts,
       coalesce(sum(extract(epoch from least(e.end_time, l.end_time) - l.start_time)) / 60, 0)::integer as total_overlap_duration
from employee_shifts e
left join employee_shifts l
  on l.employee_id = e.employee_id
 and l.start_time > e.start_time
 and l.start_time < e.end_time
group by e.employee_id
order by e.employee_id;`;

export const shiftOverlapPeakAndMinutes: SqlProblemDef = {
  id: 'shift-overlap-peak-and-minutes',
  title: 'Peak shift overlap and total overlap minutes per employee',
  catalogueIds: ['lc3268'],
  interpreted: false,
  area: 14,
  concepts: ['interval overlap test', 'peak concurrency checked at each start time', 'correlated subquery inside an aggregate', 'LEFT self join for pair durations', 'timestamp subtraction gives an interval'],
  tables: [
    {
      name: 'employee_shifts',
      meaning: 'Shifts booked for staff at a 24-hour call centre, with full date and time for both ends.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'The agent booked on the shift.' },
        { name: 'start_time', type: 'timestamp', primaryKey: true, meaning: 'Date and time the shift begins.' },
        { name: 'end_time', type: 'timestamp', meaning: 'Date and time the shift ends, later on the same date.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Employee 4 has three shifts all running at 11:00 (peak 3, 120 + 60 + 120 = 300 overlap minutes), employee 5 works two separate days (peak 1, 0 minutes) and employee 7 has one 30-minute overlap.',
      rows: {
        employee_shifts: [
          [4, '2024-05-06 08:00:00', '2024-05-06 12:00:00'],
          [4, '2024-05-06 10:00:00', '2024-05-06 14:00:00'],
          [4, '2024-05-06 11:00:00', '2024-05-06 13:00:00'],
          [5, '2024-05-06 09:00:00', '2024-05-06 17:00:00'],
          [5, '2024-05-07 09:00:00', '2024-05-07 17:00:00'],
          [7, '2024-05-08 13:00:00', '2024-05-08 21:00:00'],
          [7, '2024-05-08 20:30:00', '2024-05-08 23:30:00'],
        ],
      },
    },
    {
      id: 'touching-nested-year-end',
      name: 'Hand-overs, a long shift with two short ones, year and month ends',
      why: 'Employee 8’s shifts on 31 December touch at 18:00 (not an overlap) and one more falls on 1 January; employee 9 has two overlapping pairs that never run three at once (peak 2, not 3); employee 10 has a single shift on 31 March.',
      rows: {
        employee_shifts: [
          [8, '2024-12-31 14:00:00', '2024-12-31 18:00:00'],
          [8, '2024-12-31 18:00:00', '2024-12-31 22:00:00'],
          [8, '2025-01-01 06:00:00', '2025-01-01 10:00:00'],
          [9, '2025-02-28 08:00:00', '2025-02-28 20:00:00'],
          [9, '2025-02-28 09:00:00', '2025-02-28 10:00:00'],
          [9, '2025-02-28 15:00:00', '2025-02-28 16:00:00'],
          [10, '2025-03-31 07:00:00', '2025-03-31 09:00:00'],
        ],
      },
    },
    {
      id: 'no-shifts',
      name: 'No shifts booked',
      why: 'With an empty rota there is no employee to report, so the answer is empty.',
      rows: { employee_shifts: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id', 'max_overlapping_shifts', 'total_overlap_duration'],
      rows: [[4, 3, 300], [5, 1, 0], [7, 2, 30]],
    },
    'touching-nested-year-end': {
      columns: ['employee_id', 'max_overlapping_shifts', 'total_overlap_duration'],
      rows: [[8, 1, 0], [9, 2, 120], [10, 1, 0]],
    },
    'no-shifts': {
      columns: ['employee_id', 'max_overlapping_shifts', 'total_overlap_duration'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the employee whose shifts are being summarised.',
      why: 'The answer has one row per employee who has at least one shift.',
      how: 'Employees 4, 5 and 7 each become one row in the sample.',
      alternatives: 'l.employee_id would be NULL for employees whose shifts have no later overlapping partner.',
      tradeoff: 'Take the id from e, the side of the LEFT JOIN that always has a row.',
      when: 'Per-employee summaries built on a LEFT self-join.',
    },
    {
      line: 2,
      what: 'Takes the largest of the per-shift concurrency counts computed below.',
      why: 'The busiest moment always begins at some shift’s start, so checking every start time finds the peak.',
      how: 'Employee 4’s counts at 08:00, 10:00 and 11:00 are 1, 2 and 3, so the peak is 3.',
      alternatives: 'A sweep over start and end events with a running sum (window function) finds the same peak.',
      tradeoff: 'The correlated count is simple to reason about but re-reads the employee’s shifts for every shift.',
      when: 'Peak concurrency on small sets of intervals per owner.',
    },
    {
      line: 3,
      what: 'Reads the same employee’s shifts again as x, inside the subquery.',
      why: 'For each shift e we need to know how many shifts are running at the moment e starts.',
      how: 'For employee 4’s 11:00 shift, x ranges over the three shifts of employee 4.',
      alternatives: 'A second self-join grouped by e could count the same thing without a subquery.',
      tradeoff: 'The subquery keeps the count separate from the pair join, so the two measures do not interfere.',
      when: 'Counting related rows for each row of the outer query.',
    },
    {
      line: 4,
      what: 'Limits x to shifts of the same employee as e.',
      why: 'Shifts of different agents running together do not count towards anyone’s overlap.',
      how: 'Employee 7’s shifts are never counted when looking at employee 4.',
      alternatives: 'Removing this line would count the whole call centre’s concurrency instead.',
      tradeoff: 'This line is what makes the subquery correlated with the outer row.',
      when: 'Any per-owner count inside a correlated subquery.',
    },
    {
      line: 5,
      what: 'Keeps shifts x that have already started by the moment e starts, including e itself.',
      why: 'A shift that starts later than e cannot be running at e’s start time.',
      how: 'At 10:00 for employee 4, the 08:00 and 10:00 shifts qualify, the 11:00 one does not.',
      alternatives: 'x.start_time < e.start_time with a separate + 1 for e would give the same count.',
      tradeoff: 'Using <= counts e itself, so a lone shift scores 1 as the question expects.',
      when: 'Point-in-time counts where the current row must count itself.',
    },
    {
      line: 6,
      what: 'Keeps only those shifts still running at e’s start, then names the peak column.',
      why: 'A shift that ended exactly when e begins is a hand-over, not an overlap.',
      how: 'Employee 8: the 14:00 shift ends at 18:00, the same moment the next starts, so the count at 18:00 is 1.',
      alternatives: 'x.end_time >= e.start_time would wrongly count a hand-over as two shifts at once.',
      tradeoff: 'The strict comparison matches the rule that the end must be later than the start.',
      when: 'Half-open intervals where the end moment is no longer part of the shift.',
    },
    {
      line: 7,
      what: 'Adds up the minutes of every overlapping pair, turns seconds into minutes, and shows 0 when there are none.',
      why: 'The total overlap is the sum of each pair’s shared time, and an employee with no pair needs 0, not NULL.',
      how: 'Employee 4: 10:00–12:00 is 120, 11:00–12:00 is 60, 11:00–13:00 is 120, so 300. Employee 5 has only NULL pairs, so 0.',
      alternatives: 'date_part(\'epoch\', …) is the older spelling of extract; MySQL would use TIMESTAMPDIFF(MINUTE, …).',
      tradeoff: 'Time covered by three shifts is counted once per pair, which is the question’s definition.',
      when: 'Summing durations from timestamp differences.',
    },
    {
      line: 8,
      what: 'Reads every shift as e, the earlier shift of a possible pair.',
      why: 'Every employee with a shift must appear, so the outer table is the full rota.',
      how: 'Seven shifts in the sample feed the join.',
      alternatives: 'Starting from a list of distinct employees would need a derived table.',
      tradeoff: 'Starting from shifts keeps the query to one SELECT.',
      when: 'Reports that cover everyone who has at least one row.',
    },
    {
      line: 9,
      what: 'Attaches to each shift the later shifts that start while it is running, keeping shifts with none.',
      why: 'A LEFT JOIN keeps employee 5, whose shifts never overlap, so they still get a row with 0 minutes.',
      how: 'Employee 4’s 08:00 shift gets two partners, its 10:00 shift gets one, its 11:00 shift gets a NULL row.',
      alternatives: 'An inner join would drop employees with no overlap entirely.',
      tradeoff: 'The extra NULL rows do not change the max or the sum.',
      when: 'Pair joins where people without pairs must still be reported.',
    },
    {
      line: 10,
      what: 'Pairs shifts only within the same employee.',
      why: 'Overlap is about one person being booked twice, never about two people.',
      how: 'Employee 7’s evening shift is only compared with employee 7’s other shift.',
      alternatives: 'There is no shorter join form, because two more conditions follow.',
      tradeoff: 'Matching the employee first keeps the number of compared pairs small.',
      when: 'Self-joins inside one owner.',
    },
    {
      line: 11,
      what: 'Makes l a shift that starts strictly after e.',
      why: 'Each overlapping pair must be counted once, with e as the earlier shift.',
      how: 'For employee 4, (08:00, 10:00) is kept but (10:00, 08:00) is not.',
      alternatives: 'l.start_time <> e.start_time would count each pair twice and double the minutes.',
      tradeoff: 'Start time is part of the key, so the order between two shifts is always strict.',
      when: 'Counting unordered pairs in a self-join.',
    },
    {
      line: 12,
      what: 'Keeps l only if it starts before e has ended.',
      why: 'Given l starts later, the two overlap exactly when l starts before e ends.',
      how: 'Employee 7: 20:30 is before 21:00, so the pair overlaps by 30 minutes.',
      alternatives: 'l.start_time <= e.end_time would add zero-minute pairs for hand-overs, harmless to the sum but misleading.',
      tradeoff: 'The strict test agrees with the concurrency rule used in the subquery.',
      when: 'Interval overlap when the earlier interval is known.',
    },
    {
      line: 13,
      what: 'Makes one group per employee.',
      why: 'Both measures are reported per employee.',
      how: 'Employee 4’s four joined rows form one group.',
      alternatives: 'Grouping by e.employee_id and other columns is unnecessary here, since no other column is selected.',
      tradeoff: 'Grouping by the one selected column is the clearest.',
      when: 'Per-person aggregates after a self-join.',
    },
    {
      line: 14,
      what: 'Lists employees by ascending id and ends the statement.',
      why: 'The question asks for the result ordered by employee_id.',
      how: 'Rows come out as 4, 5, 7 in the sample.',
      alternatives: 'Ordering by total_overlap_duration desc would show the worst-booked agents first.',
      tradeoff: 'employee_id is unique per group, so the order is deterministic.',
      when: 'Reports whose required order is by key.',
    },
  ],
  alternatives: [
    {
      name: 'Event sweep with a running sum',
      sql: `with events as (
  select employee_id, start_time as at, 1 as delta from employee_shifts
  union all
  select employee_id, end_time, -1 from employee_shifts
), running as (
  select employee_id,
         sum(delta) over (partition by employee_id order by at, delta rows unbounded preceding) as active
  from events
), peaks as (
  select employee_id, max(active) as max_overlapping_shifts from running group by employee_id
), pairs as (
  select a.employee_id,
         sum(extract(epoch from least(a.end_time, b.end_time) - b.start_time) / 60) as minutes
  from employee_shifts a
  join employee_shifts b
    on b.employee_id = a.employee_id and a.start_time < b.start_time and a.end_time > b.start_time
  group by a.employee_id
)
select p.employee_id, p.max_overlapping_shifts, coalesce(s.minutes, 0)::integer as total_overlap_duration
from peaks p
left join pairs s on s.employee_id = p.employee_id
order by p.employee_id;`,
      verdict: 'equivalent',
      explanation: 'Every start adds 1 and every end subtracts 1; the running total is the number of active shifts, and ordering ends (-1) before starts (+1) at the same moment keeps hand-overs from counting.',
      readability: 'Longer, but the sweep idea scales to any number of shifts and is the classic answer.',
      performance: 'O(n log n) per employee instead of a nested count per shift.',
      prefer: 'This for large rotas; the reference for small ones and for learning, since the trace refuses CTEs and windows.',
    },
    {
      name: 'Counting hand-overs as overlaps',
      sql: `select e.employee_id,
       max((select count(*)
            from employee_shifts x
            where x.employee_id = e.employee_id
              and x.start_time <= e.start_time
              and x.end_time >= e.start_time)) as max_overlapping_shifts,
       coalesce(sum(extract(epoch from least(e.end_time, l.end_time) - l.start_time)) / 60, 0)::integer as total_overlap_duration
from employee_shifts e
left join employee_shifts l
  on l.employee_id = e.employee_id
 and l.start_time > e.start_time
 and l.start_time < e.end_time
group by e.employee_id
order by e.employee_id;`,
      verdict: 'differs',
      differsOn: ['touching-nested-year-end'],
      explanation: 'With >= a shift ending at 18:00 is still counted at 18:00, so employee 8’s back-to-back shifts show a peak of 2.',
      readability: 'Identical except for one character.',
      performance: 'The same.',
      prefer: 'The reference: the end moment does not belong to the shift.',
    },
  ],
  debugging: [
    {
      name: 'TIMESTAMPDIFF from MySQL',
      sql: `select e.employee_id,
       coalesce(sum(timestampdiff(minute, l.start_time, least(e.end_time, l.end_time))), 0) as total_overlap_duration
from employee_shifts e
left join employee_shifts l
  on l.employee_id = e.employee_id
 and l.start_time > e.start_time
 and l.start_time < e.end_time
group by e.employee_id;`,
      errorPattern: 'column "minute" does not exist|function timestampdiff',
      what: 'PostgreSQL refuses the statement.',
      where: '`timestampdiff(minute, …)`.',
      why: 'PostgreSQL has no TIMESTAMPDIFF; it even reads MINUTE as a column name. Subtracting timestamps gives an interval instead.',
      diagnose: 'An error about a column called "minute" or an unknown function timestampdiff.',
      fix: 'Use extract(epoch from later - earlier) / 60 to get minutes.',
      prevent: 'Translate MySQL date functions: TIMESTAMPDIFF becomes subtraction plus EXTRACT.',
    },
    {
      name: 'Peak as number of pairs plus one',
      sql: `select e.employee_id,
       count(l.start_time) + 1 as max_overlapping_shifts,
       coalesce(sum(extract(epoch from least(e.end_time, l.end_time) - l.start_time)) / 60, 0)::integer as total_overlap_duration
from employee_shifts e
left join employee_shifts l
  on l.employee_id = e.employee_id
 and l.start_time > e.start_time
 and l.start_time < e.end_time
group by e.employee_id
order by e.employee_id;`,
      errorPattern: null,
      differsOn: ['sample', 'touching-nested-year-end'],
      what: 'No error, but some peaks are too high.',
      where: '`count(l.start_time) + 1`.',
      why: 'Overlapping pairs need not all happen at once: employee 9’s long shift overlaps two short ones at different times, which is 2 pairs but never 3 shifts together.',
      diagnose: 'An employee’s peak is larger than the number of shifts that are ever on duty together when you draw their day.',
      fix: 'Count the shifts active at each start time and take the maximum.',
      prevent: 'Peak concurrency is a point-in-time measure; check it at specific moments rather than from pair counts.',
    },
  ],
  experiments: [
    {
      name: 'Employee 5 gets a lunchtime extra shift',
      hypothesis: 'An extra 12:00–13:00 shift on 6 May overlaps employee 5’s 09:00–17:00 shift by 60 minutes and lifts the peak to 2.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employee_shifts (employee_id, start_time, end_time) values (5, '2024-05-06 12:00:00', '2024-05-06 13:00:00')"],
      why: 'The new shift lies entirely inside the existing one, so the shared time is its whole hour.',
      conclusion: 'Both measures react to one new pair: peak 1 → 2 and minutes 0 → 60.',
      changesResult: true,
    },
    {
      name: 'Show the concurrency at each start time',
      hypothesis: 'Listing the subquery’s count for every shift shows the values the max chooses from.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.employee_id, e.start_time,
       (select count(*)
        from employee_shifts x
        where x.employee_id = e.employee_id
          and x.start_time <= e.start_time
          and x.end_time > e.start_time) as active_at_start
from employee_shifts e
order by e.employee_id, e.start_time;`,
      why: 'Employee 4 shows 1, 2 and 3 at 08:00, 10:00 and 11:00; employee 5 shows 1 on each day.',
      conclusion: 'The peak is just the largest of these per-start counts.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A call centre books agents on shifts by date and time, and mistakes leave some agents on several shifts at once. Operations want to know how bad each agent’s double-booking gets at its worst and how much time is double-booked in total.',
    statement: 'Return employee_id, max_overlapping_shifts and total_overlap_duration for each employee with at least one shift. max_overlapping_shifts is the largest number of that employee’s shifts running at one moment (1 if none overlap). total_overlap_duration is the sum, over every pair of overlapping shifts, of the minutes they share. Two shifts overlap when one ends later than the other starts; touching ends do not count. Order by employee_id.',
    objective: 'Combine a point-in-time concurrency count (correlated subquery inside MAX) with a pair-based duration sum (LEFT self-join) in one grouped query.',
    assumptions: [
      'No shift crosses midnight, so overlapping shifts are always on the same date; the query does not check the date separately.',
      'Overlap minutes are counted per pair, so time covered by three shifts adds up once for each of the three pairs.',
      'An employee whose shifts never overlap still appears, with a peak of 1 and 0 minutes.',
    ],
    intuition: 'The busiest moment always begins when some shift starts, so count active shifts at each start and keep the largest. Separately, line up each shift with the later shifts that begin before it ends and add up the shared minutes.',
    construction: ['Read every shift as e and LEFT JOIN later overlapping shifts l of the same employee.', 'For each e, count the shifts running at e’s start with a correlated subquery and take the max.', 'Sum least(e.end, l.end) − l.start in minutes, using 0 when there are no pairs.', 'Group by employee and order by employee_id.'],
    processing: 'FROM e → LEFT JOIN l on employee and overlap → GROUP BY employee_id → MAX(correlated count) and SUM(overlap minutes) → SELECT → ORDER BY employee_id.',
    complexity: 'For n shifts per employee the pair join and the correlated count each take about O(n²) comparisons; the event-sweep alternative takes O(n log n).',
    mistakes: ['Deriving the peak from the number of pairs, which overstates it when pairs happen at different times.', 'Counting hand-overs at the same minute as overlaps.', 'Using MySQL’s TIMESTAMPDIFF, which PostgreSQL does not have.', 'Losing employees with no overlap through an inner join.'],
    hints: ['At which moments can the number of active shifts go up?', 'How many minutes do 10:00–14:00 and 08:00–12:00 share?', 'What does an employee with no overlapping pair need in each column?'],
    edgeCases: ['A single shift: peak 1, 0 minutes.', 'Back-to-back shifts: not an overlap.', 'Two separate overlaps inside one long shift: peak 2, not 3.', 'Shifts on 31 December and 1 January stay separate.', 'An empty rota: empty answer.'],
    postgresNotes: [
      'MySQL’s TIMESTAMPDIFF(MINUTE, a, b) becomes extract(epoch from b - a) / 60 in PostgreSQL, because subtracting timestamps gives an interval.',
      'MySQL DATE(), DATE_FORMAT and DATEDIFF become a ::date cast, to_char and date subtraction in PostgreSQL.',
      'PostgreSQL allows a correlated subquery as the argument of MAX, which this query relies on.',
    ],
    practice: 'Also report, per employee, the moment their peak first occurs (the earliest start time whose concurrency equals the peak).',
  },
};
