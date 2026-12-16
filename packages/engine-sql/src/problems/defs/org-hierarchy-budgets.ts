import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with recursive levels as (
  select employee_id, 1 as level
  from employees
  where manager_id is null
  union all
  select e.employee_id, l.level + 1
  from employees e
  join levels l on e.manager_id = l.employee_id
),
reach as (
  select employee_id as boss_id, employee_id as member_id
  from employees
  union all
  select r.boss_id, e.employee_id
  from reach r
  join employees e on e.manager_id = r.member_id
)
select e.employee_id, e.employee_name, l.level,
       count(*) - 1 as team_size,
       sum(m.salary) as budget
from employees e
join levels l on l.employee_id = e.employee_id
join reach r on r.boss_id = e.employee_id
join employees m on m.employee_id = r.member_id
group by e.employee_id, e.employee_name, l.level
order by l.level, budget desc, e.employee_name;`;

export const orgHierarchyBudgets: SqlProblemDef = {
  id: 'org-hierarchy-budgets',
  title: 'Level, team size and salary budget for every employee',
  catalogueIds: ['lc3482'],
  interpreted: false,
  area: 14,
  concepts: ['WITH RECURSIVE walking down a tree', 'an anchor row plus a recursive step', 'every (manager, member) pair at any depth', 'counting and summing over the reach of each manager'],
  tables: [
    {
      name: 'employees',
      meaning: 'Staff of a logistics company with the person each one reports to. Exactly one person, the chief executive, reports to nobody.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Staff number.' },
        { name: 'employee_name', type: 'text', meaning: 'Full name of the employee.' },
        { name: 'manager_id', type: 'integer', nullable: true, references: 'employees.employee_id', meaning: 'Staff number of the direct manager; NULL only for the chief executive.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary in euros.' },
        { name: 'department', type: 'text', meaning: 'Department the employee works in.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'A four-level company. Meera at the top controls all seven salaries (78500); Arjun’s team includes Ravi two levels down, so his team size is 3, not 2.',
      rows: {
        employees: [
          [1, 'Meera Iyer', null, 21000, 'Executive'],
          [2, 'Arjun Rao', 1, 14000, 'Engineering'],
          [3, 'Lina Park', 1, 12500, 'Sales'],
          [4, 'Tomas Weber', 2, 9000, 'Engineering'],
          [5, 'Grace Obi', 2, 8800, 'Engineering'],
          [6, 'Hana Sato', 3, 7000, 'Sales'],
          [7, 'Ravi Menon', 4, 6200, 'Engineering'],
        ],
      },
    },
    {
      id: 'budget-ties',
      name: 'Equal budgets on one level',
      why: 'Pablo and Ana both control 9000 at level 2, and Bea and Kofi both 3000 at level 3, so names decide the order: Ana before Pablo and Bea before Kofi.',
      rows: {
        employees: [
          [21, 'Noor Haddad', null, 15000, 'Executive'],
          [22, 'Pablo Ruiz', 21, 6000, 'Operations'],
          [23, 'Ana Silva', 21, 6000, 'Finance'],
          [24, 'Kofi Mensah', 23, 3000, 'Finance'],
          [25, 'Bea Lund', 22, 3000, 'Operations'],
        ],
      },
    },
    {
      id: 'ceo-only',
      name: 'A one-person company',
      why: 'The chief executive has nobody under them: level 1, team size 0 and a budget equal to their own salary.',
      rows: {
        employees: [[31, 'Ines Duarte', null, 9500, 'Executive']],
      },
    },
    {
      id: 'no-staff',
      name: 'No employees',
      why: 'With nobody on the payroll the recursion has no anchor row and the answer is empty.',
      rows: { employees: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  traceRefused: 'This statement is not a single SELECT',
  expected: {
    sample: {
      columns: ['employee_id', 'employee_name', 'level', 'team_size', 'budget'],
      rows: [[1, 'Meera Iyer', 1, 6, 78500], [2, 'Arjun Rao', 2, 3, 38000], [3, 'Lina Park', 2, 1, 19500], [4, 'Tomas Weber', 3, 1, 15200], [5, 'Grace Obi', 3, 0, 8800], [6, 'Hana Sato', 3, 0, 7000], [7, 'Ravi Menon', 4, 0, 6200]],
    },
    'budget-ties': {
      columns: ['employee_id', 'employee_name', 'level', 'team_size', 'budget'],
      rows: [[21, 'Noor Haddad', 1, 4, 33000], [23, 'Ana Silva', 2, 1, 9000], [22, 'Pablo Ruiz', 2, 1, 9000], [25, 'Bea Lund', 3, 0, 3000], [24, 'Kofi Mensah', 3, 0, 3000]],
    },
    'ceo-only': {
      columns: ['employee_id', 'employee_name', 'level', 'team_size', 'budget'],
      rows: [[31, 'Ines Duarte', 1, 0, 9500]],
    },
    'no-staff': {
      columns: ['employee_id', 'employee_name', 'level', 'team_size', 'budget'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a recursive common table expression named levels.',
      why: 'An employee’s level depends on their manager’s level, which depends on theirs, to any depth; only recursion can follow that.',
      how: 'levels will hold one row per employee with their depth below the chief executive.',
      alternatives: 'A fixed chain of self-joins works only up to a known depth, which a real company does not have.',
      tradeoff: 'Recursion handles any depth at the cost of a construct many readers find unfamiliar.',
      when: 'Any tree or chain stored as parent pointers.',
    },
    {
      line: 2,
      what: 'The anchor row gives the chief executive level 1.',
      why: 'Recursion needs a starting point, and the question defines the top person’s level as 1.',
      how: 'In the sample this produces (1, 1) for Meera Iyer.',
      alternatives: 'Starting at 0 would shift every level down by one, which the question does not want.',
      tradeoff: 'Fixing the anchor’s value here keeps the recursive step a simple + 1.',
      when: 'Depth counting from a root.',
    },
    {
      line: 3,
      what: 'The anchor reads from the employees table.',
      why: 'The chief executive is an ordinary row of employees, found by the filter on the next line.',
      how: 'All seven sample rows are read and one of them is kept.',
      alternatives: 'A hard-coded employee_id would break on another dataset.',
      tradeoff: 'Finding the root by its NULL manager works for any company.',
      when: 'Locating the root of a parent-pointer tree.',
    },
    {
      line: 4,
      what: 'Keeps only the person who reports to nobody.',
      why: 'The root of the reporting tree is the one row with no manager.',
      how: 'Meera Iyer is the only sample row whose manager_id is NULL.',
      alternatives: 'manager_id = null would match nothing, because comparing with NULL is never true.',
      tradeoff: 'IS NULL is the only correct test for a missing value.',
      when: 'Finding rows where a reference is absent.',
    },
    {
      line: 5,
      what: 'Glues the anchor rows and the rows produced by the recursive step together.',
      why: 'A recursive CTE is the anchor followed by UNION ALL and a step that refers to the CTE itself.',
      how: 'Meera’s row is followed by Arjun and Lina at level 2, then their reports, and so on.',
      alternatives: 'UNION (without ALL) would also remove duplicates, which a tree never produces here.',
      tradeoff: 'UNION ALL skips the duplicate check and is cheaper.',
      when: 'Every recursive CTE, between anchor and step.',
    },
    {
      line: 6,
      what: 'The recursive step gives each direct report a level one deeper than their manager.',
      why: 'Your level is your manager’s level plus one.',
      how: 'Ravi’s manager Tomas has level 3, so Ravi gets 3 + 1 = 4.',
      alternatives: 'Carrying a path string as well would also show the chain of managers.',
      tradeoff: 'Only the number is needed, so only the number is carried.',
      when: 'Computing depth while walking down a tree.',
    },
    {
      line: 7,
      what: 'The recursive step reads employees again, calling the table e.',
      why: 'Each round finds the people who report to someone found in the previous round.',
      how: 'In the second round, Tomas, Grace and Hana are found under Arjun and Lina.',
      alternatives: 'There is no other table to read; the tree is stored inside employees.',
      tradeoff: 'Reading the base table each round is the standard pattern.',
      when: 'The recursive half of a tree walk.',
    },
    {
      line: 8,
      what: 'Matches each employee to a manager already placed in levels.',
      why: 'Only people whose manager has a level can be given one, which walks the tree one layer per round.',
      how: 'Ravi joins on manager_id 4, which is Tomas, already placed at level 3.',
      alternatives: 'Joining in the other direction would walk up the tree instead of down.',
      tradeoff: 'The join condition decides the direction of the walk, so it must be read carefully.',
      when: 'Top-down traversal from a root.',
    },
    {
      line: 10,
      what: 'Starts a second recursive CTE named reach.',
      why: 'Team size and budget need every person under a manager at any depth, a second kind of walk.',
      how: 'reach will hold a (boss_id, member_id) pair for each manager and each person in their subtree, themselves included.',
      alternatives: 'Walking up from each employee to all their managers would produce the same pairs from the other end.',
      tradeoff: 'Two CTEs keep the level walk and the subtree walk separate and easy to read.',
      when: 'Subtree totals in a hierarchy.',
    },
    {
      line: 11,
      what: 'The anchor pairs every employee with themselves.',
      why: 'Each person’s budget includes their own salary, so they must be a member of their own subtree.',
      how: 'Seven pairs such as (4, 4) for Tomas start the walk in the sample.',
      alternatives: 'Starting with direct reports and adding the own salary later would also work.',
      tradeoff: 'Including self makes the budget a plain sum and the team size count minus one.',
      when: 'Subtree aggregates that include the root.',
    },
    {
      line: 12,
      what: 'The anchor reads every row of employees.',
      why: 'Every employee is the boss of their own subtree, not only managers.',
      how: 'All seven sample employees get a starting pair.',
      alternatives: 'Filtering to managers only would lose the leaf employees from the answer.',
      tradeoff: 'Starting from all rows makes the pair table larger but complete.',
      when: 'Computing a value for every node of a tree.',
    },
    {
      line: 13,
      what: 'Glues the self-pairs and the deeper pairs together.',
      why: 'The second CTE follows the same anchor-then-step shape as the first.',
      how: 'Pairs like (2, 4) and then (2, 7) are appended after the self-pairs.',
      alternatives: 'UNION would also work here because a tree cannot produce the same pair twice.',
      tradeoff: 'UNION ALL avoids a needless duplicate check on every round.',
      when: 'Every recursive CTE, between anchor and step.',
    },
    {
      line: 14,
      what: 'The step keeps the boss and moves the member one level down.',
      why: 'If someone is in your subtree, so is everyone who reports to them.',
      how: 'From (2, 4) the step finds Ravi under Tomas and adds (2, 7).',
      alternatives: 'Carrying a depth column too would allow limiting how far down the walk goes.',
      tradeoff: 'Only the two ids are needed to count and sum later.',
      when: 'Transitive closure of a parent-child relation.',
    },
    {
      line: 15,
      what: 'The step reads the pairs found in the previous round, calling them r.',
      why: 'Each round extends only the newest pairs, which is how recursion advances.',
      how: 'In round two the pair (1, 2) is extended to Arjun’s reports.',
      alternatives: 'There is no non-recursive way to reach unlimited depth in one SELECT.',
      tradeoff: 'PostgreSQL feeds only the previous round’s rows, so the work grows with the tree, not its square.',
      when: 'The recursive half of any closure.',
    },
    {
      line: 16,
      what: 'Finds the employees who report to the current member.',
      why: 'Their manager_id equals the member’s id, so they belong to the same boss’s subtree.',
      how: 'Member 4 (Tomas) matches Ravi, whose manager_id is 4.',
      alternatives: 'Swapping the columns would climb toward the root instead.',
      tradeoff: 'Getting the direction right is the whole trick of the walk.',
      when: 'Walking down a parent-pointer tree.',
    },
    {
      line: 18,
      what: 'Returns each employee’s number, name and level.',
      why: 'These identify the row and come from the employee and the levels CTE.',
      how: 'Arjun Rao comes out with level 2.',
      alternatives: 'Taking the name from m would give a team member’s name, not the boss’s.',
      tradeoff: 'Using the boss-side alias e keeps the row about the right person.',
      when: 'Reporting per node after joining to its subtree.',
    },
    {
      line: 19,
      what: 'Counts the people in the subtree, minus the employee themselves.',
      why: 'reach includes the self-pair, and the team size counts only people below.',
      how: 'Arjun has four reach rows (himself, Tomas, Grace, Ravi), so his team size is 4 - 1 = 3.',
      alternatives: 'count(*) filter (where r.member_id <> r.boss_id) counts the same people without subtracting.',
      tradeoff: 'Subtracting one is short; the filter states the rule explicitly.',
      when: 'Counting descendants in a closure that includes self.',
    },
    {
      line: 20,
      what: 'Adds up the salaries of everyone in the subtree, the employee included.',
      why: 'The budget a person controls is their own salary plus all salaries below them.',
      how: 'Arjun: 14000 + 9000 + 8800 + 6200 = 38000.',
      alternatives: 'e.salary + a sum over strict descendants gives the same number with more code.',
      tradeoff: 'The self-pair makes the plain sum correct.',
      when: 'Rolling a value up a hierarchy.',
    },
    {
      line: 21,
      what: 'Reads each employee as the boss side of the report, alias e.',
      why: 'The answer has one row per employee, so the employee table drives the result.',
      how: 'Seven sample employees, so seven output rows.',
      alternatives: 'Driving from levels would give the same rows, because every employee has a level.',
      tradeoff: 'Starting from employees makes the subject of each row obvious.',
      when: 'Per-entity reports with one row per entity.',
    },
    {
      line: 22,
      what: 'Attaches each employee’s level from the first CTE.',
      why: 'The level is one of the reported columns and also the first sort key.',
      how: 'Tomas joins to his levels row and gets level 3.',
      alternatives: 'A scalar subquery in the SELECT list could fetch the level instead.',
      tradeoff: 'A join keeps the level available for GROUP BY and ORDER BY.',
      when: 'Combining two CTE results about the same entity.',
    },
    {
      line: 23,
      what: 'Attaches every member of the employee’s subtree.',
      why: 'Team size and budget are aggregates over those members.',
      how: 'Meera joins to seven reach rows, Ravi to just one (himself).',
      alternatives: 'Correlated subqueries over reach would compute the two numbers without this join.',
      tradeoff: 'One join followed by GROUP BY computes both numbers in a single pass.',
      when: 'Aggregating over a closure table.',
    },
    {
      line: 24,
      what: 'Looks up each member’s salary, calling the member row m.',
      why: 'reach holds only ids; the salary lives in employees.',
      how: 'Member 7 resolves to Ravi’s 6200.',
      alternatives: 'Carrying salary inside the reach CTE would avoid this join.',
      tradeoff: 'Keeping reach to ids makes it reusable for other totals.',
      when: 'Resolving ids from a closure back to their rows.',
    },
    {
      line: 25,
      what: 'Makes one group per employee.',
      why: 'Every subtree row of a boss collapses into that boss’s single result row.',
      how: 'Meera’s seven joined rows become one group with count 7 and sum 78500.',
      alternatives: 'Grouping by e.employee_id alone also works, since the other columns depend on it.',
      tradeoff: 'Listing the selected columns is explicit and portable.',
      when: 'Per-entity aggregates after a one-to-many join.',
    },
    {
      line: 26,
      what: 'Orders by level, then larger budgets first, then name.',
      why: 'The question fixes this order; the name breaks ties between equal budgets on one level.',
      how: 'At level 3 the sample lists Tomas (15200), Grace (8800), Hana (7000).',
      alternatives: 'Ordering by team size would put managers first but is not asked.',
      tradeoff: 'Three keys are needed to make every row’s position certain.',
      when: 'Ranked reports where equal values must tie-break.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated subqueries over the reach pairs',
      sql: `with recursive levels as (
  select employee_id, 1 as level
  from employees
  where manager_id is null
  union all
  select e.employee_id, l.level + 1
  from employees e
  join levels l on e.manager_id = l.employee_id
),
reach as (
  select employee_id as boss_id, employee_id as member_id
  from employees
  union all
  select r.boss_id, e.employee_id
  from reach r
  join employees e on e.manager_id = r.member_id
)
select e.employee_id, e.employee_name, l.level,
       (select count(*) from reach r where r.boss_id = e.employee_id and r.member_id <> e.employee_id) as team_size,
       (select sum(m.salary) from reach r join employees m on m.employee_id = r.member_id where r.boss_id = e.employee_id) as budget
