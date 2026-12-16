import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select coalesce(e.employee_id, s.employee_id) as employee_id, e.name, s.salary
from employees e
full join salaries s on s.employee_id = e.employee_id
order by employee_id;`;

export const employeesSalariesFullJoin: SqlProblemDef = {
  id: 'employees-salaries-full-join',
  title: 'Every employee and every salary, matched or not',
  catalogueIds: ['tuf68'],
  interpreted: false,
  area: 11,
  concepts: ['FULL OUTER JOIN keeps both sides', 'NULL padding on the side with no partner', 'COALESCE to merge two keys', 'ORDER BY an output alias'],
  tables: [
    {
      name: 'employees',
      meaning: 'One row per person on a bakery chain’s staff list, kept by the shop managers.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'The employee.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
      ],
    },
    {
      name: 'salaries',
      meaning: 'One row per salary the accountant pays. It is kept separately from the staff list and not linked to it by a foreign key, so the two can disagree.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Who the accountant believes the salary is for.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary, in whole currency units.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Employees 1 and 3 have salaries, employee 2 has none (NULL salary), and salary 5 belongs to nobody on the staff list (NULL name); all four rows must appear, ordered by id.',
      rows: {
        employees: [
          [1, 'Ravi'],
          [2, 'Mei'],
          [3, 'Olu'],
        ],
        salaries: [
          [3, 61000],
          [1, 52000],
          [5, 47000],
        ],
      },
    },
    {
      id: 'all-matched',
      name: 'The two lists agree',
      why: 'Every employee has a salary and every salary an employee, so the full join gives the same rows an inner join would, with no NULLs.',
      rows: {
        employees: [
          [10, 'Ana'],
          [11, 'Ben'],
        ],
        salaries: [
          [11, 45000],
          [10, 40000],
        ],
      },
    },
    {
      id: 'payroll-only',
      name: 'An empty staff list',
      why: 'The staff list has not been entered yet, so every row comes from salaries alone; the id must still be shown, which only works if it is taken from salaries.',
      rows: {
        employees: [],
        salaries: [
          [21, 35000],
          [20, 30000],
        ],
      },
    },
    {
      id: 'no-records',
      name: 'Both lists empty',
      why: 'A new shop with no staff and no salaries yet: there is nothing on either side, so the result is empty.',
      rows: {
        employees: [],
        salaries: [],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id', 'name', 'salary'],
      rows: [
        [1, 'Ravi', 52000],
        [2, 'Mei', null],
        [3, 'Olu', 61000],
        [5, null, 47000],
      ],
    },
    'all-matched': {
      columns: ['employee_id', 'name', 'salary'],
      rows: [
        [10, 'Ana', 40000],
        [11, 'Ben', 45000],
      ],
    },
    'payroll-only': {
      columns: ['employee_id', 'name', 'salary'],
      rows: [
        [20, null, 30000],
        [21, null, 35000],
      ],
    },
    'no-records': { columns: ['employee_id', 'name', 'salary'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns one id, the name and the salary for every row of the full join.',
      why: 'A salary with no employee has its id only in salaries; an employee with no salary has it only in employees. The answer needs an id on every row.',
      how: 'COALESCE returns its first non-NULL argument: e.employee_id when the employee exists, otherwise s.employee_id. name and salary are left NULL on the side that has no row.',
      alternatives: 'case when e.employee_id is null then s.employee_id else e.employee_id end says the same thing at length.',
      tradeoff: 'COALESCE is short and standard; the CASE form spells out the rule for a reader who has not met COALESCE.',
      when: 'Merging the key columns of the two sides after any FULL JOIN.',
    },
    {
      line: 2,
      what: 'Reads the staff list under the alias e.',
      why: 'One of the two lists that must be shown side by side.',
      how: 'The short alias keeps the qualified column names readable.',
      alternatives: 'Write salaries first: a full join returns the same rows whichever side comes first.',
      tradeoff: 'Order matters for LEFT and RIGHT joins but not for FULL, so pick whichever reads better.',
      when: 'Any join of two tables that share a column name.',
    },
    {
      line: 3,
      what: 'Matches each employee with their salary and keeps unmatched rows from both tables.',
      why: 'The task wants every employee and also every salary nobody on the staff list owns.',
      how: 'Pairs with equal employee_id become one row. An employee with no salary keeps its row with s.* NULL; a salary with no employee keeps its row with e.* NULL. The sample gives four rows.',
      alternatives: 'A LEFT JOIN plus the salaries no employee matches, glued on with UNION ALL, gives the same rows in two passes.',
      tradeoff: 'FULL JOIN states the intent in one clause; MySQL has no FULL JOIN, which is where the UNION form comes from.',
      when: 'Reconciling two lists that should describe the same things.',
    },
    {
      line: 4,
      what: 'Sorts by the merged id, ascending, and ends the statement.',
      why: 'The task fixes the order: ascending employee_id.',
      how: 'In ORDER BY a bare name is first looked up among the output columns, so employee_id means the COALESCE result, never NULL here, and salary 5 sorts after employee 3.',
      alternatives: 'order by 1 sorts by the first output column; order by e.employee_id would push the salary-only rows to the end as NULLs.',
      tradeoff: 'The output alias is clear and sorts every row by a real id.',
      when: 'Sorting by a computed column.',
    },
  ],
  alternatives: [
    {
      name: 'LEFT JOIN plus the unmatched salaries',
      sql: `select e.employee_id, e.name, s.salary
