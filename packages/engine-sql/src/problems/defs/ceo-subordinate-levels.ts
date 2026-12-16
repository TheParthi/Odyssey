import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with recursive chain as (
  select employee_id, employee_name, salary, 0 as hierarchy_level
  from employees
  where manager_id is null
  union all
  select e.employee_id, e.employee_name, e.salary, c.hierarchy_level + 1
  from employees e
  join chain c on e.manager_id = c.employee_id
)
select c.employee_id as subordinate_id,
       c.employee_name as subordinate_name,
       c.hierarchy_level,
       c.salary - (select salary from employees where manager_id is null) as salary_difference
from chain c
where c.hierarchy_level > 0
order by c.hierarchy_level, c.employee_id;`;

export const ceoSubordinateLevels: SqlProblemDef = {
  id: 'ceo-subordinate-levels',
  title: 'Everyone below the CEO, with their level and pay gap',
  catalogueIds: ['lc3236'],
  interpreted: false,
  area: 11,
  concepts: ['WITH RECURSIVE walks a reporting tree of any depth', 'anchor row and recursive step', 'a level counter carried down the tree', 'the CEO found by manager_id IS NULL', 'scalar subquery for the CEO’s salary'],
  tables: [
    {
      name: 'employees',
      meaning: 'Staff of a logistics company and who each person reports to. Exactly one person, the CEO, reports to nobody.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Staff number.' },
        { name: 'employee_name', type: 'text', meaning: 'Full name.' },
        { name: 'manager_id', type: 'integer', nullable: true, references: 'employees.employee_id', meaning: 'Staff number of the person they report to; NULL for the CEO.' },
        { name: 'salary', type: 'integer', meaning: 'Annual salary in thousands of rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Meera is the CEO. Arjun and Divya report to her (level 1), Karthik and Lakshmi report to Arjun (level 2), and Rahul reports to Karthik (level 3). Everyone earns less than the CEO.',
      rows: {
        employees: [
          [1, 'Meera Iyer', null, 2500],
          [2, 'Arjun Rao', 1, 1400],
          [3, 'Divya Menon', 1, 1500],
          [4, 'Karthik Pillai', 2, 900],
          [5, 'Lakshmi Nair', 2, 950],
          [6, 'Rahul Das', 4, 600],
        ],
      },
    },
    {
      id: 'deep-chain',
      name: 'A long chain and pay above the CEO',
      why: 'A chain four levels deep beats any fixed number of self-joins. Staff number 15 is level 1, so it comes before Gita (8, level 3), and Gita comes before Anil (13) on the same level: sorting is by level first, then id. Hari earns more than the CEO (positive gap) and Nisha earns the same (gap 0).',
      rows: {
        employees: [
          [8, 'Gita Bose', 12, 700],
          [10, 'Vikram Shah', null, 1200],
          [11, 'Hari Kumar', 10, 1300],
          [12, 'Priya Sen', 11, 800],
          [13, 'Anil Joshi', 12, 650],
          [14, 'Sunita Rao', 13, 500],
          [15, 'Nisha Patel', 10, 1200],
        ],
      },
    },
    {
      id: 'ceo-alone',
      name: 'Only the CEO',
      why: 'A new company with nobody but the CEO has no subordinates, so the answer is empty and the CEO must not be listed.',
      rows: {
        employees: [[1, 'Farah Khan', null, 1800]],
      },
    },
  ],
  orderMatters: true,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['subordinate_id', 'subordinate_name', 'hierarchy_level', 'salary_difference'],
      rows: [[2, 'Arjun Rao', 1, -1100], [3, 'Divya Menon', 1, -1000], [4, 'Karthik Pillai', 2, -1600], [5, 'Lakshmi Nair', 2, -1550], [6, 'Rahul Das', 3, -1900]],
    },
    'deep-chain': {
      columns: ['subordinate_id', 'subordinate_name', 'hierarchy_level', 'salary_difference'],
      rows: [[11, 'Hari Kumar', 1, 100], [15, 'Nisha Patel', 1, 0], [12, 'Priya Sen', 2, -400], [8, 'Gita Bose', 3, -500], [13, 'Anil Joshi', 3, -550], [14, 'Sunita Rao', 4, -700]],
    },
    'ceo-alone': {
      columns: ['subordinate_id', 'subordinate_name', 'hierarchy_level', 'salary_difference'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Declares a recursive named result, chain, that will hold everyone reachable from the CEO.',
      why: 'The tree can be any depth, and only recursion can follow reporting lines without knowing the depth in advance.',
      how: 'In the sample chain ends up with six rows: Meera at level 0 and five people below her.',
      alternatives: 'A fixed number of self-joins handles only a fixed depth; a recursive CTE handles every depth.',
      tradeoff: 'Recursion is powerful but cannot be drawn by Odyssey’s single-SELECT trace.',
      when: 'Org charts, category trees, bill-of-materials and any parent-child walk.',
    },
    {
      line: 2,
      what: 'The anchor row: picks the starting person’s id, name, salary and level 0.',
      why: 'The walk starts at the CEO, who is level 0 so that direct reports become level 1.',
      how: 'Meera Iyer enters chain as (1, Meera Iyer, 2500, 0).',
      alternatives: 'Starting at the CEO’s direct reports with level 1 also works and removes the need to drop level 0 later.',
      tradeoff: 'Starting at the CEO is the most natural reading of “below the CEO”.',
      when: 'Every recursive CTE needs a non-recursive starting row set.',
    },
    {
      line: 3,
      what: 'Reads the staff table for the anchor.',
      why: 'The CEO is one of the staff rows.',
      how: 'Six rows are read in the sample; the next line keeps one.',
      alternatives: 'A separate table of executives would be needed if the CEO were stored elsewhere.',
      tradeoff: 'One table for everyone keeps the tree self-referencing and simple.',
      when: 'Hierarchies stored as a self-referencing table.',
    },
    {
      line: 4,
      what: 'Keeps only the person with no manager: the CEO.',
      why: 'The CEO is the root of the reporting tree.',
      how: 'Only Meera’s manager_id is NULL.',
      alternatives: '`manager_id = null` never matches, because nothing equals NULL; IS NULL is required.',
      tradeoff: 'IS NULL relies on exactly one root; two roots would start two trees.',
      when: 'Finding the roots of a tree.',
    },
    {
      line: 5,
      what: 'Joins the anchor to the rows the recursive step keeps producing.',
      why: 'UNION ALL appends each new level without the cost of checking for duplicates.',
      how: 'Level 0 is followed by level 1 (Arjun, Divya), then level 2, then level 3.',
      alternatives: 'UNION would remove duplicates and can stop a cycle, but costs a comparison per row.',
      tradeoff: 'UNION ALL is faster; it relies on the data being a real tree with no cycles.',
      when: 'Tree walks where each node is reached once.',
    },
    {
      line: 6,
      what: 'The recursive step: for each found person, returns their reports one level deeper.',
      why: 'A report’s level is their manager’s level plus 1.',
      how: 'From Arjun (level 1) it produces Karthik and Lakshmi at level 2.',
      alternatives: 'Carrying a path string (for example 1/2/4) as well would show the whole reporting line.',
      tradeoff: 'Carrying only the level keeps each row small.',
      when: 'Computing depth while walking a hierarchy.',
    },
    {
      line: 7,
      what: 'Reads the staff table again as e, the candidates for the next level.',
      why: 'The next level consists of staff whose manager is already in chain.',
      how: 'All six staff rows are candidates at each step.',
      alternatives: 'An index on manager_id makes this lookup fast on a large company.',
      tradeoff: 'Each step scans or probes staff once per level.',
      when: 'The recursive member of any parent-child walk.',
    },
    {
      line: 8,
      what: 'Matches each candidate to a manager already found in the previous step.',
      why: 'Only people whose manager is in chain are below the CEO.',
      how: 'Rahul (manager 4) is matched once Karthik (4) has been found at level 2.',
      alternatives: 'Swapping the condition to c.manager_id = e.employee_id would walk upwards towards the CEO instead.',
      tradeoff: 'The direction of this condition decides whether the walk goes down or up the tree.',
      when: 'Choosing direction in a hierarchy walk.',
    },
    {
      line: 10,
      what: 'Returns each person’s staff number as subordinate_id.',
      why: 'The output names the people below the CEO.',
      how: 'Arjun Rao’s row shows his staff number, 2.',
      alternatives: 'Returning the manager_id as well would show who each person reports to.',
      tradeoff: 'The question asks only for the subordinate’s own id.',
      when: 'Listing nodes found by a walk.',
    },
    {
      line: 11,
      what: 'Returns the person’s name as subordinate_name.',
      why: 'Names make the report readable.',
      how: 'Arjun’s row shows Arjun Rao.',
      alternatives: 'Joining back to employees for the name would work, but chain already carries it.',
      tradeoff: 'Carrying the name through the recursion avoids a second join.',
      when: 'Hierarchy reports for people to read.',
    },
    {
      line: 12,
      what: 'Returns how many levels below the CEO the person sits.',
      why: 'The question wants 1 for direct reports, 2 for their reports, and so on.',
      how: 'Rahul’s level is 3: Meera → Arjun → Karthik → Rahul.',
      alternatives: 'Counting the separators in a path string would give the same number more awkwardly.',
      tradeoff: 'A counter is exact and cheap.',
      when: 'Depth of any node in a tree or org chart.',
    },
    {
      line: 13,
      what: 'Subtracts the CEO’s salary from the person’s salary, as salary_difference.',
      why: 'The question compares each subordinate with the CEO, subordinate minus CEO.',
      how: 'Divya: 1500 - 2500 = -1000; Rahul: 600 - 2500 = -1900.',
      alternatives: 'Carrying the CEO’s salary down the recursion as an extra column avoids the subquery.',
      tradeoff: 'The scalar subquery is clear and runs once; it assumes exactly one CEO.',
      when: 'Comparing every row with one reference row.',
    },
    {
      line: 14,
      what: 'Reads the finished chain, calling it c.',
      why: 'The answer is built from the people the walk found.',
      how: 'Six rows in the sample, including the CEO.',
      alternatives: 'Reading employees directly would lose the computed level.',
      tradeoff: 'The CTE is read once here.',
      when: 'The final SELECT of any recursive CTE.',
    },
    {
      line: 15,
      what: 'Drops the CEO’s own level-0 row from the list.',
      why: 'The CEO is not their own subordinate.',
      how: 'Meera’s level-0 row is removed, leaving five people.',
      alternatives: 'WHERE c.manager_id IS NOT NULL would also work if chain carried manager_id.',
      tradeoff: 'Filtering on level states the intent directly.',
      when: 'Removing the root from a tree walk.',
    },
    {
      line: 16,
      what: 'Sorts by level, then by staff number, and ends the statement.',
      why: 'The question asks for hierarchy_level ascending, then subordinate_id ascending.',
      how: 'Level 1: 2, 3; level 2: 4, 5; level 3: 6.',
      alternatives: 'Ordering by a path string would list each manager’s team together instead.',
      tradeoff: 'Level order reads the org chart top to bottom.',
      when: 'Presenting a hierarchy level by level.',
    },
  ],
  alternatives: [
    {
      name: 'Start at the direct reports and carry the CEO’s salary',
      sql: `with recursive chain as (
  select e.employee_id, e.employee_name, e.salary, 1 as hierarchy_level, b.salary as ceo_salary
  from employees e
  join employees b on e.manager_id = b.employee_id
  where b.manager_id is null
  union all
  select e.employee_id, e.employee_name, e.salary, c.hierarchy_level + 1, c.ceo_salary
  from employees e
  join chain c on e.manager_id = c.employee_id
)
select employee_id as subordinate_id, employee_name as subordinate_name, hierarchy_level,
       salary - ceo_salary as salary_difference