from employees e
join levels l on l.employee_id = e.employee_id
order by l.level, budget desc, e.employee_name;`,
      verdict: 'equivalent',
      explanation: 'Each employee’s two numbers are computed by their own small query over reach, so no GROUP BY is needed.',
      readability: 'Each number is defined in one place, which some readers prefer.',
      performance: 'Scans reach once per employee; the reference joins once and groups.',
      prefer: 'The reference for larger companies; this when explaining each number separately.',
    },
    {
      name: 'Direct reports only',
      sql: `with recursive levels as (
  select employee_id, 1 as level
  from employees
  where manager_id is null
  union all
  select e.employee_id, l.level + 1
  from employees e
  join levels l on e.manager_id = l.employee_id
)
select e.employee_id, e.employee_name, l.level,
       (select count(*) from employees d where d.manager_id = e.employee_id) as team_size,
       e.salary + coalesce((select sum(d.salary) from employees d where d.manager_id = e.employee_id), 0) as budget
from employees e
join levels l on l.employee_id = e.employee_id
order by l.level, budget desc, e.employee_name;`,
      verdict: 'differs',
      differsOn: ['sample', 'budget-ties'],
      explanation: 'Only people one level down are counted, so the chief executive’s team and budget miss everyone deeper in the tree.',
      readability: 'Simpler, but answers a different question.',
      performance: 'Cheaper, since there is no second recursion.',
      prefer: 'The reference: the question says directly or indirectly.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting RECURSIVE',
      sql: `with levels as (
  select employee_id, 1 as level
  from employees
  where manager_id is null
  union all
  select e.employee_id, l.level + 1
  from employees e
  join levels l on e.manager_id = l.employee_id
)
select employee_id, level from levels;`,
      errorPattern: 'relation "levels" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The reference to levels inside its own definition.',
      why: 'Without RECURSIVE a CTE cannot refer to itself, so the inner levels is looked up as an ordinary table.',
      diagnose: 'A "relation \\"levels\\" does not exist" error, although levels is defined right there.',
      fix: 'Write WITH RECURSIVE at the start.',
      prevent: 'Any CTE that names itself in its own body needs RECURSIVE (once, after WITH).',
    },
    {
      name: 'Counting the employee in their own team',
      sql: `with recursive levels as (
  select employee_id, 1 as level
  from employees
  where manager_id is null
  union all
  select e.employee_id, l.level + 1
  from employees e
  join levels l on e.manager_id = l.employee_id
),
reach as (
  select employee_id as boss_id, employee_id as member_id
  from employees
  union all
  select r.boss_id, e.employee_id
  from reach r
  join employees e on e.manager_id = r.member_id
)
select e.employee_id, e.employee_name, l.level,
       count(*) as team_size,
       sum(m.salary) as budget
