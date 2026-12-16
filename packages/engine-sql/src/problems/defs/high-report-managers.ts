import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select m.name
from employee m
join employee r on r.manager_id = m.id
group by m.id, m.name
having count(*) >= 5
order by m.name;`;

export const highReportManagers: SqlProblemDef = {
  id: 'high-report-managers',
  title: 'Managers with at least five direct reports',
  catalogueIds: ['tuf27', 'lc570'],
  interpreted: true,
  area: 10,
  concepts: ['self-join', 'GROUP BY the manager', 'HAVING count', 'grouping by key, not by name'],
  tables: [
    {
      name: 'employee',
      meaning: 'One row per employee. manager_id points to another row of the same table; it is NULL for someone with no manager.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'The employee.' },
        { name: 'name', type: 'text', meaning: 'Their name. Two employees can share one.' },
        { name: 'department', type: 'text', meaning: 'Their department.' },
        { name: 'manager_id', type: 'integer', nullable: true, references: 'employee.id', meaning: 'Their direct manager, or NULL.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'John manages five people directly; Dan manages one. Only John qualifies.',
      rows: {
        employee: [
          [101, 'John', 'A', null],
          [102, 'Dan', 'A', 101],
          [103, 'James', 'A', 101],
          [104, 'Amy', 'A', 101],
          [105, 'Anne', 'A', 101],
          [106, 'Ron', 'B', 101],
          [107, 'Lia', 'B', 102],
        ],
      },
    },
    {
      id: 'same-name',
      name: 'Two managers called Sam',
      why: 'Two different Sams manage three people each. Grouped by name they would look like one manager with six.',
      rows: {
        employee: [
          [1, 'Sam', 'A', null],
          [2, 'Sam', 'B', null],
          [3, 'Ada', 'A', 1],
          [4, 'Bo', 'A', 1],
          [5, 'Cy', 'A', 1],
          [6, 'Di', 'B', 2],
          [7, 'Ed', 'B', 2],
          [8, 'Fay', 'B', 2],
        ],
      },
    },
    {
      id: 'flat',
      name: 'Small teams only',
      why: 'Nobody has five direct reports, so the answer is empty.',
      rows: {
        employee: [
          [1, 'Kim', 'A', null],
          [2, 'Lee', 'A', 1],
          [3, 'Max', 'A', 1],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['name'],
      rows: [['John']],
    },
    'same-name': {
      columns: ['name'],
      rows: [],
    },
    flat: {
      columns: ['name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the name of each manager who qualifies.',
      why: 'The question asks for the managers’ names.',
      how: 'After grouping there is one row per manager, so m.name has one value per group.',
      alternatives: 'Return m.id as well, so two managers with the same name can be told apart.',
      tradeoff: 'The name alone matches the question; the id makes the result unambiguous.',
      when: 'Reporting the entities that pass a rule.',
    },
    {
      line: 2,
      what: 'Reads employees in the role of manager, under the alias m.',
      why: 'The same table holds managers and their reports, so it is read twice with two names.',
      how: 'Aliases m and r let each copy be referred to separately. Nothing is copied: both read the same rows.',
      alternatives: 'There is no other table of managers; a self-join is the way to relate rows of one table.',
      tradeoff: 'Clear aliases (m for manager, r for report) keep a self-join readable.',
      when: 'Hierarchies stored in one table.',
    },
    {
      line: 3,
      what: 'Pairs each manager with each of their direct reports.',
      why: 'A report is a row whose manager_id is the manager’s id.',
      how: 'John (101) pairs with Dan, James, Amy, Anne and Ron: five rows. A manager with no reports has no pair, and the inner join drops them.',
      alternatives: 'A LEFT JOIN would keep managers with no reports, with a NULL report.',
      tradeoff: 'For “at least five”, managers with none never qualify, so the inner join is enough.',
      when: 'Relating parent and child rows of the same table.',
    },
    {
      line: 4,
      what: 'Makes one group per manager.',
      why: 'The count must be per manager, and two managers may share a name.',
      how: 'Grouping by the key m.id keeps the two Sams apart; m.name is added so it can be selected (it depends on the id).',
      alternatives: '`group by m.name` alone merges the two Sams into one group of six.',
      tradeoff: 'Grouping by the key is always correct; by name only when names are unique.',
      when: 'Any count per entity whose name may repeat.',
    },
    {
      line: 5,
      what: 'Keeps managers with five or more direct reports.',
      why: '“At least five” includes five.',
      how: 'count(*) counts the pairs in each group, which is the number of direct reports. HAVING is checked once per group, after grouping.',
      alternatives: '`count(r.id)` counts the same, since r.id is never NULL in an inner join.',
      tradeoff: 'count(*) is simplest here; count(column) matters only after an outer join.',
      when: 'A threshold on group size.',
    },
    {
      line: 6,
      what: 'Sorts the names, for readability only, and ends the statement.',
      why: 'An alphabetical list is easy to check by eye. The checker does not compare row order on this problem: the same rows in any order pass.',
      how: 'Applied to the surviving groups.',
      alternatives: 'Sort by the number of reports, largest first.',
      tradeoff: 'Alphabetical for lookup; by size for a ranking.',
      when: 'Lists of names a person will scan.',
    },
  ],
  alternatives: [
    {
      name: 'Grouped by name only',
      sql: `select m.name
