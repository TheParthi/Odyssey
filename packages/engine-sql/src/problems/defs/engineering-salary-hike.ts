import type { SqlProblemDef } from '../model.js';

const REFERENCE = `update employees
set salary = salary + 10000
where department = 'Engineering';`;

const STATE = 'select employee_id, name, department, salary from employees order by employee_id';

export const engineeringSalaryHike: SqlProblemDef = {
  id: 'engineering-salary-hike',
  title: 'A flat 10,000 hike for Engineering',
  catalogueIds: ['tuf85'],
  interpreted: false,
  area: 4,
  concepts: ['UPDATE … SET … WHERE', 'a new value computed from the old one', 'exact text comparison', 'affected-row count'],
  tables: [
    {
      name: 'employees',
      meaning: 'One row per person on the payroll of a small product company.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Payroll number.' },
        { name: 'name', type: 'text', meaning: 'The employee’s name.' },
        { name: 'department', type: 'text', meaning: 'The department they belong to, exactly as entered by HR.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary in whole rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three Engineering salaries rise by exactly 10,000; Design and Finance stay put. Ravi’s department was entered as “engineering” in lower case, so the exact comparison leaves him alone.',
      rows: {
        employees: [
          [101, 'Meera', 'Engineering', 82000],
          [102, 'Tomas', 'Design', 64000],
          [103, 'Hana', 'Engineering', 91500],
          [104, 'Ravi', 'engineering', 70000],
          [105, 'Zoe', 'Finance', 58000],
          [106, 'Kofi', 'Engineering', 45000],
        ],
      },
    },
    {
      id: 'no-engineering',
      name: 'Nobody in Engineering',
      why: 'No row passes WHERE, so the UPDATE succeeds and reports 0 rows changed — a normal outcome, not an error.',
      rows: {
        employees: [
          [201, 'Tomas', 'Design', 64000],
          [202, 'Zoe', 'Finance', 58000],
        ],
      },
    },
    {
      id: 'empty',
      name: 'No employees',
      why: 'An UPDATE on an empty table has nothing to look at: it changes 0 rows and the table stays empty.',
      rows: { employees: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  change: { stateQuery: STATE, affected: { sample: 3, 'no-engineering': 0, empty: 0 } },
  expected: {
    sample: {
      columns: ['employee_id', 'name', 'department', 'salary'],
      rows: [
        [101, 'Meera', 'Engineering', 92000],
        [102, 'Tomas', 'Design', 64000],
        [103, 'Hana', 'Engineering', 101500],
        [104, 'Ravi', 'engineering', 70000],
        [105, 'Zoe', 'Finance', 58000],
        [106, 'Kofi', 'Engineering', 55000],
      ],
    },
    'no-engineering': {
      columns: ['employee_id', 'name', 'department', 'salary'],
      rows: [
        [201, 'Tomas', 'Design', 64000],
        [202, 'Zoe', 'Finance', 58000],
      ],
    },
    empty: { columns: ['employee_id', 'name', 'department', 'salary'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Begins a change to existing rows of the employees table.',
      why: 'A pay hike alters a fact about people who are already on the payroll; nobody is added or removed.',
      how: 'UPDATE names exactly one table. Each row it touches keeps its employee_id and every column not named in SET.',
      alternatives: 'Deleting each row and inserting a new one with the higher salary would reach the same numbers but break anything that refers to the old row.',
      tradeoff: 'UPDATE preserves the row’s identity and is one statement; delete-and-insert is two statements and loses history for no gain.',
      when: 'Whenever the thing recorded still exists and only one of its facts has changed.',
    },
    {
      line: 2,
      what: 'Makes each chosen salary 10,000 more than it was.',
      why: 'The hike is a flat amount added on top of what each person already earns, not a new common salary.',
      how: 'On the right of `=`, `salary` means this row’s value BEFORE the update, so 82000 becomes 92000 and 45000 becomes 55000. Every row is computed from its own old value.',
      alternatives: '`set salary = 10000 + salary` is the same. `set salary = 10000` would REPLACE every salary with 10,000 — a very different and very costly statement.',
      tradeoff: 'Referring to the old value keeps differences between people intact; a constant wipes them out. Read the SET as “new value = expression over old values”.',
      when: 'Any increment or decrement: stock counts, balances, scores, salaries.',
    },
    {
      line: 3,
      what: 'Limits the change to rows whose department is exactly Engineering.',
      why: 'Without WHERE every employee in the company would receive the hike.',
      how: 'WHERE is tested on each row before it is changed; only rows where it is TRUE are rewritten, and PostgreSQL reports the count — 3 in the sample. Text equality is exact, so “engineering” does not match.',
      alternatives: '`where lower(department) = \'engineering\'` would also raise Ravi; `where department in (\'Engineering\')` is the reference spelled as a one-item list.',
      tradeoff: 'Exact equality changes only what the data literally says; folding case changes what you guess it meant. Clean bad data on purpose, not as a side effect of a pay change.',
      when: 'Every UPDATE that should not touch the whole table, which is nearly every UPDATE.',
    },
  ],
  alternatives: [
    {
      name: 'One-item IN list, constant first',
      sql: `update employees
set salary = 10000 + salary
where department in ('Engineering');`,
      verdict: 'equivalent',
      explanation: 'Addition does not care about operand order, and `in (\'Engineering\')` with one value is the same test as `= \'Engineering\'`. Same rows change, by the same amount.',
      readability: 'IN reads naturally if more departments might be added later; for one value `=` is plainer.',
      performance: 'PostgreSQL turns a one-item IN into an equality, so the plan is the same.',
      prefer: 'The reference for one department; IN once the list really has several names.',
    },
    {
      name: 'Case-insensitive department match',
      sql: `update employees
set salary = salary + 10000
where department ilike 'engineering';`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'ILIKE ignores case, so Ravi (“engineering”) gets the hike too. It agrees on the other two cases because neither has any Engineering row in any spelling.',
      readability: 'Looks forgiving, but hides a decision about dirty data inside a pay change.',
      performance: 'ILIKE cannot use a plain index on department, so on a big table it reads every row.',
      prefer: 'The reference, plus a separate, deliberate UPDATE that fixes Ravi’s department if it really is a typo.',
    },
  ],
  debugging: [
    {
      name: 'The amount written with a thousands separator',
      sql: `update employees
set salary = salary + '10,000'
where department = 'Engineering';`,
      errorPattern: 'invalid input syntax for type integer: "10,000"',
      what: 'PostgreSQL refuses the statement and changes no row.',
      where: 'SET — the quoted `\'10,000\'`.',
      why: 'A quoted literal added to an integer is converted to integer, and a comma is not part of PostgreSQL’s integer syntax. The whole statement fails, so no salary changes.',
      diagnose: 'The message quotes the exact text it could not read as a number; look for that text in your statement.',
      fix: 'Write the number bare and without separators: `salary + 10000`.',
      prevent: 'Write numbers in SQL bare: no quotes, no commas, no currency signs.',
    },
    {
      name: 'Setting the salary to the hike instead of adding it',
      sql: `update employees
set salary = 10000
where department = 'Engineering';`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, and PostgreSQL even reports the right count (3) — but every Engineering salary is now exactly 10,000.',
      where: 'SET — the old `salary` is missing from the right-hand side.',
      why: 'SET assigns the expression on the right. A constant ignores the old value entirely, so the raise became a pay cut. It agrees on the other cases only because no row is changed there.',
      diagnose: 'The affected-row count is right, so read the changed rows back and compare old and new salaries.',
      fix: '`set salary = salary + 10000`.',
      prevent: 'Preview the change as a SELECT showing `salary` and `salary + 10000` side by side before running the UPDATE.',
    },
  ],
  experiments: [
    {
      name: 'Preview the hike as a SELECT',
      hypothesis: 'A SELECT with the same WHERE shows which rows the UPDATE will touch, and the new value beside the old one.',
      caseId: 'sample',
      before: `select employee_id, salary
from employees
where department = 'Engineering'
order by employee_id;`,
      after: `select employee_id, salary, salary + 10000 as new_salary
from employees
where department = 'Engineering'
order by employee_id;`,
      changesResult: true,
      why: 'The same three employees come back, now with a third column showing their salary after the hike. Neither query changes anything.',
      conclusion: 'Before any UPDATE, run it as a SELECT: same WHERE, the SET expression as an extra column.',
    },
    {
      name: 'Run the hike on the editable copy',
      hypothesis: 'After the UPDATE, reading the table shows higher salaries for the three Engineering rows only.',
      caseId: 'sample',
      before: 'select employee_id, salary from employees order by employee_id',
      after: 'select employee_id, salary from employees order by employee_id',
      dataChange: [REFERENCE],
      changesResult: true,
      why: 'Meera, Hana and Kofi each gain 10,000; Tomas, Ravi and Zoe are unchanged.',
      conclusion: 'An UPDATE’s answer is the table it leaves behind. Read it back to check; “Reset data” rebuilds the copy.',
    },
  ],
  teaching: {
    scenario: 'A product company has decided that everyone in its Engineering department gets a flat hike of 10,000 rupees a month, starting this pay cycle.',
    statement: 'Write one UPDATE that adds 10,000 to the salary of every employee whose department is exactly “Engineering”, and changes no other row.',
    objective: 'Change existing rows with UPDATE … SET … WHERE, compute the new value from the old one, and check PostgreSQL’s affected-row count.',
    assumptions: ['Department names are compared exactly as stored, capitals included.', 'Salaries are whole rupees and the hike is a whole number, so no rounding is needed.'],
    intuition: 'Pick the rows first (WHERE), then say what each one’s salary becomes in terms of what it was (SET salary = salary + 10000).',
    construction: [
      'Write `select * from employees where department = \'Engineering\'` and check which rows come back.',
      'Add `salary + 10000` as a column to see the new values.',
      'Turn it into `update employees set salary = salary + 10000 where department = \'Engineering\'`.',
      'Check that PostgreSQL reports 3 rows changed in the sample.',
    ],
    processing: 'For each row of employees: WHERE is tested; if TRUE, SET computes salary + 10000 from that row’s old salary and the row is rewritten; finally PostgreSQL reports how many rows it updated.',
    complexity: 'One pass over the table (or an index lookup on department), rewriting each matching row once.',
    mistakes: ['Forgetting WHERE, which gives the whole company the hike.', 'Writing `set salary = 10000`, which replaces salaries instead of adding to them.', 'Quoting the number or writing it with a comma.', 'Expecting “engineering” to match “Engineering”.'],
    hints: ['Which rows should change? Write that as a SELECT first.', 'On the right of `=` in SET, what does `salary` refer to?', 'How many rows did PostgreSQL say it updated?'],
    edgeCases: ['No Engineering rows: 0 rows updated, no error.', 'An empty table: 0 rows updated.', 'A department typed in different capitals: not matched.'],
    postgresNotes: [
      'Odyssey uses snake_case names for the source’s Employees table and its columns (employees, employee_id, name, department, salary), because PostgreSQL folds unquoted names to lower case.',
      'PostgreSQL compares text case-sensitively by default, so “engineering” never equals “Engineering”; MySQL’s usual collations ignore case, so the same WHERE there would also raise the lower-case row.',
      'PostgreSQL reports every row the WHERE matched as updated. MySQL by default counts only rows whose values actually changed — the same here, because every matched salary does change.',
    ],
    practice: 'Write the UPDATE that corrects Ravi’s department to “Engineering”, check it changes exactly one row, then run the hike again on that copy and confirm he is included.',
  },
};
