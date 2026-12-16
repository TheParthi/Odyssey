import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.employee_id
from employees e
left join logs l on l.employee_id = e.employee_id
group by e.employee_id, e.needed_hours
having coalesce(sum(ceil(extract(epoch from l.out_time - l.in_time) / 60)), 0) / 60 < e.needed_hours
order by e.employee_id;`;

export const deductionEmployeesRoundedMinutes: SqlProblemDef = {
  id: 'deduction-employees-rounded-minutes',
  title: 'Employees short of their hours, minutes rounded up per session',
  catalogueIds: ['lc2394'],
  interpreted: false,
  area: 11,
  concepts: [
    'LEFT JOIN keeps employees with no sessions',
    'timestamp subtraction and EXTRACT(EPOCH …)',
    'rounding each session up to whole minutes with CEIL',
    'COALESCE turns “no sessions” into 0 hours',
    'HAVING compares an aggregate with a per-group column',
  ],
  tables: [
    {
      name: 'employees',
      meaning: 'Staff of a repair workshop and the minimum number of hours each one must log this period.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Employee number, unique for each person.' },
        { name: 'needed_hours', type: 'integer', meaning: 'Whole hours the employee must work this period to avoid a pay deduction.' },
      ],
    },
    {
      name: 'logs',
      meaning: 'Clock-in and clock-out records; each row is one work session, and a session may end after midnight.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, references: 'employees.employee_id', meaning: 'The employee who worked the session.' },
        { name: 'in_time', type: 'timestamp', primaryKey: true, meaning: 'When the employee clocked in.' },
        { name: 'out_time', type: 'timestamp', primaryKey: true, meaning: 'When the employee clocked out, always after in_time.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Employee 101 clears 12 hours easily, 102 reaches exactly 5 hours only because each session is rounded up, 103 is one minute short of 8 hours and 104 has no sessions at all.',
      rows: {
        employees: [
          [101, 12],
          [102, 5],
          [103, 8],
          [104, 3],
        ],
        logs: [
          [101, '2025-03-03 08:00:00', '2025-03-03 14:00:00'],
          [101, '2025-03-04 09:00:00', '2025-03-04 15:30:00'],
          [102, '2025-03-03 22:10:00', '2025-03-04 01:40:30'],
          [102, '2025-03-05 10:00:00', '2025-03-05 11:29:10'],
          [103, '2025-03-03 09:00:00', '2025-03-03 16:59:00'],
        ],
      },
    },
    {
      id: 'rounding-edges',
      name: 'Rounding per session, one-second sessions and zero hours needed',
      why: 'Employee 201 has two 29m30s sessions that make 60 minutes only when each is rounded on its own; 202 works exactly 60 minutes across a month end; 203 needs 0 hours and has no logs; 204 is saved by a one-second session that rounds up to a minute; 205 is one minute short.',
      rows: {
        employees: [
          [201, 1],
          [202, 1],
          [203, 0],
          [204, 2],
          [205, 2],
        ],
        logs: [
          [201, '2025-06-02 09:00:00', '2025-06-02 09:29:30'],
          [201, '2025-06-02 13:00:00', '2025-06-02 13:29:30'],
          [202, '2025-06-30 23:30:00', '2025-07-01 00:30:00'],
          [204, '2025-06-03 08:00:00', '2025-06-03 09:59:00'],
          [204, '2025-06-03 12:00:00', '2025-06-03 12:00:01'],
          [205, '2025-06-04 07:00:00', '2025-06-04 08:59:00'],
        ],
      },
    },
    {
      id: 'everyone-covered',
      name: 'Everyone worked enough',
      why: 'Both employees log at least their needed hours, so nobody is deducted and the answer is empty.',
      rows: {
        employees: [
          [301, 4],
          [302, 6],
        ],
        logs: [
          [301, '2025-09-01 08:00:00', '2025-09-01 12:00:00'],
          [302, '2025-09-01 07:00:00', '2025-09-01 10:00:00'],
          [302, '2025-09-02 07:00:00', '2025-09-02 10:10:00'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id'],
      rows: [[103], [104]],
    },
    'rounding-edges': {
      columns: ['employee_id'],
      rows: [[205]],
    },
    'everyone-covered': {
      columns: ['employee_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number of each employee who will be deducted.',
      why: 'The question asks only for the ids of employees who fell short of their hours.',
      how: 'In the sample the groups that survive HAVING are 103 and 104, so those two ids are returned.',
      alternatives: 'Returning l.employee_id instead would give NULL for employee 104, who has no log rows at all.',
      tradeoff: 'Taking the id from employees is safe for every employee; the log side may be missing.',
      when: 'Any per-person report built on a LEFT JOIN, where the left table defines the population.',
    },
    {
      line: 2,
      what: 'Reads every employee, calling the table e.',
      why: 'Every employee must be judged, including those who never clocked in during the period.',
      how: 'The sample has four employees; 104 has no sessions but must still be considered and reported.',
      alternatives: 'Starting from logs would only ever see employees who have at least one session.',
      tradeoff: 'Starting from the complete list costs nothing and prevents losing the zero-hour people.',
      when: 'Whenever the people with no activity are exactly the ones most likely to be in the answer.',
    },
    {
      line: 3,
      what: 'Attaches each employee’s sessions, keeping employees who have none.',
      why: 'A LEFT JOIN gives employee 104 one row of NULLs instead of dropping him from the result.',
      how: 'Employee 101 gets two rows, 103 gets one, and 104 gets one row where in_time and out_time are NULL.',
      alternatives: 'An inner join would drop 104 and so miss someone who worked zero hours out of three needed.',
      tradeoff: 'The NULL row has to be handled later, which COALESCE does in the HAVING line.',
      when: 'Counting or summing activity per person when some people have no activity rows.',
    },
    {
      line: 4,
      what: 'Makes one group per employee, carrying the needed_hours value along.',
      why: 'Hours are totalled per employee, and HAVING must compare that total with the employee’s own target.',
      how: 'Employee 102’s two sessions form one group with needed_hours 5.',
      alternatives: 'PostgreSQL also accepts group by e.employee_id alone, because employee_id is the primary key.',
      tradeoff: 'Listing needed_hours explicitly is clearer and lets Odyssey’s trace draw the grouping.',
      when: 'Whenever a non-aggregated column is needed in HAVING or SELECT after grouping.',
    },
    {
      line: 5,
      what: 'Keeps employees whose rounded-up worked hours are below the hours they needed.',
      why: 'Each session’s length in seconds is divided by 60 and rounded up, the minutes are summed, and the total in hours is compared with the target.',
      how: 'Employee 102: 3h30m30s becomes 211 minutes and 1h29m10s becomes 90, so 301 / 60 = 5.02, not below 5; employee 104 sums nothing, COALESCE gives 0, and 0 < 3.',
      alternatives: 'Comparing minutes with needed_hours * 60 avoids the final division and gives the same answer.',
      tradeoff: 'Dividing by 60 keeps the wording of the rule; comparing minutes avoids a repeating decimal.',
      when: 'Payroll or billing rules that round each unit of time before adding the units up.',
    },
    {
      line: 6,
      what: 'Lists the deducted employees by number and ends the statement.',
      why: 'Any order is accepted, and sorting by id makes the answer easy to check by eye.',
      how: 'The sample answer is printed as 103 and then 104.',
      alternatives: 'Ordering by the shortfall would show the furthest-behind employee first instead.',
      tradeoff: 'Key order is neutral and cheap; a business view might prefer the size of the gap.',
      when: 'Presenting any list of ids where the question leaves the order open.',
    },
  ],
  alternatives: [
    {
      name: 'Compare minutes instead of hours',
      sql: `select e.employee_id
