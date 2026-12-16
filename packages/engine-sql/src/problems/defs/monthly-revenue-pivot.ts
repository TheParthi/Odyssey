import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select id,
       sum(case when month = 'Jan' then revenue end) as jan_revenue, sum(case when month = 'Feb' then revenue end) as feb_revenue, sum(case when month = 'Mar' then revenue end) as mar_revenue,
       sum(case when month = 'Apr' then revenue end) as apr_revenue, sum(case when month = 'May' then revenue end) as may_revenue, sum(case when month = 'Jun' then revenue end) as jun_revenue,
       sum(case when month = 'Jul' then revenue end) as jul_revenue, sum(case when month = 'Aug' then revenue end) as aug_revenue, sum(case when month = 'Sep' then revenue end) as sep_revenue,
       sum(case when month = 'Oct' then revenue end) as oct_revenue, sum(case when month = 'Nov' then revenue end) as nov_revenue, sum(case when month = 'Dec' then revenue end) as dec_revenue
from department
group by id
order by id;`;

export const monthlyRevenuePivot: SqlProblemDef = {
  id: 'monthly-revenue-pivot',
  title: 'One column per month',
  catalogueIds: ['lc1179'],
  interpreted: false,
  area: 10,
  concepts: ['pivot with conditional aggregation', 'CASE without ELSE gives NULL', 'SUM of only NULLs is NULL', 'a value becomes a column name'],
  tables: [
    {
      name: 'department',
      meaning: 'Monthly revenue of the departments of a co-operative store, one row per department per month that had revenue.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Department number.' },
        { name: 'revenue', type: 'integer', meaning: 'Revenue that month, in thousand rupees.' },
        { name: 'month', type: "text check (month in ('Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'))", primaryKey: true, meaning: 'Three-letter month name.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Department 1 has January, February and March; department 2 only February; department 3 only December. Every other month must show NULL.',
      rows: {
        department: [
          [1, 820, 'Jan'],
          [2, 410, 'Feb'],
          [1, 760, 'Feb'],
          [3, 1500, 'Dec'],
          [1, 905, 'Mar'],
        ],
      },
    },
    {
      id: 'zero-revenue',
      name: 'A month with zero revenue',
      why: 'Department 5 recorded 0 in June. Zero is a real value and must show as 0, not NULL like the months with no row.',
      rows: {
        department: [
          [5, 0, 'Jun'],
          [5, 300, 'Jul'],
        ],
      },
    },
    {
      id: 'empty',
      name: 'No revenue rows',
      why: 'With no rows there are no departments to show, so the answer is empty.',
      rows: { department: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id', 'jan_revenue', 'feb_revenue', 'mar_revenue', 'apr_revenue', 'may_revenue', 'jun_revenue', 'jul_revenue', 'aug_revenue', 'sep_revenue', 'oct_revenue', 'nov_revenue', 'dec_revenue'],
      rows: [[1, 820, 760, 905, null, null, null, null, null, null, null, null, null], [2, null, 410, null, null, null, null, null, null, null, null, null, null], [3, null, null, null, null, null, null, null, null, null, null, null, 1500]],
    },
    'zero-revenue': {
      columns: ['id', 'jan_revenue', 'feb_revenue', 'mar_revenue', 'apr_revenue', 'may_revenue', 'jun_revenue', 'jul_revenue', 'aug_revenue', 'sep_revenue', 'oct_revenue', 'nov_revenue', 'dec_revenue'],
      rows: [[5, null, null, null, null, null, 0, 300, null, null, null, null, null]],
    },
    empty: {
      columns: ['id', 'jan_revenue', 'feb_revenue', 'mar_revenue', 'apr_revenue', 'may_revenue', 'jun_revenue', 'jul_revenue', 'aug_revenue', 'sep_revenue', 'oct_revenue', 'nov_revenue', 'dec_revenue'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the department id as the first column.',
      why: 'The pivoted table has one row per department.',
      how: 'id is the grouping column, so it can be selected as it is.',
      alternatives: 'There is no department name in this table to show instead.',
      tradeoff: 'The id is enough to identify each row.',
      when: 'The row label of any pivot.',
    },
    {
      line: 2,
      what: 'Makes the January, February and March columns.',
      why: 'Each month becomes its own column holding that month’s revenue for the department.',
      how: 'Inside a department’s group, `case when month = \'Jan\' then revenue end` is the revenue on the January row and NULL on the others; SUM keeps the one real value.',
      alternatives: 'max(…) instead of sum(…) gives the same result, because there is at most one row per month.',
      tradeoff: 'SUM would also add up several rows per month if the data ever allowed them.',
      when: 'Turning row values into columns.',
    },
    {
      line: 3,
      what: 'Makes the April, May and June columns in the same way.',
      why: 'Every month needs its own conditional sum.',
      how: 'The CASE has no ELSE, so non-matching rows give NULL, which SUM ignores.',
      alternatives: 'An ELSE 0 would turn missing months into 0 instead of NULL.',
      tradeoff: 'No ELSE keeps “no row” (NULL) apart from “zero revenue” (0).',
      when: 'Pivots where missing must stay visibly missing.',
    },
    {
      line: 4,
      what: 'Makes the July, August and September columns.',
      why: 'The same pattern, continued month by month.',
      how: 'Three conditional sums per line keep the query readable.',
      alternatives: 'PostgreSQL’s FILTER clause: `sum(revenue) filter (where month = \'Jul\')`.',
      tradeoff: 'FILTER is shorter; CASE works in every database.',
      when: 'Long pivots written by hand.',
    },
    {
      line: 5,
      what: 'Makes the October, November and December columns.',
      why: 'The last three months complete the twelve columns.',
      how: 'Department 3’s only row is December, so all its other columns are NULL.',
      alternatives: 'The crosstab function of the tablefunc extension builds pivots dynamically.',
      tradeoff: 'Writing the columns by hand is explicit and needs no extension.',
      when: 'A fixed, known set of pivot columns.',
    },
    {
      line: 6,
      what: 'Reads the monthly revenue rows.',
      why: 'Every revenue figure comes from this one table.',
      how: 'Five rows in the sample become three departments.',
      alternatives: 'No other table is needed for this question.',
      tradeoff: 'A single table keeps the pivot to one grouping.',
      when: 'Pivoting a long table into a wide one.',
    },
    {
      line: 7,
      what: 'Makes one group per department.',
      why: 'The answer has one row per department, with the months spread across it.',
      how: 'Each department’s rows go into one group; the twelve sums read from that group.',
      alternatives: 'Grouping by id and month would give the long table back.',
      tradeoff: 'Grouping only by the row label is what turns rows into columns.',
      when: 'Every pivot, whatever the columns are.',
    },
    {
      line: 8,
      what: 'Orders the departments by id and ends the statement.',
      why: 'Any order is accepted; by id is easy to check.',
      how: 'Sorts the three result rows.',
      alternatives: 'Leave it out; order is not part of the answer.',
      tradeoff: 'A stable order for comparison.',
      when: 'Presenting a pivot table to a person.',
    },
  ],
  alternatives: [
    {
      name: 'FILTER clauses',
      sql: `select id,
       sum(revenue) filter (where month = 'Jan') as jan_revenue, sum(revenue) filter (where month = 'Feb') as feb_revenue, sum(revenue) filter (where month = 'Mar') as mar_revenue,
       sum(revenue) filter (where month = 'Apr') as apr_revenue, sum(revenue) filter (where month = 'May') as may_revenue, sum(revenue) filter (where month = 'Jun') as jun_revenue,
       sum(revenue) filter (where month = 'Jul') as jul_revenue, sum(revenue) filter (where month = 'Aug') as aug_revenue, sum(revenue) filter (where month = 'Sep') as sep_revenue,
       sum(revenue) filter (where month = 'Oct') as oct_revenue, sum(revenue) filter (where month = 'Nov') as nov_revenue, sum(revenue) filter (where month = 'Dec') as dec_revenue
from department
group by id
order by id;`,
      verdict: 'equivalent',
      explanation: 'FILTER restricts each SUM to the rows of one month; with no such rows the SUM is NULL.',
      readability: 'Reads well; PostgreSQL (and SQLite) only, not MySQL.',
      performance: 'Same.',
      prefer: 'FILTER in PostgreSQL; CASE when the query must also run in MySQL.',
    },
    {
      name: 'ELSE 0 in every CASE',
      sql: `select id,
       sum(case when month = 'Jan' then revenue else 0 end) as jan_revenue, sum(case when month = 'Feb' then revenue else 0 end) as feb_revenue, sum(case when month = 'Mar' then revenue else 0 end) as mar_revenue,
       sum(case when month = 'Apr' then revenue else 0 end) as apr_revenue, sum(case when month = 'May' then revenue else 0 end) as may_revenue, sum(case when month = 'Jun' then revenue else 0 end) as jun_revenue,
       sum(case when month = 'Jul' then revenue else 0 end) as jul_revenue, sum(case when month = 'Aug' then revenue else 0 end) as aug_revenue, sum(case when month = 'Sep' then revenue else 0 end) as sep_revenue,
       sum(case when month = 'Oct' then revenue else 0 end) as oct_revenue, sum(case when month = 'Nov' then revenue else 0 end) as nov_revenue, sum(case when month = 'Dec' then revenue else 0 end) as dec_revenue
from department
group by id
order by id;`,
      verdict: 'differs',
      differsOn: ['sample', 'zero-revenue'],
      explanation: 'Months with no row show 0 instead of NULL, so “no data” and “zero revenue” look the same.',
      readability: 'Same shape.',
      performance: 'Same.',
      prefer: 'The reference, because the question asks for NULL where a month is missing.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting GROUP BY',
      sql: `select id,
       sum(case when month = 'Jan' then revenue end) as jan_revenue
from department;`,
      errorPattern: 'column "department.id" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`id` next to an aggregate, with no GROUP BY.',
      why: 'Without GROUP BY the whole table is one group, which has many ids.',
      diagnose: 'The error names the column that is not grouped.',
      fix: 'Add `group by id`.',
      prevent: 'Every non-aggregated column in a pivot is a GROUP BY column.',
    },
    {
      name: 'No aggregate around the CASE',
      sql: `select id,
       case when month = 'Jan' then revenue end as jan_revenue,
       case when month = 'Feb' then revenue end as feb_revenue
from department
order by id;`,
      errorPattern: null,
      differsOn: ['sample', 'zero-revenue', 'empty'],
      what: 'No error; each department appears once per month row, with one filled column per row.',
      where: 'The CASE expressions are not inside SUM, and there is no GROUP BY.',
      why: 'Without grouping, each input row stays a row; the pivot never collapses.',
      diagnose: 'More rows than departments, mostly NULL — and only the columns you wrote, even on an empty table.',
      fix: 'Wrap each CASE in SUM (or MAX) and GROUP BY id.',
      prevent: 'A pivot is always CASE inside an aggregate, grouped by the row label.',
    },
  ],
  experiments: [
    {
      name: 'Department 2 reports April',
      hypothesis: 'A new April row fills one more cell of department 2 and changes nothing else.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into department (id, revenue, month) values (2, 390, 'Apr')"],
      why: 'Only the April sum of department 2’s group changes, from NULL to 390.',
      conclusion: 'Each cell of a pivot is its own conditional aggregate.',
      changesResult: true,
    },
    {
      name: 'Unpivot it back',
      hypothesis: 'Counting the non-NULL month cells per department gives the original row count.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select id, count(*) as months_with_revenue
from department
group by id
order by id;`,
      why: 'Department 1 has 3 months, departments 2 and 3 have 1 each — the same as the filled cells per row of the pivot.',
      conclusion: 'A pivot rearranges data without adding or losing values.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A co-operative store keeps monthly revenue as one row per department per month. Its board wants a wide table: one row per department, one column per month.',
    statement: 'Return id and twelve columns jan_revenue … dec_revenue with each department’s revenue for that month, or NULL where the department has no row for the month. Any order is accepted.',
    objective: 'Pivot a long table into a wide one with CASE inside SUM, keeping missing months NULL.',
    assumptions: ['At most one row per department per month.', 'Month names are the three-letter English abbreviations.'],
    intuition: 'Group each department’s rows together; for each month column, pick out the revenue from that month’s row, if there is one.',
    construction: ['Group by id.', 'For each month write sum(case when month = … then revenue end).', 'Name each column.', 'Leave out ELSE so missing months stay NULL.'],
    processing: 'FROM department → GROUP BY id → SELECT evaluates twelve conditional sums per group → ORDER BY id.',
    complexity: 'One grouping pass; each row is tested against twelve conditions: O(12 · n).',
    mistakes: ['ELSE 0, which turns missing months into 0.', 'No aggregate around the CASE.', 'Forgetting GROUP BY.'],
    hints: ['How many rows should the answer have?', 'What does CASE return when no WHEN matches and there is no ELSE?', 'What does SUM return when all its inputs are NULL?'],
    edgeCases: ['A month with zero revenue shows 0.', 'A month with no row shows NULL.', 'No rows: empty answer.'],
    postgresNotes: [
      'The source names its columns Jan_Revenue … Dec_Revenue. In PostgreSQL those capitals would need double quotes; Odyssey uses jan_revenue … dec_revenue.',
      'PostgreSQL offers aggregate FILTER (WHERE …), which MySQL does not have.',
    ],
    practice: 'Add a total_revenue column with the department’s revenue across all months.',
  },
};
