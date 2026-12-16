import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.id, e.name, s.salary
from employees e
join salaries s on s.employee_id = e.id
order by e.id;`;

export const employeeSalaries: SqlProblemDef = {
  id: 'employee-salaries',
  title: 'Match employees with their salaries',
  catalogueIds: ['tuf2'],
  interpreted: true,
  area: 11,
  concepts: ['INNER JOIN … ON', 'rows without a partner are dropped', 'qualified column names', 'join key versus name'],
  tables: [
    {
      name: 'employees',
      meaning: 'One row per employee.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'The employee.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
      ],
    },
    {
      name: 'salaries',
      meaning: 'One row per employee whose salary has been entered by payroll. Not every employee has one yet.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, references: 'employees.id', meaning: 'The employee this salary belongs to.' },
        { name: 'salary', type: 'integer', meaning: 'Their yearly salary.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three of four employees have a salary row; Kai has none yet and must not appear in a list of matched pairs.',
      rows: {
        employees: [
          [1, 'Asha'],
          [2, 'Kai'],
          [3, 'Lena'],
          [4, 'Omar'],
        ],
        salaries: [
          [1, 52000],
          [3, 61000],
          [4, 48000],
        ],
      },
    },
    {
      id: 'same-name',
      name: 'Two people with one name',
      why: 'Two employees are both called Sam; matching on the id keeps their salaries apart, matching on the name could not.',
      rows: {
        employees: [
          [1, 'Sam'],
          [2, 'Sam'],
        ],
        salaries: [
          [1, 40000],
          [2, 90000],
        ],
      },
    },
    {
      id: 'payroll-empty',
      name: 'Payroll not entered',
      why: 'No salary has been entered yet, so no employee has a partner and the inner join returns nothing.',
      rows: {
        employees: [[1, 'Asha']],
        salaries: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id', 'name', 'salary'],
      rows: [[1, 'Asha', 52000], [3, 'Lena', 61000], [4, 'Omar', 48000]],
    },
    'same-name': {
      columns: ['id', 'name', 'salary'],
      rows: [[1, 'Sam', 40000], [2, 'Sam', 90000]],
    },
    'payroll-empty': {
      columns: ['id', 'name', 'salary'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each employee’s id and name next to their salary.',
      why: 'The question asks for each employee matched with their salary.',
      how: 'id and name come from employees (alias e) and salary from salaries (alias s). Each output row is one matched pair.',
      alternatives: 'Leave out e.id if names are unique — but here they are not.',
      tradeoff: 'Returning the id lets two people with one name be told apart.',
      when: 'Any result built from two tables.',
    },
    {
      line: 2,
      what: 'Reads the employees, under the short name e.',
      why: 'Names live in employees, not in salaries.',
      how: 'The alias lets later lines write e.id instead of employees.id.',
      alternatives: 'Start from salaries and join employees: the same pairs.',
      tradeoff: 'For an inner join, which table comes first does not change the rows.',
      when: 'The table the answer is mainly about.',
    },
    {
      line: 3,
      what: 'Pairs each employee with the salary row that carries their id.',
      why: 'salaries.employee_id refers to employees.id: that is how the two tables are linked.',
      how: 'An INNER JOIN keeps only pairs whose ON condition is TRUE. Kai (id 2) has no salary row, so Kai produces no pair and disappears.',
      alternatives: 'A LEFT JOIN keeps Kai with a NULL salary.',
      tradeoff: 'Inner for “matched pairs only”; left for “every employee, salary if known”.',
      when: 'Combining a row with the row in another table that refers to it.',
    },
    {
      line: 4,
      what: 'Sorts by employee id, for readability only, and ends the statement.',
      why: 'A list in id order is easy to scan and compare by eye. The checker does not compare row order on this problem: the same rows in any order pass.',
      how: 'Applied after the join, to the matched pairs; ascending is the default.',
      alternatives: 'Leave it out (still accepted), or sort by salary to rank people by pay.',
      tradeoff: 'By id for lookup; by salary for comparison; no ORDER BY saves a sort when nobody reads the order.',
      when: 'Every result a person reads; optional when only the set of rows matters, as here.',
    },
  ],
  alternatives: [
    {
      name: 'LEFT JOIN',
      sql: `select e.id, e.name, s.salary
