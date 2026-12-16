import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select t1.employee_id, count(*) as overlapping_shifts
from employee_shifts t1
join employee_shifts t2
  on t2.employee_id = t1.employee_id
 and t1.start_time < t2.start_time
 and t1.end_time > t2.start_time
group by t1.employee_id
order by t1.employee_id;`;

export const overlappingShiftPairs: SqlProblemDef = {
  id: 'overlapping-shift-pairs',
  title: 'Overlapping shift pairs per employee',
  catalogueIds: ['lc3262'],
  interpreted: false,
  area: 12,
  concepts: ['self join on the same employee', 'interval overlap test', 'counting each pair once', 'GROUP BY after a join'],
  tables: [
    {
      name: 'employee_shifts',
      meaning: 'The shifts on one day’s rota at a hospital ward, one row per shift, written as times of day.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'The nurse or porter who works the shift.' },
        { name: 'start_time', type: 'time', primaryKey: true, meaning: 'Time of day the shift begins.' },
        { name: 'end_time', type: 'time', meaning: 'Time of day the shift ends; always later than start_time on the same day.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Employee 11 has a chain of shifts where each one overlaps the next (2 pairs), employee 15 has one long shift covering two short ones (2 pairs), employee 17 has one late overlap and employee 12 has none and must not appear.',
      rows: {
        employee_shifts: [
          [11, '06:00:00', '10:00:00'],
          [11, '09:30:00', '13:30:00'],
          [11, '13:00:00', '17:00:00'],
          [12, '07:00:00', '11:00:00'],
          [12, '12:00:00', '16:00:00'],
          [15, '08:00:00', '18:00:00'],
          [15, '09:00:00', '10:00:00'],
          [15, '14:00:00', '15:00:00'],
          [17, '10:00:00', '14:00:00'],
          [17, '13:45:00', '19:00:00'],
        ],
      },
    },
    {
      id: 'touching-and-nested',
      name: 'Touching ends, three-way overlap and a one-minute overlap',
      why: 'Employee 21’s shifts meet exactly at 12:00, which is not an overlap; employee 22 has three shifts that all overlap each other (3 pairs); employee 23 overlaps by a single minute.',
      rows: {
        employee_shifts: [
          [21, '06:00:00', '12:00:00'],
          [21, '12:00:00', '18:00:00'],
          [22, '07:00:00', '15:00:00'],
          [22, '08:00:00', '09:00:00'],
          [22, '08:30:00', '10:00:00'],
          [23, '09:00:00', '17:00:00'],
          [23, '16:59:00', '20:00:00'],
        ],
      },
    },
    {
      id: 'no-overlaps',
      name: 'Back-to-back rota with no overlap',
      why: 'Every shift starts exactly when the previous one ends or stands alone, so no pair overlaps and the answer is empty.',
      rows: {
        employee_shifts: [
          [31, '06:00:00', '10:00:00'],
          [31, '10:00:00', '14:00:00'],
          [31, '14:00:00', '22:00:00'],
          [32, '09:00:00', '17:00:00'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id', 'overlapping_shifts'],
      rows: [[11, 2], [15, 2], [17, 1]],
    },
    'touching-and-nested': {
      columns: ['employee_id', 'overlapping_shifts'],
      rows: [[22, 3], [23, 1]],
    },
    'no-overlaps': {
      columns: ['employee_id', 'overlapping_shifts'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the employee and how many overlapping pairs of shifts they have.',
      why: 'The question asks for one count per employee, and each joined row below is exactly one overlapping pair.',
      how: 'Employee 11 ends up with two joined rows (06:00 with 09:30, and 09:30 with 13:00), so count(*) is 2.',
      alternatives: 'count(t2.start_time) gives the same number here because an inner join never leaves t2 empty.',
      tradeoff: 'count(*) is the plainest way to count rows, and every row in this join is a real pair.',
      when: 'Whenever each row after a join stands for one event you want to count per group.',
    },
    {
      line: 2,
      what: 'Reads the shifts once under the name t1, the shift that starts first in a pair.',
      why: 'A pair needs two shifts side by side, so the table is read twice under two names.',
      how: 'All ten sample shifts are candidates for the earlier shift of a pair.',
      alternatives: 'A correlated subquery per shift could count later overlapping shifts without a join, then sum per employee.',
      tradeoff: 'The self-join shows every pair as a row, which is easier to inspect than a nested count.',
      when: 'Comparing rows of one table with other rows of the same table.',
    },
    {
      line: 3,
      what: 'Reads the shifts a second time as t2, the shift that starts later in a pair.',
      why: 'An inner join keeps only the pairs that pass every condition, which is exactly the set of overlaps.',
      how: 'For employee 15 the 08:00 shift pairs with both the 09:00 and the 14:00 shifts.',
      alternatives: 'A LEFT JOIN would keep shifts with no partner, which would then need count(t2.start_time) to stay correct.',
      tradeoff: 'The inner join drops employees with no overlap, which is what the question wants.',
      when: 'Self-joins that look for pairs satisfying a rule.',
    },
    {
      line: 4,
      what: 'Pairs shifts only within the same employee.',
      why: 'Two different people working at the same time is not an overlap for either of them.',
      how: 'Employee 12’s shifts are never compared with employee 11’s.',
      alternatives: 'USING (employee_id) is not possible here because the other conditions still need both aliases.',
      tradeoff: 'Putting the employee match first keeps the join small: shifts are only compared within one person.',
      when: 'Any self-join that should stay inside one owner, account or group.',
    },
    {
      line: 5,
      what: 'Makes t1 the shift that starts strictly earlier than t2.',
      why: 'Each overlapping pair must be counted once; without an order both (A, B) and (B, A) would appear.',
      how: 'For employee 11 only (06:00, 09:30) survives, not (09:30, 06:00); a shift is never paired with itself.',
      alternatives: 't1.start_time <> t2.start_time would keep both orders and double every count.',
      tradeoff: 'Ordering by start time is safe because start_time is part of the key, so two shifts never share it.',
      when: 'Counting unordered pairs in a self-join.',
    },
    {
      line: 6,
      what: 'Keeps the pair only if the earlier shift is still running when the later one starts.',
      why: 'Since t2 starts after t1, they overlap exactly when t1 ends after t2 begins.',
      how: 'Employee 17: 14:00 is later than 13:45, so the pair counts. Employee 21: 12:00 is not later than 12:00, so it does not.',
      alternatives: '(t1.start_time, t1.end_time) overlaps (t2.start_time, t2.end_time) states the same test with PostgreSQL’s OVERLAPS operator.',
      tradeoff: 'The strict > means shifts that only touch are not an overlap, which matches the rule.',
      when: 'Interval overlap tests once you already know which interval starts first.',
    },
    {
      line: 7,
      what: 'Makes one group per employee from the overlapping pairs.',
      why: 'The answer is a count per employee, and only employees with at least one pair have rows left.',
      how: 'The sample’s pairs form three groups: 11, 15 and 17.',
      alternatives: 'group by 1 refers to the first select column; it works in PostgreSQL but is harder to read.',
      tradeoff: 'Naming the column keeps the grouping clear when the select list changes.',
      when: 'Per-person counts after a self-join.',
    },
    {
      line: 8,
      what: 'Lists employees in ascending id order and ends the statement.',
      why: 'The question asks for the result ordered by employee_id.',
      how: 'Rows come out as 11, 15, 17 in the sample.',
      alternatives: 'order by overlapping_shifts desc would show the most clashing rotas first.',
      tradeoff: 'employee_id is unique per group, so this order is fully deterministic.',
      when: 'Reports whose required order is by a key.',
    },
  ],
  alternatives: [
    {
      name: 'PostgreSQL OVERLAPS operator',
      sql: `select t1.employee_id, count(*) as overlapping_shifts
