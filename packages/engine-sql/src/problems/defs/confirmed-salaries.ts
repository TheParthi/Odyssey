import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.name, s.amount
from employees e
join salaries s on s.employee_id = e.id
where s.confirmed
order by e.name;`;

export const confirmedSalaries: SqlProblemDef = {
  id: 'confirmed-salaries',
  title: 'Employees with a confirmed salary',
  catalogueIds: [],
  extra: {
    kind: 'extra-practice',
    row: 'tuf78',
    note: "Odyssey extra practice, not a checklist row. Odyssey wrote it from the title of TakeUForward row 78 before that page was opened; the page turned out to pose a different task, so row 78 now opens a workspace that follows the page. This one is kept as further practice on the same topic; it is not TakeUForward's problem.",
  },
  interpreted: true,
  area: 11,
  concepts: ['INNER JOIN', 'boolean columns in WHERE', 'TRUE, FALSE and NULL booleans', 'IS NOT FALSE'],
  tables: [
    {
      name: 'employees',
      meaning: 'One row per employee of a logistics start-up.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Employee number.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
      ],
    },
    {
      name: 'salaries',
      meaning: 'The salary offered to each employee, and whether finance has confirmed it.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, references: 'employees.id', meaning: 'Whose salary it is.' },
        { name: 'amount', type: 'integer', meaning: 'Monthly salary in rupees.' },
        { name: 'confirmed', type: 'boolean', nullable: true, meaning: 'TRUE once finance confirms, FALSE if rejected, NULL while still under review.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two confirmed salaries, one rejected, one still under review (NULL), and one employee with no salary row at all.',
      rows: {
        employees: [
          [1, 'Arjun'],
          [2, 'Bina'],
          [3, 'Chirag'],
          [4, 'Dolly'],
          [5, 'Esha'],
        ],
        salaries: [
          [1, 52000, true],
          [2, 48000, false],
          [3, 45000, true],
          [4, 61000, null],
        ],
      },
    },
    {
      id: 'all-confirmed',
      name: 'Everything confirmed',
      why: 'Every salary row is confirmed, so every employee who has one is listed.',
      rows: {
        employees: [
          [1, 'Arjun'],
          [2, 'Bina'],
        ],
        salaries: [
          [1, 52000, true],
          [2, 48000, true],
        ],
      },
    },
    {
      id: 'none-confirmed',
      name: 'Nothing confirmed yet',
      why: 'One salary is rejected and one is under review: neither is TRUE, so the answer is empty.',
      rows: {
        employees: [
          [1, 'Arjun'],
          [2, 'Bina'],
        ],
        salaries: [
          [1, 52000, false],
          [2, 48000, null],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['name', 'amount'],
      rows: [
        ['Arjun', 52000],
        ['Chirag', 45000],
      ],
    },
    'all-confirmed': {
      columns: ['name', 'amount'],
      rows: [
        ['Arjun', 52000],
        ['Bina', 48000],
      ],
    },
    'none-confirmed': { columns: ['name', 'amount'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each employee’s name and their confirmed salary.',
      why: 'Payroll may only pay salaries finance has confirmed.',
      how: '`e.name` comes from employees, `s.amount` from salaries; the join puts them on one row.',
      alternatives: 'Also return `s.confirmed` to show the flag — it would be TRUE on every row here.',
      tradeoff: 'A column that is always TRUE adds nothing once the filter guarantees it.',
      when: 'Lists built from two tables joined on a key.',
    },
    {
      line: 2,
      what: 'Reads every employee, calling the table `e`.',
      why: 'Names live in employees, not in salaries.',
      how: 'Five employees in the sample, including Esha who has no salary row.',
      alternatives: 'Start from salaries instead; for an inner join the result is the same.',
      tradeoff: 'With an inner join, the table order does not change which rows survive.',
      when: 'Joining a person table to a fact about them.',
    },
    {
      line: 3,
      what: 'Attaches each employee’s salary row; employees without one are dropped.',
      why: 'Somebody with no salary row cannot have a confirmed salary, so dropping them is correct here.',
      how: 'Esha matches nothing and disappears; the other four become one row each.',
      alternatives: 'A LEFT JOIN would keep Esha with NULLs — and the WHERE below would remove her anyway.',
      tradeoff: 'Use INNER JOIN when the answer only concerns rows that have a match; it says so to the reader.',
      when: 'When unmatched rows can never be part of the answer.',
    },
    {
      line: 4,
      what: 'Keeps only salaries whose confirmed flag is TRUE.',
      why: 'Rejected (FALSE) and under-review (NULL) salaries must not be paid.',
      how: 'A boolean column can be the whole condition. WHERE keeps a row only when the condition is TRUE, so FALSE and NULL are both dropped.',
      alternatives: '`where s.confirmed = true` does the same; `where s.confirmed is true` too.',
      tradeoff: 'The bare column is shortest; `is true` states openly that NULL does not count.',
      when: 'Filtering on yes/no flags.',
    },
    {
      line: 5,
      what: 'Sorts by name and ends the statement.',
      why: 'A fixed, alphabetical list payroll can check.',
      how: 'Applied to the confirmed rows.',
      alternatives: '`order by s.amount desc` lists the largest salaries first.',
      tradeoff: 'Alphabetical suits checking; by amount suits budgeting.',
      when: 'Any list of people a reader checks by name.',
    },
  ],
  alternatives: [
    {
      name: 'Compare with TRUE',
      sql: `select e.name, s.amount
