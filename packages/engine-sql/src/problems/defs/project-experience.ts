import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.project_id, round(avg(e.experience_years), 2) as average_years
from project p
join employee e on e.employee_id = p.employee_id
group by p.project_id
order by p.project_id;`;

export const projectExperience: SqlProblemDef = {
  id: 'project-experience',
  title: 'Average experience by project',
  catalogueIds: ['tuf23', 'lc1075'],
  interpreted: true,
  area: 9,
  concepts: ['AVG', 'ROUND to two places', 'join before aggregating', 'integer versus exact average'],
  tables: [
    {
      name: 'employee',
      meaning: 'One row per employee of a consultancy.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'The employee.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
        { name: 'experience_years', type: 'integer', meaning: 'Whole years of experience.' },
      ],
    },
    {
      name: 'project',
      meaning: 'One row per employee assigned to a project. A project has one row per member.',
      columns: [
        { name: 'project_id', type: 'integer', meaning: 'The project.' },
        { name: 'employee_id', type: 'integer', references: 'employee.employee_id', meaning: 'A member of the project.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Project 1 averages 2.00 years; project 2 averages 2.50, a fraction integer arithmetic would lose.',
      rows: {
        employee: [
          [1, 'Khaled', 3],
          [2, 'Ali', 2],
          [3, 'John', 1],
          [4, 'Doe', 2],
        ],
        project: [
          [1, 1],
          [1, 2],
          [1, 3],
          [2, 1],
          [2, 4],
        ],
      },
    },
    {
      id: 'repeating',
      name: 'A third that repeats',
      why: 'Project 5’s average is 10/3 = 3.333…, which ROUND must cut to 3.33.',
      rows: {
        employee: [
          [1, 'Mira', 5],
          [2, 'Theo', 3],
          [3, 'Ines', 2],
        ],
        project: [
          [5, 1],
          [5, 2],
          [5, 3],
        ],
      },
    },
    {
      id: 'no-projects',
      name: 'Nobody assigned',
      why: 'Employees exist but no project has members, so there is no project to report: an empty result.',
      rows: { employee: [[1, 'Mira', 5]], project: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['project_id', 'average_years'],
      rows: [[1, '2.00'], [2, '2.50']],
    },
    repeating: {
      columns: ['project_id', 'average_years'],
      rows: [[5, '3.33']],
    },
    'no-projects': {
      columns: ['project_id', 'average_years'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each project and its members’ average experience, rounded to two decimal places.',
      why: 'The question asks for the average years per project, to two places.',
      how: 'AVG of an integer column returns an exact numeric in PostgreSQL, so 5/2 is 2.5, not 2. ROUND(…, 2) then fixes two decimal places: 2.50.',
      alternatives: '`sum(e.experience_years) / count(*)` divides two integers and truncates 2.5 to 2.',
      tradeoff: 'AVG says what is meant and keeps the fraction; a hand-made division is only right if one side is cast to numeric.',
      when: 'Any average that a person will read, with a fixed number of decimals.',
    },
    {
      line: 2,
      what: 'Starts from the project membership rows.',
      why: 'The answer is per project, and each membership row is one member to average over.',
      how: 'Each row pairs a project with one of its employees; project 1 has three such rows in the sample.',
      alternatives: 'Starting from employee and joining project gives the same rows with an inner join.',
      tradeoff: 'Starting from the table the answer is “about” reads more naturally.',
      when: 'Summaries over a link table.',
    },
    {
      line: 3,
      what: 'Attaches each member’s experience to their membership row.',
      why: 'Experience lives in employee, not in project.',
      how: 'For each project row, the employee row with the same id is joined on; every project row finds exactly one employee because employee_id is a key.',
      alternatives: 'A LEFT JOIN would keep a membership whose employee row is missing, with NULL experience that AVG would skip.',
      tradeoff: 'The foreign key makes a missing employee impossible here, so the inner join is exact.',
      when: 'Fetching an attribute from the table that owns it before aggregating.',
    },
    {
      line: 4,
      what: 'Makes one group per project.',
      why: 'The average is taken over each project’s members.',
      how: 'The sample’s five joined rows become two groups: project 1 with experiences 3, 2, 1 and project 2 with 3, 2.',
      alternatives: 'No grouping gives one average over every membership row.',
      tradeoff: 'Group by exactly the level the question reports at.',
      when: 'Averages computed separately for each group.',
    },
    {
      line: 5,
      what: 'Sorts by project id and ends the statement.',
      why: 'Gives a predictable order.',
      how: 'Applied after grouping to the per-project rows.',
      alternatives: '`order by average_years desc` ranks the most experienced projects first.',
      tradeoff: 'By id is easy to look up; by average is a ranking.',
      when: 'Every result a person reads.',
    },
  ],
  alternatives: [
    {
      name: 'Integer division by hand',
      sql: `select p.project_id, round(sum(e.experience_years) / count(*), 2) as average_years
