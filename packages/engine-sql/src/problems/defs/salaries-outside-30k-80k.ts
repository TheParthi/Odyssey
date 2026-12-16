import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select emp_id, name, salary
from employees
where salary not between 30000 and 80000
order by emp_id;`;

export const salariesOutside30k80k: SqlProblemDef = {
  id: 'salaries-outside-30k-80k',
  title: 'Salaries below 30,000 or above 80,000',
  catalogueIds: ['tuf45'],
  interpreted: false,
  area: 7,
  concepts: ['NOT BETWEEN', 'BETWEEN includes both ends', 'the low bound must come first', 'numbers without thousands separators'],
  tables: [
    {
      name: 'employees',
      meaning: 'One row per person on the annual payroll of a small architecture studio.',
      columns: [
        { name: 'emp_id', type: 'integer', primaryKey: true, meaning: 'The employee.' },
        { name: 'name', type: 'text', meaning: 'The employee’s name.' },
        { name: 'salary', type: 'integer', meaning: 'Annual salary, in dollars; never NULL.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'One intern is paid below the range and one partner above it, so both are listed; the two salaries comfortably inside the range are left out.',
      rows: {
        employees: [
          [1, 'Odile', 54000],
          [2, 'Kwame', 21500],
          [3, 'Haruto', 96000],
          [4, 'Signe', 71250],
        ],
      },
    },
    {
      id: 'edges',
      name: 'On and just past the edges',
      why: 'Exactly 30000 and exactly 80000 are inside the range and must not be listed; 29999 and 80001 are just outside and must be.',
      rows: {
        employees: [
          [10, 'Bram', 30000],
          [11, 'Cleo', 29999],
          [12, 'Dario', 80000],
          [13, 'Esme', 80001],
        ],
      },
    },
    {
      id: 'all-inside',
      name: 'Everyone inside the range',
      why: 'Every salary lies between 30000 and 80000, so nobody is listed: an empty result.',
      rows: {
        employees: [
          [20, 'Ivo', 45000],
          [21, 'Lena', 62000],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['emp_id', 'name', 'salary'],
      rows: [
        [2, 'Kwame', 21500],
        [3, 'Haruto', 96000],
      ],
    },
    edges: {
      columns: ['emp_id', 'name', 'salary'],
      rows: [
        [11, 'Cleo', 29999],
        [13, 'Esme', 80001],
      ],
    },
    'all-inside': { columns: ['emp_id', 'name', 'salary'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the id, name and salary of each listed employee.',
      why: 'The question asks for exactly these three columns, and the salary shows why each person is on the list.',
      how: 'Three columns from employees, in the order the question names them.',
      alternatives: 'Add a CASE that labels each row “below” or “above” to show which side of the range it falls on.',
      tradeoff: 'Extra columns help a reader but change the answer’s shape, which the checker compares.',
      when: 'Listing the rows that fail a range check.',
    },
    {
      line: 2,
      what: 'Reads every employee on the payroll.',
      why: 'Each salary is judged on its own; no other table is involved.',
      how: 'All rows go to the WHERE on the next line.',
      alternatives: 'If the range were stored in a settings table, a join to it would replace the two fixed numbers.',
      tradeoff: 'Fixed numbers are simplest; a settings table lets the range change without editing the query.',
      when: 'A row filter on a single table.',
    },
    {
      line: 3,
      what: 'Keeps employees whose salary is below 30000 or above 80000.',
      why: 'BETWEEN 30000 AND 80000 means 30000 <= salary <= 80000, both ends included, so NOT BETWEEN keeps exactly the salaries outside that.',
      how: 'PostgreSQL rewrites it as salary < 30000 OR salary > 80000; the smaller bound must be written first.',
      alternatives: 'Write salary < 30000 or salary > 80000 directly, which spells out both sides.',
      tradeoff: 'NOT BETWEEN is short and states the range once; the explicit form makes the strictness of each side visible.',
      when: 'Any “outside an inclusive range” test.',
    },
    {
      line: 4,
      what: 'Sorts the list by employee id and ends the statement.',
      why: 'Any order is accepted; a sorted list is easier to check by eye.',
      how: 'Applied after the WHERE, to the rows that were kept.',
      alternatives: 'Sort by salary to show the lowest-paid first and the highest-paid last.',
      tradeoff: 'Sorting by id is stable and cheap; sorting by salary groups the two sides of the range.',
      when: 'Presenting a filtered list to a person.',
    },
  ],
  alternatives: [
    {
      name: 'Two comparisons joined by OR',
      sql: `select emp_id, name, salary
from employees
where salary < 30000 or salary > 80000
order by emp_id;`,
      verdict: 'equivalent',
      explanation: 'NOT (30000 <= salary AND salary <= 80000) is, by De Morgan’s law, salary < 30000 OR salary > 80000.',
      readability: 'Longer, and each side’s strictness is visible.',
      performance: 'The same; PostgreSQL expands NOT BETWEEN into these comparisons.',
      prefer: 'Either; the reference states the range once.',
    },
    {
      name: 'Non-strict comparisons',
      sql: `select emp_id, name, salary