from employees e
join salaries s on s.employee_id = e.id
where s.confirmed = true
order by e.name;`,
      verdict: 'equivalent',
      explanation: '`x = true` is TRUE exactly when x is TRUE, and UNKNOWN when x is NULL — the same rows survive.',
      readability: 'Some readers find the comparison clearer than a bare column.',
      performance: 'Identical.',
      prefer: 'Either.',
    },
    {
      name: 'IS NOT FALSE',
      sql: `select e.name, s.amount
from employees e
join salaries s on s.employee_id = e.id
where s.confirmed is not false
order by e.name;`,
      verdict: 'differs',
      differsOn: ['sample', 'none-confirmed'],
      explanation: '`is not false` is TRUE for NULL, so salaries still under review are paid. Correct only if “not rejected” were the rule.',
      readability: 'Reads like “confirmed” but is not.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Comparing a boolean with a word',
      sql: `select e.name, s.amount
from employees e
join salaries s on s.employee_id = e.id
where s.confirmed = 'confirmed';`,
      errorPattern: 'invalid input syntax for type boolean',
      what: 'PostgreSQL refuses the text.',
      where: '`\'confirmed\'` in WHERE.',
      why: 'The column is boolean, so PostgreSQL tries to read the text as a boolean. It accepts words such as true, yes, on, t — but not “confirmed”.',
      diagnose: 'An “invalid input syntax for type …” error: check the column’s type in the schema.',
      fix: '`where s.confirmed` or `= true`.',
      prevent: 'Look up a column’s type before comparing it with a literal.',
    },
    {
      name: 'No filter at all',
      sql: `select e.name, s.amount
from employees e
join salaries s on s.employee_id = e.id
order by e.name;`,
      errorPattern: null,
      differsOn: ['sample', 'none-confirmed'],
      what: 'No error; rejected and under-review salaries are listed too.',
      where: 'The missing WHERE.',
      why: 'The join only finds employees WITH a salary row; it says nothing about whether the salary is confirmed.',
      diagnose: 'Add `s.confirmed` to the SELECT and look at the values.',
      fix: 'Add `where s.confirmed`.',
      prevent: 'Check each condition in the question has a clause in the query.',
    },
  ],
  experiments: [
    {
      name: 'Show every salary and its flag',
      hypothesis: 'Without the filter, the flag column shows TRUE, FALSE and NULL side by side.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.name, s.amount, s.confirmed
from employees e
left join salaries s on s.employee_id = e.id
order by e.name;`,
      why: 'Arjun and Chirag are TRUE, Bina FALSE, Dolly NULL, and Esha NULL because she has no row at all.',
      conclusion: 'A NULL flag can mean “under review” or “no row”; only the join type tells you which.',
      changesResult: true,
    },
    {
      name: 'Finance confirms Dolly',
      hypothesis: 'Confirming Dolly’s salary adds her to the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update salaries set confirmed = true where employee_id = 4'],
      why: 'Her flag goes from NULL to TRUE, so WHERE keeps her row.',
      conclusion: 'The list follows the flag every time the query runs.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A logistics start-up’s payroll may only pay salaries finance has confirmed; some are rejected and some are still under review.',
    statement: 'Return the name and salary of every employee whose salary is confirmed, ordered by name.',
    objective: 'Join two tables and filter on a boolean column, knowing how TRUE, FALSE and NULL behave.',
    assumptions: ['At most one salary row per employee.', 'NULL means still under review, which is not confirmed.'],
    intuition: 'Pair each employee with their salary, then keep only the pairs whose flag says yes.',
    construction: ['Join employees to salaries on the id.', 'Add `where s.confirmed`.', 'Check Dolly (NULL) is not listed.', 'Sort by name.'],
    processing: 'Logically: FROM employees → JOIN salaries (employees without one dropped) → WHERE keeps TRUE flags → SELECT → ORDER BY name.',
    complexity: 'One join on the key and a filter: about O(e + s), plus the sort.',
    mistakes: ['Forgetting the filter.', 'Using IS NOT FALSE, which lets NULL through.', 'Comparing a boolean with arbitrary text.'],
    hints: ['Which salaries are TRUE, FALSE and NULL?', 'What does WHERE do with NULL?', 'Can a boolean column be a condition on its own?'],
    edgeCases: ['Under review (NULL): not listed.', 'No salary row: not listed.', 'Nothing confirmed: empty result.'],
    practice: 'Count, in one query, how many salaries are confirmed, rejected and still under review.',
  },
};
