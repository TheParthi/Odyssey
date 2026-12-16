import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.emp_id, s.firstname, s.lastname, s.salary, s.department_id
from salary s
where s.salary::integer = (select max(m.salary::integer)
                           from salary m
                           where m.emp_id = s.emp_id)
order by s.emp_id;`;

export const currentSalaryTextMax: SqlProblemDef = {
  id: 'current-salary-text-max',
  title: 'Latest salary per employee, stored as text',
  catalogueIds: ['lc2668'],
  interpreted: false,
  area: 10,
  concepts: [
    'the largest value per group with a correlated subquery',
    'casting text to integer before comparing',
    'returning the whole row that holds the maximum',
    'text order versus number order',
  ],
  tables: [
    {
      name: 'salary',
      meaning: 'A payroll history kept by a logistics firm: every salary an employee has had, with the name and department recorded at the time. Salaries only ever go up.',
      columns: [
        { name: 'emp_id', type: 'integer', primaryKey: true, meaning: 'Employee number; one employee has one row per salary they have held.' },
        { name: 'firstname', type: 'text', meaning: 'First name as recorded on that row.' },
        { name: 'lastname', type: 'text', meaning: 'Last name as recorded on that row.' },
        { name: 'salary', type: 'text', primaryKey: true, meaning: 'Yearly salary in whole units, stored as digits in a text column.' },
        { name: 'department_id', type: 'text', meaning: 'Code of the department the employee belonged to at that salary.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Employee 2 moves from 95000 to 102000, where text comparison would wrongly pick "95000"; employee 3 has a single row; employees 1 and 4 have ordinary raises.',
      rows: {
        salary: [
          [1, 'Ravi', 'Menon', '48000', 'D-02'],
          [1, 'Ravi', 'Menon', '52500', 'D-02'],
          [2, 'Lena', 'Okafor', '95000', 'D-05'],
          [2, 'Lena', 'Okafor', '102000', 'D-05'],
          [3, 'Tomas', 'Reyes', '61000', 'D-02'],
          [4, 'Ines', 'Duarte', '39000', 'D-07'],
          [4, 'Ines', 'Duarte', '41000', 'D-07'],
          [4, 'Ines', 'Duarte', '43800', 'D-07'],
        ],
      },
    },
    {
      id: 'case-and-transfer',
      name: 'Changed capitals, a transfer and a digit-count jump',
      why: 'Employee 7’s old row spells the name in lower case and sits in another department, so the current row’s spelling and department must be returned; employee 9 jumps from five to six digits; employee 8 has one row.',
      rows: {
        salary: [
          [7, 'mei', 'tanaka', '9800', 'D-01'],
          [7, 'Mei', 'Tanaka', '10400', 'D-03'],
          [8, 'Arjun', 'Pillai', '70000', 'D-04'],
          [9, 'Zoe', 'Hart', '99999', 'D-04'],
          [9, 'Zoe', 'Hart', '100000', 'D-04'],
        ],
      },
    },
    {
      id: 'empty-payroll',
      name: 'Empty payroll',
      why: 'With no salary rows there are no employees to report, so the answer is empty.',
      rows: { salary: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['emp_id', 'firstname', 'lastname', 'salary', 'department_id'],
      rows: [[1, 'Ravi', 'Menon', '52500', 'D-02'], [2, 'Lena', 'Okafor', '102000', 'D-05'], [3, 'Tomas', 'Reyes', '61000', 'D-02'], [4, 'Ines', 'Duarte', '43800', 'D-07']],
    },
    'case-and-transfer': {
      columns: ['emp_id', 'firstname', 'lastname', 'salary', 'department_id'],
      rows: [[7, 'Mei', 'Tanaka', '10400', 'D-03'], [8, 'Arjun', 'Pillai', '70000', 'D-04'], [9, 'Zoe', 'Hart', '100000', 'D-04']],
    },
    'empty-payroll': {
      columns: ['emp_id', 'firstname', 'lastname', 'salary', 'department_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the identity, name, salary and department from the row that holds the current salary.',
      why: 'The answer must show the details recorded with the latest salary, not values mixed from older rows.',
      how: "For employee 2 the row with '102000' is returned whole: Lena, Okafor, 102000, D-05.",
      alternatives: 'max(salary) with GROUP BY needs every other column grouped, and mixes rows if a name changed.',
      tradeoff: 'Selecting the matching row keeps each output row internally consistent.',
      when: 'Any “latest row per entity” report that needs more columns than the maximum itself.',
    },
    {
      line: 2,
      what: 'Reads every salary row, calling the table s.',
      why: 'Each row is a candidate; only the one holding its employee’s maximum survives.',
      how: 'The sample has eight rows for four employees.',
      alternatives: 'DISTINCT ON (emp_id) with an ORDER BY could pick the top row per employee instead.',
      tradeoff: 'A correlated subquery is portable SQL; DISTINCT ON is shorter but PostgreSQL-only.',
      when: 'Choosing one row per group by a rule.',
    },
    {
      line: 3,
      what: 'Keeps a row only if its salary, read as a number, equals the employee’s largest salary read as a number.',
      why: 'Salaries only rise, so the largest is the current one; the text column must be cast or "95000" would beat "102000".',
      how: 'For employee 2 the subquery returns 102000, so the 95000 row fails and the 102000 row passes.',
      alternatives: 'Comparing lengths first, then text, also orders digit strings correctly but is harder to read.',
      tradeoff: 'The cast assumes every salary is a valid whole number; a stray letter would raise an error.',
      when: 'Whenever numbers are stored as text and must be compared by value.',
    },
    {
      line: 4,
      what: 'The subquery reads the salary table a second time, calling it m.',
      why: 'It needs all salaries of the employee whose row is being tested.',
      how: 'While testing an employee 4 row, m runs over that employee’s three rows.',
      alternatives: 'A grouped subquery in FROM could compute every maximum once and be joined back.',
      tradeoff: 'The correlated form reads naturally; the joined form avoids rerunning it per row.',
      when: 'Comparing a row with an aggregate of its own group.',
    },
    {
      line: 5,
      what: 'Restricts the subquery to the same employee as the outer row.',
      why: 'Each employee’s current salary is their own maximum, not the company’s.',
      how: 'For employee 1 the maximum is 52500, regardless of employee 2’s 102000.',
      alternatives: 'Without this line every employee would be compared with the company-wide maximum.',
      tradeoff: 'Correlation reruns the subquery per row; an index on emp_id keeps it cheap.',
      when: 'Every correlated subquery that reasons per group.',
    },
    {
      line: 6,
      what: 'Lists employees by number and ends the statement.',
      why: 'The question asks for the result ordered by emp_id, lowest first.',
      how: 'The sample prints employees 1, 2, 3 and 4 in that order.',
      alternatives: 'Ordering by the cast salary would rank the best paid first instead.',
      tradeoff: 'emp_id is unique in the answer, so the order is fully determined.',
      when: 'Any per-employee list with a required order.',
    },
  ],
  alternatives: [
    {
      name: 'DISTINCT ON',
      sql: `select distinct on (emp_id) emp_id, firstname, lastname, salary, department_id
