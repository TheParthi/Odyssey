import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.project_id, p.employee_id
from project p
join employee e on e.employee_id = p.employee_id
where e.experience_years = (select max(e2.experience_years)
                            from project p2
                            join employee e2 on e2.employee_id = p2.employee_id
                            where p2.project_id = p.project_id)
order by p.project_id, p.employee_id;`;

export const mostExperiencedOnProject: SqlProblemDef = {
  id: 'most-experienced-on-project',
  title: 'Most experienced person on each project',
  catalogueIds: ['lc1077', 'tuf41'],
  interpreted: false,
  area: 14,
  concepts: ['inner join', 'correlated subquery for a per-group maximum', 'keeping ties', 'RANK as the window alternative'],
  tables: [
    {
      name: 'employee',
      meaning: 'Engineers at a software consultancy, one row per person.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'The engineer’s staff number.' },
        { name: 'name', type: 'text', meaning: 'The engineer’s name.' },
        { name: 'experience_years', type: 'integer', meaning: 'Whole years of professional experience.' },
      ],
    },
    {
      name: 'project',
      meaning: 'Client projects and the engineers on them: one row per engineer per project.',
      columns: [
        { name: 'project_id', type: 'integer', primaryKey: true, meaning: 'The client project.' },
        { name: 'employee_id', type: 'integer', primaryKey: true, references: 'employee.employee_id', meaning: 'An engineer assigned to the project.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Each project has a single most-experienced engineer: Lena (11 years) on 10, Rahul (9) on 20, and Oskar alone on 30 with just 1 year, who still leads his project.',
      rows: {
        employee: [
          [1, 'Lena', 11],
          [2, 'Marco', 5],
          [3, 'Yuki', 3],
          [4, 'Rahul', 9],
          [5, 'Oskar', 1],
        ],
        project: [
          [10, 1],
          [10, 2],
          [10, 3],
          [20, 2],
          [20, 4],
          [30, 5],
        ],
      },
    },
    {
      id: 'tied-seniors',
      name: 'Tied for most experience',
      why: 'On project 41, Dara and Femke both have 8 years and both must be listed; Marco also has 8 years but works only on project 42, where he leads alone.',
      rows: {
        employee: [
          [1, 'Dara', 8],
          [2, 'Femke', 8],
          [3, 'Marco', 8],
          [4, 'Quinn', 6],
          [5, 'Sanjay', 2],
        ],
        project: [
          [41, 1],
          [41, 2],
          [41, 4],
          [42, 3],
          [42, 5],
        ],
      },
    },
    {
      id: 'no-assignments',
      name: 'No assignments',
      why: 'Engineers exist but no project has anyone assigned, so there is no project to report on and the answer is empty.',
      rows: {
        employee: [[1, 'Dara', 8]],
        project: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['project_id', 'employee_id'],
      rows: [[10, 1], [20, 4], [30, 5]],
    },
    'tied-seniors': {
      columns: ['project_id', 'employee_id'],
      rows: [[41, 1], [41, 2], [42, 3]],
    },
    'no-assignments': {
      columns: ['project_id', 'employee_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each project with the staff number of its most experienced engineer.',
      why: 'The answer is one row per (project, top engineer) pair, so ties produce more than one row per project.',
      how: 'Sample rows: (10, 1) for Lena, (20, 4) for Rahul and (30, 5) for Oskar.',
      alternatives: 'Adding e.name and e.experience_years would make the result easier to check by eye.',
      tradeoff: 'Only the two requested columns are returned, matching the required shape.',
      when: 'Reporting the top member of each group.',
    },
    {
      line: 2,
      what: 'Reads every project assignment, calling the table p.',
      why: 'Each candidate answer is one assignment: an engineer on a project.',
      how: 'Six assignments in the sample; Marco appears on both project 10 and project 20.',
      alternatives: 'Starting from employee and joining project gives the same pairs.',
      tradeoff: 'Starting from the assignment table matches how the answer is shaped.',
      when: 'When each output row corresponds to a membership row.',
    },
    {
      line: 3,
      what: 'Attaches each assigned engineer’s details, including experience.',
      why: 'Experience lives in employee, and it is what decides who leads each project.',
      how: 'Assignment (10, 1) gains Lena’s 11 years; (20, 2) gains Marco’s 5.',
      alternatives: 'A LEFT JOIN is pointless here because every assignment has an employee.',
      tradeoff: 'An inner join is the simplest and drops nothing given the foreign key.',
      when: 'Fetching an attribute that lives in a lookup table.',
    },
    {
      line: 4,
      what: 'Keeps an assignment only when the engineer’s experience equals the top experience on that project.',
      why: 'Comparing with the maximum keeps every engineer who ties for the top.',
      how: 'For project 10 the subquery returns 11, so only Lena passes; Marco’s 5 and Yuki’s 3 fail.',
      alternatives: 'rank() over (partition by project_id order by experience_years desc) = 1 is the window form.',
      tradeoff: 'The correlated subquery runs per row but is easy to trace; the window does one sort.',
      when: 'Per-group maximum rows when windows are not available or not wanted.',
    },
    {
      line: 5,
      what: 'Inside the subquery, reads the assignments again under the name p2.',
      why: 'The maximum must be computed over the members of one project at a time.',
      how: 'For outer row (20, 4) the subquery looks at the assignments of project 20: Marco and Rahul.',
      alternatives: 'A derived table of per-project maxima joined back would compute each maximum once.',
      tradeoff: 'Recomputing per row is fine for small teams and keeps the query in one SELECT.',
      when: 'Correlated per-group lookups.',
    },
    {
      line: 6,
      what: 'Attaches experience to the subquery’s assignments too.',
      why: 'The maximum is taken over experience, which is only in employee.',
      how: 'Project 20’s members become Marco 5 and Rahul 9.',
      alternatives: 'Without this join, the subquery could not see any experience values.',
      tradeoff: 'A second join is the price of keeping the subquery independent.',
      when: 'When the measure being maximised lives in another table.',
    },
    {
      line: 7,
      what: 'Ties the subquery to the outer row’s project, making it correlated.',
      why: 'Without it, the maximum would be taken over the whole company, not over one project.',
      how: 'For project 30 only Oskar is in scope, so the maximum is his 1 year and he is kept.',
      alternatives: 'Removing this line gives the company-wide maximum and drops every project but Lena’s.',
      tradeoff: 'This single condition is what makes the answer per project.',
      when: 'Any comparison with a statistic of the current row’s own group.',
    },
    {
      line: 8,
      what: 'Sorts by project and then engineer, and ends the statement.',
      why: 'Any order is accepted; this order lists tied engineers together under their project.',
      how: 'The tied case shows (41, 1), (41, 2), (42, 3).',
      alternatives: 'Ordering by experience desc first would highlight the most senior people.',
      tradeoff: 'A small sort that makes the output deterministic and readable.',
      when: 'Listing per-group winners.',
    },
  ],
  alternatives: [
    {
      name: 'RANK per project',
      sql: `select project_id, employee_id
