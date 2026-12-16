import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.emp_id, e.dept
from employees e
where (select count(distinct x.salary)
       from employees x
       where x.dept = e.dept and x.salary > e.salary) = 1
order by e.emp_id;`;

export const deptSecondSalaryEarners: SqlProblemDef = {
  id: 'dept-second-salary-earners',
  title: 'Everyone on their department’s second-highest salary',
  catalogueIds: ['lc3338'],
  interpreted: false,
  area: 13,
  concepts: ['second-highest means second distinct value', 'counting distinct higher salaries with a correlated subquery', 'ties at the second level are all kept', 'DENSE_RANK as the window version'],
  tables: [
    {
      name: 'employees',
      meaning: 'Staff of a regional logistics company with their monthly salary and department.',
      columns: [
        { name: 'emp_id', type: 'integer', primaryKey: true, meaning: 'Staff number.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary in rupees.' },
        { name: 'dept', type: 'text', meaning: 'Department the person works in.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Engineering’s second salary level, 81 000, is shared by two people and both are listed; Support’s is 48 000; Design has one person and no second level.',
      rows: {
        employees: [
          [301, 92000, 'Engineering'],
          [302, 81000, 'Engineering'],
          [303, 70000, 'Engineering'],
          [304, 81000, 'Engineering'],
          [305, 52000, 'Support'],
          [306, 48000, 'Support'],
          [307, 60000, 'Design'],
        ],
      },
    },
    {
      id: 'tie-at-top',
      name: 'Tie at the top, one-level department',
      why: 'Two Sales staff share the top 75 000, so the second level is 69 000, not 75 000 again. Everyone in Operations earns 50 000, so Operations has no second level at all.',
      rows: {
        employees: [
          [411, 75000, 'Sales'],
          [412, 69000, 'Sales'],
          [413, 75000, 'Sales'],
          [414, 60000, 'Sales'],
          [421, 50000, 'Operations'],
          [422, 50000, 'Operations'],
        ],
      },
    },
    {
      id: 'single-levels',
      name: 'No department has two salary levels',
      why: 'Each department pays everyone the same amount, so no department has a second-highest salary and the answer is empty.',
      rows: {
        employees: [
          [501, 45000, 'Finance'],
          [502, 45000, 'Finance'],
          [503, 58000, 'Legal'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['emp_id', 'dept'],
      rows: [[302, 'Engineering'], [304, 'Engineering'], [306, 'Support']],
    },
    'tie-at-top': {
      columns: ['emp_id', 'dept'],
      rows: [[412, 'Sales']],
    },
    'single-levels': {
      columns: ['emp_id', 'dept'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the staff number and department of each person kept by the filter below.',
      why: 'The question asks only who earns the second-highest salary, not how much it is.',
      how: 'In the sample, 302, 304 and 306 survive the filter and appear with their departments.',
      alternatives: 'Adding e.salary would show the second level itself, but it is not asked for.',
      tradeoff: 'Returning just the asked columns keeps the answer comparable to the expected one.',
      when: 'Listing the members of a group that meet a ranking condition.',
    },
    {
      line: 2,
      what: 'Reads every employee once as the outer row, under the alias e.',
      why: 'Each person is tested individually: are they on the second salary level of their department?',
      how: 'All seven sample rows are tested, from 301 in Engineering to 307 in Design.',
      alternatives: 'A self-join of employees with GROUP BY could count higher salaries instead of a subquery.',
      tradeoff: 'The alias is needed so the subquery can refer to the outer person’s department and salary.',
      when: 'Any per-row test that compares a row with others in its own table.',
    },
    {
      line: 3,
      what: 'Starts a correlated subquery counting the distinct salaries above this person’s salary.',
      why: 'A person is on the second level exactly when one distinct salary in the department is higher.',
      how: 'For 302 on 81 000, only 92 000 is higher, so the count is 1; for 303 on 70 000 it is 2.',
      alternatives: 'max(x.salary) below the department maximum finds the second level as a value instead.',
      tradeoff: 'DISTINCT is essential: two people on 92 000 must count as one level, not two.',
      when: 'Dense ranking without window functions: rank = distinct higher values + 1.',
    },
    {
      line: 4,
      what: 'The subquery reads the employees table a second time, as x, for the comparison rows.',
      why: 'The colleagues being compared against live in the same table as the person being tested.',
      how: 'For 302, x walks all seven rows again, and the next line narrows them to Engineering.',
      alternatives: 'A separate table of department salary levels would avoid rereading, at the cost of maintaining it.',
      tradeoff: 'Rereading a small table per row is cheap; on large tables an index on dept helps.',
      when: 'Correlated subqueries that compare a row with its peers.',
    },
    {
      line: 5,
      what: 'Keeps colleagues in the same department who earn strictly more, and requires exactly one such level.',
      why: 'Strictly more excludes the person’s own level; exactly one higher level means second place.',
      how: 'Engineering salaries above 81 000: just 92 000, count 1, so 302 and 304 pass; 301 has count 0.',
      alternatives: '= 0 would find the top earners and = 2 the third level, with the same query shape.',
      tradeoff: 'Comparing the count with a constant is clear, though it reruns the subquery for every person.',
      when: 'Finding the n-th distinct value per group without window functions.',
    },
    {
      line: 6,
      what: 'Sorts the result by staff number and ends the statement.',
      why: 'The question asks for the answer ordered by emp_id ascending.',
      how: 'The three sample rows come out as 302, 304, 306.',
      alternatives: 'Ordering by dept first would group the departments, but that is not what is asked.',
      tradeoff: 'emp_id is the key, so this order is fully deterministic.',
      when: 'Whenever the expected output has a stated order.',
    },
  ],
  alternatives: [
    {
      name: 'DENSE_RANK in a CTE',
      sql: `with ranked as (
  select emp_id, dept,
         dense_rank() over (partition by dept order by salary desc) as rk
  from employees
)
select emp_id, dept
from ranked
where rk = 2
order by emp_id;`,
      verdict: 'equivalent',
      explanation: 'DENSE_RANK gives tied salaries one rank and leaves no gaps, so rank 2 is the second distinct salary of each department.',
      readability: 'The usual way to say “n-th distinct value per group”.',
      performance: 'One sort per department instead of a subquery per person: better on large tables.',
      prefer: 'This once window functions are familiar; the subquery shows what the rank means.',
    },
    {
      name: 'RANK instead of DENSE_RANK',
      sql: `with ranked as (
  select emp_id, dept,
         rank() over (partition by dept order by salary desc) as rk
  from employees
)
select emp_id, dept
from ranked
where rk = 2
order by emp_id;`,
      verdict: 'differs',
      differsOn: ['tie-at-top'],
      explanation: 'RANK leaves a gap after a tie: two people on 75 000 both get rank 1 and the next salary gets rank 3, so Sales has no rank 2.',
      readability: 'Looks almost identical.',
      performance: 'The same.',
      prefer: 'The reference or DENSE_RANK: the second-highest salary is a distinct value, not a position.',
    },
  ],
  debugging: [
    {
      name: 'Counting people instead of salary levels',
      sql: `select e.emp_id, e.dept