from salary
order by emp_id, salary::integer desc;`,
      verdict: 'equivalent',
      explanation: 'DISTINCT ON keeps the first row of each emp_id after sorting by the numeric salary descending, which is the current row.',
      readability: 'Short and clear once DISTINCT ON is known.',
      performance: 'One sort, no correlated subquery; good on large tables.',
      prefer: 'This in PostgreSQL code; the reference when portability matters.',
    },
    {
      name: 'MAX on the text column',
      sql: `select emp_id, firstname, lastname, max(salary) as salary, department_id
from salary
group by emp_id, firstname, lastname, department_id
order by emp_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'case-and-transfer'],
      explanation: 'max() on text compares character by character, so "95000" beats "102000"; grouping by name and department also splits employee 7 into two rows.',
      readability: 'Looks like the obvious answer, which is why the trap works.',
      performance: 'One grouping pass.',
      prefer: 'The reference: cast before comparing and take the whole current row.',
    },
  ],
  debugging: [
    {
      name: 'Comparing salaries as text',
      sql: `select s.emp_id, s.firstname, s.lastname, s.salary, s.department_id
from salary s
where s.salary = (select max(m.salary)
                  from salary m
                  where m.emp_id = s.emp_id)
order by s.emp_id;`,
      errorPattern: null,
      differsOn: ['sample', 'case-and-transfer'],
      what: 'No error, but some employees get an old salary.',
      where: '`max(m.salary)` on a text column.',
      why: 'Text compares the first character first, and "9" is greater than "1", so "95000" > "102000" and "9800" > "10400".',
      diagnose: 'Check an employee whose salary gained a digit; the reported value is the smaller one.',
      fix: 'Cast before comparing: `max(m.salary::integer)`.',
      prevent: 'Never compare numbers stored as text without a cast.',
    },
    {
      name: 'MySQL-style partial GROUP BY',
      sql: `select emp_id, firstname, lastname, max(salary) as salary, department_id
from salary
group by emp_id
order by emp_id;`,
      errorPattern: 'must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: 'firstname, lastname and department_id in the SELECT list.',
      why: 'emp_id is not the table’s key on its own, so PostgreSQL cannot know which row’s name to show; MySQL used to pick one silently.',
      diagnose: 'The error names a column that must appear in the GROUP BY clause or be used in an aggregate.',
      fix: 'Pick the row that holds the maximum, with a correlated subquery or DISTINCT ON.',
      prevent: 'Every selected column must be grouped, aggregated or determined by the grouped key.',
    },
  ],
  experiments: [
    {
      name: 'Employee 3 gets a raise',
      hypothesis: 'A new row with 64000 for employee 3 becomes the reported salary.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into salary (emp_id, firstname, lastname, salary, department_id) values (3, 'Tomas', 'Reyes', '64000', 'D-02')"],
      changesResult: true,
      why: '64000 is now employee 3’s largest salary, so that row replaces the 61000 row in the answer.',
      conclusion: 'The query always follows the latest raise without any date column.',
    },
    {
      name: 'Text order versus number order',
      hypothesis: 'Sorting the salaries as text and as numbers puts employee 2’s two values in opposite orders.',
      caseId: 'sample',
      before: `select emp_id, salary from salary order by emp_id, salary::integer;`,
      after: `select emp_id, salary from salary order by emp_id, salary;`,
      changesResult: true,
      why: 'As numbers 95000 comes before 102000; as text "102000" comes first because "1" sorts before "9".',
      conclusion: 'The column type decides the order, so cast text numbers before comparing them.',
    },
  ],
  teaching: {
    scenario: 'A logistics firm keeps every salary an employee has ever had. Because pay only ever rises, the current salary is simply the largest one, but the column was created as text.',
    statement: 'Return emp_id, firstname, lastname, salary and department_id of each employee’s current salary record, where the current salary is the largest salary the employee has had. Order the result by emp_id ascending.',
    objective: 'Pick the whole row holding each group’s maximum, comparing text digits as numbers.',
    assumptions: [
      'Salaries only increase, so the largest is the latest.',
      'Every salary value is a whole number written in digits.',
      'Names and departments are taken from the current salary’s row, even if older rows differ.',
    ],
    intuition: 'For each row ask: is this salary, as a number, the largest this employee has ever had? Exactly one row per employee says yes, and it carries the current name and department.',
    construction: [
      'Read salary as s.',
      'For each row compute the employee’s maximum salary cast to integer.',
      'Keep the row whose cast salary equals it.',
      'Order by emp_id.',
    ],
    processing: 'FROM salary s → WHERE s.salary::integer = (correlated MAX over the same emp_id) → SELECT the five columns → ORDER BY emp_id.',
    complexity: 'The correlated subquery scans an employee’s rows for each of them: O(n · k) for k rows per employee, near O(n) with an index on emp_id.',
    mistakes: [
      'Taking MAX of the text column.',
      'Grouping by emp_id only, as MySQL allowed.',
      'Grouping by name too, which splits an employee whose name was re-spelled.',
    ],
    hints: [
      'Which is larger as text: "95000" or "102000"?',
      'How do you turn text digits into a number in PostgreSQL?',
      'How can you keep the whole row rather than just the maximum?',
    ],
    edgeCases: [
      'An employee with a single row.',
      'A salary that gains a digit.',
      'An old row with a different spelling or department.',
      'An empty table.',
    ],
    postgresNotes: [
      'salary is stored as text: compare it as a number with ::integer (or CAST), or "9" sorts above "10".',
      'PostgreSQL rejects selecting columns that are neither grouped nor aggregated; MySQL without ONLY_FULL_GROUP_BY picked any row.',
      'DISTINCT ON (emp_id) is a PostgreSQL-only shortcut for “first row per group”.',
    ],
    practice: 'Also return each employee’s previous salary and the raise between the two, or NULL for an employee with only one record.',
  },
};
