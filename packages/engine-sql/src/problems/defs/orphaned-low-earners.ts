import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.employee_id
from employees e
left join employees m on m.employee_id = e.manager_id
where e.salary < 30000 and e.manager_id is not null and m.employee_id is null
order by e.employee_id;`;

export const orphanedLowEarners: SqlProblemDef = {
  id: 'orphaned-low-earners',
  title: 'Low earners whose manager has left',
  catalogueIds: ['lc1978', 'tuf73'],
  interpreted: false,
  area: 11,
  concepts: ['self LEFT JOIN as an anti-join', 'NULL meaning “no manager” vs “manager gone”', 'NOT IN'],
  tables: [
    {
      name: 'employees',
      meaning: 'Current employees. When a manager leaves, their row is deleted but their reports keep the old manager_id.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Employee number.' },
        { name: 'name', type: 'text', meaning: 'Name.' },
        { name: 'manager_id', type: 'integer', nullable: true, meaning: 'The manager’s employee_id, possibly of someone who has left; NULL for someone who never had a manager.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Joziah earns under 30,000 and his manager 6 is gone: reported. Kalel earns under 30,000 but his manager 11 is still here. Noor earns under 30,000 but has no manager at all, which is not the same as a manager who left.',
      rows: {
        employees: [
          [3, 'Mila', 9, 60301],
          [12, 'Antonella', null, 31000],
          [13, 'Emery', null, 67084],
          [1, 'Kalel', 11, 21241],
          [9, 'Mikaela', null, 50937],
          [11, 'Joziah', 6, 28485],
          [14, 'Noor', null, 20000],
        ],
      },
    },
    {
      id: 'all-managed',
      name: 'Every manager still here',
      why: 'Every manager_id points at a current employee, so the answer is empty.',
      rows: {
        employees: [
          [1, 'Ana', null, 90000],
          [2, 'Bo', 1, 15000],
        ],
      },
    },
    {
      id: 'two-left',
      name: 'Managers left people behind',
      why: 'Managers 40 and 41 have left. Cy and Di earn under 30,000 and qualify; Ed earns exactly 30,000, which is not under.',
      rows: {
        employees: [
          [5, 'Cy', 40, 25000],
          [6, 'Di', 41, 29999],
          [7, 'Ed', 40, 30000],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: { columns: ['employee_id'], rows: [[11]] },
    'all-managed': { columns: ['employee_id'], rows: [] },
    'two-left': { columns: ['employee_id'], rows: [[5], [6]] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the id of each qualifying employee.',
      why: 'The question asks only for ids, in ascending order.',
      how: 'e is the employee being checked; m would be their manager.',
      alternatives: 'Return `e.name` and `e.manager_id` too, to show whose manager is missing.',
      tradeoff: 'Extra columns help a follow-up; the question wants ids.',
      when: 'Producing a work list for HR to act on.',
    },
    {
      line: 2,
      what: 'Reads the employees, under the name e.',
      why: 'These are the people being checked.',
      how: 'Every employee is a candidate and goes into the join.',
      alternatives: 'There is no other table: managers are employees too.',
      tradeoff: 'A hierarchy in one table always needs a self-join or a subquery.',
      when: 'Self-referencing tables such as staff hierarchies.',
    },
    {
      line: 3,
      what: 'Looks up each employee’s manager in the same table, keeping the employee if no manager row is found.',
      why: 'An employee whose manager left has a manager_id that matches no current row.',
      how: 'LEFT JOIN gives NULL manager columns both when manager_id is NULL and when it points at nobody.',
      alternatives: '`where e.manager_id not in (select employee_id from employees)` asks the same question.',
      tradeoff: 'The join shows the missing manager as NULLs; NOT IN states the rule directly but has a NULL trap if the list can contain NULL.',
      when: 'Finding dangling references.',
    },
    {
      line: 4,
      what: 'Keeps low earners who had a manager whose row is now missing.',
      why: 'Three conditions: salary under 30,000; a manager_id was recorded; no current employee has that id.',
      how: '`e.manager_id is not null` separates Noor (never had a manager) from Joziah (manager gone); `m.employee_id is null` keeps only failed lookups.',
      alternatives: 'Move the salary test into a subquery of low earners first.',
      tradeoff: 'One WHERE with three conditions is compact; each must be there.',
      when: 'Anti-joins where the reference column itself can be NULL.',
    },
    {
      line: 5,
      what: 'Sorts by employee id and ends the statement.',
      why: 'The question asks for ids in ascending order.',
      how: 'Ascending e.employee_id, applied to the surviving rows.',
      alternatives: 'Sort by salary to see the lowest paid first.',
      tradeoff: 'Id order is what is asked; salary order would be a ranking.',
      when: 'Any list of ids read by a person.',
    },
  ],
  alternatives: [
    {
      name: 'NOT IN',
      sql: `select employee_id
