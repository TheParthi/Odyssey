import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.name as employee, coalesce(d.name, 'Unassigned') as department
from employees e
left join departments d on d.id = e.dept_id
order by e.name;`;

export const employeeDepartments: SqlProblemDef = {
  id: 'employee-departments',
  title: 'Every employee and their department',
  catalogueIds: [],
  extra: {
    kind: 'extra-practice',
    row: 'tuf76',
    note: "Odyssey extra practice, not a checklist row. Odyssey wrote it from the title of TakeUForward row 76 before that page was opened; the page turned out to pose a different task, so row 76 now opens a workspace that follows the page. This one is kept as further practice on the same topic; it is not TakeUForward's problem.",
  },
  interpreted: true,
  area: 11,
  concepts: ['LEFT JOIN', 'a nullable foreign key', 'COALESCE for display', 'qualifying shared column names'],
  tables: [
    {
      name: 'departments',
      meaning: 'One row per department of a small design studio.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Department number.' },
        { name: 'name', type: 'text', meaning: 'Department name.' },
      ],
    },
    {
      name: 'employees',
      meaning: 'One row per employee. New joiners may not have a department yet.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Employee number.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
        { name: 'dept_id', type: 'integer', nullable: true, references: 'departments.id', meaning: 'Their department; NULL until they are assigned one.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Cyrus has no department yet and must still be listed; Legal has nobody and is not listed, because the question is about employees.',
      rows: {
        departments: [
          [10, 'Sales'],
          [20, 'Support'],
          [30, 'Legal'],
        ],
        employees: [
          [1, 'Anil', 10],
          [2, 'Bea', 20],
          [3, 'Cyrus', null],
          [4, 'Dina', 10],
        ],
      },
    },
    {
      id: 'nobody-assigned',
      name: 'A new joiner only',
      why: 'The only employee has no department, so the answer is one row reading Unassigned — not an empty list.',
      rows: {
        departments: [[10, 'Sales']],
        employees: [[1, 'Anil', null]],
      },
    },
    {
      id: 'no-employees',
      name: 'Departments but no staff',
      why: 'With no employees there is nobody to list, so the answer is empty even though departments exist.',
      rows: {
        departments: [[10, 'Sales']],
        employees: [],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee', 'department'],
      rows: [
        ['Anil', 'Sales'],
        ['Bea', 'Support'],
        ['Cyrus', 'Unassigned'],
        ['Dina', 'Sales'],
      ],
    },
    'nobody-assigned': { columns: ['employee', 'department'], rows: [['Anil', 'Unassigned']] },
    'no-employees': { columns: ['employee', 'department'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each employee’s name and their department’s name, or Unassigned.',
      why: 'The studio wants a staff list where nobody is left out and nobody shows a blank.',
      how: 'Both tables have a column called `name`, so each is qualified and given its own alias. COALESCE returns the department name, or the text Unassigned when the LEFT JOIN found none.',
      alternatives: 'Leave out COALESCE and show NULL for a missing department.',
      tradeoff: 'A word is friendlier on a printed list; NULL is easier to filter on later. Choose by who reads the result.',
      when: 'Display lists built from an optional relationship.',
    },
    {
      line: 2,
      what: 'Reads every employee, calling the table `e`.',
      why: 'Every employee belongs in the answer, so employees is the preserved, left side.',
      how: 'Four employees in the sample; the LEFT JOIN keeps every one of them.',
      alternatives: 'Starting from departments would list departments, including empty ones like Legal.',
      tradeoff: 'Start from the table whose every row must appear.',
      when: 'Any list of people, orders or items where a related value may be missing.',
    },
    {
      line: 3,
      what: 'Attaches each employee’s department, keeping employees who have none.',
      why: 'Cyrus’s dept_id is NULL; an INNER JOIN would drop him.',
      how: '`d.id = e.dept_id` is UNKNOWN when dept_id is NULL, so nothing matches; the LEFT JOIN keeps Cyrus and fills the department columns with NULL.',
      alternatives: '`from departments d right join employees e on …` keeps the same rows with the tables written the other way round.',
      tradeoff: 'LEFT JOIN with the preserved table first is the common convention; RIGHT JOIN reads backwards.',
      when: 'Following a nullable foreign key.',
    },
    {
      line: 4,
      what: 'Sorts by employee name and ends the statement.',
      why: 'A staff list reads alphabetically.',
      how: 'Sorts the four joined rows by `e.name`.',
      alternatives: '`order by department, employee` groups the list by department.',
      tradeoff: 'Alphabetical by person suits looking someone up; by department suits reading a team.',
      when: 'Lists of people a reader scans for one name.',
    },
  ],
  alternatives: [
    {
      name: 'RIGHT JOIN from departments',
      sql: `select e.name as employee, coalesce(d.name, 'Unassigned') as department