from employee m
join employee r on r.manager_id = m.id
group by m.name
having count(*) >= 5
order by m.name;`,
      verdict: 'differs',
      differsOn: ['same-name'],
      explanation: 'The two Sams fall into one group of six reports and “Sam” is reported, though neither Sam has five.',
      readability: 'Shorter, and wrong as soon as names repeat.',
      performance: 'Same.',
      prefer: 'The reference: group by the key.',
    },
    {
      name: 'Count the reports first, by manager_id',
      sql: `select m.name
from employee r
join employee m on m.id = r.manager_id
group by m.id, m.name
having count(r.id) >= 5
order by m.name;`,
      verdict: 'equivalent',
      explanation: 'The same pairs, read from the report’s side. The join is symmetric, so the groups and counts are identical.',
      readability: 'Reads as “for each report, find the manager”.',
      performance: 'Same.',
      prefer: 'Either; pick the direction that reads like the question.',
    },
  ],
  debugging: [
    {
      name: 'Missing alias in a self-join',
      sql: `select name
from employee
join employee on manager_id = id
group by name
having count(*) >= 5;`,
      errorPattern: 'table name "employee" specified more than once',
      what: 'PostgreSQL refuses the statement.',
      where: 'The second `employee` in FROM.',
      why: 'Without aliases the two copies have the same name, so no column could say which copy it means.',
      diagnose: 'The message says the table name is used twice.',
      fix: 'Give each copy an alias: `employee m join employee r`.',
      prevent: 'Always alias both sides of a self-join.',
    },
    {
      name: 'Joined the wrong way round',
      sql: `select m.name
from employee m
join employee r on m.manager_id = r.id
group by m.id, m.name
having count(*) >= 5
order by m.name;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; it pairs each employee with their OWN manager, so every group has at most one row and nobody qualifies.',
      where: 'The ON condition: `m.manager_id = r.id`.',
      why: 'The direction of the condition decides who is the manager. Here m is the report, so the count is “how many managers do I have”: never more than one.',
      diagnose: 'Run the join without GROUP BY and read a few pairs aloud: “Dan is managed by John” should be r = Dan, m = John.',
      fix: '`r.manager_id = m.id`.',
      prevent: 'Name the aliases after their role and check one pair by hand.',
    },
  ],
  experiments: [
    {
      name: 'See every manager’s count',
      hypothesis: 'Without HAVING, every manager with at least one report appears with their count.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select m.name, count(*) as reports
from employee m
join employee r on r.manager_id = m.id
group by m.id, m.name
order by m.name;`,
      why: 'Dan appears with 1 report and John with 5.',
      conclusion: 'Drop HAVING to see what it is filtering.',
      changesResult: true,
    },
    {
      name: 'Dan gains reports',
      hypothesis: 'Moving four of John’s reports to Dan makes Dan qualify and John not.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update employee set manager_id = 102 where id in (103, 104, 105, 106)'],
      why: 'Dan now has Lia plus four more: five. John is left with Dan alone.',
      conclusion: 'The result follows the manager_id links, not the names.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'HR wants to find managers with at least five direct reports, to check whether their teams need splitting.',
    statement: 'Return the name of every employee who is the direct manager of at least five employees. The names may come in any order.',
    objective: 'Join a table to itself, then count and filter per manager with GROUP BY and HAVING.',
    assumptions: ['Direct reports only: a report’s reports do not count.', 'manager_id, when set, names an existing employee.'],
    intuition: 'Pair every manager with each person who reports to them, count the pairs per manager, keep the big counts.',
    construction: ['Alias the table twice: m and r.', 'Join on r.manager_id = m.id.', 'Group by m.id, m.name.', 'HAVING count(*) >= 5.', 'Select m.name; optionally sort it for readability (any order is accepted).'],
    processing: 'Logically: FROM employee m JOIN employee r (one pair per direct report) → GROUP BY manager → HAVING keeps groups of 5+ → SELECT name → ORDER BY name (for display only).',
    complexity: 'The join produces one row per employee with a manager; grouping is then about O(n log n).',
    mistakes: ['Reversing the join condition.', 'Grouping by name.', 'Forgetting the aliases.'],
    hints: ['Which row is the manager in “Dan reports to John”?', 'What do the two copies of the table need?', 'Could two managers share a name?'],
    edgeCases: ['Exactly five reports qualifies.', 'Two managers with the same name.', 'No large team: empty result.'],
    practice: 'List every manager with their number of direct reports, including managers with none (a LEFT JOIN and count(r.id)).',
  },
};
