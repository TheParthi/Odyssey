import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e1.employee_id
from employees e1
join employees e2 on e2.employee_id = e1.manager_id
join employees e3 on e3.employee_id = e2.manager_id
where e3.manager_id = 1
  and e1.employee_id <> 1
order by e1.employee_id;`;

const RECURSIVE_FORM = `with recursive chain as (
  select employee_id
  from employees
  where manager_id = 1 and employee_id <> 1
  union all
  select e.employee_id
  from employees e
  join chain c on e.manager_id = c.employee_id
)
select employee_id
from chain
order by employee_id;`;

export const headReportsThreeLevels: SqlProblemDef = {
  id: 'head-reports-three-levels',
  title: 'Everyone under the head of the company',
  catalogueIds: ['lc1270'],
  interpreted: false,
  area: 11,
  concepts: ['a self-join walking up the management chain', 'the head managing themselves makes shallow chains reach 1 too', 'a fixed depth replaces recursion when depth is bounded', 'inner joins drop NULL managers', 'WITH RECURSIVE as the general version'],
  tables: [
    {
      name: 'employees',
      meaning: 'Staff of a small architecture studio. Employee 1 is the head of the company and is recorded as their own manager. No one is more than three managers away from the head.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Employee number; 1 is the head of the company.' },
        { name: 'employee_name', type: 'text', meaning: 'The employee’s name.' },
        { name: 'manager_id', type: 'integer', nullable: true, references: 'employees.employee_id', meaning: 'The employee’s direct manager; the head’s is 1, and NULL for people outside the reporting structure (such as an external advisor).' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Employees 2 and 3 report to the head directly, 4 through 2, and 5 through 4 and 2 (the deepest allowed). Employee 7 belongs to employee 8, who manages themselves, and 10 reports to advisor 9, who has no manager.',
      rows: {
        employees: [
          [1, 'Meera', 1],
          [2, 'Arjun', 1],
          [3, 'Kavya', 1],
          [4, 'Rohan', 2],
          [5, 'Divya', 4],
          [7, 'Ishaan', 8],
          [8, 'Neha', 8],
          [9, 'Tara', null],
          [10, 'Vikram', 9],
        ],
      },
    },
    {
      id: 'single-chain-and-nulls',
      name: 'One long chain and a chain with no head',
      why: 'Employees 2, 3 and 4 form a single line under the head, with 4 exactly three managers away. Employees 11 to 14 form an equally long chain that ends in a NULL manager, and none of them may appear.',
      rows: {
        employees: [
          [1, 'Lakshmi', 1],
          [2, 'Pranav', 1],
          [3, 'Sneha', 2],
          [4, 'Gautam', 3],
          [11, 'Asha', null],
          [12, 'Karthik', 11],
          [13, 'Nila', 12],
          [14, 'Dev', 13],
        ],
      },
    },
    {
      id: 'head-alone',
      name: 'Nobody reports to the head',
      why: 'The head is the only person in the head’s structure; the other two staff hang under an external advisor, so the answer is empty.',
      rows: {
        employees: [
          [1, 'Revathi', 1],
          [20, 'Manoj', null],
          [21, 'Selvi', 20],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id'],
      rows: [[2], [3], [4], [5]],
    },
    'single-chain-and-nulls': {
      columns: ['employee_id'],
      rows: [[2], [3], [4]],
    },
    'head-alone': {
      columns: ['employee_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the employee number of each person found under the head.',
      why: 'The answer is a single column of employee ids, one per person reporting to the head.',
      how: 'In the sample the ids returned are 2, 3, 4 and 5.',
      alternatives: 'Adding e1.employee_name would make the list easier to read but is not asked for.',
      tradeoff: 'Only e1 is the person being reported; e2 and e3 are just steps up the chain.',
      when: 'Hierarchy questions that ask “who is under X”.',
    },
    {
      line: 2,
      what: 'Reads every employee as the person being checked, called `e1`.',
      why: 'Each employee is a candidate; the joins then climb from them towards the top.',
      how: 'The sample has nine employees, each tried as e1.',
      alternatives: 'Starting from the head and joining downwards also works but needs a different join direction per level.',
      tradeoff: 'Climbing upwards from each employee keeps every join the same shape.',
      when: 'Walking a parent-pointer hierarchy from the leaves.',
    },
    {
      line: 3,
      what: 'Joins each employee to their manager, called `e2`.',
      why: 'This is the first step up the chain.',
      how: 'Employee 5’s manager is 4, so e2 is Rohan; employee 10’s manager is 9.',
      alternatives: 'A LEFT JOIN would keep people without a manager, who can never reach the head anyway.',
      tradeoff: 'An inner join silently drops NULL managers, which is exactly what is wanted here.',
      when: 'Each level of a fixed-depth hierarchy walk.',
    },
    {
      line: 4,
      what: 'Joins that manager to their own manager, called `e3`.',
      why: 'The second step up; together with e3’s manager this covers three levels above e1.',
      how: 'Employee 5 → 4 → 2, so e3 is Arjun. Employee 10 → 9 → (NULL) has no e3 and is dropped.',
      alternatives: 'More joins would reach deeper levels; WITH RECURSIVE reaches any depth.',
      tradeoff: 'A fixed number of joins is fast and simple but only correct because the depth is bounded.',
      when: 'Hierarchies with a known maximum depth.',
    },
    {
      line: 5,
      what: 'Keeps chains whose third step up is the head.',
      why: 'Because the head is their own manager, a chain that reaches 1 early keeps landing on 1.',
      how: 'Employee 2 → 1 → 1, and e3 (the head) has manager_id 1. Employee 7 → 8 → 8 has e3.manager_id 8 and is dropped.',
      alternatives: 'Testing e1.manager_id = 1 or e2.manager_id = 1 or e3.manager_id = 1 says the same without relying on the self-loop.',
      tradeoff: 'The single test is short but depends on the head being recorded as their own manager.',
      when: 'Fixed-depth hierarchy checks with a self-managed root.',
    },
    {
      line: 6,
      what: 'Removes the head from the result.',
      why: 'The head reports to themselves, so they would otherwise match their own chain.',
      how: 'Employee 1 → 1 → 1 passes line 5, and this line removes it.',
      alternatives: 'e1.employee_id > 1 works too while the head is employee 1.',
      tradeoff: '<> 1 states “not the head” exactly.',
      when: 'Excluding the root of a self-referencing hierarchy.',
    },
    {
      line: 7,
      what: 'Sorts the ids and ends the statement.',
      why: 'Any order is accepted; ascending ids make the result easy to check.',
      how: 'Returns 2, 3, 4, 5 in the sample.',
      alternatives: 'Leaving ORDER BY out is allowed, since the problem does not fix an order.',
      tradeoff: 'A stable order costs a tiny sort and helps when comparing by eye.',
      when: 'Presenting lists of ids where any order is accepted.',
    },
  ],
  alternatives: [
    {
      name: 'WITH RECURSIVE down from the head',
      sql: RECURSIVE_FORM,
      verdict: 'equivalent',
      explanation: 'Starts from the head’s direct reports (excluding the head’s self-loop) and repeatedly adds the reports of everyone already found, to any depth.',
      readability: 'Expresses “directly or indirectly” in general, not just for three levels.',
      performance: 'One pass per level; fine for company-sized hierarchies.',
      prefer: 'This whenever the depth is not guaranteed; the joins when it is and the query must be traced.',
    },
    {
      name: 'Only two levels of joins',
      sql: `select e1.employee_id