from employees e
join levels l on l.employee_id = e.employee_id
join reach r on r.boss_id = e.employee_id
join employees m on m.employee_id = r.member_id
group by e.employee_id, e.employee_name, l.level
order by l.level, budget desc, e.employee_name;`,
      errorPattern: null,
      differsOn: ['sample', 'budget-ties', 'ceo-only'],
      what: 'No error, but every team size is one too large; leaf employees show 1 instead of 0.',
      where: 'count(*) as team_size.',
      why: 'reach pairs each employee with themselves so the budget includes their salary, and that self-pair is counted too.',
      diagnose: 'Look at someone with no reports: their team size should be 0.',
      fix: 'Subtract one, or count only rows where member_id differs from boss_id.',
      prevent: 'When a closure includes self, decide for each aggregate whether self belongs in it.',
    },
  ],
  experiments: [
    {
      name: 'Ravi hires an intern',
      hypothesis: 'A new person under Ravi raises the team size and budget of Ravi, Tomas, Arjun and Meera, and adds a level-5 row for the intern; nobody else changes.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employees (employee_id, employee_name, manager_id, salary, department) values (8, 'Sven Holm', 7, 3100, 'Engineering')"],
      changesResult: true,
      why: 'The intern is in the subtree of every manager above them, so the walk adds a pair for each of those four bosses.',
      conclusion: 'A change at the bottom of a hierarchy ripples up through every level above it.',
    },
    {
      name: 'Count the joined members instead of rows',
      hypothesis: 'count(m.employee_id) - 1 gives the same team sizes as count(*) - 1.',
      caseId: 'sample',
      before: REFERENCE,
      after: `with recursive levels as (
  select employee_id, 1 as level
  from employees
  where manager_id is null
  union all
  select e.employee_id, l.level + 1
  from employees e
  join levels l on e.manager_id = l.employee_id
),
reach as (
  select employee_id as boss_id, employee_id as member_id
  from employees
  union all
  select r.boss_id, e.employee_id
  from reach r
  join employees e on e.manager_id = r.member_id
)
select e.employee_id, e.employee_name, l.level,
       count(m.employee_id) - 1 as team_size,
       sum(m.salary) as budget
