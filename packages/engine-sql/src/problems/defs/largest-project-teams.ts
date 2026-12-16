import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.project_id
from project p
group by p.project_id
having count(*) = (select count(*) from project p2
                   group by p2.project_id
                   order by count(*) desc
                   limit 1)
order by p.project_id;`;

export const largestProjectTeams: SqlProblemDef = {
  id: 'largest-project-teams',
  title: 'Projects with the biggest team',
  catalogueIds: ['lc1076'],
  interpreted: false,
  area: 10,
  concepts: ['COUNT per group', 'HAVING compared with a subquery', 'keeping every tied group', 'nested aggregates are not allowed'],
  tables: [
    {
      name: 'employee',
      meaning: 'Staff of an architecture studio, one row per person.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'The staff number.' },
        { name: 'name', type: 'text', meaning: 'The person’s name.' },
        { name: 'experience_years', type: 'integer', meaning: 'Whole years of professional experience.' },
      ],
    },
    {
      name: 'project',
      meaning: 'Who works on which project: one row per person assigned to a project.',
      columns: [
        { name: 'project_id', type: 'integer', primaryKey: true, meaning: 'The project number.' },
        { name: 'employee_id', type: 'integer', primaryKey: true, references: 'employee.employee_id', meaning: 'A person assigned to that project.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'The library project 10 has three people, the bridge project 20 has two and the kiosk project 30 has one, so only project 10 is reported.',
      rows: {
        employee: [
          [1, 'Ingrid', 12],
          [2, 'Tomás', 4],
          [3, 'Aiko', 7],
          [4, 'Femi', 2],
          [5, 'Noor', 9],
        ],
        project: [
          [10, 1],
          [10, 2],
          [10, 4],
          [20, 3],
          [20, 5],
          [30, 1],
        ],
      },
    },
    {
      id: 'tied-teams',
      name: 'Two projects tied for largest',
      why: 'Projects 41 and 42 both have two people and project 43 has one; both tied projects must be returned, not just the first one found.',
      rows: {
        employee: [
          [1, 'Ingrid', 12],
          [2, 'Tomás', 4],
          [3, 'Aiko', 7],
        ],
        project: [
          [41, 1],
          [41, 2],
          [42, 2],
          [42, 3],
          [43, 3],
        ],
      },
    },
    {
      id: 'no-assignments',
      name: 'Nobody assigned yet',
      why: 'Staff exist but no project has anyone on it, so there are no projects to compare and the answer is empty.',
      rows: {
        employee: [[1, 'Ingrid', 12]],
        project: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['project_id'],
      rows: [[10]],
    },
    'tied-teams': {
      columns: ['project_id'],
      rows: [[41], [42]],
    },
    'no-assignments': {
      columns: ['project_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number of each project that has the biggest team.',
      why: 'The question only asks which projects they are, not how big their teams are.',
      how: 'In the sample only project 10 survives the HAVING test, so it is the single value returned.',
      alternatives: 'Adding count(*) as team_size would show the size too, useful when checking the answer by eye.',
      tradeoff: 'Returning just the id matches the requested shape exactly.',
      when: 'Reporting the winners of a per-group comparison.',
    },
    {
      line: 2,
      what: 'Reads every project assignment, calling the table p.',
      why: 'Team size is the number of assignment rows a project has, and they are all in this table.',
      how: 'Six assignment rows in the sample: three for 10, two for 20, one for 30.',
      alternatives: 'Joining employee is unnecessary because no employee column is used.',
      tradeoff: 'Reading one table keeps the query small and avoids a join that changes nothing.',
      when: 'Counting members when the membership table alone holds them.',
    },
    {
      line: 3,
      what: 'Makes one group per project so its members can be counted.',
      why: 'The size of each project’s team must be compared with the largest size.',
      how: 'Groups 10, 20 and 30 have counts 3, 2 and 1.',
      alternatives: 'count(distinct employee_id) would guard against repeated rows, but the composite key already forbids them.',
      tradeoff: 'Plain count(*) is enough because each (project, employee) pair appears once.',
      when: 'Any per-group size comparison.',
    },
    {
      line: 4,
      what: 'Keeps a project only when its team size equals the largest team size anywhere.',
      why: 'Comparing to the maximum keeps every tied project, which a simple LIMIT 1 would not.',
      how: 'The subquery yields 3; project 10 counts 3 and is kept, projects 20 and 30 are dropped.',
      alternatives: 'having count(*) >= all (select count(*) from project group by project_id) says the same thing.',
      tradeoff: 'The equality reads naturally; >= ALL avoids the inner ORDER BY and LIMIT.',
      when: 'Keeping all groups that tie for the top value.',
    },
    {
      line: 5,
      what: 'Inside the subquery, groups the assignments by project once more.',
      why: 'The subquery needs each project’s team size before it can pick the largest one.',
      how: 'It produces the sizes 3, 2 and 1 from the same six sample rows.',
      alternatives: 'select max(cnt) from (select count(*) as cnt ...) t is the derived-table version.',
      tradeoff: 'A second scan of project is cheap and keeps the subquery self-contained.',
      when: 'Finding the top value of a per-group aggregate.',
    },
    {
      line: 6,
      what: 'Sorts the subquery’s team sizes from biggest to smallest.',
      why: 'After sorting, the first row is the largest team size.',
      how: 'The sizes 3, 2, 1 are already in that order once sorted descending.',
      alternatives: 'Nesting max(count(*)) is not allowed in PostgreSQL, which is why sorting is used.',
      tradeoff: 'Sorting a handful of counts is cheap and avoids a nested aggregate.',
      when: 'Picking an extreme of aggregated values in one level.',
    },
    {
      line: 7,
      what: 'Keeps only the first sorted size, so the subquery returns one number.',
      why: 'The HAVING comparison needs a single value on the right-hand side.',
      how: 'Only the 3 is kept, and that is what every project’s count is compared with.',
      alternatives: 'fetch first 1 row only is the standard SQL spelling of the same limit.',
      tradeoff: 'LIMIT on the size itself is safe: ties among sizes are the same number.',
      when: 'Turning a sorted list into its top value.',
    },
    {
      line: 8,
      what: 'Lists the winning projects by number and ends the statement.',
      why: 'Any order is accepted, and project order makes tied winners easy to read.',
      how: 'In the tied case, 41 comes before 42.',
      alternatives: 'Leaving out the ORDER BY returns the same rows in an unspecified order.',
      tradeoff: 'A tiny sort for a predictable listing.',
      when: 'Showing a short list of ids to a person.',
    },
  ],
  alternatives: [
    {
      name: 'Greater than or equal to all sizes',
      sql: `select project_id