from (select p.project_id, p.employee_id,
             rank() over (partition by p.project_id order by e.experience_years desc) as rk
      from project p
      join employee e on e.employee_id = p.employee_id) ranked
where rk = 1
order by project_id, employee_id;`,
      verdict: 'equivalent',
      explanation: 'RANK gives every engineer who ties for the most experience on a project rank 1.',
      readability: 'Reads well to anyone who knows window functions.',
      performance: 'One join and one sort per project instead of a subquery per row.',
      prefer: 'This on large data; the reference when the logical trace should draw it.',
    },
    {
      name: 'ROW_NUMBER per project',
      sql: `select project_id, employee_id
from (select p.project_id, p.employee_id,
             row_number() over (partition by p.project_id order by e.experience_years desc, p.employee_id) as rn
      from project p
      join employee e on e.employee_id = p.employee_id) ranked
where rn = 1
order by project_id, employee_id;`,
      verdict: 'differs',
      differsOn: ['tied-seniors'],
      explanation: 'ROW_NUMBER gives only one engineer number 1 per project, so Femke is dropped from project 41.',
      readability: 'Looks almost identical to the RANK version.',
      performance: 'The same.',
      prefer: 'The reference or RANK: the question keeps all ties.',
    },
  ],
  debugging: [
    {
      name: 'Company-wide maximum',
      sql: `select p.project_id, p.employee_id
