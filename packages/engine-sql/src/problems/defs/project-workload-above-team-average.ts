import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.employee_id,
       p.project_id,
       e.name as employee_name,
       p.workload as project_workload
from project p
join employees e on e.employee_id = p.employee_id
where p.workload > (select avg(p2.workload)
                    from project p2
                    join employees e2 on e2.employee_id = p2.employee_id
                    where e2.team = e.team)
order by p.employee_id, p.project_id;`;

export const projectWorkloadAboveTeamAverage: SqlProblemDef = {
  id: 'project-workload-above-team-average',
  title: 'Project allocations heavier than the team’s average',
  catalogueIds: ['lc3057'],
  interpreted: false,
  area: 14,
  concepts: ['correlated subquery with a join inside', 'comparing a row with its group’s average', 'strict > at the boundary', 'AVG over integers returns a decimal'],
  tables: [
    {
      name: 'employees',
      meaning: 'Engineers at a consultancy and the team each belongs to.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Employee number.' },
        { name: 'name', type: 'text', meaning: 'Employee’s first name.' },
        { name: 'team', type: 'text', meaning: 'Team letter, such as A or B.' },
      ],
    },
    {
      name: 'project',
      meaning: 'Each allocation of an employee to a client project, with the planned workload.',
      columns: [
        { name: 'project_id', type: 'integer', primaryKey: true, meaning: 'Client project number.' },
        { name: 'employee_id', type: 'integer', primaryKey: true, references: 'employees.employee_id', meaning: 'The employee allocated to the project.' },
        { name: 'workload', type: 'integer', meaning: 'Planned workload of this allocation, in hours per month.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Team A’s four allocations average 51.25, so Meera’s 75 and Tomas’s 60 are above it; team B averages 63.33, so only Ines’s 95 is; team C has one allocation, which cannot exceed its own average.',
      rows: {
        employees: [
          [1, 'Meera', 'A'],
          [2, 'Tomas', 'A'],
          [3, 'Ines', 'B'],
          [4, 'Ravi', 'B'],
          [5, 'Yuki', 'C'],
        ],
        project: [
          [1, 1, 40],
          [2, 1, 75],
          [1, 2, 60],
          [3, 2, 30],
          [2, 3, 95],
          [4, 4, 50],
          [3, 4, 45],
          [4, 5, 70],
        ],
      },
    },
    {
      id: 'equal-to-average',
      name: 'A workload exactly on the average',
      why: 'Team D averages exactly 50; Bo’s allocation of 50 is not above it and must be left out, while Ana’s 60 is kept.',
      rows: {
        employees: [
          [6, 'Ana', 'D'],
          [7, 'Bo', 'D'],
        ],
        project: [
          [5, 6, 40],
          [6, 6, 60],
          [7, 7, 50],
        ],
      },
    },
    {
      id: 'level-teams',
      name: 'Every allocation the same size',
      why: 'All of team E’s allocations are 30 hours, so none is above the average of 30 and the correct answer is empty.',
      rows: {
        employees: [
          [8, 'Kofi', 'E'],
          [9, 'Lena', 'E'],
        ],
        project: [
          [8, 8, 30],
          [9, 8, 30],
          [9, 9, 30],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id', 'project_id', 'employee_name', 'project_workload'],
      rows: [[1, 2, 'Meera', 75], [2, 1, 'Tomas', 60], [3, 2, 'Ines', 95]],
    },
    'equal-to-average': {
      columns: ['employee_id', 'project_id', 'employee_name', 'project_workload'],
      rows: [[6, 6, 'Ana', 60]],
    },
    'level-teams': {
      columns: ['employee_id', 'project_id', 'employee_name', 'project_workload'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the employee number of each heavy allocation.',
      why: 'The answer lists allocations, identified by employee and project.',
      how: 'Employees 1, 2 and 3 appear in the sample answer.',
      alternatives: 'e.employee_id is the same value after the join on employee_id.',
      tradeoff: 'Either side works; p is the table the row is really about.',
      when: 'Choosing which side of an equi-join to read a key from.',
    },
    {
      line: 2,
      what: 'Returns the project of each heavy allocation.',
      why: 'An employee can have several allocations, so the project tells them apart.',
      how: 'Meera has projects 1 and 2; only project 2 (75 hours) is listed.',
      alternatives: 'Leaving it out would merge different projects of one employee.',
      tradeoff: 'Keeping it makes each output row one allocation.',
      when: 'Any result whose rows are pairs of keys.',
    },
    {
      line: 3,
      what: 'Returns the employee’s name, renamed employee_name.',
      why: 'The question’s output column is called employee_name.',
      how: 'Employee 1 shows as Meera, 2 as Tomas, 3 as Ines.',
      alternatives: 'Returning name unaliased gives the right values under the wrong header.',
      tradeoff: 'Aliases match the required header at no cost.',
      when: 'Renaming columns to a required output schema.',
    },
    {
      line: 4,
      what: 'Returns the allocation’s workload, renamed project_workload.',
      why: 'The question’s output column is called project_workload.',
      how: 'The sample answer shows 75, 60 and 95.',
      alternatives: 'Showing the team average beside it would help a manager compare.',
      tradeoff: 'Only the requested columns are returned.',
      when: 'Renaming a measure for a report.',
    },
    {
      line: 5,
      what: 'Reads every project allocation, calling the table p.',
      why: 'Each allocation is tested against its team’s average.',
      how: 'Eight allocations in the sample.',
      alternatives: 'Starting from employees would give the same rows with an inner join.',
      tradeoff: 'Starting from the fact table matches what the rows mean.',
      when: 'Queries that return one row per fact.',
    },
    {
      line: 6,
      what: 'Attaches each allocation’s employee, for the name and the team.',
      why: 'The team, which decides which average applies, lives in employees.',
      how: 'Allocation (2, 1) gets Meera of team A.',
      alternatives: 'join employees using (employee_id) is the shorter form.',
      tradeoff: 'An explicit ON keeps both aliases available to the subquery.',
      when: 'Looking up attributes of a fact row.',
    },
    {
      line: 7,
      what: 'Keeps an allocation only if its workload is strictly above the team average.',
      why: 'The question asks for workloads that exceed the average, not equal it.',
      how: 'Team A averages 51.25: 75 and 60 pass, 40 and 30 do not.',
      alternatives: 'Joining to a grouped CTE of (team, avg_workload) is the doocs form.',
      tradeoff: 'The subquery is recomputed per row; fine on small tables.',
      when: 'Comparing a row with an aggregate of its group.',
    },
    {
      line: 8,
      what: 'Reads the allocations a second time, as p2, to average them.',
      why: 'The average must cover every allocation of the team, not just this row.',
      how: 'For a team A row, p2 sees all eight allocations before the team filter.',
      alternatives: 'avg(workload) over (partition by e.team) would compute it in one pass.',
      tradeoff: 'A window function is faster but outside the first-release curriculum.',
      when: 'An aggregate over a separate copy of the same table.',
    },
    {
      line: 9,
      what: 'Attaches each averaged allocation’s employee, to know its team.',
      why: 'The project table has no team column, so the subquery needs employees too.',
      how: 'Allocations (1,1), (2,1), (1,2) and (3,2) belong to team A.',
      alternatives: 'A subquery of team member ids with IN would also work.',
      tradeoff: 'The join is the plainest way to bring the team in.',
      when: 'A group defined by a column of another table.',
    },
    {
      line: 10,
      what: 'Limits the average to the outer allocation’s team.',
      why: 'Each allocation is compared with its own team, not the whole company.',
      how: 'Team A: (40 + 75 + 60 + 30) / 4 = 51.25; team B: (95 + 50 + 45) / 3 = 63.33.',
      alternatives: 'Without this line every row is compared with the company average of 58.13.',
      tradeoff: 'This link is what makes the subquery correlated.',
      when: 'Every per-group comparison written as a subquery.',
    },
    {
      line: 11,
      what: 'Orders by employee, then by project, and ends the statement.',
      why: 'The question fixes this order, and the pair is the table key, so it is deterministic.',
      how: '(1, 2), (2, 1), (3, 2) in the sample.',
      alternatives: 'order by 1, 2 uses column positions.',
      tradeoff: 'Names stay correct if the SELECT list changes.',
      when: 'Any result whose order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'Team averages in a CTE',
      sql: `with team_avg as (
  select e.team, avg(p.workload) as avg_workload
  from project p
  join employees e on e.employee_id = p.employee_id
  group by e.team
)
select p.employee_id, p.project_id, e.name as employee_name, p.workload as project_workload
from project p
join employees e on e.employee_id = p.employee_id
join team_avg t on t.team = e.team
where p.workload > t.avg_workload
order by p.employee_id, p.project_id;`,
      verdict: 'equivalent',
      explanation: 'Each team’s average is computed once and joined back to its allocations.',
      readability: 'Names the team average, which is easy to show alongside.',
      performance: 'One grouping pass instead of a subquery per row.',
      prefer: 'This on large tables; the reference stays a single SELECT.',
    },
    {
      name: 'Window average',
      sql: `select employee_id, project_id, employee_name, project_workload
