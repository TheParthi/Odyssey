import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.name, b.amount
from employees e
left join bonuses b on b.employee_id = e.id
where b.amount < 1000
   or b.amount is null
order by e.name;`;

export const lowBonus: SqlProblemDef = {
  id: 'low-bonus',
  title: 'Employees with a small bonus or none',
  catalogueIds: ['lc577'],
  interpreted: true,
  area: 11,
  concepts: ['LEFT JOIN', 'NULL from an unmatched row', 'WHERE after an outer join', 'IS NULL'],
  tables: [
    {
      name: 'employees',
      meaning: 'One row per employee of a small consultancy.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Employee number.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
      ],
    },
    {
      name: 'bonuses',
      meaning: 'This year’s bonus, for the employees who were given one.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, references: 'employees.id', meaning: 'Whose bonus it is — at most one per employee.' },
        { name: 'amount', type: 'integer', meaning: 'The bonus in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Some bonuses are small, some large, and two employees have no bonus row at all — they appear only through the LEFT JOIN.',
      rows: {
        employees: [
          [1, 'Arun'],
          [2, 'Bhavna'],
          [3, 'Chetan'],
          [4, 'Divya'],
          [5, 'Ehsan'],
        ],
        bonuses: [
          [1, 500],
          [3, 2500],
          [4, 999],
        ],
      },
    },
    {
      id: 'boundary',
      name: 'A bonus of exactly 1,000',
      why: '“Less than 1,000” excludes 1,000 itself.',
      rows: {
        employees: [
          [1, 'Arun'],
          [2, 'Bhavna'],
        ],
        bonuses: [
          [1, 1000],
          [2, 1001],
        ],
      },
    },
    {
      id: 'all-generous',
      name: 'Everyone got a large bonus',
      why: 'Every employee has a bonus of 1,000 or more, so the answer is empty.',
      rows: {
        employees: [
          [1, 'Arun'],
          [2, 'Bhavna'],
        ],
        bonuses: [
          [1, 3000],
          [2, 1500],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['name', 'amount'],
      rows: [
        ['Arun', 500],
        ['Bhavna', null],
        ['Divya', 999],
        ['Ehsan', null],
      ],
    },
    boundary: { columns: ['name', 'amount'], rows: [] },
    'all-generous': { columns: ['name', 'amount'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each employee’s name and their bonus, which is NULL for those without one.',
      why: 'The review needs to see who, and how much — “none” shows as NULL.',
      how: '`e.name` comes from the employee side, always present; `b.amount` comes from the bonus side, NULL where the LEFT JOIN found no bonus.',
      alternatives: '`coalesce(b.amount, 0) as amount` prints 0 instead of NULL.',
      tradeoff: '0 reads more naturally but claims a bonus of zero was given; NULL says honestly that no bonus row exists.',
      when: 'Reporting a value that may be missing.',
    },
    {
      line: 2,
      what: 'Reads every employee, calling the table `e`.',
      why: 'Every employee must be considered, including those with no bonus row — so employees is the left, preserved side.',
      how: 'Five rows in the sample; the LEFT JOIN keeps all of them.',
      alternatives: 'Starting from bonuses and RIGHT JOINing employees gives the same rows with the tables written the other way round.',
      tradeoff: 'Writing the preserved table first and using LEFT JOIN is the common convention; RIGHT JOIN asks the reader to read backwards.',
      when: 'The table whose every row must appear goes on the left.',
    },
    {
      line: 3,
      what: 'Attaches each employee’s bonus row, if there is one.',
      why: 'An INNER JOIN would drop Bhavna and Ehsan, who have no bonus — exactly the people the question includes.',
      how: 'For each employee, PostgreSQL looks for bonus rows with a matching employee_id. Where none matches, LEFT JOIN keeps the employee and fills the bonus columns with NULL.',
      alternatives: 'INNER JOIN, which keeps only employees that have a bonus.',
      tradeoff: 'LEFT JOIN keeps the unmatched rows and so introduces NULLs that later clauses must handle; INNER JOIN has no NULLs but loses rows.',
      when: 'Whenever “has none” is part of the answer.',
    },
    {
      line: 4,
      what: 'Keeps bonuses under 1,000…',
      why: 'Small bonuses are half of what the question asks for.',
      how: 'Arun (500) and Divya (999) pass. For an unmatched employee `NULL < 1000` is UNKNOWN, so on its own this line would drop them again — undoing the LEFT JOIN.',
      alternatives: 'Put the condition in the ON clause instead: `on b.employee_id = e.id and b.amount < 1000` — but then large bonuses become NULL rows rather than disappearing, which is a different result.',
      tradeoff: 'In WHERE the filter applies after the join and removes rows; in ON it decides only which bonus rows match. With a LEFT JOIN the two give different answers.',
      when: 'Filtering on a column from the optional side of a LEFT JOIN.',
    },
    {
      line: 5,
      what: '…or employees with no bonus at all.',
      why: 'No bonus is less than a small bonus, and those employees must stay.',
      how: '`b.amount is null` is TRUE for the rows the LEFT JOIN padded with NULL, so OR keeps them.',
      alternatives: '`coalesce(b.amount, 0) < 1000` treats a missing bonus as 0 and needs no OR.',
      tradeoff: 'IS NULL states the rule; COALESCE invents a value. Both are correct here.',
      when: 'Keeping unmatched rows after a LEFT JOIN when filtering on the right table.',
    },
    {
      line: 6,
      what: 'Sorts by name, for readability only, and ends the statement.',
      why: 'A fixed order a reader can scan and compare between runs. The checker does not compare row order on this problem: the same rows in any order pass.',
      how: 'Applied to the final rows.',
      alternatives: '`order by b.amount nulls first` lists those with no bonus first.',
      tradeoff: 'By name is neutral; by amount groups the people with nothing together.',
      when: 'Every report a person reads.',
    },
  ],
  alternatives: [
    {
      name: 'COALESCE the missing bonus to 0',
      sql: `select e.name, b.amount