from employee_shifts t1
join employee_shifts t2
  on t2.employee_id = t1.employee_id
 and t1.start_time < t2.start_time
 and (t1.start_time, t1.end_time) overlaps (t2.start_time, t2.end_time)
group by t1.employee_id
order by t1.employee_id;`,
      verdict: 'equivalent',
      explanation: 'OVERLAPS treats each period as starting inclusive and ending exclusive, so touching shifts do not overlap, the same as the strict > in the reference.',
      readability: 'Reads like the question itself, but the operator is specific to PostgreSQL and standard SQL.',
      performance: 'Same join; the operator does slightly more comparisons per pair.',
      prefer: 'The explicit comparison when the query must also run on MySQL; OVERLAPS for readability in PostgreSQL.',
    },
    {
      name: 'Counting touching shifts too',
      sql: `select t1.employee_id, count(*) as overlapping_shifts
from employee_shifts t1
join employee_shifts t2
  on t2.employee_id = t1.employee_id
 and t1.start_time < t2.start_time
 and t1.end_time >= t2.start_time
group by t1.employee_id
order by t1.employee_id;`,
      verdict: 'differs',
      differsOn: ['touching-and-nested', 'no-overlaps'],
      explanation: 'With >= a shift that ends exactly when the next one starts counts as an overlap, so back-to-back rotas suddenly show clashes.',
      readability: 'One character away from the reference, which is why the boundary deserves a test.',
      performance: 'The same.',
      prefer: 'The reference: a hand-over at the same minute is not an overlap.',
    },
  ],
  debugging: [
    {
      name: 'Filtering on the alias in HAVING, MySQL style',
      sql: `select t1.employee_id, count(*) as overlapping_shifts
from employee_shifts t1
join employee_shifts t2
  on t2.employee_id = t1.employee_id
 and t1.start_time < t2.start_time
 and t1.end_time > t2.start_time
