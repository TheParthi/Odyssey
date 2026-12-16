import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select max(salary) as second_highest_salary
from employee
where salary < (select max(salary) from employee);`;

export const secondHighestSalary: SqlProblemDef = {
  id: 'second-highest-salary',
  title: 'Second-highest salary',
  catalogueIds: ['lc176'],
  interpreted: false,
  area: 9,
  concepts: ['aggregate with no GROUP BY returns one row', 'MAX below the MAX', 'NULL when there is no answer', 'ties at the top'],
  tables: [
    {
      name: 'employee',
      meaning: 'Staff of a small design studio with their monthly salary.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Staff number.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Four different salaries; the second-highest distinct one is 68 000.',
      rows: {
        employee: [
          [1, 54000],
          [2, 81000],
          [3, 68000],
          [4, 42000],
        ],
      },
    },
    {
      id: 'tie-at-top',
      name: 'Two people share the top salary',
      why: 'Two people earn 90 000. The second-highest distinct salary is 75 000, not 90 000 again.',
      rows: {
        employee: [
          [1, 90000],
          [2, 90000],
          [3, 75000],
          [4, 60000],
        ],
      },
    },
    {
      id: 'one-level',
      name: 'Everyone earns the same',
      why: 'There is only one distinct salary, so there is no second one: the answer is a single row holding NULL.',
      rows: {
        employee: [
          [1, 50000],
          [2, 50000],
        ],
      },
    },
    {
      id: 'empty',
      name: 'No staff',
      why: 'With no rows at all there is no salary of any rank, and the answer is still one row holding NULL.',
      rows: { employee: [] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['second_highest_salary'],
      rows: [[68000]],
    },
    'tie-at-top': {
      columns: ['second_highest_salary'],
      rows: [[75000]],
    },
    'one-level': {
      columns: ['second_highest_salary'],
      rows: [[null]],
    },
    empty: {
      columns: ['second_highest_salary'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the largest salary that is left after the filter, as second_highest_salary.',
      why: 'Once the top salary is removed, the largest remaining value is the second-highest distinct salary.',
      how: 'MAX over no rows is NULL, and an aggregate without GROUP BY always returns exactly one row.',
      alternatives: 'ORDER BY salary DESC with OFFSET 1 LIMIT 1 returns no row at all when there is no answer.',
      tradeoff: 'The MAX form gives NULL for free; the OFFSET form needs wrapping to do the same.',
      when: 'Second-largest, second-earliest and similar questions where “none” must be NULL.',
    },
    {
      line: 2,
      what: 'Reads the staff list, one row per person.',
      why: 'All the salaries are in this one table.',
      how: 'Four rows in the sample, all different salaries.',
      alternatives: 'There is no other table to read for this question.',
      tradeoff: 'One table keeps the query to a filter and one aggregate.',
      when: 'Single-table statistics such as top, second or bottom values.',
    },
    {
      line: 3,
      what: 'Keeps only salaries strictly below the highest salary.',
      why: 'Everyone on the top salary must go — however many of them there are — so ties at the top cannot count as second.',
      how: 'The subquery finds the top (81 000 in the sample) once; `<` drops every row equal to it.',
      alternatives: '`<>` (not equal) gives the same rows here; `<` states the intent better.',
      tradeoff: 'A subquery runs once; it is cheap.',
      when: 'Removing the maximum before looking at what is left.',
    },
  ],
  alternatives: [
    {
      name: 'OFFSET wrapped in a scalar subquery',
      sql: `select (
  select distinct salary
  from employee
  order by salary desc
  limit 1 offset 1
) as second_highest_salary;`,
      verdict: 'equivalent',
      explanation: 'The inner query skips the top distinct salary and takes the next; wrapping it as a scalar subquery turns “no row” into NULL.',
      readability: 'Generalises to the Nth salary by changing the offset.',
      performance: 'Sorts the distinct salaries; fine on small tables.',
      prefer: 'The MAX form for second-highest; the OFFSET form when N varies.',
    },
    {
      name: 'OFFSET without the wrapper',
      sql: `select distinct salary as second_highest_salary
