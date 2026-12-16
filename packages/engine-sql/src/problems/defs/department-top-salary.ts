import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select d.name as department, e.name as employee, e.salary
from employee e
join department d on d.id = e.department_id
left join employee h on h.department_id = e.department_id and h.salary > e.salary
where h.id is null
order by department, employee;`;

export const departmentTopSalary: SqlProblemDef = {
  id: 'department-top-salary',
  title: 'Highest-paid employees in each department',
  catalogueIds: ['lc184'],
  interpreted: true,
  area: 11,
  concepts: ['anti-join (LEFT JOIN … IS NULL)', 'self-join with an inequality', 'ties at the top', 'why MAX alone loses the name'],
  tables: [
    {
      name: 'department',
      meaning: 'One row per department.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'The department.' },
        { name: 'name', type: 'text', meaning: 'Its name.' },
      ],
    },
    {
      name: 'employee',
      meaning: 'One row per employee, with their salary and department.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'The employee.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
        { name: 'salary', type: 'integer', meaning: 'Their salary.' },
        { name: 'department_id', type: 'integer', references: 'department.id', meaning: 'Their department.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'IT has two people tied at the top salary and both must be listed; Sales has one clear top earner.',
      rows: {
        department: [
          [1, 'IT'],
          [2, 'Sales'],
        ],
        employee: [
          [1, 'Joe', 70000, 1],
          [2, 'Jim', 90000, 1],
          [3, 'Henry', 80000, 2],
          [4, 'Sam', 60000, 2],
          [5, 'Max', 90000, 1],
        ],
      },
    },
    {
      id: 'empty-department',
      name: 'A department with nobody in it',
      why: 'Legal has no employees, so it has no top earner and does not appear; HR has one person, who is the top by default.',
      rows: {
        department: [
          [1, 'HR'],
          [2, 'Legal'],
        ],
        employee: [[1, 'Ines', 50000, 1]],
      },
    },
    {
      id: 'no-staff',
      name: 'No employees at all',
      why: 'Departments exist but no employee does, so nobody is the highest paid anywhere: an empty result.',
      rows: { department: [[1, 'IT']], employee: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['department', 'employee', 'salary'],
      rows: [['IT', 'Jim', 90000], ['IT', 'Max', 90000], ['Sales', 'Henry', 80000]],
    },
    'empty-department': {
      columns: ['department', 'employee', 'salary'],
      rows: [['HR', 'Ines', 50000]],
    },
    'no-staff': {
      columns: ['department', 'employee', 'salary'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the department name, the employee’s name and their salary.',
      why: 'The question asks who earns the most in each department, and how much.',
      how: 'Each output row is one employee who survived the anti-join below, with their department’s name.',
      alternatives: 'Return e.id too, in case two people share a name.',
      tradeoff: 'Names read well; ids are unambiguous.',
      when: 'Reporting the rows that win a comparison.',
    },
    {
      line: 2,
      what: 'Reads employees as the candidates, under the alias e.',
      why: 'Every employee is a candidate for top earner of their department.',
      how: 'Each of the five sample employees is checked in turn.',
      alternatives: 'Starting from department and joining employee reads the same rows.',
      tradeoff: 'Start from the table whose rows the answer lists.',
      when: 'Self-joins that compare a row with its peers.',
    },
    {
      line: 3,
      what: 'Attaches each candidate’s department name.',
      why: 'The output shows the department by name, which lives in department.',
      how: 'Each employee has exactly one department, so this join neither adds nor drops rows.',
      alternatives: 'Leave it out and return department_id if the name is not needed.',
      tradeoff: 'One extra key lookup per employee for a readable result.',
      when: 'Fetching a label from the table that owns it.',
    },
    {
      line: 4,
      what: 'Looks for a colleague in the same department who earns MORE than the candidate.',
      why: 'A candidate is the top earner exactly when no such colleague exists.',
      how: 'For Joe (70000, IT), Jim and Max both match, so Joe gets two rows with h filled in. For Jim (90000), nobody in IT earns more, so the LEFT JOIN keeps Jim once with h all NULL. Max is the same.',
      alternatives: 'Compare with `max(salary)` per department — but that needs a subquery or a second query.',
      tradeoff: 'The anti-join needs only joins, and keeps ties naturally; on large tables it compares many pairs.',
      when: 'Finding rows with no better row: the top, the latest, the first.',
    },
    {
      line: 5,
      what: 'Keeps only candidates for whom no higher earner was found.',
      why: 'h.id is NULL only on the padded row the LEFT JOIN adds when nothing matched.',
      how: 'id is the key of employee and never NULL in a real row, so `h.id is null` means “no colleague earns more”. Jim, Max and Henry pass; Joe and Sam do not.',
      alternatives: '`where h.salary is null` works too, since salary is NOT NULL in real rows.',
      tradeoff: 'Testing the key is safest: a key is never NULL in a matched row.',
      when: 'Every anti-join: LEFT JOIN, then IS NULL on the right table’s key.',
    },
    {
      line: 6,
      what: 'Sorts by department, then employee, and ends the statement.',
      why: 'Ties appear in a predictable order.',
      how: 'ORDER BY can use the output aliases department and employee.',
      alternatives: 'Sort by salary descending to compare departments’ top pay.',
      tradeoff: 'Grouped by department for reading; by salary for comparison.',
      when: 'Lists in which several rows may belong to one group.',
    },
  ],
  alternatives: [
    {
      name: 'Top salary only, with MAX',
      sql: `select d.name as department, max(e.salary) as salary