from employees e
left join logs l on l.employee_id = e.employee_id
group by e.employee_id, e.needed_hours
having coalesce(sum(ceil(extract(epoch from l.out_time - l.in_time) / 60)), 0) < e.needed_hours * 60
order by e.employee_id;`,
      verdict: 'equivalent',
      explanation: 'Multiplying the target by 60 instead of dividing the total by 60 tests the same inequality without fractions.',
      readability: 'Slightly less literal than the rule, but every value stays a whole number of minutes.',
      performance: 'The same single pass; one multiplication per group instead of one division.',
      prefer: 'This when you want to avoid repeating decimals; the reference when matching the wording matters.',
    },
    {
      name: 'Round the total once instead of each session',
      sql: `select e.employee_id
from employees e
left join logs l on l.employee_id = e.employee_id
group by e.employee_id, e.needed_hours
having ceil(coalesce(sum(extract(epoch from l.out_time - l.in_time)), 0) / 60) / 60 < e.needed_hours
order by e.employee_id;`,
      verdict: 'differs',
      differsOn: ['rounding-edges'],
      explanation: 'Rounding the summed seconds once loses the extra part-minutes each session earns: employee 201’s two 29m30s sessions total 59 minutes instead of 60.',
      readability: 'Looks tidier, but it applies the rounding at the wrong level.',
      performance: 'Marginally cheaper: one CEIL per employee instead of one per session.',
      prefer: 'The reference: the rule rounds every session separately.',
    },
    {
      name: 'Inner join',
      sql: `select e.employee_id