from departments d
right join employees e on d.id = e.dept_id
order by e.name;`,
      verdict: 'equivalent',
      explanation: 'A RIGHT JOIN keeps every row of the right-hand table — employees — exactly as the reference’s LEFT JOIN does.',
      readability: 'The preserved table is written second, which many readers find harder to follow.',
      performance: 'PostgreSQL plans both the same way.',
      prefer: 'The reference.',
    },
    {
      name: 'INNER JOIN',
      sql: `select e.name as employee, coalesce(d.name, 'Unassigned') as department
from employees e
join departments d on d.id = e.dept_id
order by e.name;`,
      verdict: 'differs',
      differsOn: ['sample', 'nobody-assigned'],
      explanation: 'Drops every employee without a department, so COALESCE never sees a NULL and Unassigned never appears.',
      readability: 'Looks complete; is not.',
      performance: 'Fewer rows.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Unqualified name',
      sql: `select name, d.name as department
from employees e
left join departments d on d.id = e.dept_id;`,
      errorPattern: 'column reference "name" is ambiguous',
      what: 'PostgreSQL refuses `name`.',
      where: 'The SELECT list — the bare `name`.',
      why: 'Both employees and departments have a `name` column; PostgreSQL will not guess which you mean.',
      diagnose: 'The message names the column; check which tables in FROM have it.',
      fix: 'Qualify it: `e.name`.',
      prevent: 'Qualify every column in a multi-table query.',
    },
    {
      name: 'Joining on the wrong key',
      sql: `select e.name as employee, coalesce(d.name, 'Unassigned') as department
from employees e
left join departments d on d.id = e.id
order by e.name;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; everyone shows as Unassigned.',
      where: 'ON `d.id = e.id`.',
      why: 'It compares a department number with an employee number. They never match here, and the LEFT JOIN quietly pads every row.',
      diagnose: 'If a LEFT JOIN pads every row, check that ON compares a foreign key with the key it refers to.',
      fix: '`on d.id = e.dept_id`.',
      prevent: 'Read the schema’s relationships before writing ON: dept_id refers to departments.id.',
    },
  ],
  experiments: [
    {
      name: 'FULL JOIN shows the empty department too',
      hypothesis: 'A FULL JOIN adds Legal, a department with nobody in it.',
      caseId: 'sample',
      before: `select e.name as employee, d.name as department
from employees e
left join departments d on d.id = e.dept_id
order by e.name;`,
      after: `select e.name as employee, d.name as department
from employees e
full join departments d on d.id = e.dept_id
order by e.name;`,
      why: 'FULL JOIN keeps unmatched rows from both sides: Cyrus with no department, and Legal with no employee.',
      conclusion: 'The join type decides which side’s unmatched rows survive.',
      changesResult: true,
    },
    {
      name: 'Assign Cyrus to Legal',
      hypothesis: 'Giving Cyrus a department replaces Unassigned with Legal.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update employees set dept_id = 30 where id = 3'],
      why: 'His dept_id now matches department 30.',
      conclusion: 'COALESCE only fills in what the join could not find.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A design studio prints a staff list with each person’s department; new joiners who have no department yet must still appear.',
    statement: 'Return every employee’s name and their department’s name, writing Unassigned for employees with no department, ordered by employee name.',
    objective: 'Follow a nullable foreign key with a LEFT JOIN and present the missing value with COALESCE.',
    assumptions: ['An employee has at most one department.', 'A NULL dept_id means not assigned yet.'],
    intuition: 'Start from every employee, look up the department where there is one, and say Unassigned where there is not.',
    construction: ['LEFT JOIN employees to departments on dept_id.', 'Qualify both name columns and alias them.', 'Wrap the department name in COALESCE.', 'Sort by employee name.'],
    processing: 'Logically: FROM employees → LEFT JOIN departments (unmatched employees padded with NULL) → SELECT with COALESCE → ORDER BY e.name.',
    complexity: 'One join on the department key and a sort of the employees: about O(e log e).',
    mistakes: ['An inner join that drops new joiners.', 'An unqualified `name`.', 'Joining on the wrong column.'],
    hints: ['Which employee has no department?', 'Which join keeps him?', 'How do you turn NULL into a word?'],
    edgeCases: ['No department: Unassigned.', 'Empty department: not listed.', 'No employees: empty result.'],
    practice: 'List every department with the number of employees in it, including departments with nobody.',
  },
};