from employees e
left join salaries s on s.employee_id = e.employee_id
union all
select s.employee_id, null, s.salary
from salaries s
where not exists (select 1 from employees e where e.employee_id = s.employee_id)
order by employee_id;`,
      verdict: 'equivalent',
      explanation: 'The first half gives every employee with their salary or NULL; the second adds each salary whose id is not on the staff list. Together they are exactly the full join’s rows.',
      readability: 'Longer, and the reader must check that the halves do not overlap.',
      performance: 'Reads salaries twice.',
      prefer: 'The reference; this form is for databases without FULL JOIN.',
    },
    {
      name: 'LEFT JOIN only',
      sql: `select e.employee_id, e.name, s.salary
from employees e
left join salaries s on s.employee_id = e.employee_id
order by e.employee_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'payroll-only'],
      explanation: 'A left join never shows a salary that no employee owns: salary 5 is lost in the sample and both salaries in the empty-staff case. When the lists agree, or both are empty, the two queries match.',
      readability: 'Simpler, and answers only half of the question.',
      performance: 'The same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'An unqualified employee_id',
      sql: `select employee_id, name, salary
from employees e
full join salaries s on s.employee_id = e.employee_id
order by employee_id;`,
      errorPattern: 'column reference "employee_id" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: 'Line 1: employee_id without a table.',
      why: 'Both tables have an employee_id column, and PostgreSQL will not guess which one is meant.',
      diagnose: 'The message names the column that exists on both sides.',
      fix: 'Write coalesce(e.employee_id, s.employee_id) as employee_id.',
      prevent: 'Qualify every column that both joined tables have.',
    },
    {
      name: 'Taking the id from employees only',
      sql: `select e.employee_id, e.name, s.salary
from employees e
full join salaries s on s.employee_id = e.employee_id
order by e.employee_id;`,
      errorPattern: null,
      differsOn: ['sample', 'payroll-only'],
      what: 'No error; salary-only rows come out with a NULL id.',
      where: 'Line 1: e.employee_id instead of the merged id.',
      why: 'On a row that exists only in salaries the employees side is the NULL-padded one, so its id is NULL. The salary 5 row loses its id, and in the empty-staff case every id is NULL.',
      diagnose: 'A NULL in a column that is a primary key in both tables can only be padding.',
      fix: 'Take the id from whichever side has it, with COALESCE.',
      prevent: 'After a FULL JOIN, remember that either side can be the padded one.',
    },
  ],
  experiments: [
    {
      name: 'LEFT JOIN against FULL JOIN',
      hypothesis: 'Swapping FULL for LEFT loses the salary that belongs to nobody on the staff list.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select coalesce(e.employee_id, s.employee_id) as employee_id, e.name, s.salary
from employees e
left join salaries s on s.employee_id = e.employee_id
order by employee_id;`,
      why: 'The left join keeps every employee but only the salaries that match one, so row 5 disappears and three rows remain.',
      conclusion: 'Only FULL JOIN keeps unmatched rows from both sides.',
      changesResult: true,
    },
    {
      name: 'The staff list catches up',
      hypothesis: 'Adding employee 5 to the staff list fills in the name on the salary-only row instead of adding a row.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employees (employee_id, name) values (5, 'Zara')"],
      why: 'Salary 5 now has a partner, so its row shows 5, Zara, 47000; there are still four rows.',
      conclusion: 'A full join has one row per matched pair plus one per unmatched row on either side.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A bakery chain’s shop managers keep the staff list and its accountant keeps the salary list. Before payday the owner wants one list showing every person on either list, with gaps visible.',
    statement: 'Return employee_id, name and salary for every employee (salary NULL when they have no salary row) and for every salary row whose employee_id is not in employees (name NULL). Take employee_id from whichever table has it, and order by employee_id ascending.',
    objective: 'Use FULL OUTER JOIN to keep unmatched rows from both tables, and merge the two key columns with COALESCE.',
    assumptions: ['name and salary are never NULL in their own tables.', 'Each table has at most one row per employee_id.', 'No foreign key links the two tables.'],
    intuition: 'Lay both lists side by side by id. Where an id is on both, fill in both halves; where it is on one, leave the other half blank.',
    construction: ['Join employees to salaries with FULL JOIN on employee_id.', 'Select coalesce of the two ids, then name and salary.', 'Order by the merged id.', 'Check the salary-only row by hand.'],
    processing: 'Logically: FROM employees FULL JOIN salaries (matched pairs, then employees with no salary padded with NULLs, then salaries with no employee padded with NULLs) → SELECT the merged id, name, salary → ORDER BY employee_id.',
    complexity: 'A full join of two lists on an integer key: about O(e + s) with hashing or O(n log n) with a merge join, then one sort of the result.',
    mistakes: ['Using a LEFT JOIN and losing salary-only rows.', 'Selecting e.employee_id, which is NULL on salary-only rows.', 'Leaving employee_id unqualified.'],
    hints: ['Which rows would a LEFT JOIN miss?', 'On a salary-only row, which side’s columns are NULL?', 'Which function returns the first non-NULL value?'],
    edgeCases: ['An employee without a salary: NULL salary.', 'A salary without an employee: NULL name, id taken from salaries.', 'Lists that agree: no NULLs at all.', 'Both tables empty: an empty result.'],
    postgresNotes: [
      'The source names the tables Employees and Salaries; unquoted identifiers fold to lower case in PostgreSQL, so Odyssey uses employees and salaries.',
      'PostgreSQL supports FULL [OUTER] JOIN directly; MySQL does not, which is why solutions written for MySQL combine a LEFT and a RIGHT join with UNION.',
      'In ascending order PostgreSQL puts NULLs last by default (NULLS LAST); MySQL puts them first.',
    ],
    practice: 'Add a column that says “no salary”, “not on staff list” or “ok” for each row, using CASE on which side is NULL.',
  },
};