group by t1.employee_id
having overlapping_shifts > 0
order by t1.employee_id;`,
      errorPattern: 'column "overlapping_shifts" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`having overlapping_shifts > 0`.',
      why: 'MySQL lets HAVING use a select-list alias; PostgreSQL evaluates HAVING before the select list is named, so the alias does not exist yet.',
      diagnose: 'An error saying the column overlapping_shifts does not exist, although it is clearly in the select list.',
      fix: 'Drop the HAVING: the inner join already removes employees with no pair. Or repeat the aggregate: having count(*) > 0.',
      prevent: 'In PostgreSQL, refer to aggregates in HAVING by repeating the expression, never by alias.',
    },
    {
      name: 'Pairing in both directions',
      sql: `select t1.employee_id, count(*) as overlapping_shifts
from employee_shifts t1
join employee_shifts t2
  on t2.employee_id = t1.employee_id
 and t1.start_time <> t2.start_time
 and t1.start_time < t2.end_time
 and t2.start_time < t1.end_time
group by t1.employee_id
order by t1.employee_id;`,
      errorPattern: null,
      differsOn: ['sample', 'touching-and-nested'],
      what: 'No error, but every count is exactly twice the right one.',
      where: '`t1.start_time <> t2.start_time` lets both (A, B) and (B, A) through.',
      why: 'The symmetric overlap test is true in both directions, so each pair produces two joined rows.',
      diagnose: 'Every count is even, and listing the joined rows shows each pair twice with the roles swapped.',
      fix: 'Use t1.start_time < t2.start_time so the earlier shift is always t1.',
      prevent: 'When counting pairs in a self-join, always fix an order between the two sides.',
    },
  ],
  experiments: [
    {
      name: 'Employee 12 picks up an extra shift',
      hypothesis: 'A new 10:30 shift overlaps employee 12’s 07:00–11:00 shift, so employee 12 appears with one pair.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employee_shifts (employee_id, start_time, end_time) values (12, '10:30:00', '11:45:00')"],
      why: 'The new shift starts before 11:00 and ends before 12:00, so it overlaps only the first shift.',
      conclusion: 'Employees appear only once they have at least one overlapping pair.',
      changesResult: true,
    },
    {
      name: 'Measure each overlap in minutes',
      hypothesis: 'Subtracting two time values gives an interval, so each pair’s overlap length can be shown next to it.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select t1.employee_id, t1.start_time as first_start, t2.start_time as second_start,
       least(t1.end_time, t2.end_time) - t2.start_time as overlap
from employee_shifts t1
join employee_shifts t2
  on t2.employee_id = t1.employee_id
 and t1.start_time < t2.start_time
 and t1.end_time > t2.start_time
order by t1.employee_id, t1.start_time, t2.start_time;`,
      why: 'Without GROUP BY the five pairs are listed one per row, each with how long the two shifts run together.',
      conclusion: 'The count per employee is just the number of these pair rows.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A hospital ward plans its daily rota by hand, and sometimes a nurse ends up booked on two shifts that run at the same time. The ward manager wants to see who is double-booked and how often.',
    statement: 'Return employee_id and overlapping_shifts: for each employee, the number of pairs of their shifts that overlap. Two shifts overlap when the earlier one ends after the later one starts; shifts that only touch do not. Only employees with at least one overlap appear, ordered by employee_id.',
    objective: 'Use a self-join with an ordering condition to count unordered pairs that satisfy an interval-overlap test.',
    assumptions: [
      'All shifts in the table are on the same day and never cross midnight, so end_time is always later than start_time.',
      'An employee never has two shifts starting at the same time (the key forbids it).',
      'Employees with no overlapping pair are left out.',
    ],
    intuition: 'Line up every shift with every later shift of the same person. A later shift that starts before the earlier one has finished is a clash, so count those rows per person.',
    construction: ['Read employee_shifts twice, as t1 and t2.', 'Join on the same employee with t1 starting before t2.', 'Keep the pair only if t1 ends after t2 starts.', 'Group by employee and count the pairs, ordered by employee_id.'],
    processing: 'FROM t1 → JOIN t2 on employee, order and overlap → GROUP BY employee_id → COUNT(*) → SELECT → ORDER BY employee_id.',
    complexity: 'The self-join compares each shift with the other shifts of the same employee: about O(n · k) for n shifts and k shifts per employee.',
    mistakes: ['Joining without an order, which counts every pair twice.', 'Using >= so that touching shifts count as overlapping.', 'Writing HAVING with the select alias, which PostgreSQL rejects.'],
    hints: ['How do you compare a row with another row of the same table?', 'If shift A starts first, what single comparison tells you B starts before A ends?', 'How do you make sure each pair appears only once?'],
    edgeCases: ['Shifts that meet exactly at the hand-over minute: not an overlap.', 'A long shift containing two short ones: two pairs.', 'Three shifts all overlapping each other: three pairs.', 'Nobody overlapping: empty answer.'],
    postgresNotes: [
      'Subtracting two PostgreSQL time values gives an interval (for example 00:15:00), which is handy for measuring an overlap.',
      'PostgreSQL’s HAVING cannot use a select-list alias as MySQL’s can; repeat the aggregate instead.',
      'PostgreSQL has an OVERLAPS operator for periods; MySQL does not.',
    ],
    practice: 'Extend the query to also report each employee’s total overlap time, using least(t1.end_time, t2.end_time) - t2.start_time.',
  },
};
