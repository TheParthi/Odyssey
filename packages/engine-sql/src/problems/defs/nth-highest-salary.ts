import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select max(e.salary) as nth_highest_salary
from employee e
cross join wanted w
where (select count(distinct x.salary) from employee x where x.salary > e.salary) = w.n - 1;`;

export const nthHighestSalary: SqlProblemDef = {
  id: 'nth-highest-salary',
  title: 'The Nth-highest salary',
  catalogueIds: ['lc177'],
  interpreted: false,
  area: 14,
  concepts: ['a parameter kept in a table', 'counting distinct higher values', 'NULL when there is no answer', 'MySQL functions versus PostgreSQL'],
  tables: [
    {
      name: 'employee',
      meaning: 'Staff of a courier company with their monthly salary.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Staff number.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary.' },
      ],
    },
    {
      name: 'wanted',
      meaning: 'One row holding N, the rank being asked for.',
      columns: [{ name: 'n', type: 'integer', primaryKey: true, meaning: 'Which salary level is wanted: 1 is the highest, 2 the second-highest, and so on.' }],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample: N = 2',
      why: 'Salaries 30, 45, 45 and 52 thousand: the distinct levels are 52, 45, 30, so the 2nd-highest is 45 000.',
      rows: {
        employee: [
          [1, 30000],
          [2, 45000],
          [3, 52000],
          [4, 45000],
        ],
        wanted: [[2]],
      },
    },
    {
      id: 'third-with-ties',
      name: 'N = 3 with ties above',
      why: 'Three people share 60 000 and two share 48 000. Ties count once, so the 3rd level is 41 000, not 60 000 or 48 000.',
      rows: {
        employee: [
          [1, 60000],
          [2, 60000],
          [3, 60000],
          [4, 48000],
          [5, 48000],
          [6, 41000],
        ],
        wanted: [[3]],
      },
    },
    {
      id: 'too-few',
      name: 'N larger than the number of levels',
      why: 'Only two distinct salaries exist and the 4th is asked for, so the answer is one row holding NULL.',
      rows: {
        employee: [
          [1, 35000],
          [2, 39000],
        ],
        wanted: [[4]],
      },
    },
    {
      id: 'zero',
      name: 'N = 0',
      why: 'There is no 0th-highest salary. No salary can have −1 salaries above it, so the answer is NULL rather than an error.',
      rows: {
        employee: [
          [1, 35000],
          [2, 39000],
        ],
        wanted: [[0]],
      },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['nth_highest_salary'],
      rows: [[45000]],
    },
    'third-with-ties': {
      columns: ['nth_highest_salary'],
      rows: [[41000]],
    },
    'too-few': {
      columns: ['nth_highest_salary'],
      rows: [[null]],
    },
    zero: {
      columns: ['nth_highest_salary'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the salary that passes the test below, as nth_highest_salary — or NULL when none does.',
      why: 'Several people can share the Nth salary; MAX collapses them to one value and gives NULL when there are none.',
      how: 'An aggregate without GROUP BY always returns exactly one row.',
      alternatives: '`select distinct e.salary` would return no row at all when there is no answer.',
      tradeoff: 'MAX is used for its one-row, NULL-when-empty behaviour, not to find a maximum.',
      when: 'Whenever “no answer” must be a NULL row.',
    },
    {
      line: 2,
      what: 'Reads every employee as a candidate.',
      why: 'Each salary is tested to see whether it sits at level N.',
      how: 'Four candidates in the sample.',
      alternatives: 'Reading only `select distinct salary` first would test each level once.',
      tradeoff: 'Testing every row is simpler; duplicates do no harm because MAX merges them.',
      when: 'Per-row tests over one table.',
    },
    {
      line: 3,
      what: 'Attaches the one-row parameter table, so every candidate can see N.',
      why: 'The source asks for a function of N; Odyssey keeps N in a table so the problem stays a plain query that can be traced and tested.',
      how: 'A cross join with a one-row table keeps the number of rows the same and adds column n.',
      alternatives: 'In PostgreSQL a SQL function with a parameter (`create function … $1`) is the direct equivalent.',
      tradeoff: 'A parameter table is easy to change in the lab; a function is reusable code.',
      when: 'Parameterising a query without writing a function.',
    },
    {
      line: 4,
      what: 'Keeps a salary when exactly N − 1 different salaries are higher than it.',
      why: 'The highest salary has 0 above it, the second-highest 1, so level N has N − 1.',
      how: 'For 45 000 in the sample only 52 000 is higher: 1 = 2 − 1, so both 45 000 rows pass.',
      alternatives: 'DENSE_RANK() over salaries, filtered to rank = N, in an outer query.',
      tradeoff: 'The subquery runs once per row; fine on small tables and easy to trace.',
      when: 'Nth-largest questions where ties share a level.',
    },
  ],
  alternatives: [
    {
      name: 'DISTINCT, ORDER BY and OFFSET',
      sql: `select (
  select distinct e.salary
  from employee e
  order by e.salary desc
  limit 1 offset (select greatest(n - 1, 0) from wanted)
) as nth_highest_salary
from wanted
where n >= 1
union all
select null
from wanted
where n < 1;`,
      verdict: 'equivalent',
      explanation: 'Skips N − 1 distinct salary levels and takes the next; the wrapper turns “no row” into NULL, and the second branch answers NULL for N below 1.',
      readability: 'Closest to the MySQL function in the source, but the guard against N < 1 makes it longer.',
      performance: 'One sort of the distinct salaries.',
      prefer: 'The reference for clarity; this one shows how OFFSET-based answers must guard against bad N.',
    },
    {
      name: 'Counting rows instead of levels',
      sql: `select max(e.salary) as nth_highest_salary