from employees e
where (select count(x.salary)
       from employees x
       where x.dept = e.dept and x.salary > e.salary) = 1
order by e.emp_id;`,
      errorPattern: null,
      differsOn: ['tie-at-top'],
      what: 'No error, but the Sales second level is missed.',
      where: '`count(x.salary)` without DISTINCT.',
      why: 'Two people earn 75 000, so the 69 000 earner sees two higher rows, not one.',
      diagnose: 'A department with a tie at the top returns nobody.',
      fix: 'Count distinct salaries: count(distinct x.salary).',
      prevent: 'When a question is about salary levels, count distinct values, not rows.',
    },
    {
      name: 'MySQL LIMIT offset, count',
      sql: `select distinct salary
from employees
where dept = 'Sales'
order by salary desc
limit 1, 1;`,
      errorPattern: 'LIMIT #,# syntax is not supported',
      what: 'PostgreSQL refuses the statement.',
      where: '`limit 1, 1`.',
      why: 'The comma form of LIMIT is MySQL syntax; PostgreSQL writes LIMIT 1 OFFSET 1.',
      diagnose: 'An error saying LIMIT #,# syntax is not supported.',
      fix: 'Use LIMIT 1 OFFSET 1, and for every department at once use DENSE_RANK or the counting subquery.',
      prevent: 'Use the standard LIMIT … OFFSET … form, which both databases accept.',
    },
  ],
  experiments: [
    {
      name: 'Design hires a second, lower-paid person',
      hypothesis: 'A new Design salary below 60 000 creates a second level, so the new hire is listed.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employees (emp_id, salary, dept) values (308, 55000, 'Design')"],
      changesResult: true,
      why: 'Design now has two distinct salaries, and 55 000 has exactly one level above it.',
      conclusion: 'A one-person department has no second level until someone earns less than the top.',
    },
    {
      name: 'Raise the top Engineering salary',
      hypothesis: 'Paying 301 even more does not change who is on the second level.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update employees set salary = 99000 where emp_id = 301'],
      changesResult: false,
      why: 'Only the number of distinct higher salaries matters, and 81 000 still has exactly one above it.',
      conclusion: 'The rank depends on order, not on how far apart the salaries are.',
    },
  ],
  teaching: {
    scenario: 'A logistics company is reviewing pay bands and wants to know, in every department, who sits on the salary step just below the top one.',
    statement: 'Return emp_id and dept of every employee whose salary is the second-highest distinct salary in their department. Keep everyone tied on that salary. Departments with only one distinct salary contribute nobody. Order by emp_id ascending.',
    objective: 'Find the second distinct value per group, keeping ties, with a correlated COUNT(DISTINCT) or with DENSE_RANK.',
    assumptions: [
      'Second-highest means the second distinct salary value.',
      'Salaries are never NULL.',
      'A department with one salary level has no second-highest salary.',
    ],
    intuition: 'Someone is on the second step if exactly one different salary in their department is higher than theirs, however many people earn it.',
    construction: [
      'Take each employee as the outer row.',
      'Count the distinct salaries in the same department that are higher.',
      'Keep the rows where that count is exactly 1.',
      'Order by emp_id.',
    ],
    processing: 'FROM employees e → WHERE (correlated COUNT(DISTINCT) of higher salaries in e.dept) = 1 → SELECT emp_id, dept → ORDER BY emp_id.',
    complexity: 'The subquery scans the department for each person: O(n²) in the worst case without an index; the DENSE_RANK form is O(n log n).',
    mistakes: [
      'Counting rows instead of distinct salaries, so a tie at the top hides the second level.',
      'Using RANK, which skips rank 2 after a tie.',
      'Using ROW_NUMBER, which keeps only one of several people tied on the second salary.',
    ],
    hints: [
      'How many distinct salaries are above someone on the second step?',
      'What happens to that count when two people share the top salary?',
      'Which ranking function gives ties the same rank without leaving gaps?',
    ],
    edgeCases: [
      'Two people tied on the second level: both listed.',
      'Two people tied at the top: the second level is the next lower value.',
      'A one-person department: nobody.',
      'A department where everyone earns the same: nobody.',
    ],
    postgresNotes: [
      'MySQL’s LIMIT 1, 1 becomes LIMIT 1 OFFSET 1 in PostgreSQL.',
      'DENSE_RANK, RANK and ROW_NUMBER behave the same in PostgreSQL and MySQL 8.',
    ],
    practice: 'Change the query to return everyone on the third-highest distinct salary of their department.',
  },
};
