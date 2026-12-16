import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.employee_id, e.department_id
from employee e
where e.primary_flag = 'Y'
   or (select count(*) from employee x where x.employee_id = e.employee_id) = 1
order by e.employee_id;`;

export const homeDepartment: SqlProblemDef = {
  id: 'home-department',
  title: 'Each employee’s primary department',
  catalogueIds: ['lc1789'],
  interpreted: false,
  area: 14,
  concepts: ['OR between a flag and a per-person count', 'correlated COUNT subquery', 'COUNT(*) OVER (PARTITION BY …) as the window version', 'single-quoted text literals'],
  tables: [
    {
      name: 'employee',
      meaning: 'Which departments of a hospital each employee works in. Someone in several departments has exactly one marked as primary; someone in one department has it marked N.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Staff number.' },
        { name: 'department_id', type: 'integer', primaryKey: true, meaning: 'A department they work in.' },
        { name: 'primary_flag', type: 'text', meaning: "'Y' if this is their primary department, otherwise 'N'." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Employee 1 works in two departments and 20 is primary. Employee 2 works only in 30, flagged N, so 30 is their department. Employee 3 has three departments and 10 is primary.',
      rows: {
        employee: [
          [1, 10, 'N'],
          [1, 20, 'Y'],
          [2, 30, 'N'],
          [3, 10, 'Y'],
          [3, 20, 'N'],
          [3, 30, 'N'],
        ],
      },
    },
    {
      id: 'all-single',
      name: 'Everyone in one department',
      why: 'Nobody has a Y flag; each person’s single department is still their answer.',
      rows: {
        employee: [
          [5, 40, 'N'],
          [6, 40, 'N'],
          [7, 50, 'N'],
        ],
      },
    },
    {
      id: 'no-staff',
      name: 'No staff',
      why: 'An empty table gives an empty answer.',
      rows: { employee: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id', 'department_id'],
      rows: [[1, 20], [2, 30], [3, 10]],
    },
    'all-single': {
      columns: ['employee_id', 'department_id'],
      rows: [[5, 40], [6, 40], [7, 50]],
    },
    'no-staff': {
      columns: ['employee_id', 'department_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each employee with their chosen department.',
      why: 'The answer is one department per employee.',
      how: 'Only rows that pass the WHERE test are returned, and exactly one per employee passes.',
      alternatives: '`select *` would also show the flag, which was not asked for.',
      tradeoff: 'Two columns match the question.',
      when: 'Picking one row per person from a many-to-many table.',
    },
    {
      line: 2,
      what: 'Reads every employee–department pair, calling the table `e`.',
      why: 'Each pair is tested: is this the employee’s primary department?',
      how: 'Six pairs for three employees in the sample.',
      alternatives: 'Grouping first and joining back is another route.',
      tradeoff: 'A per-row test keeps the query in one level.',
      when: 'Filtering rows of a link table.',
    },
    {
      line: 3,
      what: 'Keeps the pair if it is marked as primary.',
      why: 'For anyone in several departments, the Y row is the answer.',
      how: "Employee 1’s (1, 20, 'Y') passes here.",
      alternatives: "primary_flag <> 'N' says the same for these two values.",
      tradeoff: 'Testing for Y is clearer about intent.',
      when: 'Choosing the flagged row among several.',
    },
    {
      line: 4,
      what: 'Also keeps the pair if it is the employee’s only department.',
      why: 'Someone in one department has it flagged N, but it is still their department.',
      how: 'The subquery counts the employee’s rows; employee 2 has exactly 1.',
      alternatives: 'count(*) over (partition by employee_id) computes the same count for all rows at once.',
      tradeoff: 'The subquery is easy to trace; the window is faster on large tables.',
      when: 'Rules with a fallback for people who have only one option.',
    },
    {
      line: 5,
      what: 'Lists by employee and ends the statement.',
      why: 'Any order is accepted; employee order makes checking easy.',
      how: 'Sorts the surviving pairs by employee_id.',
      alternatives: 'Ordering by department groups staff per department.',
      tradeoff: 'Employee order matches the one-row-per-employee answer.',
      when: 'Per-person lists with one row each.',
    },
  ],
  alternatives: [
    {
      name: 'Window count',
      sql: `select employee_id, department_id
