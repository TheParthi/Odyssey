import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.employee_id, e.name, s.salary
from employees e
join salaries s on s.employee_id = e.employee_id
order by e.employee_id;`;

export const employeesWithSalaryRows: SqlProblemDef = {
  id: 'employees-with-salary-rows',
  title: 'Employees who have a salary record',
  catalogueIds: ['tuf78'],
  interpreted: false,
  area: 11,
  concepts: ['INNER JOIN keeps only matched pairs', 'unmatched rows on either side disappear', 'qualifying a shared column name', 'a join condition that compares a table with itself'],
  tables: [
    {
      name: 'employees',
      meaning: 'One row per employee of a small bicycle-repair cooperative.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'The employee.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
      ],
    },
    {
      name: 'salaries',
      meaning: 'One row per salary the treasurer has recorded. It is not linked to employees by a foreign key, so a salary can be recorded for an id that is not, or no longer, on the staff list.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Whose salary it is.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary, in whole currency units.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three of the four employees have a salary row and are listed with it; Lena has none yet and is left out.',
      rows: {
        employees: [
          [1, 'Kofi'],
          [2, 'Lena'],
          [3, 'Matteo'],
          [4, 'Nadia'],
        ],
        salaries: [
          [4, 71000],
          [1, 58000],
          [3, 49500],
        ],
      },
    },
    {
      id: 'stray-salary',
      name: 'A salary for someone not on the staff list',
      why: 'Salary 8 belongs to an id that is not in employees, so it is left out too: an inner join drops unmatched rows from both sides, leaving only Iris.',
      rows: {
        employees: [[7, 'Iris']],
        salaries: [
          [7, 39000],
          [8, 42000],
        ],
      },
    },
    {
      id: 'no-salaries',
      name: 'No salaries recorded yet',
      why: 'The treasurer has not recorded any salary, so no employee has a match: an empty result.',
      rows: {
        employees: [
          [20, 'Oren'],
          [21, 'Pia'],
        ],
        salaries: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id', 'name', 'salary'],
      rows: [
        [1, 'Kofi', 58000],
        [3, 'Matteo', 49500],
        [4, 'Nadia', 71000],
      ],
    },
    'stray-salary': {
      columns: ['employee_id', 'name', 'salary'],
      rows: [[7, 'Iris', 39000]],
    },
    'no-salaries': { columns: ['employee_id', 'name', 'salary'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the employee’s id and name and their salary.',
      why: 'The task asks for these three columns for each employee with a salary row.',
      how: 'employee_id is taken from employees (it is equal in salaries on every joined row); name from employees, salary from salaries.',
      alternatives: 's.employee_id would give the same value, because the join only pairs rows whose ids are equal.',
      tradeoff: 'Qualifying with e. makes it plain which table the id is read from and avoids an ambiguity error.',
      when: 'Selecting from two tables that share a column name.',
    },
    {
      line: 2,
      what: 'Reads the staff list under the alias e.',
      why: 'The names come from here, and only real employees should be listed.',
      how: 'Every employee is read; the join on the next line keeps those with a salary.',
      alternatives: 'Start from salaries: an inner join returns the same rows whichever table comes first.',
      tradeoff: 'The order is only about readability for an inner join.',
      when: 'Choosing the first table of a join.',
    },
    {
      line: 3,
      what: 'Pairs each employee with their salary row and keeps only the pairs that match.',
      why: 'An employee “with a salary record” is exactly one that finds a partner in salaries.',
      how: 'JOIN on its own means INNER JOIN. Rows with equal employee_id are combined; Lena (no salary) and salary 8 (no employee) find no partner and are dropped.',
      alternatives: 'join salaries using (employee_id) states the shared column once; an EXISTS test would find the employees but could not return the salary.',
      tradeoff: 'ON works for any condition and keeps both id columns available; USING is shorter when the names match.',
      when: 'Combining two tables where only rows present in both matter.',
    },
    {
      line: 4,
      what: 'Sorts by employee id and ends the statement.',
      why: 'Any order is accepted; numbering order is easiest to check.',
      how: 'Applied to the joined rows.',
      alternatives: 'Sort by salary descending to see the highest paid first.',
      tradeoff: 'Sorting costs little here and can be dropped when order does not matter.',
      when: 'Presenting a list to a person.',
    },
  ],
  alternatives: [
    {
      name: 'JOIN … USING (employee_id)',
      sql: `select employee_id, name, salary
from employees
join salaries using (employee_id)
order by employee_id;`,
      verdict: 'equivalent',
      explanation: 'USING (employee_id) is the same equality test, and it merges the two id columns into one, so employee_id needs no table prefix.',
      readability: 'Shorter, with no aliases needed.',
      performance: 'Identical plan.',
      prefer: 'Either; USING is neat when the shared column has the same name on both sides.',
    },
    {
      name: 'LEFT JOIN',
      sql: `select e.employee_id, e.name, s.salary
