import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.employee_id,
       (select count(*) from employee m where m.team_id = e.team_id) as team_size
from employee e
order by e.employee_id;`;

export const teamSizePerEmployee: SqlProblemDef = {
  id: 'team-size-per-employee',
  title: 'Team size next to every employee',
  catalogueIds: ['lc1303'],
  interpreted: false,
  area: 14,
  concepts: ['a correlated COUNT in SELECT', 'a group total repeated on every member row', 'COUNT(*) OVER (PARTITION BY …) as the window version', 'join back to a grouped count'],
  tables: [
    {
      name: 'employee',
      meaning: 'Staff of a hospital’s support services, each assigned to exactly one team.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Staff number of the employee.' },
        { name: 'team_id', type: 'integer', meaning: 'The team the employee belongs to.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Team 4 has three porters (21, 24, 27), team 9 has two cleaners (22, 26) and team 6 has a single technician (25), so the sizes are 3, 2 and 1.',
      rows: {
        employee: [
          [21, 4],
          [22, 9],
          [24, 4],
          [25, 6],
          [26, 9],
          [27, 4],
        ],
      },
    },
    {
      id: 'all-one-team-plus-solo',
      name: 'One big team and lone members',
      why: 'Four people share team 1 while 40 and 41 each form a team of one; a per-employee grouping mistake would report 1 for everybody.',
      rows: {
        employee: [
          [10, 1],
          [11, 1],
          [12, 1],
          [13, 1],
          [40, 2],
          [41, 3],
        ],
      },
    },
    {
      id: 'no-staff',
      name: 'No staff yet',
      why: 'With no employees on record there is nobody to report, so the answer has no rows at all.',
      rows: { employee: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id', 'team_size'],
      rows: [[21, 3], [22, 2], [24, 3], [25, 1], [26, 2], [27, 3]],
    },
    'all-one-team-plus-solo': {
      columns: ['employee_id', 'team_size'],
      rows: [[10, 4], [11, 4], [12, 4], [13, 4], [40, 1], [41, 1]],
    },
    'no-staff': {
      columns: ['employee_id', 'team_size'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each employee’s staff number as the first column.',
      why: 'The answer has one row per employee, not one row per team.',
      how: 'Six employees in the sample give six rows, from 21 to 27.',
      alternatives: 'Grouping by team would give one row per team and lose the employee ids.',
      tradeoff: 'Keeping the row per employee means the team size must be fetched alongside it.',
      when: 'Whenever a group total must be shown next to each member of the group.',
    },
    {
      line: 2,
      what: 'Counts how many employees share this employee’s team.',
      why: 'The team size is the number of rows with the same team_id as the current row.',
      how: 'For employee 24 (team 4) the subquery finds 21, 24 and 27, so team_size is 3; for 25 it finds only 25, so 1.',
      alternatives: 'count(*) over (partition by e.team_id) computes the same total with a window.',
      tradeoff: 'The subquery runs once per employee; the window or a join to a grouped count reads the table fewer times.',
      when: 'Small tables, or when the trace should show the lookup row by row.',
    },
    {
      line: 3,
      what: 'Reads every employee once, calling the table `e`.',
      why: 'Every employee must appear, and each appears exactly once in this table.',
      how: 'The six sample rows feed the select list one at a time.',
      alternatives: 'Starting from a grouped count of teams would need a join back to employee.',
      tradeoff: 'Reading the member table directly keeps one row per member without any join.',
      when: 'Per-member reports where the member table already has one row each.',
    },
    {
      line: 4,
      what: 'Lists the employees by staff number and ends the statement.',
      why: 'Any order is accepted; staff-number order makes the output easy to check.',
      how: 'Sorts 21, 22, 24, 25, 26, 27 into ascending order.',
      alternatives: 'Ordering by team_id would put each team’s members together.',
      tradeoff: 'Key order is neutral and deterministic, which helps comparison.',
      when: 'Presenting a per-employee list for a person to read.',
    },
  ],
  alternatives: [
    {
      name: 'Window COUNT over each team',
      sql: `select e.employee_id,
       count(*) over (partition by e.team_id) as team_size
from employee e
order by e.employee_id;`,
      verdict: 'equivalent',
      explanation: 'The window keeps every row and attaches the size of its team partition to it.',
      readability: 'The shortest form, once window functions are familiar.',
      performance: 'One sort or hash of the table by team; no repeated lookups.',
      prefer: 'This in real work on large tables; the subquery when teaching how the count is found.',
    },
    {
      name: 'Join to a grouped count',
      sql: `select e.employee_id, count(m.employee_id) as team_size
