import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.name as employee
from staff e
join staff m on m.id = e.manager_id
where e.salary > m.salary
order by e.name;`;

export const earningMoreThanManager: SqlProblemDef = {
  id: 'earning-more-than-manager',
  title: 'Employees earning more than their manager',
  catalogueIds: ['lc181'],
  interpreted: true,
  area: 11,
  concepts: ['self-join', 'table aliases', 'INNER JOIN drops unmatched rows', 'comparing two rows of one table'],
  tables: [
    {
      name: 'staff',
      meaning: 'One row per person at a small agency. A manager is also a member of staff.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'The person’s number.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary in whole rupees.' },
        { name: 'manager_id', type: 'integer', nullable: true, references: 'staff.id', meaning: 'Who they report to; NULL for the person at the top.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two people out-earn their manager; one reports to nobody; the rest earn less than their manager.',
      rows: {
        staff: [
          [1, 'Meera', 90000, null],
          [2, 'Arjun', 60000, 1],
          [3, 'Bina', 95000, 1],
          [4, 'Chirag', 40000, 2],
          [5, 'Divya', 65000, 2],
          [6, 'Esha', 30000, 3],
        ],
      },
    },
    {
      id: 'nobody',
      name: 'Nobody out-earns their manager',
      why: 'Salaries fall at every level, so the correct answer is empty.',
      rows: {
        staff: [
          [1, 'Meera', 90000, null],
          [2, 'Arjun', 60000, 1],
          [3, 'Chirag', 40000, 2],
        ],
      },
    },
    {
      id: 'ties',
      name: 'Equal pay',
      why: 'Farid earns exactly what his manager earns. “More than” is strict, so he is not in the answer — a `>=` slip shows up only here.',
      rows: {
        staff: [
          [1, 'Meera', 90000, null],
          [2, 'Farid', 90000, 1],
          [3, 'Gita', 91000, 1],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: { columns: ['employee'], rows: [['Bina'], ['Divya']] },
    nobody: { columns: ['employee'], rows: [] },
    ties: { columns: ['employee'], rows: [['Gita']] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the employee’s name, labelled `employee`.',
      why: 'Both copies of the table have a `name` column; `e.name` says which one — the employee, not the manager.',
      how: 'Each row reaching SELECT is a pair (employee, manager); this picks one value from the employee side. `as employee` names the output column.',
      alternatives: 'Select `e.name, m.name as manager, e.salary - m.salary as gap` to show the comparison that justified each row.',
      tradeoff: 'The alias makes the result self-describing; without it the column would be called `name` and the reader would not know whose name it is.',
      when: 'Every time two tables — or two copies of one — have a column with the same name.',
    },
    {
      line: 2,
      what: 'Reads `staff` and calls this copy `e`, for employee.',
      why: 'The question compares a person with another row of the SAME table, so the query needs two independent copies of it, each with its own name.',
      how: 'The alias `e` is the only way later clauses can refer to this copy. FROM starts with all six people.',
      alternatives: 'Spell it `from staff as e`; AS is optional for table aliases in PostgreSQL.',
      tradeoff: 'Short aliases keep the ON and WHERE lines readable; meaningful ones (`e`, `m`) keep them understandable. One-letter random aliases do neither.',
      when: 'Any self-join, and any query reading more than one table.',
    },
    {
      line: 3,
      what: 'Pairs each employee with their manager’s row: the copy `m` whose id equals the employee’s manager_id.',
      why: 'The manager’s salary lives in another row; joining brings it onto the same row as the employee’s, where the two can be compared.',
      how: 'INNER JOIN keeps only pairs where the condition is true. Meera’s manager_id is NULL, and `m.id = NULL` is unknown for every m, so Meera has no pair and is dropped — correctly: she has no manager to out-earn.',
      alternatives: 'A correlated subquery: `where e.salary > (select m.salary from staff m where m.id = e.manager_id)`.',
      tradeoff: 'The join makes the manager’s row available to SELECT too (to show their name); the subquery returns one value and nothing else. PostgreSQL often plans both the same way — compare the plans rather than assuming.',
      when: 'Hierarchies stored in one table: managers, parent categories, replies to comments.',
    },
    {
      line: 4,
      what: 'Keeps only the pairs where the employee earns strictly more.',
      why: 'That is the question. `>` rather than `>=`, because equal pay is not more.',
      how: 'WHERE runs on each joined pair. In the sample: Bina 95000 > Meera 90000 and Divya 65000 > Arjun 60000 survive; the other pairs fail.',
      alternatives: 'Put the comparison in the ON clause: `on m.id = e.manager_id and e.salary > m.salary`. For an INNER JOIN the result is the same.',
      tradeoff: 'Keeping the join condition (who is whose manager) in ON and the business rule (who earns more) in WHERE separates two different ideas. With a LEFT JOIN the two placements give different results.',
      when: 'Filtering on a comparison between columns of two joined rows.',
    },
    {
      line: 5,
      what: 'Sorts the names alphabetically, for readability only, and ends the statement.',
      why: 'A join returns rows in whatever order its algorithm produces them; a hash join and a nested loop can order the same pairs differently. An alphabetical list is easier to read, but the checker does not compare row order on this problem: the same names in any order pass.',
      how: 'Sorting happens after SELECT, on the final rows.',
      alternatives: 'Leave it out (still accepted), or `order by e.salary - m.salary desc` to list the biggest gap first.',
      tradeoff: 'An explicit order is what makes a result reproducible across engines and plans; it costs a sort that this question does not require.',
      when: 'Whenever the order of the output matters to its reader; optional here.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated subquery',
      sql: `select e.name as employee