from project p
join employee e on e.employee_id = p.employee_id
where e.experience_years = (select max(experience_years) from employee)
order by p.project_id, p.employee_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but only projects that include the most senior person in the company are listed.',
      where: 'The subquery has no link to the outer project.',
      why: 'An uncorrelated subquery returns one value for the whole table, 11 in the sample.',
      diagnose: 'Projects 20 and 30 are missing even though each has a most experienced member.',
      fix: 'Restrict the subquery to the outer row’s project with where p2.project_id = p.project_id.',
      prevent: 'For per-group maxima, ask: maximum over what? and make the subquery say so.',
    },
    {
      name: 'Grouping and selecting the employee',
      sql: `select p.project_id, p.employee_id, max(e.experience_years)
from project p
join employee e on e.employee_id = p.employee_id
group by p.project_id;`,
      errorPattern: 'must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`p.employee_id` in the SELECT list.',
      why: 'A project group has several employees; PostgreSQL will not pick one of them, and MAX does not say whose value it found.',
      diagnose: 'An error saying p.employee_id must appear in the GROUP BY clause or be used in an aggregate function.',
      fix: 'Find the maximum per project, then compare each row with it.',
      prevent: 'An aggregate gives a value, not the row that holds it.',
    },
  ],
  experiments: [
    {
      name: 'Marco catches up with Lena',
      hypothesis: 'Raising Marco to 11 years ties him with Lena on project 10, and also makes him top of project 20.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update employee set experience_years = 11 where employee_id = 2'],
      changesResult: true,
      why: 'Project 10 now has two engineers with 11 years, and on project 20 Marco’s 11 beats Rahul’s 9.',
      conclusion: 'One person’s data can change the answer on every project they belong to.',
    },
    {
      name: 'A junior joins project 20',
      hypothesis: 'Adding Yuki (3 years) to project 20 does not change who leads it.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into project (project_id, employee_id) values (20, 3)'],
      changesResult: false,
      why: 'Project 20’s maximum stays 9, so Rahul is still its only most experienced member.',
      conclusion: 'Only a member who reaches the maximum can change the answer.',
    },
  ],
  teaching: {
    scenario: 'A software consultancy wants to name the most experienced engineer on each client project, so the client knows who their technical lead is.',
    statement: 'Return project_id and employee_id for every engineer whose years of experience equal the most on that project. If several engineers tie, return all of them. Any order is accepted.',
    objective: 'Select the rows that hold each group’s maximum, keeping ties, using a correlated subquery (or RANK).',
    assumptions: ['experience_years is never NULL.', 'Each (project_id, employee_id) pair appears once.'],
    intuition: 'For each engineer on a project, ask: is anyone on this same project more experienced? If not, they lead it.',
    construction: ['Join project to employee to see experience.', 'For each row, compute the project’s maximum experience in a subquery.', 'Keep rows whose experience equals it.'],
    processing: 'FROM project JOIN employee → WHERE experience = (correlated MAX over the same project) → SELECT → ORDER BY.',
    complexity: 'The correlated subquery runs once per assignment: about O(n × team size); the RANK form is one sort, O(n log n).',
    mistakes: ['An uncorrelated subquery giving the company-wide maximum.', 'ROW_NUMBER, which drops tied engineers.', 'Selecting employee_id next to MAX in a GROUP BY.'],
    hints: ['Maximum experience over which engineers?', 'How do you make a subquery look at the outer row’s project only?'],
    edgeCases: ['Two engineers tied for most experience.', 'A project with one engineer.', 'An engineer on several projects.', 'No assignments: empty.'],
    postgresNotes: ['Both MySQL 8 and PostgreSQL support RANK; older MySQL needed the correlated subquery.', 'PostgreSQL rejects selecting a non-grouped column; old MySQL modes silently picked an arbitrary one.'],
    practice: 'Return the least experienced engineer on each project instead, together with their name and years.',
  },
};
