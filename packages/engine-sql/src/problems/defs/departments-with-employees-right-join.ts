import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.employee_id, e.name, d.dept_name
from employee e
right join department d on d.dept_id = e.dept_id
order by d.dept_name, e.employee_id;`;

export const departmentsWithEmployeesRightJoin: SqlProblemDef = {
  id: 'departments-with-employees-right-join',
  title: 'Every department and its employees, with RIGHT JOIN',
  catalogueIds: ['tuf76'],
  interpreted: false,
  area: 11,
  concepts: ['RIGHT JOIN keeps every row of the second table', 'NULL employee columns for an empty department', 'unmatched rows of the first table are dropped', 'RIGHT JOIN as a mirrored LEFT JOIN'],
  tables: [
    {
      name: 'employee',
      meaning: 'One row per employee of a seaside hotel. The department number is typed in by hand and not checked against department.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'The employee.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
        { name: 'dept_id', type: 'integer', meaning: 'The department they work in, as typed in; it may name a department that does not exist.' },
      ],
    },
    {
      name: 'department',
      meaning: 'One row per department of the hotel, including departments that have nobody yet.',
      columns: [
        { name: 'dept_id', type: 'integer', primaryKey: true, meaning: 'The department.' },
        { name: 'dept_name', type: 'text', meaning: 'Its name.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Kitchen has two employees and Front desk one; Housekeeping has none and still appears with NULL employee columns; Tom’s department 40 does not exist, so Tom is not listed.',
      rows: {
        employee: [
          [1, 'Lina', 10],
          [2, 'Marco', 10],
          [3, 'Priya', 20],
          [4, 'Tom', 40],
        ],
        department: [
          [10, 'Kitchen'],
          [20, 'Front desk'],
          [30, 'Housekeeping'],
        ],
      },
    },
    {
      id: 'no-staff',
      name: 'Departments with nobody in them',
      why: 'The hotel has opened two departments but hired nobody, so each department appears once with NULL employee_id and name.',
      rows: {
        employee: [],
        department: [
          [50, 'Laundry'],
          [60, 'Spa'],
        ],
      },
    },
    {
      id: 'no-departments',
      name: 'Employees but no departments',
      why: 'The department table has not been filled in, so there is no department to keep and every employee is unmatched: an empty result.',
      rows: {
        employee: [
          [7, 'Ines', 10],
          [8, 'Kwame', 20],
        ],
        department: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id', 'name', 'dept_name'],
      rows: [
        [3, 'Priya', 'Front desk'],
        [null, null, 'Housekeeping'],
        [1, 'Lina', 'Kitchen'],
        [2, 'Marco', 'Kitchen'],
      ],
    },
    'no-staff': {
      columns: ['employee_id', 'name', 'dept_name'],
      rows: [
        [null, null, 'Laundry'],
        [null, null, 'Spa'],
      ],
    },
    'no-departments': { columns: ['employee_id', 'name', 'dept_name'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the employee’s id and name and the department’s name.',
      why: 'The task asks for exactly these three columns, one row per employee in a department or per empty department.',
      how: 'Each column is qualified with its table’s alias. For an empty department, e.employee_id and e.name are NULL.',
      alternatives: 'Add d.dept_id to tell apart two departments that might share a name.',
      tradeoff: 'Qualifying every column costs a few characters and keeps the query safe if a table gains a same-named column.',
      when: 'Selecting from two joined tables.',
    },
    {
      line: 2,
      what: 'Reads the employees under the alias e, as the left table of the join.',
      why: 'The task frames the join from employee to department.',
      how: 'In a RIGHT JOIN, rows of this left table survive only if they find a matching department.',
      alternatives: 'Start from department instead and use a LEFT JOIN; the rows are the same.',
      tradeoff: 'Which table is written first decides which side LEFT or RIGHT protects.',
      when: 'Setting up any LEFT or RIGHT outer join.',
    },
    {
      line: 3,
      what: 'Matches employees to departments and keeps every department, even one with no employee.',
      why: 'Empty departments must be listed; employees in a department that does not exist must not be.',
      how: 'Pairs with equal dept_id become rows. A department that no employee matches gets one row with the employee columns NULL. An employee whose dept_id matches no department, like Tom, is dropped.',
      alternatives: 'from department d left join employee e on e.dept_id = d.dept_id gives the same rows.',
      tradeoff: 'RIGHT JOIN keeps the table order the question uses; many teams write only LEFT JOINs so every query reads “keep everything on the left”.',
      when: 'Keeping every row of the table written second.',
    },
    {
      line: 4,
      what: 'Sorts by department name, then employee id, and ends the statement.',
      why: 'Any order is accepted; grouping each department’s rows together makes the list easy to read.',
      how: 'Text sorts alphabetically; within Kitchen, Lina (1) comes before Marco (2).',
      alternatives: 'Sort by d.dept_id to follow the department numbering instead.',
      tradeoff: 'A sort is cheap at this size and can be dropped when order does not matter.',
      when: 'Presenting a grouped list to a person.',
    },
  ],
  alternatives: [
    {
      name: 'LEFT JOIN from department',
      sql: `select e.employee_id, e.name, d.dept_name
