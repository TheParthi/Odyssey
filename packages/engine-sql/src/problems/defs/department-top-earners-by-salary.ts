import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select d.name as department, e.name as employee, e.salary
from employee e
join department d on d.id = e.department_id
where e.salary = (select max(x.salary)
                  from employee x
                  where x.department_id = e.department_id)
order by e.salary desc, e.name;`;

export const departmentTopEarnersBySalary: SqlProblemDef = {
  id: 'department-top-earners-by-salary',
  title: 'Top earners in each department, highest pay first',
  catalogueIds: ['tuf20'],
  interpreted: false,
  area: 12,
  concepts: ['a correlated subquery for the per-department maximum', 'ties at the top are all kept', 'why MAX with GROUP BY alone loses the name', 'a two-key ORDER BY: descending then ascending'],
  tables: [
    {
      name: 'department',
      meaning: 'One row per team in a regional bus company.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'The department.' },
        { name: 'name', type: 'text', meaning: 'The department’s name; never NULL.' },
      ],
    },
    {
      name: 'employee',
      meaning: 'One row per member of staff, with their monthly salary and the department they belong to.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'The employee.' },
        { name: 'name', type: 'text', meaning: 'The employee’s name.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary, in euros.' },
        { name: 'department_id', type: 'integer', references: 'department.id', meaning: 'The department they work in.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Workshop has two mechanics tied on the top salary, so both are listed, Mira before Rohan by name; Dispatch has a single top earner, listed after them because the pay is lower.',
      rows: {
        department: [
          [1, 'Workshop'],
          [2, 'Dispatch'],
        ],
        employee: [
          [1, 'Rohan', 5200, 1],
          [2, 'Mira', 5200, 1],
          [3, 'Lukas', 3100, 1],
          [4, 'Sana', 4800, 2],
          [5, 'Theo', 4500, 2],
        ],
      },
    },
    {
      id: 'order-rule',
      name: 'Pay order is not department order',
      why: 'Sorting by department name or by id would put Accounts first; the rule sorts by salary, so the two 6100 earners come first (Anil before Zoe by name) and Accounts last. Routes has no staff and contributes nothing.',
      rows: {
        department: [
          [1, 'Accounts'],
          [2, 'Bakery Kiosk'],
          [3, 'Cleaning'],
          [4, 'Routes'],
        ],
        employee: [
          [10, 'Bea', 3000, 1],
          [11, 'Ola', 2700, 1],
          [12, 'Zoe', 6100, 2],
          [13, 'Ken', 2500, 2],
          [14, 'Anil', 6100, 3],
        ],
      },
    },
    {
      id: 'no-staff',
      name: 'Departments without staff',
      why: 'Departments exist but nobody has been hired yet, so there is no top earner anywhere: an empty result.',
      rows: {
        department: [
          [1, 'Workshop'],
          [2, 'Dispatch'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['department', 'employee', 'salary'],
      rows: [
        ['Workshop', 'Mira', 5200],
        ['Workshop', 'Rohan', 5200],
        ['Dispatch', 'Sana', 4800],
      ],
    },
    'order-rule': {
      columns: ['department', 'employee', 'salary'],
      rows: [
        ['Cleaning', 'Anil', 6100],
        ['Bakery Kiosk', 'Zoe', 6100],
        ['Accounts', 'Bea', 3000],
      ],
    },
    'no-staff': { columns: ['department', 'employee', 'salary'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the department’s name, the employee’s name and their salary, named department, employee and salary.',
      why: 'Both tables have a column called name, so each needs an alias to say which name it is.',
      how: 'd.name AS department and e.name AS employee rename the two name columns in the output; e.salary keeps its own name.',
      alternatives: 'Quote the aliases ("Department") if the output must keep capital letters; unquoted aliases fold to lower case.',
      tradeoff: 'Lower-case aliases are simpler to type and compare; quoted ones match a mixed-case spec exactly.',
      when: 'Selecting two same-named columns from joined tables.',
    },
    {
      line: 2,
      what: 'Starts from the employee table, called e.',
      why: 'Each output row is one employee; the department only supplies a name.',
      how: 'Every employee enters the join; the WHERE below decides which survive.',
      alternatives: 'Start from department and join employee; an inner join gives the same rows either way round.',
      tradeoff: 'Starting from the table the rows are about keeps the query readable.',
      when: 'The answer has one row per member of one table.',
    },
    {
      line: 3,
      what: 'Attaches the department each employee works in.',
      why: 'The answer must show the department’s name, which lives only in the department table.',
      how: 'An inner join on d.id = e.department_id; every employee has a department, so nobody is lost.',
      alternatives: 'A scalar subquery in the SELECT list, (select name from department where id = e.department_id), fetches the name per row.',
      tradeoff: 'The join is the usual way and lets the planner choose the strategy; the subquery hides the relationship inside the column list.',
      when: 'Looking up a descriptive column from a parent table.',
    },
    {
      line: 4,
      what: 'Keeps an employee only when their salary equals the largest salary in their department.',
      why: 'The question asks for the top earners per department, and with ties every one of them counts.',
      how: 'For each employee row, PostgreSQL evaluates the subquery and compares; everyone tied at the maximum passes the equality.',
      alternatives: 'NOT EXISTS (a colleague in the same department with a higher salary) keeps the same people; RANK() over a partition does it with a window.',
      tradeoff: 'The correlated subquery reads like the definition; the planner usually turns it into a grouped join, so it need not run once per row.',
      when: 'Finding rows that hold the maximum of their group, ties included.',
    },
    {
      line: 5,
      what: 'Looks at a second copy of employee, called x, inside the subquery.',
      why: 'The maximum must be taken over colleagues, which means reading the same table again under a different alias.',
      how: 'x is independent of the outer e, so x ranges over every employee while e stays fixed on the row being tested.',
      alternatives: 'A derived table, (select department_id, max(salary) ... group by department_id), computes every department’s maximum once.',
      tradeoff: 'The alias makes the self-reference explicit; reusing e inside would refer to the outer row and break the logic.',
      when: 'Comparing a row with others in the same table.',
    },
    {
      line: 6,
      what: 'Restricts the subquery to colleagues in the outer employee’s department.',
      why: 'This is what makes the maximum per department rather than company-wide.',
      how: 'x.department_id = e.department_id refers to the outer row, so the subquery is correlated: its answer depends on which employee is being tested.',
      alternatives: 'Without this line the subquery returns the single highest salary in the company.',
      tradeoff: 'Forgetting the correlation produces no error, only a wrong, shorter answer.',
      when: 'Any per-group comparison written as a subquery.',
    },
    {
      line: 7,
      what: 'Sorts by salary from highest to lowest, then by employee name A to Z, and ends the statement.',
      why: 'The question fixes this order, and the name breaks ties between equal salaries so the order is fully determined.',
      how: 'DESC applies to salary only; e.name is ascending by default.',
      alternatives: 'order by salary desc, employee names the output columns instead and sorts the same way.',
      tradeoff: 'Without the second key, rows with equal salaries could come back in any order.',
      when: 'A ranked list with a stated tie-breaker.',
    },
  ],
  alternatives: [
    {
      name: 'Join each department’s maximum',
      sql: `select d.name as department, e.name as employee, e.salary
