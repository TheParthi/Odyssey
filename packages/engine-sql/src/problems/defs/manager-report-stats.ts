import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select m.employee_id, m.name, count(*) as reports_count, round(avg(e.age)) as average_age
from employees m
join employees e on e.reports_to = m.employee_id
group by m.employee_id, m.name
order by m.employee_id;`;

export const managerReportStats: SqlProblemDef = {
  id: 'manager-report-stats',
  title: 'Managers, their team size and average age',
  catalogueIds: ['lc1731'],
  interpreted: false,
  area: 12,
  concepts: ['self-join on a reports-to column', 'COUNT and AVG per manager', 'ROUND to the nearest integer'],
  tables: [
    {
      name: 'employees',
      meaning: 'One row per employee; reports_to names their direct manager, who is also an employee.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Employee number.' },
        { name: 'name', type: 'text', meaning: 'Name.' },
        { name: 'reports_to', type: 'integer', nullable: true, meaning: 'The direct manager’s employee_id; NULL for someone with no manager.' },
        { name: 'age', type: 'integer', meaning: 'Age in years.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Hercy manages Alice and Bob, aged 41 and 36: the average 38.5 rounds to 39. Alice manages Dia. Winston manages nobody and is not listed.',
      rows: {
        employees: [
          [9, 'Hercy', null, 43],
          [6, 'Alice', 9, 41],
          [4, 'Bob', 9, 36],
          [2, 'Winston', null, 37],
          [8, 'Dia', 6, 30],
        ],
      },
    },
    {
      id: 'no-managers',
      name: 'Nobody reports to anyone',
      why: 'No one has a manager, so there is no manager to report: the answer is empty.',
      rows: {
        employees: [
          [1, 'Ira', null, 50],
          [2, 'Jon', null, 29],
        ],
      },
    },
    {
      id: 'chain',
      name: 'A chain of command',
      why: 'Asha manages Bilal, who manages Cleo: a middle manager is both a report and a manager and is counted in both roles.',
      rows: {
        employees: [
          [1, 'Asha', null, 55],
          [2, 'Bilal', 1, 25],
          [3, 'Cleo', 2, 30],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id', 'name', 'reports_count', 'average_age'],
      rows: [
        [6, 'Alice', 1, '30'],
        [9, 'Hercy', 2, '39'],
      ],
    },
    'no-managers': { columns: ['employee_id', 'name', 'reports_count', 'average_age'], rows: [] },
    chain: {
      columns: ['employee_id', 'name', 'reports_count', 'average_age'],
      rows: [
        [1, 'Asha', 1, '25'],
        [2, 'Bilal', 1, '30'],
      ],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each manager’s id and name, how many people report to them directly, and those people’s average age rounded to a whole number.',
      why: 'The question asks for exactly these four facts per manager.',
      how: 'm is the manager, e a direct report; count(*) counts the reports in each group and avg(e.age) averages their ages. ROUND with no digits rounds to an integer, a half away from zero.',
      alternatives: '`count(e.employee_id)` counts the same here, since every joined row has a report.',
      tradeoff: 'count(*) counts rows, which is exactly one per report after an inner join.',
      when: 'Per-manager summaries of a team.',
    },
    {
      line: 2,
      what: 'Reads the employees table as m, the managers.',
      why: 'Managers are employees, so they live in the same table as their reports.',
      how: 'Every employee is a candidate manager.',
      alternatives: 'A separate managers table would avoid the self-join but duplicate data.',
      tradeoff: 'One table with a reports-to column is the usual design for a hierarchy.',
      when: 'Hierarchies stored in one table.',
    },
    {
      line: 3,
      what: 'Reads the table again as e and pairs each employee with the manager they report to.',
      why: 'A manager’s reports are the rows whose reports_to is the manager’s id.',
      how: 'An inner join: an employee who manages nobody has no partner and drops out, which is what the question wants.',
      alternatives: 'A LEFT JOIN would keep everyone, with a count that would then need count(e.employee_id) to show 0.',
      tradeoff: 'The inner join lists only real managers; the LEFT JOIN lists everyone.',
      when: 'Finding the children of each node in a tree.',
    },
    {
      line: 4,
      what: 'Makes one group per manager.',
      why: 'The counts and averages are per manager.',
      how: 'Grouping by the key keeps two managers with the same name apart; the name is listed so it can be selected.',
      alternatives: '`group by m.employee_id` alone is accepted by PostgreSQL because name depends on the key.',
      tradeoff: 'Listing both is explicit and works in every database.',
      when: 'Per-entity aggregates where names may repeat.',
    },
    {
      line: 5,
      what: 'Sorts by manager id and ends the statement.',
      why: 'The question asks for the managers in id order.',
      how: 'Ascending employee_id of the manager.',
      alternatives: 'Sort by team size to see the largest teams first.',
      tradeoff: 'Id order is what is asked; size order is a ranking.',
      when: 'Any report read by a person.',
    },
  ],
  alternatives: [
    {
      name: 'Aggregate the reports first',
      sql: `select m.employee_id, m.name, t.reports_count, t.average_age
