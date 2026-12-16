import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select to_char(s.pay_date, 'YYYY-MM') as pay_month,
       e.department_id,
       case sign(avg(s.amount) - (select avg(c.amount)
                                  from salary c
                                  where to_char(c.pay_date, 'YYYY-MM') = to_char(s.pay_date, 'YYYY-MM')))
         when 1 then 'higher'
         when -1 then 'lower'
         else 'same'
       end as comparison
from salary s
join employee e on e.employee_id = s.employee_id
group by to_char(s.pay_date, 'YYYY-MM'), e.department_id
order by pay_month, e.department_id;`;

export const departmentVsCompanyPay: SqlProblemDef = {
  id: 'department-vs-company-pay',
  title: 'Department pay against the company average, month by month',
  catalogueIds: ['lc615'],
  interpreted: false,
  area: 10,
  concepts: ['GROUP BY a formatted month and a department', 'correlated subquery for the company average of the same month', 'CASE over the sign of a difference', 'to_char in place of MySQL DATE_FORMAT'],
  tables: [
    {
      name: 'employee',
      meaning: 'Staff of a regional bus company and the depot (department) each works in.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Staff number.' },
        { name: 'department_id', type: 'integer', meaning: 'The department the employee belongs to.' },
      ],
    },
    {
      name: 'salary',
      meaning: 'Monthly salary payments. Each row is one employee’s pay for one month.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Payment number.' },
        { name: 'employee_id', type: 'integer', references: 'employee.employee_id', meaning: 'The employee who was paid.' },
        { name: 'amount', type: 'integer', meaning: 'Amount paid, in rupees.' },
        { name: 'pay_date', type: 'date', meaning: 'The payday; one payday per month, on the last day of the month.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'January: company average 7000, so department 10 (7000) is same, 20 (9000) higher, 30 (5000) lower. February: company 7125, so 10 and 20 (7000) are lower and 30 (7500) is higher.',
      rows: {
        employee: [[1, 10], [2, 10], [3, 20], [4, 30]],
        salary: [
          [101, 1, 6000, '2025-01-31'],
          [102, 2, 8000, '2025-01-31'],
          [103, 3, 9000, '2025-01-31'],
          [104, 4, 5000, '2025-01-31'],
          [105, 1, 6000, '2025-02-28'],
          [106, 2, 8000, '2025-02-28'],
          [107, 3, 7000, '2025-02-28'],
          [108, 4, 7500, '2025-02-28'],
        ],
      },
    },
    {
      id: 'year-edges',
      name: 'Two Decembers and a missing department',
      why: 'December 2024 and December 2025 must stay separate months; in December 2024 two departments tie the company average exactly, and department 3 is unpaid that month so it has no row.',
      rows: {
        employee: [[7, 1], [8, 1], [9, 2], [10, 3]],
        salary: [
          [201, 7, 4000, '2024-12-31'],
          [202, 8, 5000, '2024-12-31'],
          [203, 9, 4500, '2024-12-31'],
          [204, 7, 4000, '2025-01-31'],
          [205, 9, 5200, '2025-01-31'],
          [206, 10, 3000, '2025-01-31'],
          [207, 7, 4800, '2025-12-31'],
          [208, 8, 5000, '2025-12-31'],
          [209, 9, 4000, '2025-12-31'],
          [210, 10, 6000, '2025-12-31'],
        ],
      },
    },
    {
      id: 'no-payments',
      name: 'No salaries paid yet',
      why: 'Employees exist but no salary has been paid, so there is no month to compare and the answer is empty.',
      rows: {
        employee: [[1, 10], [2, 20]],
        salary: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['pay_month', 'department_id', 'comparison'],
      rows: [['2025-01', 10, 'same'], ['2025-01', 20, 'higher'], ['2025-01', 30, 'lower'], ['2025-02', 10, 'lower'], ['2025-02', 20, 'lower'], ['2025-02', 30, 'higher']],
    },
    'year-edges': {
      columns: ['pay_month', 'department_id', 'comparison'],
      rows: [['2024-12', 1, 'same'], ['2024-12', 2, 'same'], ['2025-01', 1, 'lower'], ['2025-01', 2, 'higher'], ['2025-01', 3, 'lower'], ['2025-12', 1, 'lower'], ['2025-12', 2, 'lower'], ['2025-12', 3, 'higher']],
    },
    'no-payments': {
      columns: ['pay_month', 'department_id', 'comparison'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Turns each payday into its year and month, like 2025-01, and names it pay_month.',
      why: 'The comparison is made per month, and the answer shows the month as YYYY-MM.',
      how: '2025-01-31 becomes 2025-01; 2024-12-31 becomes 2024-12, distinct from 2025-12.',
      alternatives: "date_trunc('month', s.pay_date) groups the same way but returns a full date.",
      tradeoff: 'to_char gives the required text format directly; date_trunc keeps a sortable date type.',
      when: 'Monthly reports that show the month as text.',
    },
    {
      line: 2,
      what: 'Returns the department being compared.',
      why: 'Each output row is one department in one month.',
      how: 'In January of the sample the departments are 10, 20 and 30.',
      alternatives: 'Showing a department name would need a department table this problem does not have.',
      tradeoff: 'The id is all the source data offers, and it is the grouping key.',
      when: 'Per-group reports keyed by an id.',
    },
    {
      line: 3,
      what: 'Subtracts the company’s average for the same month from the department’s average and takes the sign.',
      why: 'The sign (1, -1 or 0) says whether the department is above, below or equal to the company.',
      how: 'January, department 20: 9000 - 7000 = 2000, whose sign is 1.',
      alternatives: 'Two CASE branches comparing avg(...) > (subquery) and < (subquery) avoid sign() but repeat the subquery.',
      tradeoff: 'sign() computes the subquery once per group; repeated comparisons are easier to read for some.',
      when: 'Three-way comparisons of two numbers.',
    },
    {
      line: 4,
      what: 'Reads every salary payment again, as c, for the company-wide average.',
      why: 'The company average covers all departments, so it cannot come from the department’s own group.',
      how: 'For January it reads the four January payments: 6000, 8000, 9000 and 5000.',
      alternatives: 'A window avg(amount) over (partition by month) computes it without a second read.',
      tradeoff: 'The subquery keeps the reference a single drawable SELECT; the window is cheaper.',
      when: 'Comparing a group with a larger group that contains it.',
    },
    {
      line: 5,
      what: 'Limits that company average to the month of the group being compared.',
      why: 'Each department is compared with the company in the same month, not over all time.',
      how: 'For the February groups, only the four 2025-02 payments are averaged: 7125.',
      alternatives: 'Comparing c.pay_date = s.pay_date also works here because each month has one payday.',
      tradeoff: 'Matching on the formatted month keeps working if paydays move within a month.',
      when: 'Correlated subqueries that must follow the outer group.',
    },
    {
      line: 6,
      what: 'Labels a positive difference as higher.',
      why: 'A department average above the company average is reported as higher.',
      how: 'January department 20 and February department 30 are higher.',
      alternatives: "case when diff > 0 then 'higher' … expresses the same with comparisons.",
      tradeoff: 'Matching on sign values keeps the three outcomes side by side.',
      when: 'Turning a numeric result into labels.',
    },
    {
      line: 7,
      what: 'Labels a negative difference as lower.',
      why: 'A department average below the company average is reported as lower.',
      how: 'January department 30 (5000 against 7000) is lower.',
      alternatives: 'The ELSE branch could have been lower, with 0 tested explicitly instead.',
      tradeoff: 'Any order works because sign() returns only three values.',
      when: 'Simple CASE on a small set of known values.',
    },
    {
      line: 8,
      what: 'Labels everything else, a difference of exactly zero, as same.',
      why: 'When the two averages are equal the department is the same as the company.',
      how: 'January department 10 averages exactly 7000, equal to the company.',
      alternatives: "when 0 then 'same' with no ELSE would return NULL for anything unexpected.",
      tradeoff: 'ELSE is a safe catch-all; the averages are numeric, so equality is exact.',
      when: 'The last of a set of exhaustive cases.',
    },
    {
      line: 9,
      what: 'Ends the CASE and names the column comparison.',
      why: 'The answer’s third column is called comparison.',
      how: 'Each of the six sample groups (three departments in two months) gets one of the three labels.',
      alternatives: 'A searched CASE (case when … then …) would end the same way.',
      tradeoff: 'Naming the result is required for the output to match.',
      when: 'Every computed column that the answer names.',
    },
    {
      line: 10,
      what: 'Reads every salary payment, calling the table s.',
      why: 'Payments are what is averaged per month and department.',
      how: 'Eight payments in the sample, four per month.',
      alternatives: 'Starting from employee would add employees with no pay, who the inner join drops anyway.',
      tradeoff: 'Starting from the facts being averaged reads naturally.',
      when: 'Aggregations over a fact table.',
    },
    {
      line: 11,
      what: 'Looks up each payment’s department through the employee.',
      why: 'Salary rows only carry the employee; the department lives in employee.',
      how: 'Payment 103 for employee 3 lands in department 20.',
      alternatives: 'A correlated subquery for the department would be repeated per row.',
      tradeoff: 'An inner join is right: a payment with no employee could not be assigned a department.',
      when: 'Attaching a category to fact rows.',
    },
    {
      line: 12,
      what: 'Makes one group per month and department.',
      why: 'Each department’s average is computed within one month.',
      how: 'January department 10 groups payments 101 and 102, averaging 7000.',
      alternatives: "Grouping by extract(month …) alone would merge December 2024 with December 2025.",
      tradeoff: 'Grouping on the same expression that is selected keeps PostgreSQL and the reader in step.',
      when: 'Time-series reports by period and category.',
    },
    {
      line: 13,
      what: 'Lists rows by month, then department.',
      why: 'Any order is accepted; this one makes the result easy to scan.',
      how: '2025-01 rows for 10, 20, 30, then the 2025-02 rows.',
      alternatives: 'Ordering by comparison would group the higher months together.',
      tradeoff: 'Chronological order is the most natural for a monthly report.',
      when: 'Presenting monthly data to people who read it in time order.',
    },
  ],
  alternatives: [
    {
      name: 'Window averages, then grouping',
      sql: `select pay_month, department_id,
       case when avg(dept_avg) > avg(company_avg) then 'higher'
            when avg(dept_avg) < avg(company_avg) then 'lower'
            else 'same' end as comparison
