import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.id,
       e.month,
       (select sum(x.salary)
        from employee x
        where x.id = e.id
          and x.month between e.month - 2 and e.month) as "Salary"
from employee e
where e.month < (select max(m.month) from employee m where m.id = e.id)
order by e.id, e.month desc;`;

export const threeMonthSalaryTotals: SqlProblemDef = {
  id: 'three-month-salary-totals',
  title: 'Three-month cumulative salary, latest month left out',
  catalogueIds: ['lc579'],
  interpreted: false,
  area: 14,
  concepts: ['sliding window over calendar months, not over rows', 'correlated subquery with a range condition', 'excluding each group’s latest row', 'RANGE versus ROWS window frames', 'quoted mixed-case output column'],
  tables: [
    {
      name: 'employee',
      meaning: 'A seasonal café chain’s payroll for one calendar year: one row per employee per month they were paid.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Employee number.' },
        { name: 'month', type: 'integer', primaryKey: true, meaning: 'Month of the year, 1 (January) to 12 (December).' },
        { name: 'salary', type: 'integer', meaning: 'What the employee was paid that month, in euros.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Employee 1 works months 1–4 in a row, employee 2 works month 2 and then 5–7 with a gap, and employee 3 only month 9, so 3 disappears once the latest month is dropped.',
      rows: {
        employee: [
          [1, 1, 2000],
          [1, 2, 2100],
          [1, 3, 2100],
          [1, 4, 2600],
          [2, 2, 3000],
          [2, 5, 3200],
          [2, 6, 3300],
          [2, 7, 3500],
          [3, 9, 1800],
        ],
      },
    },
    {
      id: 'gaps-and-year-start',
      name: 'Gaps and the start of the year',
      why: 'Employee 7 works months 1, 3, 4, 8 and 9: month 1 has no earlier months, month 3 skips month 2, and month 8 has no work in 6 or 7. Employee 8 works only November and December.',
      rows: {
        employee: [
          [7, 1, 1500],
          [7, 3, 1600],
          [7, 4, 1650],
          [7, 8, 1700],
          [7, 9, 1750],
          [8, 11, 2400],
          [8, 12, 2900],
        ],
      },
    },
    {
      id: 'single-months',
      name: 'Everyone worked one month',
      why: 'Each employee was paid in only one month, which is also their most recent one, so every row is excluded and the answer is empty.',
      rows: {
        employee: [
          [11, 6, 2200],
          [12, 2, 2050],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id', 'month', 'Salary'],
      rows: [[1, 3, 6200], [1, 2, 4100], [1, 1, 2000], [2, 6, 6500], [2, 5, 3200], [2, 2, 3000]],
    },
    'gaps-and-year-start': {
      columns: ['id', 'month', 'Salary'],
      rows: [[7, 8, 1700], [7, 4, 3250], [7, 3, 3100], [7, 1, 1500], [8, 11, 2400]],
    },
    'single-months': {
      columns: ['id', 'month', 'Salary'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the employee number of the current payroll row.',
      why: 'The answer has one row per employee per reported month.',
      how: 'Employee 1 appears three times in the sample answer (months 3, 2 and 1).',
      alternatives: 'A self-join with GROUP BY e.id, e.month would return the same column.',
      tradeoff: 'Taking it from the outer row keeps one output row per input row.',
      when: 'Per-row reports with an extra computed column.',
    },
    {
      line: 2,
      what: 'Returns the month being reported.',
      why: 'Each cumulative figure belongs to one month of one employee.',
      how: 'For employee 2 the months reported are 6, 5 and 2.',
      alternatives: 'There is no other column for the month; it is half of the key.',
      tradeoff: 'Keeping both key columns makes each row identifiable.',
      when: 'Whenever results must be matched back to the source rows.',
    },
    {
      line: 3,
      what: 'Starts a subquery that adds up salaries over a window of months.',
      why: 'The figure is this month’s salary plus the two calendar months before it.',
      how: 'Employee 1, month 3: 2000 + 2100 + 2100 = 6200.',
      alternatives: 'sum(salary) over (partition by id order by month range between 2 preceding and current row) does the same.',
      tradeoff: 'A subquery per row is O(n²) per employee; the window is one pass.',
      when: 'Sliding sums when windows are not used or must be drawn.',
    },
    {
      line: 4,
      what: 'Reads the payroll again as x, the months to add up.',
      why: 'The months to sum are other rows of the same table.',
      how: 'x walks the nine sample rows while e holds one fixed.',
      alternatives: 'A self-join in FROM would pair the rows explicitly.',
      tradeoff: 'Separate aliases keep the reported month and the summed months apart.',
      when: 'Comparing a row with nearby rows of the same table.',
    },
    {
      line: 5,
      what: 'Keeps only the same employee’s rows.',
      why: 'One employee’s pay must never be added to another’s total.',
      how: 'For employee 2, only employee 2’s four rows are candidates.',
      alternatives: 'PARTITION BY id is the window spelling.',
      tradeoff: 'Leaving it out mixes employees who worked the same months.',
      when: 'Every per-person sliding total.',
    },
    {
      line: 6,
      what: 'Keeps months from two before up to this month, and names the result "Salary".',
      why: 'The window is defined in calendar months, so a month not worked simply adds nothing.',
      how: 'Employee 2, month 6: months 4 to 6 are allowed, only 5 and 6 exist, so 3200 + 3300 = 6500.',
      alternatives: 'ROWS BETWEEN 2 PRECEDING would take the previous two worked months instead.',
      tradeoff: 'The double quotes keep the capital S; unquoted it would become salary.',
      when: 'Sliding windows over a value range rather than a row count.',
    },
    {
      line: 7,
      what: 'Reads every payroll row as e, the month being reported.',
      why: 'Every worked month is a candidate row of the answer.',
      how: 'Nine candidate rows in the sample.',
      alternatives: 'A derived table with window columns could be read instead.',
      tradeoff: 'Reading the base table keeps the query one drawable SELECT.',
      when: 'Per-row reports filtered by a group property.',
    },
    {
      line: 8,
      what: 'Drops each employee’s most recent month.',
      why: 'The question asks to leave out the latest month an employee worked.',
      how: 'Employee 1’s month 4, employee 2’s month 7 and employee 3’s only month 9 are removed.',
      alternatives: 'max(month) over (partition by id) in a derived table finds the same month.',
      tradeoff: 'Correlating on m.id = e.id is essential; the table-wide max would drop only month 9.',
      when: 'Excluding the newest (possibly incomplete) period per group.',
    },
    {
      line: 9,
      what: 'Sorts by employee ascending and then month descending, and ends the statement.',
      why: 'The required order is id ascending, then month descending.',
      how: 'Employee 1’s months 3, 2, 1 come first, then employee 2’s 6, 5, 2.',
      alternatives: 'Sorting by month ascending would match the values but not the order.',
      tradeoff: '(id, month) is the key, so this order is fully deterministic.',
      when: 'Whenever the problem fixes the output order.',
    },
  ],
  alternatives: [
    {
      name: 'RANGE window in a derived table',
      sql: `select id, month, "Salary"