from employees e
left join salaries s on s.employee_id = e.id
order by e.id;`,
      verdict: 'differs',
      differsOn: ['sample', 'payroll-empty'],
      explanation: 'Keeps employees without a salary row, with salary NULL: Kai appears, and Asha appears when payroll is empty.',
      readability: 'One word different.',
      performance: 'Same.',
      prefer: 'This for “every employee”; the reference for “matched pairs”.',
    },
    {
      name: 'Tables in the other order',
      sql: `select e.id, e.name, s.salary
from salaries s
join employees e on e.id = s.employee_id
order by e.id;`,
      verdict: 'equivalent',
      explanation: 'An inner join is symmetric: the same pairs come back whichever table is written first.',
      readability: 'Reads from the salary side.',
      performance: 'Same; the planner chooses its own order.',
      prefer: 'Either.',
    },
  ],
  debugging: [
    {
      name: 'Joining on the name',
      sql: `select e.id, e.name, s.salary
from employees e
join salaries s on s.employee_id = e.name
order by e.id;`,
      errorPattern: 'operator does not exist: integer = text',
      what: 'PostgreSQL refuses the statement.',
      where: 'ON `s.employee_id = e.name`.',
      why: 'employee_id is a number and name is text; PostgreSQL will not compare them.',
      diagnose: 'The message names both types: one side of the join is the wrong column.',
      fix: 'Join the foreign key to the key it refers to: `s.employee_id = e.id`.',
      prevent: 'Read the schema: which column references which?',
    },
    {
      name: 'No join condition',
      sql: `select e.id, e.name, s.salary
from employees e
cross join salaries s
order by e.id;`,
      errorPattern: null,
      differsOn: ['sample', 'same-name'],
      what: 'No error; every employee is paired with every salary.',
      where: 'The missing ON condition.',
      why: 'Without a condition, every row meets every row: 4 × 3 = 12 rows in the sample.',
      diagnose: 'More rows than either table: the join has no condition.',
      fix: 'Join with `on s.employee_id = e.id`.',
      prevent: 'Every JOIN states how rows match.',
    },
  ],
  experiments: [
    {
      name: 'Inner versus left',
      hypothesis: 'A LEFT JOIN adds exactly the employees with no salary, with NULL.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.id, e.name, s.salary
from employees e
left join salaries s on s.employee_id = e.id
order by e.id;`,
      why: 'Kai appears with an empty salary.',
      conclusion: 'An inner join silently drops rows with no partner.',
      changesResult: true,
    },
    {
      name: 'Payroll catches up',
      hypothesis: 'Entering Kai’s salary makes Kai appear.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into salaries (employee_id, salary) values (2, 57000)'],
      why: 'Kai now has a partner row.',
      conclusion: 'An inner join shows what is matched today.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'Payroll keeps salaries in their own table, linked to employees by id; HR wants a list of each employee next to their salary.',
    statement: 'Return the id, name and salary of every employee who has a salary row. The rows may come in any order.',
    objective: 'Combine two tables with INNER JOIN … ON, using the foreign key, and see which rows an inner join drops.',
    assumptions: ['An employee has at most one salary row.', 'employee_id always refers to an existing employee.'],
    intuition: 'For each employee, find the salary row with their id; keep the pairs that were found.',
    construction: ['Find the link: salaries.employee_id → employees.id.', 'Join on it.', 'Select id, name and salary.', 'Optionally sort by id so it reads well; any order is accepted.'],
    processing: 'Logically: FROM employees e → JOIN salaries s ON s.employee_id = e.id (matched pairs only) → SELECT → ORDER BY e.id (for display only).',
    complexity: 'One key lookup per employee: O(n log n) with an index, O(n) with a hash join.',
    mistakes: ['Joining on the name.', 'Forgetting ON.', 'Expecting employees with no salary to appear.'],
    hints: ['Which column of salaries refers to employees?', 'What happens to Kai?', 'Can two employees share a name?'],
    edgeCases: ['An employee with no salary row.', 'Two employees with one name.', 'No salaries at all: empty result.'],
    practice: 'List the employees who have NO salary row yet.',
  },
};
