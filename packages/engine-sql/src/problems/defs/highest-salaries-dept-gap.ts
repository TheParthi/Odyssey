import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select abs(max(case when department = 'Marketing' then salary end)
         - max(case when department = 'Engineering' then salary end)) as salary_difference
from salaries;`;

export const highestSalariesDeptGap: SqlProblemDef = {
  id: 'highest-salaries-dept-gap',
  title: 'Gap between the two departments’ top salaries',
  catalogueIds: ['lc2853'],
  interpreted: false,
  area: 9,
  concepts: ['conditional aggregation with CASE inside MAX', 'aggregate with no GROUP BY returns one row', 'ABS for a difference with no direction', 'ignoring rows of other departments'],
  tables: [
    {
      name: 'salaries',
      meaning: 'Payroll lines of a mid-sized software agency: one line per person per department they are paid by.',
      columns: [
        { name: 'emp_name', type: 'text', primaryKey: true, meaning: 'The employee’s name; together with the department it identifies the line.' },
        { name: 'department', type: 'text', primaryKey: true, meaning: "The department paying this line, spelled with a capital letter, such as 'Marketing' or 'Engineering'." },
        { name: 'salary', type: 'integer', meaning: 'Yearly salary paid by that department, in whole currency units.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Marketing’s top salary is 74 500 and Engineering’s is 91 750, so the gap is 17 250 even though Engineering is higher.',
      rows: {
        salaries: [
          ['Priya Raman', 'Marketing', 61000],
          ['Tomas Lindqvist', 'Marketing', 74500],
          ['Wen Zhao', 'Engineering', 88200],
          ['Ada Mensah', 'Engineering', 79000],
          ['Kofi Boateng', 'Engineering', 91750],
        ],
      },
    },
    {
      id: 'other-department-and-shared-person',
      name: 'Another department and a person on two payrolls',
      why: 'A Sales line of 120 000 must be ignored, and Lena is paid by both departments; Marketing’s top (98 000) minus Engineering’s top (85 000) is 13 000.',
      rows: {
        salaries: [
          ['Lena Ortiz', 'Marketing', 98000],
          ['Lena Ortiz', 'Engineering', 64000],
          ['Ravi Iyer', 'Engineering', 85000],
          ['Mona Haddad', 'Marketing', 52000],
          ['Jonas Weber', 'Sales', 120000],
        ],
      },
    },
    {
      id: 'equal-tops',
      name: 'Both tops equal, one person each',
      why: 'Each department has a single line of 70 000, so the gap is 0 and not NULL; a department with one row is its own maximum.',
      rows: {
        salaries: [
          ['Sara Novak', 'Marketing', 70000],
          ['Omar Farouk', 'Engineering', 70000],
        ],
      },
    },
    {
      id: 'empty-table',
      name: 'Empty payroll',
      why: 'With no lines at all both maxima are NULL, so the single answer row holds NULL rather than disappearing.',
      rows: { salaries: [] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['salary_difference'],
      rows: [[17250]],
    },
    'other-department-and-shared-person': {
      columns: ['salary_difference'],
      rows: [[13000]],
    },
    'equal-tops': {
      columns: ['salary_difference'],
      rows: [[0]],
    },
    'empty-table': {
      columns: ['salary_difference'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Takes the highest Marketing salary, starting the absolute difference.',
      why: 'The CASE hands MAX only Marketing salaries; every other row becomes NULL, which MAX skips.',
      how: 'In the sample the CASE yields 61 000 and 74 500 for the two Marketing lines and NULL for the three Engineering lines, so MAX gives 74 500.',
      alternatives: "A scalar subquery (select max(salary) from salaries where department = 'Marketing') reads the same value separately.",
      tradeoff: 'Conditional aggregation reads the table once; two subqueries read it twice but each is simpler to read alone.',
      when: 'Whenever several per-category figures must sit side by side in one row.',
    },
    {
      line: 2,
      what: 'Subtracts the highest Engineering salary and names the result salary_difference.',
      why: 'The question wants the size of the gap, not which side is bigger, so ABS removes the sign.',
      how: 'Engineering’s maximum in the sample is 91 750; 74 500 − 91 750 is −17 250, and ABS turns it into 17 250.',
      alternatives: 'greatest(a, b) − least(a, b) gives the same unsigned gap without ABS, at the cost of writing each MAX twice.',
      tradeoff: 'ABS is the shortest honest form; leaving it out silently returns negative gaps.',
      when: 'Any comparison where only the distance between two figures matters.',
    },
    {
      line: 3,
      what: 'Reads every payroll line from the salaries table and ends the statement.',
      why: 'There is no GROUP BY, so the whole table is one group and the answer is exactly one row.',
      how: 'All five sample lines feed both MAX calls; on an empty table the single row holds NULL.',
      alternatives: "Adding where department in ('Marketing', 'Engineering') would skip Sales rows early without changing the answer.",
      tradeoff: 'The filter saves work on big tables but the CASE already ignores other departments correctly.',
      when: 'Single-value summaries over a whole table, which always return one row.',
    },
  ],
  alternatives: [
    {
      name: 'Two scalar subqueries',
      sql: `select abs((select max(salary) from salaries where department = 'Marketing')
         - (select max(salary) from salaries where department = 'Engineering')) as salary_difference;`,
      verdict: 'equivalent',
      explanation: 'Each subquery finds one department’s top salary on its own, and ABS of their difference is the gap; an empty table gives NULL too.',
      readability: 'Very direct: each department’s figure is a sentence of its own.',
      performance: 'Two reads of the table instead of one, which only matters on large payrolls.',
      prefer: 'When the reader is new to CASE inside aggregates; otherwise the single pass.',
    },
    {
      name: 'Signed difference without ABS',
      sql: `select max(case when department = 'Marketing' then salary end)
       - max(case when department = 'Engineering' then salary end) as salary_difference
