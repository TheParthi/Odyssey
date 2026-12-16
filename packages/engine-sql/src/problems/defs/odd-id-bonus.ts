import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select employee_id,
       case when employee_id % 2 = 1 and name not like 'M%' then salary else 0 end as bonus
from employees
order by employee_id;`;

export const oddIdBonus: SqlProblemDef = {
  id: 'odd-id-bonus',
  title: 'A special bonus by id and name',
  catalogueIds: ['lc1873', 'tuf60'],
  interpreted: false,
  area: 7,
  concepts: ['CASE WHEN', 'modulo for odd and even', 'NOT LIKE', 'case-sensitive text comparison'],
  tables: [
    {
      name: 'employees',
      meaning: 'One row per employee of a small company.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Employee number.' },
        { name: 'name', type: 'text', meaning: 'Name, capitalized.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Odd ids get their salary as a bonus unless the name starts with M: Kiran (3) does, Meera (7) does not because of her name, and the even ids 2 and 8 get 0.',
      rows: {
        employees: [
          [2, 'Mohan', 7600],
          [3, 'Kiran', 7700],
          [7, 'Meera', 7400],
          [8, 'Anil', 6200],
          [9, 'Kavya', 7700],
        ],
      },
    },
    {
      id: 'lower-case-m',
      name: 'A lower-case m',
      why: 'Names are compared exactly: “mira” does not start with a capital M, so she gets the bonus. Everybody gets a row, bonus or not.',
      rows: {
        employees: [
          [1, 'mira', 5000],
          [4, 'Om', 4000],
        ],
      },
    },
    {
      id: 'no-staff',
      name: 'No employees',
      why: 'Every employee gets exactly one row; with nobody employed the answer is empty.',
      rows: { employees: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id', 'bonus'],
      rows: [
        [2, 0],
        [3, 7700],
        [7, 0],
        [8, 0],
        [9, 7700],
      ],
    },
    'lower-case-m': {
      columns: ['employee_id', 'bonus'],
      rows: [
        [1, 5000],
        [4, 0],
      ],
    },
    'no-staff': { columns: ['employee_id', 'bonus'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns every employee’s id; the bonus column follows on the next line.',
      why: 'Every employee appears, with or without a bonus.',
      how: 'There is no WHERE, so no row is removed.',
      alternatives: 'Filter to the bonus earners with WHERE if only they were wanted.',
      tradeoff: 'Listing everyone with 0 shows that the rule was applied to each person.',
      when: 'Reports that compute a value for every row.',
    },
    {
      line: 2,
      what: 'Computes the bonus: the salary for an odd id whose name does not start with M, otherwise 0.',
      why: 'That is the bonus rule, applied to each row.',
      how: '`employee_id % 2` is the remainder after dividing by 2, so 1 means odd. `not like \'M%\'` is true when the name does not begin with capital M. CASE returns the first branch whose test is true, else the ELSE value.',
      alternatives: '`salary * (employee_id % 2 = 1 and name not like \'M%\')::int` multiplies by 1 or 0.',
      tradeoff: 'CASE states the rule in words; the arithmetic trick is shorter and obscure.',
      when: 'Any value that depends on a condition per row.',
    },
    {
      line: 3,
      what: 'Reads the employees table.',
      why: 'Everything the rule needs is in this one table.',
      how: 'Every row is passed to the select list.',
      alternatives: 'No join is needed; the rule uses only this row’s columns.',
      tradeoff: 'A single table keeps the rule easy to test.',
      when: 'Row-by-row calculations on one table.',
    },
    {
      line: 4,
      what: 'Sorts by employee id and ends the statement.',
      why: 'The question asks for the rows in id order.',
      how: 'Ascending employee_id, smallest first.',
      alternatives: 'Sort by bonus to see the largest first.',
      tradeoff: 'Id order is what is asked.',
      when: 'Any per-person report read in id order.',
    },
  ],
  alternatives: [
    {
      name: 'Multiply by a boolean',
      sql: `select employee_id,
       salary * (employee_id % 2 = 1 and name not like 'M%')::int as bonus
from employees
order by employee_id;`,
      verdict: 'equivalent',
      explanation: 'A true condition casts to 1 and a false one to 0, so the product is the salary or 0.',
      readability: 'Clever, and harder to read than CASE.',
      performance: 'The same.',
      prefer: 'The CASE reference.',
    },
  ],
  debugging: [
    {
      name: 'Case-insensitive name test',
      sql: `select employee_id,
       case when employee_id % 2 = 1 and name not ilike 'm%' then salary else 0 end as bonus
from employees
order by employee_id;`,
      errorPattern: null,
      differsOn: ['lower-case-m'],
      what: 'No error; “mira” loses her bonus.',
      where: 'The CASE test: `ilike`.',
      why: 'ILIKE ignores letter case, so a lower-case m counts as M; the rule is about names starting with capital M.',
      diagnose: 'Test a name starting with a lower-case m.',
      fix: 'Use LIKE, which is case-sensitive.',
      prevent: 'Decide whether a text rule is case-sensitive before choosing LIKE or ILIKE.',
    },
    {
      name: 'A function from another database',
      sql: `select employee_id, if(employee_id % 2 = 1, salary, 0) as bonus
from employees;`,
      errorPattern: 'function if',
      what: 'PostgreSQL refuses the statement.',
      where: 'The select list: `if(…)`.',
      why: 'IF() is MySQL’s; PostgreSQL uses CASE WHEN.',
      diagnose: '“function … does not exist” for a familiar name usually means another dialect.',
      fix: 'Rewrite it as `case when … then … else … end`.',
      prevent: 'Use CASE, which every SQL database understands.',
    },
  ],
  experiments: [
    {
      name: 'Odd ids only',
      hypothesis: 'Without the name test, Meera gets a bonus too.',
      caseId: 'sample',
      before: `select employee_id,
       case when employee_id % 2 = 1 then salary else 0 end as bonus
from employees
order by employee_id;`,
      after: REFERENCE,
      why: 'Meera’s id 7 is odd; only the name condition takes her bonus away.',
      conclusion: 'Each AND condition can remove a bonus on its own.',
      changesResult: true,
    },
    {
      name: 'A name change',
      hypothesis: 'If Meera’s name were recorded as Leera, her odd id would earn the bonus.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update employees set name = 'Leera' where employee_id = 7"],
      why: 'Her id 7 is odd and the new name no longer starts with M, so both conditions hold.',
      conclusion: 'The bonus follows the data exactly as stored, letter for letter.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A small company pays a one-off bonus: an employee with an odd id whose name does not start with M receives their full salary; everyone else receives nothing.',
    statement: 'Return every employee’s id and bonus: the salary if the id is odd and the name does not start with M, otherwise 0. Order by id.',
    objective: 'Compute a per-row value with CASE, using % for odd and NOT LIKE for a prefix.',
    assumptions: ['Names start with a capital letter unless shown otherwise.', 'The M test is case-sensitive.'],
    intuition: 'Ask two yes/no questions per person; only a yes to both pays out.',
    construction: ['Test the id with % 2 = 1.', 'Test the name with NOT LIKE \'M%\'.', 'Combine with AND inside CASE.', 'ELSE 0 for everyone else.'],
    processing: 'Logically: FROM employees → SELECT id and the CASE value for each row → ORDER BY id.',
    complexity: 'One scan of the table with constant work per row: O(n).',
    mistakes: ['Using ILIKE and treating lower-case m as M.', 'Using MySQL’s IF().', 'Filtering out employees who get 0.'],
    hints: ['How do you tell odd from even with arithmetic?', 'Which pattern means “starts with M”?', 'Should someone with no bonus still appear?'],
    edgeCases: ['A lower-case m is not M.', 'Even ids always get 0.', 'No employees: empty answer.'],
    practice: 'Return the total bonus the company pays, using the same CASE inside sum().',
  },
};