from (
  select id, month,
         sum(salary) over (partition by id order by month range between 2 preceding and current row) as "Salary",
         max(month) over (partition by id) as last_month
  from employee
) t
where month < last_month
order by id, month desc;`,
      verdict: 'equivalent',
      explanation: 'A RANGE frame of 2 PRECEDING covers month values within two of the current one, which is exactly the calendar window; the second window finds each employee’s last month.',
      readability: 'Concise once RANGE frames are familiar.',
      performance: 'One sort per employee instead of two subqueries per row.',
      prefer: 'This in practice; the subquery form to see which months are added.',
    },
    {
      name: 'ROWS window',
      sql: `select id, month, "Salary"
from (
  select id, month,
         sum(salary) over (partition by id order by month rows between 2 preceding and current row) as "Salary",
         max(month) over (partition by id) as last_month
  from employee
) t
where month < last_month
order by id, month desc;`,
      verdict: 'differs',
      differsOn: ['sample', 'gaps-and-year-start'],
      explanation: 'ROWS counts the two previous worked months, however far back they are, so a gap pulls in months outside the three-month window.',
      readability: 'Looks identical apart from one word.',
      performance: 'The same.',
      prefer: 'The reference: the window is in calendar months.',
    },
  ],
  debugging: [
    {
      name: 'Latest month not excluded',
      sql: `select e.id,
       e.month,
       (select sum(x.salary)
        from employee x
        where x.id = e.id
          and x.month between e.month - 2 and e.month) as "Salary"