from employees m
join (select reports_to, count(*) as reports_count, round(avg(age)) as average_age
      from employees
      where reports_to is not null
      group by reports_to) as t on t.reports_to = m.employee_id
order by m.employee_id;`,
      verdict: 'equivalent',
      explanation: 'The subquery summarizes reports per manager id; the join only adds the manager’s name.',
      readability: 'Separates “summarize the teams” from “name the manager”.',
      performance: 'Groups before joining, which can be cheaper on large tables.',
      prefer: 'Either.',
    },
  ],
  debugging: [
    {
      name: 'Unrounded average',
      sql: `select m.employee_id, m.name, count(*) as reports_count, avg(e.age) as average_age
from employees m
join employees e on e.reports_to = m.employee_id
group by m.employee_id, m.name
order by m.employee_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; Hercy’s average comes back as 38.5 instead of 39. Averages that are already whole numbers still compare equal, so only the sample shows the bug.',
      where: 'The select list: ROUND is missing.',
      why: 'AVG of integers returns an exact numeric with a long fraction, such as 38.5000000000000000.',
      diagnose: 'Compare the shape of your numbers with what the question asks for.',
      fix: 'Wrap it in `round(…)`.',
      prevent: 'Read the rounding rule in the question before writing the aggregate.',
    },
    {
      name: 'Grouping by the wrong side',
      sql: `select m.employee_id, m.name, count(*) as reports_count
from employees m
join employees e on e.reports_to = m.employee_id
group by e.reports_to;`,
      errorPattern: 'must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: 'GROUP BY: `e.reports_to`.',
      why: 'Although e.reports_to equals m.employee_id after the join, PostgreSQL does not use that equality to allow m’s columns in the select list.',
      diagnose: 'The message names a column of m that is not grouped.',
      fix: 'Group by the manager’s own columns: `m.employee_id, m.name`.',
      prevent: 'Group by the columns you select, from the table you select them from.',
    },
  ],
  experiments: [
    {
      name: 'See the pairs',
      hypothesis: 'Before grouping, each manager appears once per direct report.',
      caseId: 'sample',
      before: `select m.name as manager, e.name as report, e.age
from employees m
join employees e on e.reports_to = m.employee_id
order by m.employee_id, e.employee_id;`,
      after: REFERENCE,
      why: 'Hercy appears twice and Alice once; the grouping folds those rows into counts and averages.',
      conclusion: 'A self-join turns “reports to” into manager–report pairs.',
      changesResult: true,
    },
    {
      name: 'Winston hires someone',
      hypothesis: 'A new report for Winston adds him to the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employees (employee_id, name, reports_to, age) values (10, 'Eli', 2, 24)"],
      why: 'Winston now has a direct report, so the join pairs him with someone.',
      conclusion: 'Being a manager means having at least one report.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'HR wants, for every manager, the size of their direct team and the team’s average age.',
    statement: 'For every employee with at least one direct report, return their id, name, the number of direct reports (reports_count) and the reports’ average age rounded to the nearest integer (average_age), ordered by id.',
    objective: 'Use a self-join to relate employees to their managers and aggregate per manager.',
    assumptions: ['reports_to refers to an existing employee or is NULL.', 'Only direct reports count.'],
    intuition: 'Pair each employee with their manager, then count and average per manager.',
    construction: ['Self-join employees: e.reports_to = m.employee_id.', 'Look at the pairs.', 'Group by the manager.', 'Count, average, round.'],
    processing: 'Logically: FROM employees m → JOIN employees e on e.reports_to = m.employee_id → GROUP BY manager → SELECT count, round(avg) → ORDER BY id.',
    complexity: 'One self-join and one grouping: about O(n log n).',
    mistakes: ['Forgetting to round.', 'Grouping by e.reports_to while selecting m’s columns.', 'Counting indirect reports.'],
    hints: ['Which copy of the table is the manager?', 'How many rows does Hercy get after the join?', 'What does round(38.5) give?'],
    edgeCases: ['A middle manager is both a report and a manager.', 'A half rounds up.', 'Nobody reports to anyone: empty answer.'],
    practice: 'Return the managers whose team’s average age is above their own age.',
  },
};