from chain
order by hierarchy_level, employee_id;`,
      verdict: 'equivalent',
      explanation: 'The anchor is the CEO’s direct reports at level 1, and the CEO’s salary travels down every row, so no filter and no subquery are needed at the end.',
      readability: 'A little more to read in the anchor, simpler at the end.',
      performance: 'Avoids the scalar subquery; otherwise the same walk.',
      prefer: 'Either; the reference follows the “start at the CEO” reading more closely.',
    },
    {
      name: 'Direct reports only',
      sql: `select e.employee_id as subordinate_id, e.employee_name as subordinate_name, 1 as hierarchy_level,
       e.salary - b.salary as salary_difference
from employees e
join employees b on e.manager_id = b.employee_id
where b.manager_id is null
order by e.employee_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'deep-chain'],
      explanation: 'A single self-join reaches only level 1, so everyone further down is missing.',
      readability: 'Simple, and drawable, but answers a smaller question.',
      performance: 'One join, no recursion.',
      prefer: 'The reference: the question includes indirect reports at any depth.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting RECURSIVE',
      sql: `with chain as (
  select employee_id, employee_name, salary, 0 as hierarchy_level
  from employees
  where manager_id is null
  union all
  select e.employee_id, e.employee_name, e.salary, c.hierarchy_level + 1
  from employees e
  join chain c on e.manager_id = c.employee_id
)
select employee_id as subordinate_id, employee_name as subordinate_name, hierarchy_level, salary
from chain
where hierarchy_level > 0;`,
      errorPattern: 'relation "chain" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`join chain c` inside the CTE’s own definition.',
      why: 'Without RECURSIVE a CTE cannot refer to itself, so chain is not yet a known table.',
      diagnose: 'An error saying relation "chain" does not exist, pointing inside the CTE.',
      fix: 'Write WITH RECURSIVE.',
      prevent: 'Any CTE that names itself needs RECURSIVE, in PostgreSQL and MySQL alike.',
    },
    {
      name: 'Subtracting the wrong way round',
      sql: `with recursive chain as (
  select employee_id, employee_name, salary, 0 as hierarchy_level
  from employees
  where manager_id is null
  union all
  select e.employee_id, e.employee_name, e.salary, c.hierarchy_level + 1
  from employees e
  join chain c on e.manager_id = c.employee_id
)
select c.employee_id as subordinate_id,
       c.employee_name as subordinate_name,
       c.hierarchy_level,
       (select salary from employees where manager_id is null) - c.salary as salary_difference
from chain c
where c.hierarchy_level > 0
order by c.hierarchy_level, c.employee_id;`,
      errorPattern: null,
      differsOn: ['sample', 'deep-chain'],
      what: 'No error; every gap has the wrong sign.',
      where: 'The salary_difference expression.',
      why: 'The question asks for subordinate minus CEO, so people who earn less must show negative numbers.',
      diagnose: 'Someone earning less than the CEO shows a positive gap.',
      fix: 'Write c.salary - (CEO salary).',
      prevent: 'Read “A minus B” literally and check one row by hand.',
    },
    {
      name: 'Keeping the CEO in the list',
      sql: `with recursive chain as (
  select employee_id, employee_name, salary, 0 as hierarchy_level
  from employees
  where manager_id is null
  union all
  select e.employee_id, e.employee_name, e.salary, c.hierarchy_level + 1
  from employees e
  join chain c on e.manager_id = c.employee_id
)
select c.employee_id as subordinate_id,
       c.employee_name as subordinate_name,
       c.hierarchy_level,
       c.salary - (select salary from employees where manager_id is null) as salary_difference
from chain c
order by c.hierarchy_level, c.employee_id;`,
      errorPattern: null,
      differsOn: ['sample', 'deep-chain', 'ceo-alone'],
      what: 'No error; the CEO appears at level 0 with a gap of 0.',
      where: 'The missing `where c.hierarchy_level > 0`.',
      why: 'The anchor row is part of chain, so it is listed unless it is filtered out.',
      diagnose: 'A level-0 row in a list of subordinates.',
      fix: 'Filter out level 0.',
      prevent: 'Ask whether the root belongs in the answer every time you write a tree walk.',
    },
  ],
  experiments: [
    {
      name: 'Hire someone under Rahul',
      hypothesis: 'A new person reporting to Rahul appears at level 4, without any change to the query.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employees (employee_id, employee_name, manager_id, salary) values (7, 'Sneha Kulkarni', 6, 450)"],
      why: 'The recursion takes one more step: Rahul is in chain, so his report joins at level 3 + 1.',
      conclusion: 'A recursive CTE follows the data to whatever depth it has.',
      changesResult: true,
    },
    {
      name: 'Move Rahul to Lakshmi’s team',
      hypothesis: 'Rahul still sits two levels below a level-1 manager, so his row does not change.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update employees set manager_id = 5 where employee_id = 6'],
      why: 'Lakshmi is level 2 like Karthik, so Rahul stays at level 3 with the same salary gap.',
      conclusion: 'The level depends on depth, not on which branch a person is in.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A logistics company’s HR team wants a list of everyone who reports, directly or through others, to the CEO, how far down they sit and how their pay compares with the CEO’s.',
    statement: 'Return subordinate_id, subordinate_name, hierarchy_level (1 for people reporting straight to the CEO, 2 for their reports, and so on) and salary_difference (the person’s salary minus the CEO’s) for every person below the CEO. The CEO is the one person with no manager and is not listed. Order by hierarchy_level, then subordinate_id.',
    objective: 'Walk a reporting tree of unknown depth with WITH RECURSIVE, carrying a level counter.',
    assumptions: ['There is exactly one CEO, the only row with manager_id NULL.', 'Reporting lines form a tree: no cycles.', 'Every manager_id refers to an existing employee.'],
    intuition: 'Start with the CEO at level 0; repeatedly add the people whose manager was found in the last step, one level deeper, until no one new is found.',
    construction: ['Anchor: the CEO at level 0.', 'Recursive step: staff whose manager is in chain, at level + 1.', 'Combine with UNION ALL.', 'Drop level 0 and compute salary minus the CEO’s salary.', 'Order by level, then id.'],
    processing: 'Anchor SELECT → repeat the recursive SELECT on the newest rows until it returns none → final SELECT FROM chain → WHERE level > 0 → ORDER BY level, id.',
    complexity: 'Each level is one join between the newest rows and staff: O(n) per level with an index on manager_id, O(n × depth) at worst.',
    mistakes: ['Writing WITH without RECURSIVE.', 'Leaving the CEO in the list.', 'Subtracting CEO minus subordinate.', 'Using a fixed number of self-joins, which misses deeper levels.'],
    hints: ['Who has no manager?', 'If Arjun is level 1, what level are his reports?', 'How do you stop the CEO appearing at the end?'],
    edgeCases: ['A chain deeper than three levels.', 'Someone earning more than the CEO: positive gap.', 'Someone earning the same: gap 0.', 'Only the CEO: empty.'],
    postgresNotes: ['WITH RECURSIVE works the same in PostgreSQL and MySQL 8; MySQL 5.7 has no CTEs at all.', 'In PostgreSQL the anchor’s column types fix the CTE’s types, so a level written as 0 stays integer through the recursion.'],
    practice: 'Add each person’s direct manager’s name, and list only people at level 2 or deeper.',
  },
};