from department d
left join employee e on e.dept_id = d.dept_id
order by d.dept_name, e.employee_id;`,
      verdict: 'equivalent',
      explanation: 'A RIGHT JOIN is a LEFT JOIN with the tables written the other way round, so keeping every department from the left gives exactly the same rows.',
      readability: 'Many readers find “start from the table you keep” easier to follow.',
      performance: 'Identical: PostgreSQL plans both the same way.',
      prefer: 'Either; LEFT JOIN is the more common style, RIGHT JOIN follows the task’s wording.',
    },
    {
      name: 'INNER JOIN',
      sql: `select e.employee_id, e.name, d.dept_name
from employee e
join department d on d.dept_id = e.dept_id
order by d.dept_name, e.employee_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'no-staff'],
      explanation: 'An inner join keeps only matched pairs, so empty departments vanish: Housekeeping in the sample, and both departments in the no-staff case. With no departments at all both queries return nothing.',
      readability: 'Shorter, and it drops the very rows the task asks to keep.',
      performance: 'The same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'An unqualified join condition',
      sql: `select employee_id, name, dept_name
from employee e
right join department d on dept_id = dept_id;`,
      errorPattern: 'column reference "dept_id" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: 'Line 3: dept_id = dept_id with no table names.',
      why: 'Both tables have a dept_id column, so PostgreSQL cannot tell which one each side means.',
      diagnose: 'The message names the column both tables share.',
      fix: 'Write d.dept_id = e.dept_id.',
      prevent: 'Always qualify the columns of a join condition.',
    },
    {
      name: 'LEFT instead of RIGHT',
      sql: `select e.employee_id, e.name, d.dept_name
from employee e
left join department d on d.dept_id = e.dept_id
order by d.dept_name, e.employee_id;`,
      errorPattern: null,
      differsOn: ['sample', 'no-staff', 'no-departments'],
      what: 'No error; the list keeps every employee instead of every department.',
      where: 'Line 3: left join with employee written first.',
      why: 'A left join protects the left table, here employee. Tom appears with a NULL department and Housekeeping disappears; with no staff the list is empty, and with no departments every employee appears.',
      diagnose: 'A NULL dept_name, which a real department never has, means an employee was padded instead of a department.',
      fix: 'Use right join, or swap the tables and keep left join.',
      prevent: 'Say which table must keep all its rows, then check it is on the protected side.',
    },
  ],
  experiments: [
    {
      name: 'RIGHT against LEFT with the same table order',
      hypothesis: 'With employee written first, LEFT keeps every employee and RIGHT keeps every department, so the rows change.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.employee_id, e.name, d.dept_name
from employee e
left join department d on d.dept_id = e.dept_id
order by d.dept_name, e.employee_id;`,
      why: 'The left join brings Tom in with a NULL department and drops the empty Housekeeping row.',
      conclusion: 'LEFT and RIGHT differ only in which side keeps its unmatched rows.',
      changesResult: true,
    },
    {
      name: 'Housekeeping hires someone',
      hypothesis: 'Adding an employee to department 30 replaces the NULL row for Housekeeping with a real one.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employee (employee_id, name, dept_id) values (5, 'Ines', 30)"],
      why: 'Housekeeping now has a match, so it is no longer padded: its row shows 5, Ines.',
      conclusion: 'A department gets a NULL row only while nobody matches it.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A seaside hotel wants a staffing sheet listing every department and who works in it, so the manager can see at a glance which departments are still empty.',
    statement: 'Return employee_id, name and dept_name for every department: one row per employee who works in it, or, for a department with no employees, one row with employee_id and name NULL. Use a RIGHT JOIN from employee to department; employees whose dept_id matches no department are not returned. Any order is accepted.',
    objective: 'Use RIGHT JOIN to keep every row of the second table, and recognise it as a LEFT JOIN with the tables swapped.',
    assumptions: ['No column is NULL.', 'An employee’s dept_id is not checked against department and may name a department that does not exist.', 'Department names are distinct.'],
    intuition: 'Walk down the list of departments. For each one, write down everyone whose dept_id points at it; if nobody does, write the department with blanks.',
    construction: ['Select e.employee_id, e.name and d.dept_name.', 'From employee e right join department d.', 'Join on d.dept_id = e.dept_id.', 'Sort for reading.'],
    processing: 'Logically: FROM employee RIGHT JOIN department (matched pairs, plus each unmatched department padded with NULL employee columns; unmatched employees dropped) → SELECT the three columns → ORDER BY.',
    complexity: 'An outer join of e employees and d departments on an integer key: about O(e + d) with hashing, plus a sort of the result.',
    mistakes: ['Writing LEFT JOIN with employee first, which keeps employees instead of departments.', 'Using an inner join and losing empty departments.', 'Leaving dept_id unqualified in the ON clause.'],
    hints: ['Which table must keep all its rows?', 'In a RIGHT JOIN, which side is protected?', 'What should an empty department’s employee columns contain?'],
    edgeCases: ['A department with no employees: one row with NULL employee columns.', 'An employee in a department that does not exist: not listed.', 'No employees at all: every department with NULLs.', 'No departments: an empty result.'],
    postgresNotes: [
      'The source names the tables Employee and Department; unquoted identifiers fold to lower case in PostgreSQL, so Odyssey uses employee and department.',
      'PostgreSQL accepts RIGHT JOIN and RIGHT OUTER JOIN as the same thing; OUTER is optional.',
    ],
    practice: 'Count the employees in each department, showing 0 for empty departments, with the same RIGHT JOIN and count(e.employee_id).',
  },
};