from employee e
order by e.id, e.month desc;`,
      errorPattern: null,
      differsOn: ['sample', 'gaps-and-year-start', 'single-months'],
      what: 'No error, but every employee’s newest month appears too.',
      where: 'The missing WHERE on the latest month.',
      why: 'The question excludes each employee’s most recent month.',
      diagnose: 'Employee 3 appears with month 9, and the one-month case is no longer empty.',
      fix: 'Add `where e.month < (select max(m.month) from employee m where m.id = e.id)`.',
      prevent: 'Re-read the statement for exclusions before checking the arithmetic.',
    },
    {
      name: 'Backtick quoting',
      sql: `select e.id, e.month, e.salary as \`Salary\`
from employee e;`,
      errorPattern: 'syntax error at or near "`"',
      what: 'PostgreSQL refuses the statement.',
      where: 'The backticks around Salary.',
      why: 'Backticks quote names in MySQL; PostgreSQL uses double quotes and does not know the backtick.',
      diagnose: 'A syntax error pointing at the backtick.',
      fix: 'Write `as "Salary"`.',
      prevent: 'In PostgreSQL, names go in double quotes and text in single quotes.',
    },
    {
      name: 'Months in ascending order',
      sql: `select e.id,
       e.month,
       (select sum(x.salary)
        from employee x
        where x.id = e.id
          and x.month between e.month - 2 and e.month) as "Salary"
from employee e
where e.month < (select max(m.month) from employee m where m.id = e.id)
order by e.id, e.month;`,
      errorPattern: null,
      differsOn: ['sample', 'gaps-and-year-start'],
      what: 'No error and the right rows, but in the wrong order.',
      where: '`e.month` without DESC.',
      why: 'The required order is month descending within each employee.',
      diagnose: 'Employee 1’s rows run 1, 2, 3 instead of 3, 2, 1.',
      fix: 'Write `order by e.id, e.month desc`.',
      prevent: 'Check each sort key’s direction against the statement.',
    },
  ],
  experiments: [
    {
      name: 'Employee 3 also works in October',
      hypothesis: 'A later month makes September no longer the latest, so employee 3 appears with 1800.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into employee (id, month, salary) values (3, 10, 1900)'],
      changesResult: true,
      why: 'Month 10 is now employee 3’s latest and is dropped; month 9 is reported with only its own salary.',
      conclusion: 'Which month is excluded moves as new data arrives; the rule is per employee.',
    },
    {
      name: 'A raise in employee 1’s latest month',
      hypothesis: 'Changing month 4’s salary changes nothing, because month 4 is excluded and never inside an earlier window.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update employee set salary = 3000 where id = 1 and month = 4'],
      changesResult: false,
      why: 'Windows only look backwards, and month 4 is the last month, so no reported row includes it.',
      conclusion: 'Backward-looking windows are untouched by the newest row once that row is excluded.',
    },
  ],
  teaching: {
    scenario: 'A seasonal café chain reviews pay over rolling quarters. For each month someone worked, it wants their pay for that month and the two before it, ignoring the latest month whose payroll may not be final.',
    statement: 'For each employee and each month they worked except their most recent one, return id, month and "Salary": the sum of their salary in that month and the two previous calendar months (months not worked count as 0). Order by id ascending, then month descending.',
    objective: 'Build a sliding sum over a value range with a correlated subquery and exclude each group’s latest row.',
    assumptions: ['All months belong to one year, numbered 1 to 12, so month − 2 never wraps into a previous year.', '(id, month) is unique.'],
    intuition: 'For a reported month m, add the employee’s salaries for months m − 2 to m that exist; then drop the month that is the employee’s maximum.',
    construction: ['Read every payroll row as e.', 'Sum salaries of the same employee with month between e.month − 2 and e.month.', 'Keep rows whose month is below the employee’s latest month.', 'Order by id, then month descending.'],
    processing: 'FROM employee e → WHERE e.month < (correlated max) → SELECT id, month, (correlated sum) → ORDER BY id, month DESC.',
    complexity: 'Two correlated subqueries per row: O(n²) per employee; the window form is one sort, O(n log n).',
    mistakes: ['Using ROWS instead of a calendar range, so gaps are skipped over.', 'Forgetting to drop the latest month, or dropping only the table-wide latest month.', 'Sorting months ascending.'],
    hints: ['Which months count for employee 2 in month 6?', 'How do you find one employee’s latest month?', 'Which way must month sort?'],
    edgeCases: ['Month 1 and 2 have fewer than two earlier months.', 'Gaps: months not worked add 0.', 'An employee with one month disappears.', 'Everyone with one month: empty.'],
    postgresNotes: ['Output column names with capitals or spaces need double quotes in PostgreSQL, which folds unquoted names to lower case.', 'MySQL quotes names with backticks; PostgreSQL uses double quotes.'],
    practice: 'Change the window to the current month and the one before it, and report every month including the latest.',
  },
};