from employee e
cross join wanted w
where (select count(*) from employee x where x.salary > e.salary) = w.n - 1;`,
      verdict: 'differs',
      differsOn: ['third-with-ties'],
      explanation: 'Counts people above, not salary levels: with five people above 41 000, it never finds a salary with exactly 2 above it.',
      readability: 'Same as the reference.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Using N instead of N − 1',
      sql: `select max(e.salary) as nth_highest_salary
from employee e
cross join wanted w
where (select count(distinct x.salary) from employee x where x.salary > e.salary) = w.n;`,
      errorPattern: null,
      differsOn: ['sample', 'third-with-ties', 'zero'],
      what: 'No error; it returns the salary one level lower than asked.',
      where: '`= w.n` in the last line.',
      why: 'The highest salary has 0 salaries above it, not 1: the count is always one less than the level.',
      diagnose: 'Try N = 1: it should return the top salary.',
      fix: 'Compare with `w.n - 1`.',
      prevent: 'Check the formula on the smallest case (N = 1) before anything else.',
    },
    {
      name: 'An expression in OFFSET written MySQL-style',
      sql: `select distinct salary from employee order by salary desc limit 1, (select n from wanted);`,
      errorPattern: 'LIMIT #,# syntax is not supported',
      what: 'PostgreSQL refuses the statement.',
      where: '`limit 1, (…)`.',
      why: 'PostgreSQL does not accept LIMIT a, b; it needs LIMIT b OFFSET a.',
      diagnose: 'The error names the LIMIT #,# form.',
      fix: 'Write `limit 1 offset …` and wrap the query so that no row becomes NULL.',
      prevent: 'Spell out OFFSET in PostgreSQL.',
    },
  ],
  experiments: [
    {
      name: 'Ask for the top salary',
      hypothesis: 'Setting N to 1 returns the highest salary.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update wanted set n = 1'],
      why: 'Only 52 000 has zero distinct salaries above it.',
      conclusion: 'The same query answers every N; only the parameter row changes.',
      changesResult: true,
    },
    {
      name: 'Ask for a level that does not exist',
      hypothesis: 'Asking for the 5th level of three gives NULL, not an error and not an empty result.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update wanted set n = 5'],
      why: 'No salary has 4 distinct salaries above it, so MAX sees no rows and returns NULL.',
      conclusion: 'MAX over nothing is the cleanest way to answer “none” with a NULL row.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A courier company’s payroll tool lets a manager ask for “the Nth-highest salary” for any N.',
    statement: 'The table wanted holds one number, N. Return one row with one column, nth_highest_salary: the Nth-highest distinct salary in employee, or NULL when fewer than N distinct salaries exist or N is below 1.',
    objective: 'Find the Nth distinct level with a counting subquery, and answer NULL — not an empty result — when the level does not exist.',
    assumptions: ['wanted holds exactly one row.', 'Ties share a level.'],
    intuition: 'A salary is at level N when exactly N − 1 different salaries are above it.',
    construction: ['Bring N to every row with a cross join.', 'For each salary, count the distinct salaries above it.', 'Keep those whose count is N − 1.', 'Wrap in MAX so “none” becomes NULL.'],
    processing: 'FROM employee → CROSS JOIN wanted → WHERE runs the subquery per row and compares with n − 1 → SELECT MAX over the survivors (one row, maybe NULL).',
    complexity: 'The subquery reads the table once per row: O(n²) in the worst case. A DENSE_RANK version is O(n log n).',
    mistakes: ['Comparing with N instead of N − 1.', 'COUNT(*) instead of COUNT(DISTINCT), which breaks ties.', 'Returning no row instead of NULL.', 'Not guarding against N below 1 in OFFSET versions.'],
    hints: ['How many salaries are above the highest one?', 'Should two people on the same salary count as one level?', 'What does MAX return when nothing passes the filter?'],
    edgeCases: ['Ties above the level count once.', 'N larger than the number of levels: NULL.', 'N = 0 or negative: NULL.'],
    postgresNotes: [
      'The source asks for a MySQL function (CREATE FUNCTION … RETURNS INT … RETURN (…)). PostgreSQL writes functions differently (LANGUAGE sql with $1 for the parameter), so Odyssey keeps N in the one-row table wanted instead.',
      'MySQL’s LIMIT a, b is LIMIT b OFFSET a in PostgreSQL, and OFFSET does not accept a negative number.',
    ],
    practice: 'Write it as a PostgreSQL function in the lab: `create function nth_salary(k integer) returns integer language sql as $$ … $$;` and call it for several k.',
  },
};