from project p
join employee e on e.employee_id = p.employee_id
group by p.project_id
order by p.project_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'repeating'],
      explanation: 'SUM and COUNT are both integers, so `/` truncates: 5/2 becomes 2 and 10/3 becomes 3 before ROUND ever sees them.',
      readability: 'Looks like the definition of an average; hides an integer division.',
      performance: 'Same.',
      prefer: 'AVG, or cast one side: `sum(…)::numeric / count(*)`.',
    },
    {
      name: 'Exact division with a cast',
      sql: `select p.project_id, round(sum(e.experience_years)::numeric / count(*), 2) as average_years
from project p
join employee e on e.employee_id = p.employee_id
group by p.project_id
order by p.project_id;`,
      verdict: 'equivalent',
      explanation: 'Casting the sum to numeric makes the division exact, so it agrees with AVG on every dataset.',
      readability: 'Correct but longer than AVG.',
      performance: 'Same.',
      prefer: 'AVG; the cast is worth knowing for ratios that are not plain averages.',
    },
  ],
  debugging: [
    {
      name: 'Ambiguous column',
      sql: `select project_id, round(avg(experience_years), 2) as average_years
from project p
join employee e on e.employee_id = p.employee_id
group by employee_id;`,
      errorPattern: 'column reference "employee_id" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: 'GROUP BY `employee_id`.',
      why: 'Both tables have an employee_id column; PostgreSQL will not guess which is meant.',
      diagnose: 'The message names the column; qualify it with an alias.',
      fix: 'Group by p.project_id — which is also what the question asks for.',
      prevent: 'Qualify every column once a query reads two tables.',
    },
    {
      name: 'Grouped by employee instead of project',
      sql: `select p.project_id, round(avg(e.experience_years), 2) as average_years
from project p
join employee e on e.employee_id = p.employee_id
group by p.project_id, e.employee_id
order by p.project_id;`,
      errorPattern: null,
      differsOn: ['sample', 'repeating'],
      what: 'No error; one row per member instead of per project, each “average” being a single person’s experience.',
      where: 'GROUP BY — the extra `e.employee_id`.',
      why: 'Every grouping column splits the groups further; with the employee in the key each group has one row.',
      diagnose: 'A project id repeated in the result means the groups are finer than projects.',
      fix: 'Group by p.project_id only.',
      prevent: 'Group by exactly the level the answer reports at.',
    },
  ],
  experiments: [
    {
      name: 'Without ROUND',
      hypothesis: 'AVG alone returns many decimal places; ROUND only changes how many are shown.',
      caseId: 'repeating',
      before: REFERENCE,
      after: `select p.project_id, avg(e.experience_years) as average_years
from project p
join employee e on e.employee_id = p.employee_id
group by p.project_id
order by p.project_id;`,
      why: 'AVG returns 3.3333333333333333; ROUND(…, 2) shows 3.33.',
      conclusion: 'Round at the end, in SELECT, never before averaging.',
      changesResult: true,
    },
    {
      name: 'A new senior member',
      hypothesis: 'Adding Khaled’s colleague with 9 years to project 2 raises its average and leaves project 1 alone.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employee (employee_id, name, experience_years) values (5, 'Sana', 9)", 'insert into project (project_id, employee_id) values (2, 5)'],
      why: 'Project 2 now averages (3 + 2 + 9) / 3 = 4.67.',
      conclusion: 'A group’s average moves only when its own members change.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A consultancy wants to know how experienced each project team is, as an average in years.',
    statement: 'For every project with at least one member, return the project id and the average experience of its members, rounded to two decimal places, sorted by project id.',
    objective: 'Join to fetch an attribute, then average it per group and round the result for display.',
    assumptions: ['Every project row refers to an existing employee.', 'experience_years is never NULL.'],
    intuition: 'Look up each member’s experience, put members together by project, and average.',
    construction: ['Join project to employee on employee_id.', 'Group by project_id.', 'Average experience_years.', 'Round to two places and sort.'],
    processing: 'Logically: FROM project → JOIN employee (one partner per row) → GROUP BY project_id → SELECT project_id, ROUND(AVG(…), 2) → ORDER BY project_id.',
    complexity: 'A key lookup per membership row, then one grouping pass: about O(n log n).',
    mistakes: ['Dividing an integer sum by an integer count.', 'Grouping by the employee too.', 'Rounding before averaging.'],
    hints: ['Where does experience live?', 'What does 5 / 2 return in PostgreSQL?', 'At which level is the answer reported?'],
    edgeCases: ['Averages with a fraction (2.50).', 'Repeating decimals (3.33).', 'No memberships: empty result.'],
    practice: 'Also return how many members each project has, and list only projects with at least three.',
  },
};