from employee e
join department d on d.id = e.department_id
group by d.name
order by department;`,
      verdict: 'differs',
      differsOn: ['sample', 'empty-department', 'no-staff'],
      explanation: 'Finds each department’s top salary but cannot say who earns it: the result has two columns, not three, so it never matches — not even the empty case — and IT’s tie collapses into one row.',
      readability: 'Simple — and answers a smaller question.',
      performance: 'One grouping pass, cheaper than the self-join.',
      prefer: 'This when only the amount is wanted; the reference when the people are.',
    },
    {
      name: 'Not equal instead of greater',
      sql: `select d.name as department, e.name as employee, e.salary
from employee e
join department d on d.id = e.department_id
left join employee h on h.department_id = e.department_id and h.salary >= e.salary and h.id <> e.id
where h.id is null
order by department, employee;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'With `>=` a tied colleague counts as “at least as good”, so Jim and Max cancel each other out and IT disappears. Departments without ties agree.',
      readability: 'One character different.',
      performance: 'Same.',
      prefer: 'The reference — unless the question says ties should be dropped.',
    },
  ],
  debugging: [
    {
      name: 'Name next to MAX',
      sql: `select d.name as department, e.name as employee, max(e.salary) as salary
from employee e
join department d on d.id = e.department_id
group by d.name;`,
      errorPattern: 'must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses the statement.',
      where: 'SELECT `e.name`.',
      why: 'A department has several employees; MAX finds the top salary, but PostgreSQL will not guess whose name goes with it.',
      diagnose: 'The message names e.name: grouping lost the individual rows.',
      fix: 'Keep the rows and remove the beaten ones with the anti-join.',
      prevent: 'An aggregate summarises a group; to keep the row that holds the maximum, compare rows instead.',
    },
    {
      name: 'An inner join instead of LEFT JOIN',
      sql: `select d.name as department, e.name as employee, e.salary
from employee e
join department d on d.id = e.department_id
join employee h on h.department_id = e.department_id and h.salary > e.salary
where h.id is null
order by department, employee;`,
      errorPattern: null,
      differsOn: ['sample', 'empty-department'],
      what: 'No error; the result is always empty.',
      where: 'The second `join` — it must be a LEFT JOIN.',
      why: 'An inner join keeps only candidates who HAVE a higher earner; h.id is never NULL on those rows, so WHERE removes them all.',
      diagnose: 'An empty result where you expected rows: run without WHERE and see that the top earners are missing.',
      fix: 'Use `left join`.',
      prevent: 'An anti-join is LEFT JOIN plus IS NULL; one without the other does nothing useful.',
    },
  ],
  experiments: [
    {
      name: 'Before the anti-join filter',
      hypothesis: 'Without WHERE, each candidate appears once per colleague who out-earns them, or once with NULLs if nobody does.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.name as employee, e.salary, h.name as earns_more
from employee e
left join employee h on h.department_id = e.department_id and h.salary > e.salary
order by e.name, h.name;`,
      why: 'Joe appears twice (Jim, Max), Sam once (Henry); Jim, Max and Henry appear with NULL.',
      conclusion: 'The NULL rows are exactly the top earners.',
      changesResult: true,
    },
    {
      name: 'Sam gets a raise',
      hypothesis: 'Raising Sam above Henry makes Sam the top of Sales and removes Henry.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update employee set salary = 85000 where id = 4'],
      why: 'Henry now has a colleague who earns more.',
      conclusion: 'The anti-join re-evaluates every comparison on the current data.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'HR wants to know who is paid the most in each department, including every person when several share the top salary.',
    statement: 'Return the department name, the employee name and the salary of every employee whose salary is the highest in their department, sorted by department then employee.',
    objective: 'Find the rows with no better row using an anti-join: LEFT JOIN on “someone better” and keep the rows where nothing matched.',
    assumptions: ['salary is never NULL.', 'Every employee belongs to an existing department.'],
    intuition: 'An employee is the top earner if you cannot find a colleague in the same department who earns more.',
    construction: ['Join employee to department for the name.', 'LEFT JOIN employee h on same department and higher salary.', 'Keep rows where h.id is NULL.', 'Select and sort.'],
    processing: 'Logically: FROM employee e → JOIN department → LEFT JOIN employee h (higher earners, or one NULL row) → WHERE h.id IS NULL → SELECT → ORDER BY.',
    complexity: 'The self-join compares each employee with the colleagues of their department: up to O(k²) per department of size k.',
    mistakes: ['Selecting the name next to MAX.', 'Using an inner join for the anti-join.', 'Using >= and losing ties.'],
    hints: ['What does it mean for nobody to earn more than you?', 'Which join keeps a row even when nothing matches?', 'What is NULL on the padded row?'],
    edgeCases: ['Two people tied at the top: both listed.', 'A department with one person.', 'A department with nobody: not listed.'],
    practice: 'Return the lowest-paid employee of each department with the same technique.',
  },
};