from employees e
join logs l on l.employee_id = e.employee_id
group by e.employee_id, e.needed_hours
having sum(ceil(extract(epoch from l.out_time - l.in_time) / 60)) / 60 < e.needed_hours
order by e.employee_id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Employees with no sessions have nothing to join to and vanish, so employee 104 is never deducted even though he worked 0 of 3 hours.',
      readability: 'Shorter because no COALESCE is needed, which is exactly the problem.',
      performance: 'Slightly cheaper, and wrong for anyone who never clocked in.',
      prefer: 'The reference: an employee with no sessions is the clearest case of a deduction.',
    },
  ],
  debugging: [
    {
      name: 'Exact seconds without rounding',
      sql: `select e.employee_id
from employees e
left join logs l on l.employee_id = e.employee_id
group by e.employee_id, e.needed_hours
having coalesce(sum(extract(epoch from l.out_time - l.in_time)), 0) / 3600 < e.needed_hours
order by e.employee_id;`,
      errorPattern: null,
      differsOn: ['sample', 'rounding-edges'],
      what: 'No error, but employees who only reach their target thanks to rounding are deducted.',
      where: 'The HAVING line sums raw seconds and never rounds a session up.',
      why: 'Employee 102 works 299 minutes and 40 seconds exactly; rounded per session that is 301 minutes, which meets 5 hours.',
      diagnose: 'Compare the per-session minutes by hand for an employee close to the target; the reference counts more.',
      fix: 'Wrap each session’s minutes in ceil(… / 60) before summing.',
      prevent: 'Read where the rounding rule applies — per session, per day or on the total — before writing the aggregate.',
    },
    {
      name: 'MySQL TIMESTAMPDIFF',
      sql: `select e.employee_id
from employees e
left join logs l on l.employee_id = e.employee_id
group by e.employee_id, e.needed_hours
having coalesce(sum(ceil(timestampdiff(second, l.in_time, l.out_time) / 60)), 0) / 60 < e.needed_hours;`,
      errorPattern: 'does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`timestampdiff(second, l.in_time, l.out_time)` in the HAVING line.',
      why: 'TIMESTAMPDIFF is a MySQL function; PostgreSQL subtracts timestamps directly and reads the seconds with EXTRACT(EPOCH FROM …).',
      diagnose: 'The error says a column or function does not exist, naming the MySQL keyword or function.',
      fix: 'Use `extract(epoch from l.out_time - l.in_time)` to get the session length in seconds.',
      prevent: 'Translate MySQL date functions to interval arithmetic before running on PostgreSQL.',
    },
  ],
  experiments: [
    {
      name: 'A one-second session saves employee 103',
      hypothesis: 'Adding a one-second session rounds up to a whole minute, lifting 103 from 479 to 480 minutes and off the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into logs (employee_id, in_time, out_time) values (103, '2025-03-06 07:00:00', '2025-03-06 07:00:01')"],
      changesResult: true,
      why: 'Per-session rounding turns one second into one full minute, which is exactly the minute 103 was missing.',
      conclusion: 'Rounding each session up rewards many short sessions; the rule, not the arithmetic, decides who is deducted.',
    },
    {
      name: 'Show each employee’s rounded minutes',
      hypothesis: 'Listing the minute totals next to the targets shows why 102 passes and 103 fails.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.employee_id, e.needed_hours * 60 as needed_minutes,
       coalesce(sum(ceil(extract(epoch from l.out_time - l.in_time) / 60)), 0) as worked_minutes
from employees e
left join logs l on l.employee_id = e.employee_id
group by e.employee_id, e.needed_hours
order by e.employee_id;`,
      changesResult: true,
      why: 'Without HAVING every employee appears, with 102 at 301 of 300 minutes and 103 at 479 of 480.',
      conclusion: 'Printing the aggregate before filtering on it is the quickest way to check a HAVING condition.',
    },
  ],
  teaching: {
    scenario: 'A repair workshop pays staff in full only if they log their contracted hours. Payroll needs the list of people whose clocked time falls short, using the workshop’s rule that every session is rounded up to the next whole minute.',
    statement: 'Return the employee_id of every employee whose worked hours are below needed_hours. Worked hours are the sum, over the employee’s sessions, of each session’s length rounded up to whole minutes, divided by 60. An employee with no sessions worked 0 hours. Any order is accepted.',
    objective: 'Combine a LEFT JOIN, per-row rounding inside an aggregate and a HAVING comparison against a per-group column.',
    assumptions: [
      'out_time is always later than in_time; a session may cross midnight or a month end.',
      'Rounding applies to each session on its own, and “below” means strictly less than needed_hours.',
      'An employee with no sessions counts as 0 hours worked.',
    ],
    intuition: 'Turn every session into whole minutes rounded up, add them per employee, turn the total into hours and keep the people whose total is less than their target; people with no sessions total zero.',
    construction: [
      'Start from employees so everyone is considered.',
      'LEFT JOIN logs on employee_id.',
      'For each session compute seconds with EXTRACT(EPOCH FROM out_time - in_time), divide by 60 and CEIL.',
      'SUM per employee, COALESCE to 0, divide by 60.',
      'Keep groups where that value is below needed_hours.',
    ],
    processing: 'FROM employees → LEFT JOIN logs → GROUP BY employee_id, needed_hours → HAVING (rounded minutes summed, in hours) < needed_hours → SELECT employee_id → ORDER BY.',
    complexity: 'One join and one grouping pass over the sessions: roughly O(e + l) with a hash join, where e is employees and l is log rows.',
    mistakes: [
      'An inner join that silently drops employees with no sessions.',
      'Rounding the total once instead of every session.',
      'Using MySQL’s TIMESTAMPDIFF, which PostgreSQL does not have.',
    ],
    hints: [
      'Which employee has no rows in logs, and what should his total be?',
      'How do you turn the difference of two timestamps into seconds in PostgreSQL?',
      'Is CEIL applied before or after the SUM?',
    ],
    edgeCases: [
      'No sessions at all: 0 hours, deducted unless needed_hours is 0.',
      'A one-second session counts as a full minute.',
      'Sessions crossing midnight or a month end.',
      'Exactly meeting the target is not a deduction.',
    ],
    postgresNotes: [
      'MySQL’s TIMESTAMPDIFF(SECOND, a, b) becomes EXTRACT(EPOCH FROM b - a) in PostgreSQL.',
      'MySQL’s CEILING is CEIL (CEILING also works) in PostgreSQL; both round numeric values up.',
      'MySQL’s IFNULL becomes COALESCE.',
    ],
    practice: 'Also return how many minutes each deducted employee is short of their target, using the same rounding rule.',
  },
};