from employees e
join levels l on l.employee_id = e.employee_id
join reach r on r.boss_id = e.employee_id
join employees m on m.employee_id = r.member_id
group by e.employee_id, e.employee_name, l.level
order by l.level, budget desc, e.employee_name;`,
      changesResult: false,
      why: 'All joins are inner joins, so m.employee_id is never NULL and both counts see the same rows.',
      conclusion: 'count(column) and count(*) only differ when the column can be NULL, as after a LEFT JOIN.',
    },
  ],
  teaching: {
    scenario: 'A logistics company keeps one table of staff with each person’s manager. HR wants, for every employee, how deep they sit in the organisation, how many people work under them and how much salary they are responsible for.',
    statement: 'Return employee_id, employee_name, level, team_size and budget for every employee. The chief executive (no manager) is level 1, their direct reports level 2, and so on. team_size is the number of people below the employee, directly or indirectly. budget is the employee’s salary plus the salaries of everyone below them. Order by level ascending, budget descending, then employee_name ascending.',
    objective: 'Use WITH RECURSIVE twice: once to compute depth from the root, once to pair every manager with their whole subtree.',
    assumptions: ['Exactly one employee has no manager.', 'The reporting lines form a tree with no cycles.', 'Every manager_id refers to an existing employee.'],
    intuition: 'Levels grow one step at a time from the top. For team and budget, list every (boss, member) pair at any depth, including (boss, boss), then count and sum per boss.',
    construction: ['Anchor levels at the employee with no manager, level 1.', 'Add each direct report at their manager’s level + 1.', 'Anchor reach with every employee paired with themselves.', 'Extend each pair down to the member’s reports.', 'Join employees to levels and reach, group per employee, count minus one, sum salaries, and sort.'],
    processing: 'WITH RECURSIVE levels (anchor, then step until no new rows) and reach (same) → FROM employees JOIN levels JOIN reach JOIN employees → GROUP BY employee → count, sum → SELECT → ORDER BY level, budget desc, name.',
    complexity: 'levels has n rows; reach has one row per (manager, descendant) pair, which is n × depth in the worst case. The final join and grouping run over those pairs.',
    mistakes: ['Forgetting RECURSIVE.', 'Counting only direct reports.', 'Counting the employee in their own team.', 'Comparing manager_id = NULL instead of IS NULL.'],
    hints: ['Who is the only person you can give a level without knowing anyone else’s?', 'If Ravi is under Tomas and Tomas is under Arjun, whose team is Ravi in?', 'What extra pair makes the budget a plain sum?'],
    edgeCases: ['An employee with no reports: team size 0, budget = own salary.', 'A one-person company.', 'Equal budgets on the same level: ordered by name.', 'No employees: empty result.'],
    postgresNotes: ['PostgreSQL and MySQL 8 both write WITH RECURSIVE; older MySQL versions have no recursive CTEs at all.', 'PostgreSQL requires RECURSIVE once, after WITH, if any CTE in the list refers to itself.', 'sum of integers returns bigint in PostgreSQL, so very large budgets do not overflow.'],
    practice: 'Also report, for each employee, the name of their manager’s manager (NULL when there is none).',
  },
};
