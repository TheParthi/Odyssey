import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select coalesce(e.employee_id, s.employee_id) as employee_id
from employees e
full join salaries s on s.employee_id = e.employee_id
where e.employee_id is null or s.employee_id is null
order by employee_id;`;

export const missingSalaryRecords: SqlProblemDef = {
  id: 'missing-salary-records',
  title: 'Employees with or without salary records',
  catalogueIds: ['lc1965', 'tuf71'],
  interpreted: true,
  area: 11,
  concepts: ['FULL JOIN keeps both sides', 'unmatched on either side', 'COALESCE of two keys', 'IS NULL after an outer join'],
  tables: [
    {
      name: 'employees',
      meaning: 'One row per employee known to HR. HR and payroll keep separate lists, which can disagree.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'The employee.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
      ],
    },
    {
      name: 'salaries',
      meaning: 'One row per employee known to payroll. It is not linked to employees by a foreign key: an id can exist here and not in HR’s list.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'The employee, as payroll records them.' },
        { name: 'salary', type: 'integer', meaning: 'Their salary.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Employee 2 is in HR’s list without a salary; employee 1 has a salary but is missing from HR’s list. Both must be reported.',
      rows: {
        employees: [
          [2, 'Crew'],
          [4, 'Haven'],
          [5, 'Kristian'],
        ],
        salaries: [
          [5, 76071],
          [1, 22517],
          [4, 63539],
        ],
      },
    },
    {
      id: 'one-sided',
      name: 'Only HR has gaps',
      why: 'Payroll lists nobody HR does not know, so only HR-side gaps appear: employees 7 and 8.',
      rows: {
        employees: [
          [6, 'Ada'],
          [7, 'Bo'],
          [8, 'Cy'],
        ],
        salaries: [[6, 50000]],
      },
    },
    {
      id: 'in-sync',
      name: 'Lists agree',
      why: 'Every employee has a salary and every salary an employee, so nothing is missing: an empty result.',
      rows: {
        employees: [[1, 'Ana']],
        salaries: [[1, 40000]],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id'],
      rows: [[1], [2]],
    },
    'one-sided': {
      columns: ['employee_id'],
      rows: [[7], [8]],
    },
    'in-sync': {
      columns: ['employee_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the id from whichever side has it.',
      why: 'An employee missing from HR has their id only in salaries, and one without a salary only in employees.',
      how: 'COALESCE returns its first non-NULL argument. For employee 1, e.employee_id is NULL, so s.employee_id (1) is used.',
      alternatives: '`case when e.employee_id is null then s.employee_id else e.employee_id end` spells it out.',
      tradeoff: 'COALESCE is the standard way to merge two optional values.',
      when: 'Combining keys after a FULL JOIN.',
    },
    {
      line: 2,
      what: 'Reads HR’s list, under the alias e.',
      why: 'One of the two lists being compared.',
      how: 'Three employees in the sample.',
      alternatives: 'Start from salaries: a FULL JOIN is symmetric.',
      tradeoff: 'Which side is written first does not change a full join’s rows.',
      when: 'Comparing two lists that should agree.',
    },
    {
      line: 3,
      what: 'Matches HR’s list with payroll’s, keeping unmatched rows from BOTH sides.',
      why: 'Gaps can be on either side.',
      how: 'Matched ids give one row with both sides filled. HR-only ids get NULLs on the salaries side, payroll-only ids get NULLs on the employees side. The sample produces four rows: 2 (HR only), 4 and 5 (both), 1 (payroll only).',
      alternatives: 'A LEFT JOIN finds only HR-side gaps; a RIGHT JOIN only payroll-side gaps; two queries with UNION give both.',
      tradeoff: 'FULL JOIN does it in one pass.',
      when: 'Reconciling two lists that should agree.',
    },
    {
      line: 4,
      what: 'Keeps only the rows where one side is missing.',
      why: 'Matched employees are complete and not reported.',
      how: 'A NULL key on either side marks a padded side. Employees 4 and 5 have both keys and are dropped.',
      alternatives: '`where e.name is null or s.salary is null` works too, since those columns are NOT NULL in real rows.',
      tradeoff: 'Testing the keys is the safest IS NULL test.',
      when: 'Finding mismatches after an outer join.',
    },
    {
      line: 5,
      what: 'Sorts by employee id and ends the statement.',
      why: 'A sorted list of ids is easy to act on.',
      how: 'ORDER BY uses the output alias.',
      alternatives: 'Add a column saying which side is missing.',
      tradeoff: 'The question asks only for the ids.',
      when: 'Lists of ids to follow up.',
    },
  ],
  alternatives: [
    {
      name: 'LEFT JOIN only',
      sql: `select e.employee_id
