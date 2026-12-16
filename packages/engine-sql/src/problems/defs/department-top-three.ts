import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select d.name as department, e.name as employee, e.salary
from employee e
join department d on d.id = e.department_id
where (
  select count(distinct e2.salary)
  from employee e2
  where e2.department_id = e.department_id and e2.salary > e.salary
) < 3
order by department, e.salary desc, employee;`;

export const departmentTopThree: SqlProblemDef = {
  id: 'department-top-three',
  title: 'Top three salary levels in each department',
  catalogueIds: ['lc185'],
  interpreted: false,
  area: 14,
  concepts: ['correlated subquery', 'COUNT(DISTINCT …) as a rank', 'ties share a place', 'DENSE_RANK as the window-function version'],
  tables: [
    {
      name: 'department',
      meaning: 'The departments of a regional hospital.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Department number.' },
        { name: 'name', type: 'text', meaning: 'Department name.' },
      ],
    },
    {
      name: 'employee',
      meaning: 'One row per staff member, with their monthly salary and department.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Staff number.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary.' },
        { name: 'department_id', type: 'integer', references: 'department.id', meaning: 'Where they work.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Radiology has five salary levels with a tie at the second level, so four people are in its top three levels; Pharmacy has only two people, and both are in.',
      rows: {
        department: [
          [1, 'Radiology'],
          [2, 'Pharmacy'],
        ],
        employee: [
          [1, 'Anil', 91000, 1],
          [2, 'Bina', 78000, 1],
          [3, 'Chetan', 78000, 1],
          [4, 'Divya', 70000, 1],
          [5, 'Eshan', 64000, 1],
          [6, 'Farah', 55000, 1],
          [7, 'Gopal', 61000, 2],
          [8, 'Hema', 47000, 2],
        ],
      },
    },
    {
      id: 'all-tied',
      name: 'Everyone paid the same',
      why: 'Five people share one salary, which is the first level for all of them, so all five are in — ties are never cut off.',
      rows: {
        department: [[3, 'Laboratory']],
        employee: [
          [10, 'Ira', 50000, 3],
          [11, 'Jai', 50000, 3],
          [12, 'Kiran', 50000, 3],
          [13, 'Lata', 50000, 3],
          [14, 'Manav', 50000, 3],
        ],
      },
    },
    {
      id: 'no-staff',
      name: 'Departments without staff',
      why: 'Departments exist but nobody works in them yet, so there is nobody to list and the answer is empty.',
      rows: {
        department: [
          [1, 'Radiology'],
          [2, 'Pharmacy'],
        ],
        employee: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['department', 'employee', 'salary'],
      rows: [['Pharmacy', 'Gopal', 61000], ['Pharmacy', 'Hema', 47000], ['Radiology', 'Anil', 91000], ['Radiology', 'Bina', 78000], ['Radiology', 'Chetan', 78000], ['Radiology', 'Divya', 70000]],
    },
    'all-tied': {
      columns: ['department', 'employee', 'salary'],
      rows: [['Laboratory', 'Ira', 50000], ['Laboratory', 'Jai', 50000], ['Laboratory', 'Kiran', 50000], ['Laboratory', 'Lata', 50000], ['Laboratory', 'Manav', 50000]],
    },
    'no-staff': {
      columns: ['department', 'employee', 'salary'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the department name, the employee name and the salary, renaming the two name columns.',
      why: 'Both tables have a column called name, so each needs its own output name.',
      how: '`as department` and `as employee` label the columns; the salary keeps its name.',
      alternatives: 'Quoted capitalised names like "Department" are possible but must be quoted everywhere in PostgreSQL.',
      tradeoff: 'Lower-case names never need quotes; capitals must always be quoted.',
      when: 'Any join that brings two columns with the same name.',
    },
    {
      line: 2,
      what: 'Reads every employee, calling the table `e`.',
      why: 'Each employee is tested on their own: are they paid at one of the top three levels of their department?',
      how: 'Eight employees in the sample.',
      alternatives: 'Starting from department works the same with the join turned round.',
      tradeoff: 'Starting from the people makes the per-person test natural.',
      when: 'Per-row tests that look at related rows.',
    },
    {
      line: 3,
      what: 'Attaches each employee’s department, for its name.',
      why: 'The answer shows the department by name, which lives in department.',
      how: 'An inner join on the department id; every employee has a department.',
      alternatives: 'A LEFT JOIN would keep employees with an unknown department; none exist here.',
      tradeoff: 'An inner join is right when every employee must belong to a department.',
      when: 'Looking up a label for an id.',
    },
    {
      line: 4,
      what: 'Starts the test: a number computed for this employee must be less than 3.',
      why: 'The number is how many different salaries in the department are higher than this one.',
      how: 'The subquery in brackets runs once per employee and returns a single number.',
      alternatives: 'DENSE_RANK() over the department gives the same number plus one, in one pass.',
      tradeoff: 'The subquery shows the meaning of a rank; the window function is faster on big tables.',
      when: 'Top-N per group without window functions.',
    },
    {
      line: 5,
      what: 'Counts the different salary values that pass the filter below.',
      why: 'Two people on the same salary are one level; DISTINCT makes ties count once.',
      how: 'For Divya (70 000) the higher salaries are 91 000 and 78 000 twice: 2 different values.',
      alternatives: '`count(*)` would count Bina and Chetan separately and push Divya out.',
      tradeoff: 'DISTINCT gives dense ranking; without it you get RANK-style gaps.',
      when: 'Ranking where ties share a place and no level is skipped.',
    },
    {
      line: 6,
      what: 'Reads the employees again, as `e2`, inside the subquery.',
      why: 'To compare one employee with their colleagues, the same table is read a second time.',
      how: '`e2` is a separate reading; `e` still means the employee being tested.',
      alternatives: 'A self-join with GROUP BY can count the same thing.',
      tradeoff: 'The correlated subquery keeps the test next to the row it tests.',
      when: 'Comparing a row with others in the same table.',
    },
    {
      line: 7,
      what: 'Keeps only colleagues in the same department who earn more.',
      why: 'Levels are counted within a department, and only higher salaries push someone down.',
      how: '`e2.department_id = e.department_id` ties the subquery to the outer row — that is what makes it correlated.',
      alternatives: 'Without the department condition the levels would be counted across the whole hospital.',
      tradeoff: 'Forgetting the correlation is the most common mistake with this pattern.',
      when: 'Any per-group comparison in a subquery.',
    },
    {
      line: 8,
      what: 'Finishes the test: fewer than 3 higher levels means this salary is one of the top three.',
      why: '0 higher levels is first, 1 is second, 2 is third.',
      how: 'Farah (55 000) has 4 higher levels (91, 78, 70, 64 thousand), so she is left out.',
      alternatives: '`<= 2` is the same test written the other way.',
      tradeoff: '`< 3` keeps the number from the question visible.',
      when: 'Top-N filters of any kind, per group or overall.',
    },
    {
      line: 9,
      what: 'Orders by department, then highest salary first, then name, and ends the statement.',
      why: 'Any order is accepted; this one reads like a league table per department.',
      how: 'ORDER BY may use the output names department and employee.',
      alternatives: 'Leave it out: the answer does not depend on order.',
      tradeoff: 'A small sort for a readable answer.',
      when: 'Presenting per-group rankings.',
    },
  ],
  alternatives: [
    {
      name: 'DENSE_RANK window function',
      sql: `select department, employee, salary