from employees e
left join bonuses b on b.employee_id = e.id
where coalesce(b.amount, 0) < 1000
order by e.name;`,
      verdict: 'equivalent',
      explanation: 'COALESCE returns its first non-NULL argument, so a missing bonus is compared as 0 and passes.',
      readability: 'One condition instead of two.',
      performance: 'Same.',
      prefer: 'Either. COALESCE is fine as long as 0 really means “nothing” for this column.',
    },
    {
      name: 'INNER JOIN',
      sql: `select e.name, b.amount
from employees e
join bonuses b on b.employee_id = e.id
where b.amount < 1000
order by e.name;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Loses Bhavna and Ehsan, who have no bonus row: an inner join drops unmatched employees before WHERE runs.',
      readability: 'Shorter, and quietly answers a narrower question.',
      performance: 'Fewer rows to process.',
      prefer: 'The reference: employees without a bonus are part of the answer.',
    },
  ],
  debugging: [
    {
      name: 'LEFT JOIN undone by WHERE',
      sql: `select e.name, b.amount
from employees e
left join bonuses b on b.employee_id = e.id
where b.amount < 1000
order by e.name;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but the employees without a bonus are missing.',
      where: 'WHERE `b.amount < 1000` without the IS NULL branch.',
      why: 'The LEFT JOIN kept them with NULL amounts, and `NULL < 1000` is UNKNOWN, so WHERE removed them.',
      diagnose: 'Run the query without WHERE and look for NULL rows; then ask what your WHERE does to them.',
      fix: 'Add `or b.amount is null`, or use COALESCE.',
      prevent: 'After a LEFT JOIN, every WHERE condition on the right-hand table must say what happens to NULL.',
    },
    {
      name: 'Table name used after giving it an alias',
      sql: `select employees.name, b.amount
from employees e
left join bonuses b on b.employee_id = e.id;`,
      errorPattern: 'invalid reference to FROM-clause entry for table "employees"',
      what: 'PostgreSQL refuses `employees.name`.',
      where: 'The SELECT list — `employees.name`.',
      why: 'Once a table is given the alias `e` in FROM, that alias is its only name in this query; the original name no longer refers to it.',
      diagnose: 'The message names a table that is in FROM: check whether you aliased it.',
      fix: 'Use the alias: `e.name`.',
      prevent: 'Pick one name per table — alias or full name — and use it everywhere in the query.',
    },
  ],
  experiments: [
    {
      name: 'Condition in WHERE or in ON',
      hypothesis: 'With a LEFT JOIN, moving `b.amount < 1000` from WHERE into ON changes the result.',
      caseId: 'sample',
      before: `select e.name, b.amount
from employees e
left join bonuses b on b.employee_id = e.id
where b.amount < 1000
order by e.name;`,
      after: `select e.name, b.amount
from employees e
left join bonuses b on b.employee_id = e.id and b.amount < 1000
order by e.name;`,
      why: 'In WHERE it removes rows after the join, including the NULL ones. In ON it only decides which bonus rows count as a match, so every employee stays — Chetan with NULL, because his large bonus no longer matches.',
      conclusion: 'For an outer join, ON and WHERE are not interchangeable.',
      changesResult: true,
    },
    {
      name: 'INNER or LEFT',
      hypothesis: 'An INNER JOIN drops the employees who have no bonus row.',
      caseId: 'sample',
      before: `select e.name, b.amount
from employees e
left join bonuses b on b.employee_id = e.id
order by e.name;`,
      after: `select e.name, b.amount
from employees e
join bonuses b on b.employee_id = e.id
order by e.name;`,
      why: 'Bhavna and Ehsan have no matching bonus row.',
      conclusion: 'The join type decides whether “has none” can appear in the result at all.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A consultancy wants to review everyone whose bonus this year was under 1,000 rupees — or who got no bonus at all.',
    statement: 'Return the name and bonus amount of every employee whose bonus is less than 1,000 or who has no bonus. The rows may come in any order.',
    objective: 'Keep unmatched rows with a LEFT JOIN, and filter after it without throwing them away again.',
    assumptions: ['At most one bonus per employee.', 'An employee with no bonus row has no bonus.'],
    intuition: 'Start from all employees, attach a bonus where one exists, then keep the small ones and the missing ones.',
    construction: ['Join employees to bonuses with a LEFT JOIN.', 'Run it without WHERE: see the NULL rows.', 'Add `where b.amount < 1000` — the NULL rows vanish.', 'Add `or b.amount is null` to keep them.', 'Optionally sort by name for readability; any order is accepted.'],
    processing: 'Logically: FROM employees → LEFT JOIN bonuses, padding unmatched employees with NULL → WHERE keeps small or NULL bonuses → SELECT → ORDER BY name (for display only).',
    complexity: 'A hash or merge join on the id: about O(n + m), plus a sort of the result.',
    mistakes: ['Using an INNER JOIN.', 'Filtering the right-hand table in WHERE without handling NULL.', 'Moving the condition into ON without realising it changes the meaning.'],
    hints: ['Which employees have no row in bonuses?', 'What value does the LEFT JOIN give their bonus?', 'What does `NULL < 1000` evaluate to?'],
    edgeCases: ['Exactly 1,000 is not less than 1,000.', 'No bonus row: included with NULL.', 'Everyone generous: empty result.'],
    practice: 'List every employee with their bonus, showing 0 for those without one, and the total paid in bonuses.',
  },
};