from staff e
where e.salary > (select m.salary from staff m where m.id = e.manager_id)
order by e.name;`,
      verdict: 'equivalent',
      explanation: 'For each employee the subquery fetches their manager’s salary. For Meera it returns no row, which counts as NULL, and `salary > NULL` is unknown, so she is excluded — the same outcome as the inner join.',
      readability: 'Reads like the question (“salary greater than the manager’s salary”), but hides that a lookup happens per row.',
      performance: 'PostgreSQL may run the subquery once per employee. On six rows nothing is measurable; compare the plans on the page rather than trusting a rule of thumb.',
      prefer: 'The join, because it also lets you show the manager’s name and salary. Subqueries are outside the first-release curriculum; this one is here for comparison.',
    },
    {
      name: 'LEFT JOIN with the same WHERE',
      sql: `select e.name as employee
from staff e
left join staff m on m.id = e.manager_id
where e.salary > m.salary
order by e.name;`,
      verdict: 'equivalent',
      explanation: 'The LEFT JOIN keeps Meera with a NULL manager, but the WHERE then compares her salary with NULL, which is unknown, and removes her. The LEFT JOIN is undone by the WHERE.',
      readability: 'Misleading: a reader expects a LEFT JOIN to keep unmatched rows.',
      performance: 'Same work plus one row that is immediately filtered.',
      prefer: 'The inner join, which says what the query does.',
    },
    {
      name: 'Greater than or equal',
      sql: `select e.name as employee
from staff e
join staff m on m.id = e.manager_id
where e.salary >= m.salary
order by e.name;`,
      verdict: 'differs',
      differsOn: ['ties'],
      explanation: 'Includes Farid, who earns the same as his manager. The other two cases have no ties, so the slip is invisible there.',
      readability: 'One character away from the reference.',
      performance: 'Same.',
      prefer: 'The reference, which matches “more than”.',
    },
  ],
  debugging: [
    {
      name: 'Ambiguous column',
      sql: `select name
from staff e
join staff m on m.id = e.manager_id
where e.salary > m.salary;`,
      errorPattern: 'column reference "name" is ambiguous',
      what: 'PostgreSQL refuses to guess which `name` you mean.',
      where: 'The SELECT list, at `name`.',
      why: 'Both copies, `e` and `m`, have a `name` column; after the join every row has two.',
      diagnose: 'An “ambiguous” error names a column; look for it in every table of the FROM clause.',
      fix: 'Qualify it: `e.name`.',
      prevent: 'In any query with more than one table, qualify every column with its alias.',
    },
    {
      name: 'Self-join without aliases',
      sql: `select staff.name
from staff
join staff on staff.id = staff.manager_id;`,
      errorPattern: 'table name "staff" specified more than once',
      what: 'PostgreSQL refuses the FROM clause.',
      where: 'The second `staff` in the FROM clause.',
      why: 'Two copies of a table need two different names, or nothing else in the query could tell them apart.',
      diagnose: 'The message says exactly this: the same name used twice in FROM.',
      fix: 'Give each copy an alias: `from staff e join staff m on …`.',
      prevent: 'Alias every table in a self-join from the first draft.',
    },
    {
      name: 'Joining in the wrong direction',
      sql: `select e.name as employee