from (
  select d.name as department, e.name as employee, e.salary,
         dense_rank() over (partition by e.department_id order by e.salary desc) as level
  from employee e
  join department d on d.id = e.department_id
) ranked
where level <= 3
order by department, salary desc, employee;`,
      verdict: 'equivalent',
      explanation: 'DENSE_RANK numbers the salary levels inside each department, ties sharing a number and no number skipped; the outer query keeps levels 1 to 3.',
      readability: 'Clear once window functions are known; the rank must be filtered in an outer query because WHERE runs before windows.',
      performance: 'One sort per department instead of a subquery per employee — much faster on large tables.',
      prefer: 'This one in real work. Odyssey’s trace cannot draw window functions, so the reference uses the subquery.',
    },
    {
      name: 'RANK instead of DENSE_RANK',
      sql: `select department, employee, salary
from (
  select d.name as department, e.name as employee, e.salary,
         rank() over (partition by e.department_id order by e.salary desc) as place
  from employee e
  join department d on d.id = e.department_id
) ranked
where place <= 3
order by department, salary desc, employee;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'RANK skips a number after a tie: Bina and Chetan share place 2, so Divya gets place 4 and drops out.',
      readability: 'Looks the same as DENSE_RANK.',
      performance: 'Same as DENSE_RANK.',
      prefer: 'DENSE_RANK, because the question is about salary levels.',
    },
  ],
  debugging: [
    {
      name: 'Counting people instead of salary levels',
      sql: `select d.name as department, e.name as employee, e.salary
from employee e
join department d on d.id = e.department_id
where (
  select count(*)
  from employee e2
  where e2.department_id = e.department_id and e2.salary > e.salary
) < 3
order by department, e.salary desc, employee;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; Divya is missing from Radiology.',
      where: '`count(*)` in the subquery.',
      why: 'Bina and Chetan both earn more than Divya and are counted twice, so three people seem to be above her.',
      diagnose: 'Look for a tie just above the missing person.',
      fix: 'Count `distinct e2.salary`.',
      prevent: 'Decide first whether ties share a place; then choose COUNT(DISTINCT) or COUNT(*).',
    },
    {
      name: 'Filtering the window function in WHERE',
      sql: `select d.name as department, e.name as employee, e.salary
from employee e
join department d on d.id = e.department_id
where dense_rank() over (partition by e.department_id order by e.salary desc) <= 3;`,
      errorPattern: 'window functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: 'The DENSE_RANK() inside WHERE.',
      why: 'Window functions are computed after WHERE has already chosen the rows, so WHERE cannot use them.',
      diagnose: 'The error names WHERE and window functions together.',
      fix: 'Compute the rank in a subquery or CTE, then filter it outside.',
      prevent: 'Remember the order: WHERE, then GROUP BY, then window functions, then ORDER BY.',
    },
  ],
  experiments: [
    {
      name: 'A pay rise for Farah',
      hypothesis: 'Raising Farah to 72 000 puts her in the top three levels and pushes Divya out.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update employee set salary = 72000 where id = 6'],
      why: 'Radiology’s levels become 91, 78, 72, 70, 64 thousand: Farah is now third and Divya (70) falls to fourth.',
      conclusion: 'One change can move several people across the cut-off.',
      changesResult: true,
    },
    {
      name: 'Show each employee’s level',
      hypothesis: 'The subquery’s number plus one is the salary level.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.name, e.salary,
       (select count(distinct e2.salary) from employee e2
        where e2.department_id = e.department_id and e2.salary > e.salary) + 1 as level
from employee e
order by e.department_id, e.salary desc, e.name;`,
      why: 'Anil is 1, Bina and Chetan are both 2, Divya 3, Eshan 4, Farah 5 — the ties share a level.',
      conclusion: 'Counting distinct higher salaries is dense ranking, written by hand.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A hospital’s finance team wants, for each department, the people paid at one of the three highest salary levels in that department.',
    statement: 'Return department, employee and salary for every employee whose salary is among the three highest distinct salaries of their own department. People who share a salary share its level, and all of them are listed. Any order is accepted.',
    objective: 'Find the top N per group with ties kept, first with a correlated subquery and then with DENSE_RANK.',
    assumptions: ['Every employee belongs to a department that exists.', 'Salaries are whole numbers; equal numbers are ties.'],
    intuition: 'Someone is in their department’s top three levels when fewer than three different salaries in that department are higher than theirs.',
    construction: ['Join employees to departments for the name.', 'For each employee, count the distinct higher salaries in the same department.', 'Keep those with a count below 3.'],
    processing: 'FROM employee → JOIN department → WHERE runs the subquery for each row and keeps counts below 3 → SELECT → ORDER BY.',
    complexity: 'The subquery runs once per employee and reads that department again: about O(n²) in the worst case. The DENSE_RANK version is O(n log n).',
    mistakes: ['COUNT(*) instead of COUNT(DISTINCT salary), which breaks ties.', 'RANK instead of DENSE_RANK.', 'Forgetting to compare within the same department.', 'A window function in WHERE.'],
    hints: ['How many different salaries are higher than the third-highest one?', 'Should two people on the same salary count as one level or two?', 'Which colleagues should the subquery look at?'],
    edgeCases: ['Ties at a level: everyone on that salary is listed.', 'A department with fewer than three levels lists everyone.', 'No employees: empty answer.'],
    postgresNotes: [
      'The source names its output columns with capitals (Department, Employee, Salary). In PostgreSQL such names must be written in double quotes every time; Odyssey uses lower-case names instead.',
      'DENSE_RANK and RANK work the same in PostgreSQL and MySQL 8.',
    ],
    practice: 'Return each department’s second-highest salary level only, with everyone paid at it.',
  },
};