from employee
order by salary desc
limit 1 offset 1;`,
      verdict: 'differs',
      differsOn: ['one-level', 'empty'],
      explanation: 'When there is no second salary it returns no row at all, but the question asks for one row with NULL.',
      readability: 'Simple, which is why it is a common answer.',
      performance: 'Same as the wrapped version.',
      prefer: 'The reference, or the wrapped version.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting DISTINCT with OFFSET',
      sql: `select (
  select salary
  from employee
  order by salary desc
  limit 1 offset 1
) as second_highest_salary;`,
      errorPattern: null,
      differsOn: ['tie-at-top', 'one-level'],
      what: 'No error; with a tie at the top it returns the top salary again.',
      where: '`select salary` without DISTINCT.',
      why: 'OFFSET 1 skips one row, not one salary level; the second of two 90 000 rows is still 90 000.',
      diagnose: 'Test with two people on the top salary.',
      fix: 'Use `select distinct salary`.',
      prevent: 'Ask whether ties count once before using OFFSET for ranks.',
    },
    {
      name: 'MySQL’s LIMIT offset, count',
      sql: `select distinct salary from employee order by salary desc limit 1, 1;`,
      errorPattern: 'LIMIT #,# syntax is not supported',
      what: 'PostgreSQL refuses the statement.',
      where: '`limit 1, 1`.',
      why: 'MySQL accepts LIMIT skip, count; PostgreSQL only accepts LIMIT count OFFSET skip.',
      diagnose: 'The error message names the LIMIT #,# form directly.',
      fix: 'Write `limit 1 offset 1`.',
      prevent: 'In PostgreSQL always spell out OFFSET.',
    },
  ],
  experiments: [
    {
      name: 'A new top earner',
      hypothesis: 'Hiring someone above everyone makes the old top salary the second-highest.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into employee (id, salary) values (5, 95000)'],
      why: 'The maximum becomes 95 000, so 81 000 is now the largest salary below it.',
      conclusion: 'The answer is defined relative to the top, so it moves when the top moves.',
      changesResult: true,
    },
    {
      name: 'MAX over nothing',
      hypothesis: 'An aggregate over zero rows still returns one row, holding NULL.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select max(salary) as second_highest_salary
from employee
where salary > 1000000;`,
      why: 'No salary passes the filter, yet the result has one row: MAX of an empty set is NULL.',
      conclusion: 'This is why the reference needs no special case for “no answer”.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A design studio’s payroll report shows the highest salary; the partners also want the second-highest distinct salary, or nothing when there is none.',
    statement: 'Return one row with one column, second_highest_salary: the second-highest distinct salary in employee, or NULL when there is no second distinct salary.',
    objective: 'Find the second-largest distinct value and return NULL — not an empty result — when it does not exist.',
    assumptions: ['Salaries are whole numbers.', 'Ties at the top count as one salary level.'],
    intuition: 'Remove every top salary, then the biggest salary left is the second-highest.',
    construction: ['Find the top salary with a subquery.', 'Keep salaries below it.', 'Take MAX of what is left.'],
    processing: 'The subquery finds MAX(salary) once. Then FROM employee → WHERE salary < that → SELECT MAX, which always yields one row.',
    complexity: 'Two passes over the table, one for each MAX: O(n).',
    mistakes: ['LIMIT 1 OFFSET 1 without DISTINCT, which repeats a tied top salary.', 'Returning no row instead of NULL.', 'Using MySQL’s LIMIT 1, 1 in PostgreSQL.'],
    hints: ['What is left when every top salary is removed?', 'What does MAX return when there are no rows?', 'How many rows does an aggregate without GROUP BY return?'],
    edgeCases: ['Ties at the top count once.', 'Only one distinct salary: NULL.', 'Empty table: NULL.'],
    postgresNotes: [
      'MySQL’s LIMIT 1, 1 is LIMIT 1 OFFSET 1 in PostgreSQL.',
      'The source names the output column SecondHighestSalary; in PostgreSQL a capitalised name must be double-quoted, so Odyssey uses second_highest_salary.',
    ],
    practice: 'Return the third-highest distinct salary, or NULL, without using OFFSET.',
  },
};