from (
  select p.employee_id, p.project_id, e.name as employee_name, p.workload as project_workload,
         avg(p.workload) over (partition by e.team) as team_avg
  from project p
  join employees e on e.employee_id = p.employee_id
) x
where project_workload > team_avg
order by employee_id, project_id;`,
      verdict: 'equivalent',
      explanation: 'The window attaches the team average to every allocation without collapsing rows.',
      readability: 'Compact, once windows are familiar.',
      performance: 'One sort by team; the fastest of the three on large data.',
      prefer: 'This once window functions have been learned.',
    },
    {
      name: 'At or above the average',
      sql: `select p.employee_id, p.project_id, e.name as employee_name, p.workload as project_workload
from project p
join employees e on e.employee_id = p.employee_id
where p.workload >= (select avg(p2.workload)
                     from project p2
                     join employees e2 on e2.employee_id = p2.employee_id
                     where e2.team = e.team)
order by p.employee_id, p.project_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'equal-to-average', 'level-teams'],
      explanation: 'An allocation exactly on the average is included, although it does not exceed it: Yuki’s lone allocation, Bo’s 50, and every allocation of a level team.',
      readability: 'One character different.',
      performance: 'The same.',
      prefer: 'The reference: “exceeds” means strictly greater.',
    },
  ],
  debugging: [
    {
      name: 'Company-wide average',
      sql: `select p.employee_id, p.project_id, e.name as employee_name, p.workload as project_workload
from project p
join employees e on e.employee_id = p.employee_id
where p.workload > (select avg(workload) from project)
order by p.employee_id, p.project_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but Yuki’s 70 appears because it beats the company average of 58.13.',
      where: 'The subquery averages every allocation instead of the team’s.',
      why: 'Without a link to e.team the subquery returns one number for everyone.',
      diagnose: 'A one-allocation team shows up, which cannot exceed its own average.',
      fix: 'Join employees inside the subquery and filter on e2.team = e.team.',
      prevent: 'When a question says “their team”, look for the correlation in the subquery.',
    },
    {
      name: 'AVG directly in WHERE',
      sql: `select p.employee_id, p.project_id, e.name as employee_name, p.workload as project_workload
from project p
join employees e on e.employee_id = p.employee_id
where p.workload > avg(p.workload)
order by p.employee_id, p.project_id;`,
      errorPattern: 'aggregate functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: 'avg(p.workload) in the WHERE clause.',
      why: 'WHERE filters single rows before any grouping, so there is no group to average yet.',
      diagnose: 'An “aggregate functions are not allowed in WHERE” error.',
      fix: 'Compute the average in a subquery (or a CTE or window) and compare with it.',
      prevent: 'Aggregates belong in SELECT, HAVING or a subquery, never directly in WHERE.',
    },
  ],
  experiments: [
    {
      name: 'Ravi takes on a heavier allocation',
      hypothesis: 'Raising Ravi’s project 4 from 50 to 90 hours lifts team B’s average to 76.67 and puts Ravi’s allocation above it.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update project set workload = 90 where project_id = 4 and employee_id = 4'],
      why: '(95 + 90 + 45) / 3 = 76.67; 95 and 90 are both above it.',
      conclusion: 'Changing one allocation moves the average every other allocation of the team is compared with.',
      changesResult: true,
    },
    {
      name: 'Use >= on the sample',
      hypothesis: 'Switching > to >= adds Yuki’s allocation, because a one-allocation team always equals its own average.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select p.employee_id, p.project_id, e.name as employee_name, p.workload as project_workload
from project p
join employees e on e.employee_id = p.employee_id
where p.workload >= (select avg(p2.workload)
                     from project p2
                     join employees e2 on e2.employee_id = p2.employee_id
                     where e2.team = e.team)
order by p.employee_id, p.project_id;`,
      why: 'The averages 51.25, 63.33 and 70 are matched only by Yuki’s 70, a one-allocation team; equality adds that row.',
      conclusion: 'A team with one allocation always equals its own average, which is exactly where > and >= part ways.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A consultancy wants to spot project allocations that are heavier than what is normal for the engineer’s team, to rebalance work before people burn out.',
    statement: 'Return employee_id, project_id, employee_name and project_workload for every allocation whose workload is greater than the average workload of all allocations in the employee’s team. Order by employee_id, then project_id, both ascending.',
    objective: 'Compare each row with an aggregate of its own group using a correlated subquery that itself needs a join.',
    assumptions: [
      'An employee can be allocated to several projects, so (project_id, employee_id) is the key of project; the doocs page also calls employee_id alone the key, which its own ordering by project_id contradicts.',
      'The team average is taken over the team’s allocation rows, as the doocs solution computes it, not over per-employee totals.',
      '“Exceeds” means strictly greater: an allocation equal to the average is not listed.',
    ],
    intuition: 'Work out each team’s average allocation, then walk through the allocations and keep those bigger than their own team’s number.',
    construction: [
      'Join project to employees to know each allocation’s team.',
      'In a subquery, average the workloads of that team’s allocations.',
      'Keep allocations strictly above that average.',
      'Rename the columns and order by employee, project.',
    ],
    processing: 'FROM project p JOIN employees e → WHERE runs the correlated AVG subquery (its own join filtered to e.team) per allocation → SELECT with aliases → ORDER BY.',
    complexity: 'O(n²) as written, since each allocation re-averages its team; a CTE or window brings it to O(n log n).',
    mistakes: [
      'Comparing with the company-wide average.',
      'Writing AVG directly in WHERE.',
      'Using >= and keeping allocations exactly on the average.',
    ],
    hints: [
      'What is team A’s average allocation?',
      'The project table has no team column — where does the team come from?',
      'Can a team with one allocation ever exceed its own average?',
    ],
    edgeCases: [
      'A workload exactly equal to the average: excluded.',
      'A one-allocation team: never listed.',
      'An employee with several projects, only some above average.',
      'All workloads equal: empty.',
    ],
    postgresNotes: [
      'AVG over an integer column returns numeric in PostgreSQL (51.2500…) and a decimal in MySQL, so the comparison is exact in both.',
      'PostgreSQL rejects aggregates in WHERE, as MySQL does.',
    ],
    practice: 'Also return the team average next to each heavy allocation, rounded to 2 decimals.',
  },
};