from staff e
join staff m on m.manager_id = e.id
where e.salary > m.salary
order by e.name;`,
      errorPattern: null,
      differsOn: ['sample', 'nobody', 'ties'],
      what: 'No error, but the wrong people: managers who earn more than one of their reports.',
      where: 'The ON condition: `m.manager_id = e.id` makes `m` the employee’s REPORT, not their manager.',
      why: 'Both directions are legal joins between the same columns; only the meaning differs, and PostgreSQL cannot know which one you meant.',
      diagnose: 'Select both names (`e.name, m.name`) and read a few pairs aloud: “m is e’s …?”',
      fix: 'The manager is the row whose id equals the employee’s manager_id: `m.id = e.manager_id`.',
      prevent: 'Name aliases after their role, and read the ON clause as a sentence.',
    },
  ],
  experiments: [
    {
      name: 'INNER JOIN or LEFT JOIN?',
      hypothesis: 'Switching to a LEFT JOIN keeps the person who has no manager, with NULLs where the manager’s columns would be.',
      caseId: 'sample',
      before: `select e.name as employee, m.name as manager
from staff e
join staff m on m.id = e.manager_id
order by e.name;`,
      after: `select e.name as employee, m.name as manager
from staff e
left join staff m on m.id = e.manager_id
order by e.name;`,
      why: 'An INNER JOIN keeps only pairs where ON is true; Meera has none. A LEFT JOIN keeps every left row and pads the missing right side with NULL.',
      conclusion: 'The join type decides what happens to rows with no partner — the most consequential choice in a join.',
      changesResult: true,
    },
    {
      name: 'Condition in ON or in WHERE (inner join)',
      hypothesis: 'For an INNER JOIN, moving the salary comparison from WHERE into ON changes nothing.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.name as employee
from staff e
join staff m on m.id = e.manager_id and e.salary > m.salary
order by e.name;`,
      why: 'An inner join keeps a pair only when the whole ON condition is true, and WHERE then keeps it only when its condition is true — the combined rule is the same.',
      conclusion: 'Same rows for an inner join. Try the same move with a LEFT JOIN in the editor: there it changes the result.',
      changesResult: false,
    },
    {
      name: 'Give Esha a raise',
      hypothesis: 'If Esha (30000) is raised above Bina (95000), she joins the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update staff set salary = 96000 where id = 6'],
      why: 'Esha’s pair (Esha, Bina) now passes `e.salary > m.salary`.',
      conclusion: 'One changed row can add a result row through the join.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'An agency’s finance team is reviewing pay and wants every person who is paid more than the person they report to.',
    statement: 'Given the staff table, where each person may report to a manager who is also in the table, list the names of everyone who earns strictly more than their manager. The names may come in any order.',
    objective: 'Join a table to itself with aliases, and compare values from two different rows.',
    assumptions: ['Every non-NULL manager_id names an existing person.', 'Salaries are whole numbers.', 'A person with no manager is never in the answer.'],
    intuition: 'The two salaries you need to compare are in different rows. A join is how SQL puts values from two rows side by side — here, two rows of the same table.',
    construction: [
      'Read the table twice under two names: `from staff e join staff m`.',
      'Say how a row of e relates to a row of m: `on m.id = e.manager_id` (m is e’s manager).',
      'Select both names to check the pairs make sense.',
      'Keep the pairs where the employee earns more: `where e.salary > m.salary`.',
      'Return the employee’s name; optionally sort it so it reads well (any order is accepted).',
    ],
    processing: 'Logically: FROM takes staff as e → JOIN pairs each e with the m whose id is e’s manager_id (Meera has none and drops out) → WHERE keeps the pairs where e earns more → SELECT returns e’s name → ORDER BY sorts for display. The plan shows which join algorithm PostgreSQL actually used.',
    complexity: 'With an index or hash on id, each employee finds their manager in about constant time: O(n) to build and probe a hash, then O(k log k) to sort k results.',
    mistakes: ['Forgetting the aliases.', 'Selecting `name` without saying whose.', 'Joining `m.manager_id = e.id`, which finds reports instead of managers.', 'Using `>=`.'],
    hints: ['Where does a manager’s salary live?', 'How can one query look at two rows of the same table at once?', 'Which column of the employee’s row points at the manager’s row?'],
    edgeCases: ['The person at the top has no manager and must not cause an error or a row.', 'Equal pay is not more.', 'Nobody qualifies: empty result.'],
    practice: 'List every manager together with how many people report directly to them, including managers whose reports all earn more than they do.',
  },
};