from employees e
left join salaries s on s.employee_id = e.employee_id
where s.employee_id is null
order by e.employee_id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Finds employees without a salary but never sees salaries without an employee: employee 1 is missed.',
      readability: 'Simpler, answers half the question.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
    {
      name: 'Two anti-joins with UNION',
      sql: `select e.employee_id
from employees e
left join salaries s on s.employee_id = e.employee_id
where s.employee_id is null
union
select s.employee_id
from salaries s
left join employees e on e.employee_id = s.employee_id
where e.employee_id is null
order by employee_id;`,
      verdict: 'equivalent',
      explanation: 'One query per direction, combined with UNION, which also removes duplicates.',
      readability: 'Each half is a familiar anti-join.',
      performance: 'Reads each table twice.',
      prefer: 'The reference is shorter; this works in databases without FULL JOIN.',
    },
  ],
  debugging: [
    {
      name: 'Ambiguous id',
      sql: `select employee_id
from employees e
full join salaries s on s.employee_id = e.employee_id
where e.employee_id is null or s.employee_id is null;`,
      errorPattern: 'column reference "employee_id" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: 'SELECT `employee_id`.',
      why: 'Both tables have employee_id, and after a full join either can be NULL.',
      diagnose: 'The message names the column.',
      fix: '`coalesce(e.employee_id, s.employee_id)`.',
      prevent: 'Qualify columns, and merge keys explicitly after a FULL JOIN.',
    },
    {
      name: 'Returning only one side’s id',
      sql: `select e.employee_id
from employees e
full join salaries s on s.employee_id = e.employee_id
where e.employee_id is null or s.employee_id is null
order by e.employee_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; employee 1 comes out as NULL.',
      where: 'SELECT `e.employee_id`.',
      why: 'For a payroll-only row, the employees side is the padded one, so its id is NULL.',
      diagnose: 'A NULL id in a list of ids.',
      fix: 'Take the id from whichever side has it, with COALESCE.',
      prevent: 'After a FULL JOIN, either side may be the padded one.',
    },
  ],
  experiments: [
    {
      name: 'The full join’s rows',
      hypothesis: 'Before WHERE, matched ids have both sides, and gaps show NULL on one side.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.employee_id as hr_id, e.name, s.employee_id as payroll_id, s.salary
from employees e
full join salaries s on s.employee_id = e.employee_id
order by coalesce(e.employee_id, s.employee_id);`,
      why: 'Four rows: 1 (payroll only), 2 (HR only), 4 and 5 (both).',
      conclusion: 'WHERE keeps the rows with a NULL key on either side.',
      changesResult: true,
    },
    {
      name: 'Payroll adds employee 2',
      hypothesis: 'A salary for employee 2 removes them from the report.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into salaries (employee_id, salary) values (2, 30000)'],
      why: 'Employee 2 is now matched on both sides.',
      conclusion: 'The report lists only what is still out of step.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'HR and payroll each keep a list of employees; an audit must find every employee who appears in one list but not the other.',
    statement: 'Return the employee_id of every employee whose name is missing (not in employees) or whose salary is missing (not in salaries), sorted by employee_id.',
    objective: 'Use a FULL JOIN to keep unmatched rows from both sides, and merge the two keys with COALESCE.',
    assumptions: ['Each list has at most one row per id.', 'No foreign key links the two lists.'],
    intuition: 'Line the two lists up by id; report every id that has a gap on either side.',
    construction: ['FULL JOIN on employee_id.', 'Keep rows where either key is NULL.', 'Return COALESCE of the two keys.', 'Sort.'],
    processing: 'Logically: FROM employees FULL JOIN salaries (matched pairs plus unmatched rows from both sides) → WHERE one side is missing → SELECT COALESCE(ids) → ORDER BY.',
    complexity: 'A full join of two lists: O(n log n) with sorting or O(n) with hashing.',
    mistakes: ['Using a LEFT JOIN and missing payroll-only ids.', 'Returning one side’s id.', 'An unqualified id.'],
    hints: ['Where can a gap be?', 'Which join keeps unmatched rows from both tables?', 'Which side’s id is NULL on a payroll-only row?'],
    edgeCases: ['Gaps on both sides.', 'Gaps on one side only.', 'Lists in sync: empty result.'],
    practice: 'Add a column that says which list each missing employee is absent from.',
  },
};