from employees e1
join employees e2 on e2.employee_id = e1.manager_id
where e2.manager_id = 1
  and e1.employee_id <> 1
order by e1.employee_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'single-chain-and-nulls'],
      explanation: 'It only reaches people at most two managers from the head, so Divya (sample) and Gautam (single chain), three managers away, are lost.',
      readability: 'Shorter, and right for shallow companies only.',
      performance: 'One join fewer.',
      prefer: 'The reference: the company allows chains of three managers.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting to exclude the head',
      sql: `select e1.employee_id
from employees e1
join employees e2 on e2.employee_id = e1.manager_id
join employees e3 on e3.employee_id = e2.manager_id
where e3.manager_id = 1
order by e1.employee_id;`,
      errorPattern: null,
      differsOn: ['sample', 'single-chain-and-nulls', 'head-alone'],
      what: 'No error, but employee 1 appears in every result, even when nobody reports to the head.',
      where: 'The WHERE clause has no `e1.employee_id <> 1`.',
      why: 'The head is their own manager, so 1 → 1 → 1 satisfies e3.manager_id = 1.',
      diagnose: 'Look for the head’s own id in a list of their reports.',
      fix: 'Add `and e1.employee_id <> 1`.',
      prevent: 'Whenever a root points to itself, check whether it matches its own conditions.',
    },
    {
      name: 'Recursive CTE without RECURSIVE',
      sql: `with chain as (
  select employee_id from employees where manager_id = 1 and employee_id <> 1
  union all
  select e.employee_id from employees e join chain c on e.manager_id = c.employee_id
)
select employee_id from chain;`,
      errorPattern: 'relation "chain" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The CTE refers to itself, but it is declared with plain WITH.',
      why: 'Without the RECURSIVE keyword a CTE cannot see its own name, so `chain` is unknown inside it.',
      diagnose: 'The error says the CTE’s own name does not exist.',
      fix: 'Write `with recursive chain as (…)`.',
      prevent: 'Any CTE that mentions itself needs WITH RECURSIVE.',
    },
  ],
  experiments: [
    {
      name: 'A new hire under Kavya',
      hypothesis: 'Adding employee 11 managed by employee 3 adds 11 to the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employees (employee_id, employee_name, manager_id) values (11, 'Rahul', 3)"],
      why: 'Employee 11 → 3 → 1, and e3 is the head with manager_id 1.',
      conclusion: 'Any chain of up to three managers reaches the head and is found.',
      changesResult: true,
    },
    {
      name: 'A hire four levels down is missed',
      hypothesis: 'Adding employee 12 under Divya (four managers from the head) does not change the result.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employees (employee_id, employee_name, manager_id) values (12, 'Priya', 5)"],
      why: 'Employee 12 → 5 → 4 → 2: e3 is Rohan, whose manager is 2, not 1, so 12 is not found.',
      conclusion: 'The fixed-depth join is correct only while the three-manager guarantee holds; beyond it, use WITH RECURSIVE.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A small architecture studio is moving to a new payroll system and must list everyone who sits under the head of the company, directly or through their managers.',
    statement: 'Employee 1 is the head of the company and is recorded as their own manager. Return the employee_id of every other employee who reports to the head directly or indirectly. No employee is more than three managers away from the head. Any order is accepted.',
    objective: 'Walk a self-referencing hierarchy a fixed number of levels with self-joins, and see why the head’s self-loop makes one test enough.',
    assumptions: ['The head’s manager_id is 1.', 'No reporting chain has more than three managers between an employee and the head (inclusive of the head).', 'People outside the structure have a NULL manager or belong to another self-managed root.'],
    intuition: 'From each employee, step up to their manager, then to that manager’s manager, then look at who manages them. If it is the head, the employee is in. Because the head manages themselves, short chains keep stepping onto the head.',
    construction: ['Take each employee as e1.', 'Join e2 = e1’s manager.', 'Join e3 = e2’s manager.', 'Keep rows where e3’s manager is 1.', 'Exclude the head.'],
    processing: 'FROM employees e1 → JOIN e2 (manager) → JOIN e3 (manager’s manager) → WHERE e3.manager_id = 1 AND not the head → SELECT employee_id → ORDER BY.',
    complexity: 'Two key lookups per employee: O(n) with the primary-key index, O(n²) at worst without one.',
    mistakes: ['Keeping the head in the result.', 'Stopping at two levels.', 'Forgetting RECURSIVE in the CTE version.', 'Using LEFT JOIN and then being confused by NULL chains.'],
    hints: ['What is the head’s manager_id, and what happens if you step up from the head?', 'How many joins does it take to reach three managers up?', 'Why does an employee with a NULL manager vanish from an inner join?'],
    edgeCases: ['Direct reports of the head.', 'Exactly three managers away.', 'A chain ending in a NULL manager.', 'Another self-managed root.', 'Nobody under the head: empty.'],
    postgresNotes: ['PostgreSQL and MySQL 8 both support WITH RECURSIVE; PostgreSQL requires the keyword whenever a CTE refers to itself.', 'A foreign key from manager_id to employee_id is allowed even when the head points to their own row.'],
    practice: 'Also return how many managers separate each employee from the head (1, 2 or 3).',
  },
};