from employee e
join department d on d.id = e.department_id
join (select department_id, max(salary) as top
      from employee
      group by department_id) m
  on m.department_id = e.department_id and e.salary = m.top
order by e.salary desc, e.name;`,
      verdict: 'equivalent',
      explanation: 'The derived table computes every department’s maximum once; joining on department and salary keeps exactly the employees at that maximum, ties included.',
      readability: 'More lines, but the per-department maximum is visible as its own small table.',
      performance: 'One grouped pass over employee plus a join; on large tables this is what the planner often does for the reference anyway.',
      prefer: 'Either; the derived table is clearer when the maximum is also needed as a column.',
    },
    {
      name: 'ROW_NUMBER keeps one per department',
      sql: `select department, employee, salary
from (select d.name as department, e.name as employee, e.salary,
             row_number() over (partition by e.department_id order by e.salary desc, e.name) as rn
      from employee e
      join department d on d.id = e.department_id) t
where rn = 1
order by salary desc, employee;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'ROW_NUMBER numbers tied rows 1, 2, …, so only one of two equal top earners survives: Rohan is lost from Workshop in sample. order-rule has no tie inside a department and no-staff has nobody, so there the results agree.',
      readability: 'Familiar from “top one per group” problems, and wrong when ties must be kept.',
      performance: 'One sort per department; similar to the reference.',
      prefer: 'The reference, or RANK() instead of ROW_NUMBER(), which gives tied rows the same number.',
    },
  ],
  debugging: [
    {
      name: 'MAX with GROUP BY and the name',
      sql: `select d.name as department, e.name as employee, max(e.salary) as salary
from employee e
join department d on d.id = e.department_id
group by d.name;`,
      errorPattern: 'column "e.name" must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses the statement.',
      where: 'Line 1: e.name is selected but neither grouped nor aggregated.',
      why: 'A group holds every employee in the department; PostgreSQL will not pick one name to show beside the maximum, because nothing says which one earned it.',
      diagnose: 'The message names the column that has no single value per group.',
      fix: 'Find the maximum first, then keep the employees whose salary equals it, as the reference does.',
      prevent: 'Remember that MAX tells you the largest value, not which row it came from.',
    },
    {
      name: 'Uncorrelated maximum',
      sql: `select d.name as department, e.name as employee, e.salary
from employee e
join department d on d.id = e.department_id
where e.salary = (select max(salary) from employee)
order by e.salary desc, e.name;`,
      errorPattern: null,
      differsOn: ['sample', 'order-rule'],
      what: 'No error; departments whose best salary is below the company’s best disappear.',
      where: 'Line 4: the subquery has no condition tying it to the outer employee’s department.',
      why: 'Without the correlation the subquery returns one number, the highest salary in the whole company, so only people earning that much survive: Sana is lost in sample and Bea in order-rule.',
      diagnose: 'Check that every department with staff appears at least once.',
      fix: 'Add where department_id = e.department_id inside the subquery (with its own alias).',
      prevent: 'When a subquery means “in the same group”, write the link to the outer row before anything else.',
    },
  ],
  experiments: [
    {
      name: 'Sort by department instead of salary',
      hypothesis: 'Ordering by department and employee name returns the same rows in a different order, which this problem counts as wrong.',
      caseId: 'order-rule',
      before: REFERENCE,
      after: `select d.name as department, e.name as employee, e.salary
from employee e
join department d on d.id = e.department_id
where e.salary = (select max(x.salary)
                  from employee x
                  where x.department_id = e.department_id)
order by department, employee;`,
      changesResult: true,
      why: 'Accounts sorts first by name but has the lowest top salary, so it moves from last place to first.',
      conclusion: 'When a question fixes the order, the ORDER BY is part of the answer, not decoration.',
    },
    {
      name: 'Lukas gets a raise to the top',
      hypothesis: 'Raising Lukas to 5200 makes a three-way tie in Workshop, and all three are listed.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update employee set salary = 5200 where name = 'Lukas'"],
      changesResult: true,
      why: 'Workshop’s maximum is still 5200, and Lukas now equals it, so he passes the equality; by name he sorts first among the three.',
      conclusion: 'An equality against the maximum keeps every tie, however many there are.',
    },
  ],
  teaching: {
    scenario: 'A bus company’s HR team wants to see who is paid the most in each department, so pay reviews can start with the people at the top of every team.',
    statement: 'Return department (the department’s name), employee (the employee’s name) and salary for every employee whose salary is the highest in their department; if several share the highest salary, return all of them. Order the rows by salary from highest to lowest, and rows with the same salary by employee name in ascending order.',
    objective: 'Find the rows that hold their group’s maximum with a correlated subquery, keep ties, and apply a two-key order with mixed directions.',
    assumptions: ['Every employee belongs to an existing department.', 'salary is never NULL.', 'Departments with no staff have no top earner and do not appear.'],
    intuition: 'For each employee, ask: is anyone in my department paid more than me? Equivalently, is my salary the department’s maximum? If so, I am on the list.',
    construction: ['Join employee to department to get the department name.', 'Write a subquery that returns the maximum salary in one department.', 'Correlate it to the outer row with x.department_id = e.department_id and keep e.salary equal to it.', 'Alias the two name columns and order by salary descending, then employee name.'],
    processing: 'Logically: FROM employee JOIN department → WHERE runs the correlated subquery for each row and keeps those at their department’s maximum → SELECT the three columns → ORDER BY salary DESC, name.',
    complexity: 'Written naively the subquery scans employee once per row, O(n²); PostgreSQL usually plans it as one grouped pass plus a join, about O(n log n) with the sort, and an index on (department_id, salary) helps.',
    mistakes: ['Selecting the name beside MAX(salary) with GROUP BY, which PostgreSQL refuses.', 'Forgetting to correlate the subquery, which compares with the company-wide maximum.', 'Using ROW_NUMBER, which keeps only one of several tied top earners.', 'Sorting by department instead of by salary.'],
    hints: ['What is the highest salary in one particular department?', 'How do you make a subquery look only at the outer employee’s department?', 'Which direction does each ORDER BY key need?'],
    edgeCases: ['Two or more employees tied at the top of a department: all are listed, ordered by name.', 'Top earners of different departments with the same salary: ordered by name across departments.', 'A department with no staff: contributes no row.', 'No employees at all: an empty result.'],
    postgresNotes: [
      'The source names the tables Employee and Department and the output columns Department, Employee and Salary; unquoted identifiers fold to lower case in PostgreSQL, so Odyssey uses lower-case names and aliases.',
      'PostgreSQL refuses a selected column that is neither grouped nor aggregated; MySQL with ONLY_FULL_GROUP_BY turned off would accept it and show an arbitrary name.',
    ],
    practice: 'Return each department’s name with the gap between its highest and lowest salary, largest gap first.',
  },
};
