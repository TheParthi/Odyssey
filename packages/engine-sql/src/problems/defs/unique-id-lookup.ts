import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select u.unique_id, e.name
from employees e
left join employee_uni u on u.id = e.id
order by e.id;`;

export const uniqueIdLookup: SqlProblemDef = {
  id: 'unique-id-lookup',
  title: 'Show each employee’s unique ID',
  catalogueIds: ['lc1378'],
  interpreted: true,
  area: 11,
  concepts: ['LEFT JOIN for an optional attribute', 'NULL for a missing match', 'join direction', 'column order of the output'],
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
      name: 'employee_uni',
      meaning: 'The company-wide unique ID issued to an employee. Not every employee has been issued one yet.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, references: 'employees.id', meaning: 'The employee.' },
        { name: 'unique_id', type: 'integer', meaning: 'Their unique ID.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Alice and Jonathan have no unique ID yet; they must still be listed, with an empty unique ID.',
      rows: {
        employees: [
          [1, 'Alice'],
          [7, 'Bob'],
          [11, 'Meir'],
          [90, 'Winston'],
          [3, 'Jonathan'],
        ],
        employee_uni: [
          [3, 1],
          [11, 2],
          [90, 3],
          [7, 4],
        ],
      },
    },
    {
      id: 'none-issued',
      name: 'No IDs issued yet',
      why: 'Nobody has a unique ID; every employee appears with NULL, which is exactly where an inner join would return nothing.',
      rows: {
        employees: [
          [1, 'Ana'],
          [2, 'Ben'],
        ],
        employee_uni: [],
      },
    },
    {
      id: 'no-employees',
      name: 'No employees',
      why: 'An empty staff list gives an empty result, whatever the ID table holds.',
      rows: { employees: [], employee_uni: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['unique_id', 'name'],
      rows: [[null, 'Alice'], [1, 'Jonathan'], [4, 'Bob'], [2, 'Meir'], [3, 'Winston']],
    },
    'none-issued': {
      columns: ['unique_id', 'name'],
      rows: [[null, 'Ana'], [null, 'Ben']],
    },
    'no-employees': {
      columns: ['unique_id', 'name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the unique ID first, then the name.',
      why: 'The requested output puts the unique ID before the name.',
      how: 'u.unique_id is NULL for employees with no ID row, because the LEFT JOIN padded those rows.',
      alternatives: '`coalesce(u.unique_id, 0)` would hide the gap behind a fake ID — avoid it.',
      tradeoff: 'NULL honestly says “not issued yet”.',
      when: 'Showing an optional attribute next to a required one.',
    },
    {
      line: 2,
      what: 'Starts from the employees.',
      why: 'Every employee must be listed.',
      how: 'Five employees in the sample.',
      alternatives: 'Starting from employee_uni would list only employees who have an ID.',
      tradeoff: 'Start from the table that must be complete.',
      when: 'Lists that must include everyone.',
    },
    {
      line: 3,
      what: 'Attaches each employee’s unique ID when there is one.',
      why: 'The ID lives in another table, and is optional.',
      how: 'A LEFT JOIN keeps every employee; those with no match get NULL in every employee_uni column. Alice (1) has no ID row.',
      alternatives: 'An inner join would drop Alice and Jonathan.',
      tradeoff: 'LEFT JOIN for optional data; inner join for required data.',
      when: 'Looking up an attribute that may not exist yet.',
    },
    {
      line: 4,
      what: 'Sorts by employee id and ends the statement.',
      why: 'A predictable order makes the list easy to check.',
      how: 'Sorted by the employees’ own id, which every row has.',
      alternatives: 'Sort by name for an alphabetical directory.',
      tradeoff: 'Ordering by a column that can be NULL (unique_id) would push the gaps to one end.',
      when: 'Lists people look up by id.',
    },
  ],
  alternatives: [
    {
      name: 'Inner join',
      sql: `select u.unique_id, e.name