from salaries;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Where Engineering pays more, the result is negative (−17 250) instead of the absolute gap.',
      readability: 'Looks the same but answers a different question: how much more Marketing pays.',
      performance: 'Identical.',
      prefer: 'The reference: the question asks for the absolute difference.',
    },
  ],
  debugging: [
    {
      name: 'Highest minus lowest overall',
      sql: `select max(salary) - min(salary) as salary_difference
from salaries;`,
      errorPattern: null,
      differsOn: ['sample', 'other-department-and-shared-person'],
      what: 'No error; it returns the spread of all salaries instead of the gap between two department tops.',
      where: 'max(salary) - min(salary) never looks at the department column.',
      why: 'Without a CASE each aggregate sees every row, so the Sales line and the lowest salaries leak in.',
      diagnose: 'The result changes when you add a row for a third department or a low-paid person.',
      fix: 'Restrict each MAX to its department with CASE WHEN department = … THEN salary END.',
      prevent: 'Ask, for each aggregate, which rows it should see.',
    },
    {
      name: 'MySQL IF() inside MAX',
      sql: `select abs(max(if(department = 'Marketing', salary, null))
         - max(if(department = 'Engineering', salary, null))) as salary_difference
from salaries;`,
      errorPattern: 'function if\\(',
      what: 'PostgreSQL refuses the statement.',
      where: "`if(department = 'Marketing', salary, null)`.",
      why: 'IF() is a MySQL function; PostgreSQL has no function of that name and uses CASE instead.',
      diagnose: 'An error saying that function if(boolean, integer, unknown) does not exist.',
      fix: "Write `case when department = 'Marketing' then salary end`.",
      prevent: 'Use CASE, which every SQL database understands.',
    },
    {
      name: 'Department name in double quotes',
      sql: `select abs(max(case when department = "Marketing" then salary end)
         - max(case when department = "Engineering" then salary end)) as salary_difference
from salaries;`,
      errorPattern: 'column "Marketing" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`"Marketing"` in double quotes.',
      why: 'In PostgreSQL double quotes name a column; text values need single quotes.',
      diagnose: 'An error that a column called Marketing does not exist.',
      fix: "Write 'Marketing' in single quotes.",
      prevent: 'Single quotes for values, double quotes only for names.',
    },
  ],
  experiments: [
    {
      name: 'A new Engineering hire at 95 000',
      hypothesis: 'A higher Engineering salary moves Engineering’s top, so the gap grows from 17 250 to 20 500.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into salaries (emp_name, department, salary) values ('Yuki Sato', 'Engineering', 95000)"],
      why: 'MAX now picks 95 000 for Engineering; |74 500 − 95 000| is 20 500.',
      conclusion: 'Only a new maximum changes the answer; salaries below the top never matter.',
      changesResult: true,
    },
    {
      name: 'A very high salary in another department',
      hypothesis: 'A 200 000 Sales salary does not change the gap, because neither CASE passes it to MAX.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into salaries (emp_name, department, salary) values ('Ines Duarte', 'Sales', 200000)"],
      why: 'The Sales row becomes NULL in both CASE expressions and MAX ignores NULLs.',
      conclusion: 'Conditional aggregation filters rows per aggregate, so other departments are harmless.',
      changesResult: false,
    },
    {
      name: 'Lower-case department name',
      hypothesis: "Matching 'marketing' instead of 'Marketing' finds no rows, so the whole answer becomes NULL.",
      caseId: 'sample',
      before: REFERENCE,
      after: `select abs(max(case when department = 'marketing' then salary end)
         - max(case when department = 'Engineering' then salary end)) as salary_difference
from salaries;`,
      why: 'Text comparison in PostgreSQL is case-sensitive, so the Marketing MAX is NULL and NULL minus anything is NULL.',
      conclusion: 'Spell category values exactly as stored; a typo gives NULL, not an error.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A software agency’s finance lead wants to know how far apart the best-paid person in Marketing and the best-paid person in Engineering are, to plan next year’s pay bands.',
    statement: 'Return one row with one column, salary_difference: the absolute difference between the highest Marketing salary and the highest Engineering salary in salaries.',
    objective: 'Compute two per-category maxima in one pass with CASE inside MAX, then subtract and take the absolute value.',
    assumptions: ["Departments are stored as 'Marketing' and 'Engineering' with a capital letter.", 'The task promises at least one row for each of the two departments; on an empty table the answer is a single NULL.', 'Rows for any other department are ignored.'],
    intuition: 'Hide every row that is not Marketing from the first MAX and every row that is not Engineering from the second; then the two tops are just numbers to subtract.',
    construction: ['Write MAX(CASE WHEN department = \'Marketing\' THEN salary END).', 'Write the same for Engineering.', 'Subtract them and wrap the result in ABS.', 'Name the column salary_difference and read FROM salaries with no GROUP BY.'],
    processing: 'FROM salaries → (one implicit group) → the two conditional MAX values → subtraction → ABS → SELECT, giving exactly one row.',
    complexity: 'One scan of the table: O(n) time and constant extra memory for the two running maxima.',
    mistakes: ['Forgetting ABS, so a bigger Engineering top gives a negative number.', 'Using MAX minus MIN over the whole table.', 'Spelling the department in a different case or in double quotes.'],
    hints: ['How can one MAX see only Marketing rows?', 'What does MAX do with NULL values?', 'Does the question care which department is higher?'],
    edgeCases: ['Engineering pays more: the gap is still positive.', 'Equal tops: 0.', 'A person paid by both departments counts in each.', 'Other departments: ignored.', 'Empty table: one NULL row.'],
    postgresNotes: ['MySQL’s IF(cond, a, b) does not exist in PostgreSQL; use CASE WHEN cond THEN a ELSE b END.', 'Double quotes in PostgreSQL name columns, so "Marketing" is not a string; use single quotes.', 'Text comparison is case-sensitive in PostgreSQL by default, while MySQL’s default collations often ignore case.'],
    practice: 'Also return the two maxima themselves as marketing_top and engineering_top beside the difference.',
  },
};