from employees
where salary < 30000 and manager_id not in (select employee_id from employees)
order by employee_id;`,
      verdict: 'equivalent',
      explanation: 'For a NULL manager_id, NOT IN gives unknown and the row is dropped — so Noor is excluded without an explicit IS NOT NULL. The subquery list itself has no NULLs, because employee_id is a key.',
      readability: 'Short and close to the wording of the question.',
      performance: 'Fine for small tables; NOT EXISTS usually plans better on large ones.',
      prefer: 'Either; know why NULL manager_ids disappear here.',
    },
  ],
  debugging: [
    {
      name: 'No-manager counted as manager-left',
      sql: `select e.employee_id
from employees e
left join employees m on m.employee_id = e.manager_id
where e.salary < 30000 and m.employee_id is null
order by e.employee_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; Noor, who never had a manager, is reported.',
      where: 'WHERE: `e.manager_id is not null` is missing.',
      why: 'The LEFT JOIN also produces NULLs when manager_id itself is NULL.',
      diagnose: 'Check a low earner with no manager at all.',
      fix: 'Add `and e.manager_id is not null`.',
      prevent: 'Ask what NULL means in the reference column before writing an anti-join.',
    },
    {
      name: 'Unqualified id',
      sql: `select employee_id
from employees e
left join employees m on m.employee_id = e.manager_id;`,
      errorPattern: 'column reference "employee_id" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: 'The select list: `employee_id`.',
      why: 'Both copies of the table have an employee_id.',
      diagnose: 'In a self-join every column name exists twice.',
      fix: 'Write `e.employee_id`.',
      prevent: 'Qualify every column in a self-join.',
    },
  ],
  experiments: [
    {
      name: 'Who has a missing manager?',
      hypothesis: 'Without the salary test, the lookup failures are Joziah and the people with no manager.',
      caseId: 'sample',
      before: `select e.employee_id, e.manager_id, m.employee_id as found
from employees e
left join employees m on m.employee_id = e.manager_id
where m.employee_id is null
order by e.employee_id;`,
      after: REFERENCE,
      why: 'The NULL manager_ids and the dangling one look alike after the join; the other conditions tell them apart.',
      conclusion: 'A LEFT JOIN miss can mean “nothing to look up” or “looked up and not found”.',
      changesResult: true,
    },
    {
      name: 'Manager 6 returns',
      hypothesis: 'Re-hiring employee 6 removes Joziah from the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employees (employee_id, name, manager_id, salary) values (6, 'Rehan', null, 70000)"],
      why: 'Joziah’s manager_id now matches a current employee.',
      conclusion: 'The answer depends on who is in the table now.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'HR wants to find low-paid staff who were left without a manager when their manager quit, so someone can take them over.',
    statement: 'Return the ids, in ascending order, of employees earning under 30,000 whose manager_id refers to someone who is no longer an employee.',
    objective: 'Find dangling references with a self LEFT JOIN, distinguishing a NULL reference from a broken one.',
    assumptions: ['A departed manager’s row is deleted.', 'manager_id is NULL only for people who never had a manager.'],
    intuition: 'Look up each low earner’s manager; keep those whose lookup fails although there was something to look up.',
    construction: ['Self LEFT JOIN on manager_id.', 'Keep failed lookups (m.employee_id is null).', 'Exclude NULL manager_ids.', 'Keep salary < 30000.'],
    processing: 'Logically: FROM employees e → LEFT JOIN employees m on the manager id → WHERE salary, manager_id present, manager missing → SELECT id → ORDER BY id.',
    complexity: 'One self-join: O(n log n) or a hash join.',
    mistakes: ['Treating NULL manager_id as a departed manager.', 'Using <= 30000.', 'Unqualified column names.'],
    hints: ['What does the join produce for Noor? For Joziah?', 'How do you tell those two cases apart?'],
    edgeCases: ['No manager at all is not “manager left”.', 'Exactly 30,000 is not under 30,000.', 'Every manager present: empty answer.'],
    practice: 'Return every manager_id that points at nobody, once each.',
  },
};
