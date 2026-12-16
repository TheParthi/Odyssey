import type { SqlProblemDef } from '../model.js';

const REFERENCE = `update employees
set salary = round(salary * 1.10)
where dept = 'Support';`;

const STATE = 'select id, name, dept, salary from employees order by id';

export const salaryRaise: SqlProblemDef = {
  id: 'salary-raise',
  title: 'A 10% raise for one department',
  catalogueIds: [],
  extra: {
    kind: 'extra-practice',
    row: 'tuf85',
    note: "Odyssey extra practice, not a checklist row. Odyssey wrote it from the title of TakeUForward row 85 before that page was opened; the page turned out to pose a different task, so row 85 now opens a workspace that follows the page. This one is kept as further practice on the same topic; it is not TakeUForward's problem.",
  },
  interpreted: true,
  area: 4,
  concepts: ['UPDATE … SET … WHERE', 'affected-row count', 'numeric arithmetic stored in an integer column', 'NOT NULL constraint'],
  tables: [
    {
      name: 'employees',
      meaning: 'One row per employee of a call-centre company.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Employee number.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
        { name: 'dept', type: 'text', meaning: 'Department name, as typed by HR.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary in whole rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three Support salaries rise; Sales does not. Dia’s department was typed “support” in lower case, so the exact comparison leaves her alone. Eko’s raise has a fraction (36,666.30) that must be rounded to whole rupees.',
      rows: {
        employees: [
          [1, 'Amit', 'Support', 30000],
          [2, 'Bela', 'Sales', 40000],
          [3, 'Chan', 'Support', 25500],
          [4, 'Dia', 'support', 20000],
          [5, 'Eko', 'Support', 33333],
        ],
      },
    },
    {
      id: 'no-support',
      name: 'Nobody in Support',
      why: 'No row matches WHERE, so the statement succeeds and changes 0 rows. That is not an error.',
      rows: { employees: [[1, 'Bela', 'Sales', 40000]] },
    },
    {
      id: 'empty',
      name: 'No employees',
      why: 'An UPDATE on an empty table changes nothing and leaves the table empty.',
      rows: { employees: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  change: { stateQuery: STATE, affected: { sample: 3, 'no-support': 0, empty: 0 } },
  expected: {
    sample: {
      columns: ['id', 'name', 'dept', 'salary'],
      rows: [
        [1, 'Amit', 'Support', 33000],
        [2, 'Bela', 'Sales', 40000],
        [3, 'Chan', 'Support', 28050],
        [4, 'Dia', 'support', 20000],
        [5, 'Eko', 'Support', 36666],
      ],
    },
    'no-support': { columns: ['id', 'name', 'dept', 'salary'], rows: [[1, 'Bela', 'Sales', 40000]] },
    empty: { columns: ['id', 'name', 'dept', 'salary'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a change to rows of the employees table.',
      why: 'A raise changes existing rows; it neither adds nor removes any.',
      how: 'UPDATE names exactly one table. Every row it touches keeps its id; only the columns named in SET change.',
      alternatives: 'Deleting the old row and inserting a new one would lose the id’s history and break anything that refers to it.',
      tradeoff: 'UPDATE keeps the row’s identity; delete-and-insert replaces it. Use UPDATE whenever the thing itself still exists.',
      when: 'Correcting or changing a fact about something that is already recorded.',
    },
    {
      line: 2,
      what: 'Sets each matching salary to 110% of its current value, rounded to whole rupees.',
      why: 'The raise is 10%, and the column stores whole rupees.',
      how: 'On the right of `=`, `salary` is the OLD value of the same row. `salary * 1.10` is exact decimal (numeric) arithmetic: 33333 × 1.10 = 36666.30, and round() makes it 36666.',
      alternatives: '`salary + round(salary * 0.10)` adds the raise instead. Writing `salary * 1.10` with no round() also stores 36666, because PostgreSQL rounds a numeric when it stores it in an integer column.',
      tradeoff: 'An explicit round() says what happens to the fraction; relying on the conversion works but hides the decision.',
      when: 'Any percentage change stored in a whole-number column.',
    },
    {
      line: 3,
      what: 'Limits the change to employees whose department is exactly Support.',
      why: 'Without WHERE every employee would get the raise.',
      how: 'WHERE is checked for each row before it is changed; only rows where it is TRUE are updated, and PostgreSQL reports how many: 3 in the sample. Text comparison is exact, so “support” does not match.',
      alternatives: '`where lower(dept) = \'support\'` would also raise Dia — right only if the lower-case entry is a typing mistake.',
      tradeoff: 'Exact comparison changes only what the data says; folding case changes what you believe the data meant. Fix bad data on purpose, not as a side effect.',
      when: 'Every UPDATE and DELETE that should not touch the whole table — which is nearly all of them.',
    },
  ],
  alternatives: [
    {
      name: 'Add the raise instead of multiplying',
      sql: `update employees
set salary = salary + round(salary * 0.10)
where dept = 'Support';`,
      verdict: 'equivalent',
      explanation: 'Adds 10% (rounded) to the old salary. For these salaries the result is the same whole number as rounding 110%.',
      readability: 'Shows the raise as its own amount, which some readers find clearer.',
      performance: 'Same: one pass over the matching rows.',
      prefer: 'Either. Prefer the one that matches how the business states the rule.',
    },
    {
      name: 'Case-insensitive department',
      sql: `update employees
set salary = round(salary * 1.10)
where lower(dept) = 'support';`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Also raises Dia, whose department was typed in lower case.',
      readability: 'Clear about its intent.',
      performance: 'lower() on every row would stop a plain index on dept being used.',
      prefer: 'The reference, and a separate, deliberate fix for the badly typed row.',
    },
  ],
  debugging: [
    {
      name: 'Department name without quotes',
      sql: `update employees
set salary = round(salary * 1.10)
where dept = Support;`,
      errorPattern: 'column "support" does not exist',
      what: 'PostgreSQL looks for a column called support.',
      where: 'WHERE — `Support` without quotes.',
      why: 'An unquoted word is a name, not a value. PostgreSQL also folds unquoted names to lower case, which is why the message says “support”.',
      diagnose: 'A “column does not exist” error that names one of your VALUES means the quotes are missing.',
      fix: '`where dept = \'Support\'`.',
      prevent: 'Text values always go in single quotes.',
    },
    {
      name: 'Clearing salaries instead of raising them',
      sql: `update employees
set salary = null
where dept = 'Support';`,
      errorPattern: 'violates not-null constraint',
      what: 'PostgreSQL refuses the whole statement and changes no row.',
      where: 'SET `salary = null`.',
      why: 'The salary column is declared NOT NULL. A constraint is checked on every row the statement writes, and one violation rejects the entire statement.',
      diagnose: 'The message names the column and the constraint; read the table definition.',
      fix: 'Compute the new value instead of clearing it.',
      prevent: 'Know a column’s constraints before writing to it; they protect the data from exactly this.',
    },
    {
      name: 'No WHERE',
      sql: `update employees
set salary = round(salary * 1.10);`,
      errorPattern: null,
      differsOn: ['sample', 'no-support'],
      what: 'No error; everyone gets the raise.',
      where: 'The missing WHERE.',
      why: 'UPDATE without WHERE changes every row in the table. PostgreSQL does not ask whether you meant it.',
      diagnose: 'Compare the affected-row count with the number of rows you expected to change.',
      fix: 'Add `where dept = \'Support\'`.',
      prevent: 'Write the WHERE first, run it as a SELECT, check the rows, then turn it into the UPDATE.',
    },
  ],
  experiments: [
    {
      name: 'Preview the change with SELECT',
      hypothesis: 'A SELECT with the same WHERE shows exactly which rows the UPDATE will change, and to what.',
      caseId: 'sample',
      before: `select id, name, salary
from employees
where dept = 'Support'
order by id;`,
      after: `select id, name, salary, round(salary * 1.10) as new_salary
from employees
where dept = 'Support'
order by id;`,
      why: 'Same three rows, with the new value beside the old one. Nothing is changed by either.',
      conclusion: 'Preview every UPDATE as a SELECT first: same WHERE, the SET expression as a column.',
      changesResult: true,
    },
    {
      name: 'Run the raise on the editable copy',
      hypothesis: 'After the UPDATE, reading the table shows the new salaries for Support only.',
      caseId: 'sample',
      before: 'select id, salary from employees order by id',
      after: 'select id, salary from employees order by id',
      dataChange: [REFERENCE],
      why: 'Amit, Chan and Eko change; Bela and Dia keep their salaries.',
      conclusion: 'An UPDATE’s result is the table it leaves behind — read it to check.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A call-centre company gives everyone in its Support department a 10% raise this month, rounded to whole rupees.',
    statement: 'Write one statement that raises the salary of every employee whose department is exactly “Support” by 10%, rounded to the nearest rupee, and changes no other row.',
    objective: 'Change existing rows with UPDATE … SET … WHERE, check PostgreSQL’s affected-row count, and know what a NOT NULL constraint refuses.',
    assumptions: ['Department names are compared exactly as stored.', 'Salaries are whole rupees, so a raise is rounded.'],
    intuition: 'Find the rows (WHERE), then say what each of their salaries becomes (SET).',
    construction: ['Write `select * from employees where dept = \'Support\'` and check the rows.', 'Add the new value as a column: `round(salary * 1.10)`.', 'Turn it into `update employees set salary = … where …`.', 'Check the affected-row count: 3.'],
    processing: 'For each row of employees: WHERE is checked; if TRUE, SET computes the new salary from the row’s old values and the row is rewritten; constraints are checked; at the end PostgreSQL reports how many rows it changed.',
    complexity: 'One pass over the table (or an index lookup on dept), writing each matching row once.',
    mistakes: ['No WHERE.', 'A text value without quotes.', 'Setting a NOT NULL column to NULL.', 'Expecting “support” to match “Support”.'],
    hints: ['Which rows should change, as a SELECT?', 'What should each of those salaries become?', 'How many rows does PostgreSQL say it changed?'],
    edgeCases: ['No matching rows: 0 rows changed, no error.', 'A fraction in the raise: rounded.', 'Different capitals: not matched.'],
    practice: 'Write the UPDATE that fixes Dia’s department to “Support”, check it changes exactly one row, then give her the raise.',
  },
};