from (select to_char(s.pay_date, 'YYYY-MM') as pay_month, e.department_id,
             avg(s.amount) over (partition by to_char(s.pay_date, 'YYYY-MM'), e.department_id) as dept_avg,
             avg(s.amount) over (partition by to_char(s.pay_date, 'YYYY-MM')) as company_avg
      from salary s
      join employee e on e.employee_id = s.employee_id) t
group by pay_month, department_id
order by pay_month, department_id;`,
      verdict: 'equivalent',
      explanation: 'Two window averages put the department and company figure on every payment row; grouping then keeps one row per month and department.',
      readability: 'Shows both averages side by side, at the cost of a derived table.',
      performance: 'One pass over salary instead of one subquery per group.',
      prefer: 'This on large data; the reference for a drawable single SELECT.',
    },
    {
      name: 'Against the all-time company average',
      sql: `select to_char(s.pay_date, 'YYYY-MM') as pay_month,
       e.department_id,
       case sign(avg(s.amount) - (select avg(c.amount) from salary c))
         when 1 then 'higher'
         when -1 then 'lower'
         else 'same'
       end as comparison
from salary s
join employee e on e.employee_id = s.employee_id
group by to_char(s.pay_date, 'YYYY-MM'), e.department_id
order by pay_month, e.department_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'year-edges'],
      explanation: 'Without the month condition the subquery averages every payment ever made, so January department 10 (7000) is compared with 7062.5 and becomes lower instead of same.',
      readability: 'Shorter, and it answers a different question.',
      performance: 'The subquery runs once, but the answer is wrong.',
      prefer: 'The reference: the company average must be for the same month.',
    },
  ],
  debugging: [
    {
      name: 'Grouping by month number only',
      sql: `select extract(month from s.pay_date) as pay_month,
       e.department_id,
       case sign(avg(s.amount) - (select avg(c.amount)
                                  from salary c
                                  where extract(month from c.pay_date) = extract(month from s.pay_date)))
         when 1 then 'higher'
         when -1 then 'lower'
         else 'same'
       end as comparison
from salary s
join employee e on e.employee_id = s.employee_id
group by extract(month from s.pay_date), e.department_id
order by pay_month, e.department_id;`,
      errorPattern: null,
      differsOn: ['sample', 'year-edges'],
      what: 'No error; December 2024 and December 2025 are merged into one month 12, and every month loses its year.',
      where: 'extract(month from …) in the GROUP BY and in the subquery.',
      why: 'The month number alone repeats every year, so different years fall into one group.',
      diagnose: 'Fewer rows than expected, and a pay_month with no year.',
      fix: "Group by to_char(pay_date, 'YYYY-MM') so the year is part of the month.",
      prevent: 'A “month” in a report almost always means a year and a month.',
    },
    {
      name: 'MySQL DATE_FORMAT',
      sql: `select date_format(s.pay_date, '%Y-%m') as pay_month,
       e.department_id
from salary s
join employee e on e.employee_id = s.employee_id
group by date_format(s.pay_date, '%Y-%m'), e.department_id;`,
      errorPattern: 'function date_format\\(date, unknown\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: "date_format(s.pay_date, '%Y-%m').",
      why: 'DATE_FORMAT is a MySQL function; PostgreSQL formats dates with to_char and different pattern letters.',
      diagnose: 'An error saying date_format(date, unknown) does not exist.',
      fix: "Use to_char(s.pay_date, 'YYYY-MM').",
      prevent: 'Translate MySQL date functions to to_char, EXTRACT, date_trunc and interval arithmetic.',
    },
  ],
  experiments: [
    {
      name: 'Department 20 takes a pay cut in January',
      hypothesis: 'If employee 3’s January pay drops from 9000 to 7000, the January company average falls to 6500 and department 10 turns from same to higher.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update salary set amount = 7000 where id = 103'],
      why: 'One payment moves both the department average and the company average it is compared with.',
      conclusion: 'A department’s label can change even when its own pay does not, because the benchmark moves.',
      changesResult: true,
    },
    {
      name: 'Hire someone who has not been paid yet',
      hypothesis: 'A new employee in department 40 with no salary rows does not add any row to the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into employee (employee_id, department_id) values (5, 40)'],
      why: 'The query starts from salary, and the inner join only brings in employees who were paid.',
      conclusion: 'Only departments with payments in a month appear for that month.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A regional bus company’s HR team wants to see, month by month, whether each depot’s average pay sits above, below or level with the company as a whole.',
    statement: "For every month with payments and every department paid that month, return pay_month (as 'YYYY-MM'), department_id and comparison: 'higher', 'lower' or 'same' depending on whether the department's average salary that month is above, below or equal to the company's average salary that month. Any order.",
    objective: 'Group by a formatted month and department, and compare each group with a correlated company average for the same month.',
    assumptions: ['Averages are taken over payment rows; each employee is paid once a month, so this is also the average per employee.', 'A month is a calendar year and month; each month has one payday in the data.', "Equal averages mean exactly equal, giving 'same'."],
    intuition: 'For each month, work out the company average once, then line each department’s average up against it.',
    construction: ['Join salary to employee for the department.', "Group by to_char(pay_date, 'YYYY-MM') and department.", 'Compute the department average.', 'Subtract a subquery giving the company average for the same month.', 'Turn the sign into higher, lower or same.'],
    processing: 'FROM salary → JOIN employee → GROUP BY month, department → per group: AVG and the correlated company AVG → CASE → SELECT → ORDER BY.',
    complexity: 'One grouping pass plus a subquery per group that scans the month’s payments; O(g × p) without an index, where the window alternative is one pass.',
    mistakes: ['Comparing with the all-time company average instead of the same month’s.', 'Grouping by month number and merging years.', 'Using MySQL DATE_FORMAT.'],
    hints: ['What must the subquery’s WHERE tie to the outer group?', 'Which function in PostgreSQL turns a date into YYYY-MM text?'],
    edgeCases: ['Year boundaries: December and the following January.', 'The same month in two different years.', 'A department exactly equal to the company: same.', 'A department not paid in a month: no row.', 'No payments: empty.'],
    postgresNotes: ['MySQL date functions (DATE_FORMAT, DATEDIFF, DATE_SUB, YEAR, MONTH) become to_char, date subtraction, interval arithmetic and EXTRACT in PostgreSQL.', 'AVG of integers returns numeric in PostgreSQL, so equal averages compare exactly.'],
    practice: 'Add a column showing by how much the department average differs from the company average, rounded to 2 decimals.',
  },
};