from project
group by project_id
having count(*) >= all (select count(*) from project group by project_id)
order by project_id;`,
      verdict: 'equivalent',
      explanation: 'A project whose size is at least every project’s size is a largest one; ties all pass.',
      readability: 'Compact, but ALL is less familiar to many readers.',
      performance: 'The same two scans of project.',
      prefer: 'Either; this one avoids ORDER BY and LIMIT inside the subquery.',
    },
    {
      name: 'RANK over the counts',
      sql: `select project_id
from (select project_id, rank() over (order by count(*) desc) as rk
      from project
      group by project_id) ranked
where rk = 1
order by project_id;`,
      verdict: 'equivalent',
      explanation: 'RANK gives every tied largest project rank 1.',
      readability: 'Clear for readers who know window functions.',
      performance: 'One scan and one sort of the counts.',
      prefer: 'This when the top two or three sizes are also wanted later.',
    },
  ],
  debugging: [
    {
      name: 'LIMIT 1 on the projects',
      sql: `select project_id
from project
group by project_id
order by count(*) desc, project_id
limit 1;`,
      errorPattern: null,
      differsOn: ['tied-teams'],
      what: 'No error, but only one of the tied projects is returned.',
      where: '`limit 1` on the final result.',
      why: 'LIMIT keeps one row no matter how many groups share the top count.',
      diagnose: 'Projects 41 and 42 both have two people, yet only 41 is listed.',
      fix: 'Compare each count with the largest count instead of limiting the result.',
      prevent: 'When the question says “all ties”, never use LIMIT on the answer itself.',
    },
    {
      name: 'Nested aggregate',
      sql: `select project_id
from project
group by project_id
having count(*) = max(count(*));`,
      errorPattern: 'aggregate function calls cannot be nested',
      what: 'PostgreSQL refuses the statement.',
      where: '`max(count(*))`.',
      why: 'Inside one GROUP BY level each group is aggregated once; a max across groups needs its own query.',
      diagnose: 'An error saying aggregate function calls cannot be nested.',
      fix: 'Compute the largest count in a subquery.',
      prevent: 'Aggregates over aggregates need a second level: a subquery or a window.',
    },
  ],
  experiments: [
    {
      name: 'The bridge team grows',
      hypothesis: 'Adding Femi to project 20 gives it three people, tying project 10, so both are reported.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into project (project_id, employee_id) values (20, 4)'],
      changesResult: true,
      why: 'Project 20 now counts 3, equal to the largest size, so it passes HAVING too.',
      conclusion: 'The equality test keeps every tied project automatically.',
    },
    {
      name: 'Experience does not matter',
      hypothesis: 'Changing someone’s years of experience leaves the answer unchanged.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update employee set experience_years = 30 where employee_id = 3'],
      changesResult: false,
      why: 'The query only counts assignment rows; the employee table is never read.',
      conclusion: 'Team size depends on how many people, not who they are.',
    },
  ],
  teaching: {
    scenario: 'An architecture studio staffs several projects at once and wants to know which projects currently have the largest team.',
    statement: 'Return project_id for every project whose number of assigned employees equals the largest number on any project. Return all tied projects. Any order is accepted.',
    objective: 'Compare each group’s count with the maximum count found by a subquery, keeping ties.',
    assumptions: ['Each (project_id, employee_id) pair appears once.', 'Team size counts assignment rows, regardless of experience.'],
    intuition: 'Count each project’s people, find the biggest count, and keep every project that reaches it.',
    construction: ['Group project by project_id.', 'Find the largest count in a subquery.', 'Keep groups whose count equals it with HAVING.'],
    processing: 'FROM project → GROUP BY project_id → HAVING count(*) = (subquery: GROUP BY, ORDER BY count desc, LIMIT 1) → SELECT → ORDER BY.',
    complexity: 'Two grouping passes over project: about O(n) with hashing.',
    mistakes: ['ORDER BY count desc LIMIT 1, which drops ties.', 'Nesting max(count(*)) in one level.', 'Joining employee for no reason.'],
    hints: ['What is the largest team size? Can you get it in its own query?', 'How do you keep a group based on its count?'],
    edgeCases: ['Several projects tied for largest.', 'Only one project.', 'No assignments: empty.'],
    postgresNotes: ['Neither MySQL nor PostgreSQL allows max(count(*)) in one level; both need a subquery or a window.', 'FETCH FIRST 1 ROW ONLY is the standard spelling of LIMIT 1 and works in PostgreSQL.'],
    practice: 'Return the project(s) with the smallest team instead, and then the projects whose team is above the average size.',
  },
};