from employees
where salary <= 30000 or salary >= 80000
order by emp_id;`,
      verdict: 'differs',
      differsOn: ['edges'],
      explanation: 'Using <= and >= also lists salaries of exactly 30000 and 80000, which the range includes, so Bram and Dario wrongly appear in edges. The other datasets have no salary on a bound, so there the queries agree.',
      readability: 'Looks symmetrical, and is off by one at each end.',
      performance: 'The same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Thousands separators in the numbers',
      sql: `select emp_id, name, salary
from employees
where salary not between 30,000 and 80,000;`,
      errorPattern: 'syntax error at or near ","',
      what: 'PostgreSQL refuses the statement.',
      where: 'Line 3: 30,000 contains a comma.',
      why: 'In SQL a comma separates list items; a number literal cannot contain one, so the parser stops at the first comma.',
      diagnose: 'A syntax error pointing at a comma inside what you meant as one number.',
      fix: 'Write 30000 and 80000 with digits only.',
      prevent: 'Never format numbers inside SQL; if readability matters, PostgreSQL 16 and later also accept 30_000.',
    },
    {
      name: 'Bounds in the wrong order',
      sql: `select emp_id, name, salary
from employees
where salary not between 80000 and 30000
order by emp_id;`,
      errorPattern: null,
      differsOn: ['sample', 'edges', 'all-inside'],
      what: 'No error; every employee is listed, even those inside the range.',
      where: 'Line 3: the larger number comes first.',
      why: 'BETWEEN 80000 AND 30000 means salary >= 80000 AND salary <= 30000, which no salary satisfies, so NOT BETWEEN is true for every row.',
      diagnose: 'A filter that keeps every row: test one value inside the range by hand.',
      fix: 'Put the smaller bound first: not between 30000 and 80000.',
      prevent: 'Read BETWEEN as “from low to high”, or use BETWEEN SYMMETRIC, which accepts the bounds in either order.',
    },
  ],
  experiments: [
    {
      name: 'Inclusive versus exclusive ends',
      hypothesis: 'Replacing NOT BETWEEN with <= 30000 or >= 80000 adds the two employees sitting exactly on the bounds.',
      caseId: 'edges',
      before: REFERENCE,
      after: `select emp_id, name, salary
from employees
where salary <= 30000 or salary >= 80000
order by emp_id;`,
      changesResult: true,
      why: 'Bram earns exactly 30000 and Dario exactly 80000; the range includes both, but the non-strict comparisons treat them as outside.',
      conclusion: 'BETWEEN includes both ends, so its negation must use strict < and >.',
    },
    {
      name: 'Haruto’s salary is cut to the upper bound',
      hypothesis: 'At exactly 80000, Haruto is inside the range and drops off the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update employees set salary = 80000 where emp_id = 3'],
      changesResult: true,
      why: '80000 satisfies salary BETWEEN 30000 AND 80000, so NOT BETWEEN is false for his row.',
      conclusion: 'A value equal to a bound counts as inside; only values strictly beyond it are outside.',
    },
  ],
  teaching: {
    scenario: 'An architecture studio’s finance lead expects every annual salary to fall between 30,000 and 80,000 and wants a list of the people outside that band to review.',
    statement: 'Return emp_id, name and salary for every employee whose salary is not between 30000 and 80000, where both 30000 and 80000 count as inside the range. Any order is accepted.',
    objective: 'Use NOT BETWEEN for an “outside an inclusive range” filter and reason exactly about the two bounds.',
    assumptions: ['salary is never NULL; a NULL salary would be neither inside nor outside and would not be listed.', 'Salaries are whole numbers.'],
    intuition: 'Picture the range as a closed band from 30000 to 80000; keep the salaries that fall off either side of it, and leave the ones touching the edges.',
    construction: ['Select emp_id, name and salary from employees.', 'Write the range with BETWEEN, smaller bound first.', 'Negate it with NOT.', 'Check 30000, 80000, 29999 and 80001 by hand.'],
    processing: 'Logically: FROM employees → WHERE keeps rows whose salary is not between 30000 and 80000 → SELECT the three columns → ORDER BY emp_id.',
    complexity: 'Each row is tested once: O(n). An index on salary could serve the two open ranges, but for a small table a scan is cheaper.',
    mistakes: ['Writing <= and >= for the outside test, which wrongly lists salaries exactly on a bound.', 'Putting the larger bound first, which makes BETWEEN never true and NOT BETWEEN always true.', 'Writing 30,000 with a comma, which is a syntax error.'],
    hints: ['Does BETWEEN include its end points?', 'If 30000 is inside, what comparison describes a salary below the range?', 'Which bound must come first after BETWEEN?'],
    edgeCases: ['Exactly 30000 or exactly 80000: inside, not listed.', '29999 or 80001: just outside, listed.', 'Everyone inside the range: an empty result.'],
    postgresNotes: [
      'The source names the table Employees; unquoted identifiers fold to lower case in PostgreSQL, so Odyssey uses the snake_case name employees.',
      'PostgreSQL also offers BETWEEN SYMMETRIC, which sorts the two bounds itself; MySQL has no such form.',
    ],
    practice: 'Count how many employees fall below the range, inside it and above it, using one CASE expression and GROUP BY.',
  },
};