from employees e
join employee_uni u on u.id = e.id
order by e.id;`,
      verdict: 'differs',
      differsOn: ['sample', 'none-issued'],
      explanation: 'Drops employees who have no unique ID yet.',
      readability: 'One word different.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
    {
      name: 'RIGHT JOIN from the other side',
      sql: `select u.unique_id, e.name
from employee_uni u
right join employees e on e.id = u.id
order by e.id;`,
      verdict: 'equivalent',
      explanation: 'A RIGHT JOIN keeps every row of the right-hand table, here employees: the same rows as the reference.',
      readability: 'Harder to read; most people write LEFT JOINs and put the complete table first.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Ambiguous id',
      sql: `select unique_id, name
from employees e
left join employee_uni u on u.id = e.id
order by id;`,
      errorPattern: 'ORDER BY "id" is ambiguous|column reference "id" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: 'ORDER BY `id`.',
      why: 'Both tables have an id column.',
      diagnose: 'The message names id.',
      fix: '`order by e.id`.',
      prevent: 'Qualify every column that exists in both tables.',
    },
    {
      name: 'Filtering the optional table in WHERE',
      sql: `select u.unique_id, e.name
from employees e
left join employee_uni u on u.id = e.id
where u.unique_id > 0
order by e.id;`,
      errorPattern: null,
      differsOn: ['sample', 'none-issued'],
      what: 'No error; employees without an ID disappear again.',
      where: 'WHERE `u.unique_id > 0`.',
      why: 'For a padded row, NULL > 0 is UNKNOWN, so WHERE drops it — turning the LEFT JOIN back into an inner join.',
      diagnose: 'A LEFT JOIN that loses rows: look for a WHERE on the right-hand table.',
      fix: 'Move such conditions into ON, or test IS NULL explicitly.',
      prevent: 'Conditions on the optional table belong in ON.',
    },
  ],
  experiments: [
    {
      name: 'Who has no ID?',
      hypothesis: 'Adding `where u.id is null` lists exactly the employees still waiting.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.id, e.name
from employees e
left join employee_uni u on u.id = e.id
where u.id is null
order by e.id;`,
      why: 'Only Alice (1): every other employee has an ID row.',
      conclusion: 'The same LEFT JOIN, filtered on IS NULL, becomes an anti-join.',
      changesResult: true,
    },
    {
      name: 'Alice gets an ID',
      hypothesis: 'Issuing Alice an ID fills her empty cell.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into employee_uni (id, unique_id) values (1, 5)'],
      why: 'Alice’s row now shows 5.',
      conclusion: 'The padded row is replaced by a matched one.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A company is rolling out company-wide unique IDs; a directory must list every employee, with their unique ID if they already have one.',
    statement: 'Return the unique_id and name of every employee, with NULL as the unique_id for employees who have not been issued one, sorted by employee id.',
    objective: 'Use a LEFT JOIN to show an optional attribute from another table without losing anyone.',
    assumptions: ['An employee has at most one unique ID.', 'Every ID row refers to an existing employee.'],
    intuition: 'List everyone, and look up their unique ID if it exists.',
    construction: ['Start from employees.', 'LEFT JOIN employee_uni on id.', 'Select unique_id, name.', 'Sort by e.id.'],
    processing: 'Logically: FROM employees → LEFT JOIN employee_uni (a NULL row where none) → SELECT unique_id, name → ORDER BY e.id.',
    complexity: 'One key lookup per employee: O(n log n), or O(n) with a hash join.',
    mistakes: ['An inner join.', 'A WHERE on the optional table.', 'An unqualified id.'],
    hints: ['What happens to Alice with an inner join?', 'Which table must be complete?', 'Where do conditions on the optional table go?'],
    edgeCases: ['Employees without an ID.', 'No IDs issued at all.', 'No employees: empty result.'],
    practice: 'List the employees still waiting for an ID, with an anti-join.',
  },
};