from employee e
join employee m on m.team_id = e.team_id
group by e.employee_id
order by e.employee_id;`,
      verdict: 'equivalent',
      explanation: 'Each employee is paired with every teammate (including themselves) and the pairs are counted.',
      readability: 'A self-join that needs a moment to read.',
      performance: 'The join produces team size squared rows per team, which grows quickly for big teams.',
      prefer: 'Only where window functions are unavailable.',
    },
    {
      name: 'Counting the whole table',
      sql: `select e.employee_id,
       count(*) over () as team_size
from employee e
order by e.employee_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'all-one-team-plus-solo'],
      explanation: 'An empty window covers every employee, so everyone gets the headcount of the whole hospital, not of their team.',
      readability: 'Looks almost the same as the correct window.',
      performance: 'The same.',
      prefer: 'The partitioned window: the count must be per team.',
    },
  ],
  debugging: [
    {
      name: 'Grouping by team but selecting the employee',
      sql: `select employee_id, count(*) as team_size
from employee
group by team_id;`,
      errorPattern: 'column "employee.employee_id" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`employee_id` in the select list of a query grouped by team_id.',
      why: 'A team group holds several employees, so there is no single employee_id to show for it. Old MySQL modes picked one silently.',
      diagnose: 'A “must appear in the GROUP BY clause or be used in an aggregate function” error.',
      fix: 'Keep one row per employee and fetch the team count with a subquery or a window.',
      prevent: 'Ask how many rows each group has before putting a non-grouped column in SELECT.',
    },
    {
      name: 'Grouping by the employee',
      sql: `select employee_id, count(*) as team_size
from employee
group by employee_id
order by employee_id;`,
      errorPattern: null,
      differsOn: ['sample', 'all-one-team-plus-solo'],
      what: 'No error; every employee gets a team size of 1.',
      where: '`group by employee_id` makes groups of one row each.',
      why: 'Each employee appears once, so counting rows per employee always gives 1.',
      diagnose: 'Every team_size is 1 even though teams clearly have several members.',
      fix: 'Count the rows that share the employee’s team_id, not the employee’s own rows.',
      prevent: 'Check that the grouping key matches what is being counted.',
    },
  ],
  experiments: [
    {
      name: 'Employee 25 joins team 4',
      hypothesis: 'Moving the lone technician into team 4 makes that team 4 strong and changes four rows.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update employee set team_id = 4 where employee_id = 25'],
      why: 'Team 4 now holds 21, 24, 25 and 27, so each of them shows 4; team 6 no longer exists.',
      conclusion: 'The size is recomputed for every member of a team whenever its membership changes.',
      changesResult: true,
    },
    {
      name: 'count(m.employee_id) instead of count(*)',
      hypothesis: 'Counting a never-NULL column gives the same numbers as counting rows.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.employee_id,
       (select count(m.employee_id) from employee m where m.team_id = e.team_id) as team_size
from employee e
order by e.employee_id;`,
      why: 'employee_id is the primary key, so it is never NULL and both counts see the same rows.',
      conclusion: 'count(column) only differs from count(*) when that column can be NULL.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A hospital’s support-services manager is planning rotas and wants every staff member listed next to the size of the team they work in.',
    statement: 'Return employee_id and team_size for every employee, where team_size is the number of employees in that employee’s team (the employee included). Any order is accepted.',
    objective: 'Attach a group total to each row without collapsing the rows, using a correlated subquery or a window.',
    assumptions: ['Every employee has exactly one non-NULL team_id.', 'A team exists only through its members, so every team has at least one.'],
    intuition: 'For each employee, look around the table for everybody with the same team number and count them, the employee included.',
    construction: ['Read every employee once.', 'For each, count the rows with the same team_id.', 'Return the staff number and that count.'],
    processing: 'FROM employee → for each row, run the correlated COUNT on its team → SELECT the id and the count → ORDER BY employee_id.',
    complexity: 'The subquery form is O(n²) without an index on team_id; the window form is one sort, O(n log n).',
    mistakes: ['Grouping by employee_id, which makes every count 1.', 'Grouping by team_id and selecting employee_id, which PostgreSQL rejects.', 'An empty OVER () that counts the whole table.'],
    hints: ['How many rows does each employee have on their own?', 'Which rows share employee 24’s team?', 'Can you keep every row and still count a group?'],
    edgeCases: ['A team of one: size 1.', 'All employees in one team: everyone shows the headcount.', 'No employees: empty.'],
    postgresNotes: ['PostgreSQL never picks an arbitrary value for a column outside GROUP BY; MySQL with ONLY_FULL_GROUP_BY off silently does.', 'Window functions such as COUNT(*) OVER (PARTITION BY …) work the same in PostgreSQL and MySQL 8.'],
    practice: 'Also return the number of teams that are larger than the employee’s own team.',
  },
};