from employees e
left join salaries s on s.employee_id = e.employee_id
order by e.employee_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'no-salaries'],
      explanation: 'A left join also lists employees without a salary, with salary NULL: Lena in the sample and both employees in the last case. In the stray-salary case every employee has a salary, so the two agree.',
      readability: 'Looks almost identical, and answers “all employees” instead.',
      performance: 'The same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'An unqualified employee_id',
      sql: `select employee_id, name, salary
from employees e
join salaries s on s.employee_id = e.employee_id;`,
      errorPattern: 'column reference "employee_id" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: 'Line 1: employee_id without a table.',
      why: 'Both employees and salaries have an employee_id column; with ON, both remain visible and PostgreSQL will not choose one.',
      diagnose: 'The message names the column both tables have.',
      fix: 'Write e.employee_id, or join with USING (employee_id).',
      prevent: 'Qualify every column of a join whose name appears in both tables.',
    },
    {
      name: 'Comparing salaries with itself',
      sql: `select e.employee_id, e.name, s.salary
from employees e
join salaries s on s.employee_id = s.employee_id
order by e.employee_id;`,
      errorPattern: null,
      differsOn: ['sample', 'stray-salary'],
      what: 'No error; every employee is paired with every salary.',
      where: 'Line 3: both sides of the condition use the alias s.',
      why: 's.employee_id = s.employee_id is true on every row, so nothing links the two tables and the join behaves like a cross join: 4 × 3 = 12 rows in the sample. With no salaries there is nothing to pair, so the last case still looks right.',
      diagnose: 'Far more rows than either table has, and employees appearing with other people’s salaries.',
      fix: 'Compare columns from the two tables: s.employee_id = e.employee_id.',
      prevent: 'Check that a join condition names both aliases.',
    },
  ],
  experiments: [
    {
      name: 'Lena gets a salary',
      hypothesis: 'Recording a salary for employee 2 adds her to the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into salaries (employee_id, salary) values (2, 45000)'],
      why: 'Lena now has a matching salary row, so the inner join keeps her: four rows.',
      conclusion: 'An inner join lists exactly the employees with a partner in salaries.',
      changesResult: true,
    },
    {
      name: 'INNER against LEFT',
      hypothesis: 'A left join adds the employee who has no salary, with a NULL salary.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.employee_id, e.name, s.salary
from employees e
left join salaries s on s.employee_id = e.employee_id
order by e.employee_id;`,
      why: 'The left join keeps Lena with salary NULL, giving four rows instead of three.',
      conclusion: 'Choose INNER when the question is about rows present in both tables.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A bicycle-repair cooperative’s treasurer is preparing payslips and wants the employees whose salary has already been recorded, with the amount.',
    statement: 'Return employee_id, name and salary for every employee who has a row in salaries. Any order is accepted.',
    objective: 'Use an INNER JOIN to keep only rows present in both tables, and see that unmatched rows on either side drop out.',
    assumptions: ['No column is NULL.', 'Each employee has at most one salary row.', '“Confirmed” means only that a salary row exists; there is no separate flag.'],
    intuition: 'Put the staff list next to the salary list and keep the people who appear on both, reading the amount from the salary list.',
    construction: ['Select e.employee_id, e.name and s.salary.', 'From employees e join salaries s.', 'Join on s.employee_id = e.employee_id.', 'Sort for reading.'],
    processing: 'Logically: FROM employees INNER JOIN salaries (only pairs with equal employee_id) → SELECT the three columns → ORDER BY e.employee_id.',
    complexity: 'An inner join of e employees and s salaries on an integer key: about O(e + s) with hashing, plus a sort of the result.',
    mistakes: ['Using a LEFT JOIN, which also lists employees without a salary.', 'Leaving employee_id unqualified.', 'Writing the same alias on both sides of the ON condition.'],
    hints: ['Which join keeps only rows that have a partner on the other side?', 'Which table must the id be read from to avoid ambiguity?', 'What happens to a salary for an id not on the staff list?'],
    edgeCases: ['An employee without a salary is not listed.', 'A salary for an unknown id is not listed.', 'No salaries at all: an empty result.'],
    postgresNotes: [
      'The source names the tables Employees and Salaries; unquoted identifiers fold to lower case in PostgreSQL, so Odyssey uses employees and salaries.',
      'In PostgreSQL JOIN and INNER JOIN are the same; a JOIN with no ON or USING is a syntax error rather than a cross join.',
    ],
    practice: 'List the employees who do NOT yet have a salary row, using a LEFT JOIN and IS NULL.',
  },
};