from (
  select employee_id, department_id, primary_flag,
         count(*) over (partition by employee_id) as departments
  from employee
) e
where primary_flag = 'Y' or departments = 1
order by employee_id;`,
      verdict: 'equivalent',
      explanation: 'The window attaches each employee’s number of departments to every row; the outer filter is then the same rule.',
      readability: 'Clear once windows are known.',
      performance: 'One pass instead of a subquery per row.',
      prefer: 'This on large tables; the reference is the one Odyssey can trace.',
    },
    {
      name: 'Primary flag only',
      sql: `select employee_id, department_id
from employee
where primary_flag = 'Y'
order by employee_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'all-single'],
      explanation: 'Employees with one department are never flagged Y, so they disappear.',
      readability: 'Simplest.',
      performance: 'Fastest.',
      prefer: 'The reference: the fallback rule matters.',
    },
  ],
  debugging: [
    {
      name: 'Testing the flag after GROUP BY',
      sql: `select employee_id, department_id
from employee
group by employee_id
having count(*) = 1 or primary_flag = 'Y';`,
      errorPattern: 'column "employee.department_id" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`department_id` in SELECT and `primary_flag` in HAVING.',
      why: 'After grouping by employee there is one row per employee, so a single department or flag is undefined.',
      diagnose: 'The error names a column that is neither grouped nor aggregated.',
      fix: 'Test each row instead, using a count per employee from a subquery or window.',
      prevent: 'Decide first whether the rule is about rows or about groups.',
    },
    {
      name: 'Double quotes around Y',
      sql: `select employee_id, department_id
from employee
where primary_flag = "Y";`,
      errorPattern: 'column "Y" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`"Y"`.',
      why: 'In PostgreSQL double quotes name a column; text values need single quotes.',
      diagnose: 'A “column does not exist” error naming a value.',
      fix: "Write 'Y'.",
      prevent: 'Single quotes for values, double quotes only for names.',
    },
  ],
  experiments: [
    {
      name: 'Employee 2 joins a second department',
      hypothesis: 'If employee 2 also works in 40 and nothing is marked Y, employee 2 disappears from the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employee (employee_id, department_id, primary_flag) values (2, 40, 'N')"],
      why: 'Employee 2 now has two departments and neither is primary, so no row passes either test.',
      conclusion: 'The rule relies on the data promise that anyone in several departments has one Y.',
      changesResult: true,
    },
    {
      name: 'Show the department counts',
      hypothesis: 'Printing each pair with the employee’s department count shows which rows the fallback keeps.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.employee_id, e.department_id, e.primary_flag,
       (select count(*) from employee x where x.employee_id = e.employee_id) as departments
from employee e
order by e.employee_id, e.department_id;`,
      why: 'Employee 2 shows 1; employees 1 and 3 show 2 and 3, so only their Y rows pass.',
      conclusion: 'Each row passes for exactly one reason.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A hospital lists which departments each staff member works in. Payroll needs one home department per person.',
    statement: 'Return employee_id and department_id for each employee’s primary department: the one flagged Y, or, for someone who works in only one department, that department. Any order is accepted.',
    objective: 'Combine a flag test with a per-person count so every person gets exactly one row.',
    assumptions: ['Someone in several departments has exactly one Y.', 'Someone in one department has it flagged N.'],
    intuition: 'A row is the answer if it is flagged Y, or if it is the person’s only row.',
    construction: ["Test primary_flag = 'Y'.", 'Count the person’s rows with a correlated subquery.', 'Keep the row if either test passes.'],
    processing: 'FROM employee e → WHERE flag is Y OR the subquery count is 1 → SELECT → ORDER BY.',
    complexity: 'A count per row: O(n²) as written, O(n log n) with the window version.',
    mistakes: ['Testing only the flag.', 'Grouping by employee and then reading row values.', 'Double quotes around a text value.'],
    hints: ['What flag does a one-department employee have?', 'How do you know someone has only one department?', 'Can a row pass both tests?'],
    edgeCases: ['Nobody flagged Y.', 'Three or more departments.', 'Empty table.'],
    postgresNotes: ['MySQL accepts "Y" as a text value by default; PostgreSQL reads it as a column name.'],
    practice: 'Also return how many departments each employee works in.',
  },
};
