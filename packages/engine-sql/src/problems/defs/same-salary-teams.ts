import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.employee_id, e.name, e.salary,
       (select count(distinct t.salary) from employees t
        where t.salary < e.salary
          and (select count(*) from employees u where u.salary = t.salary) > 1) + 1 as team_id
from employees e
where (select count(*) from employees s where s.salary = e.salary) > 1
order by team_id, e.employee_id;`;

export const sameSalaryTeams: SqlProblemDef = {
  id: 'same-salary-teams',
  title: 'Teams of employees who earn the same salary',
  catalogueIds: ['lc1875'],
  interpreted: false,
  area: 14,
  concepts: [
    'a salary shared by two or more people forms a team',
    'a dense rank written as a count of smaller distinct values',
    'correlated subqueries in SELECT and WHERE',
    'DENSE_RANK over the team salaries as the window version',
  ],
  tables: [
    {
      name: 'employees',
      meaning: 'Staff of a regional bakery chain and their monthly salary.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Employee number.' },
        { name: 'name', type: 'text', meaning: 'The employee’s first name.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary in whole currency units.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Salaries 4200, 5100 and 6800 are each shared and become teams 1, 2 and 3. Femi’s 3900 is the lowest salary but unique, so it must not push the team numbers up; Gita’s 7300 is unique too.',
      rows: {
        employees: [
          [1, 'Asha', 4200],
          [2, 'Bruno', 5100],
          [3, 'Chen', 4200],
          [4, 'Dara', 6800],
          [5, 'Elif', 5100],
          [6, 'Femi', 3900],
          [7, 'Gita', 7300],
          [8, 'Hugo', 6800],
        ],
      },
    },
    {
      id: 'three-way-tie',
      name: 'A team of three with ids out of order',
      why: 'Three people share 5000 and two share 2500, while the unique 1000 is lowest. Team 1 is 2500 and team 2 is 5000, and members are listed by employee id, not by insertion order.',
      rows: {
        employees: [
          [21, 'Ines', 5000],
          [14, 'Jon', 5000],
          [30, 'Kai', 5000],
          [11, 'Lea', 2500],
          [12, 'Mo', 2500],
          [40, 'Nia', 1000],
        ],
      },
    },
    {
      id: 'all-unique',
      name: 'Every salary unique',
      why: 'Nobody shares a salary with anyone, so no team is formed and the answer is empty.',
      rows: {
        employees: [
          [51, 'Omar', 3100],
          [52, 'Pia', 3200],
          [53, 'Quinn', 3300],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id', 'name', 'salary', 'team_id'],
      rows: [[1, 'Asha', 4200, 1], [3, 'Chen', 4200, 1], [2, 'Bruno', 5100, 2], [5, 'Elif', 5100, 2], [4, 'Dara', 6800, 3], [8, 'Hugo', 6800, 3]],
    },
    'three-way-tie': {
      columns: ['employee_id', 'name', 'salary', 'team_id'],
      rows: [[11, 'Lea', 2500, 1], [12, 'Mo', 2500, 1], [14, 'Jon', 5000, 2], [21, 'Ines', 5000, 2], [30, 'Kai', 5000, 2]],
    },
    'all-unique': {
      columns: ['employee_id', 'name', 'salary', 'team_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each team member’s id, name and salary as stored.',
      why: 'The output lists the people in teams together with the salary that groups them.',
      how: 'For Asha this gives 1, Asha, 4200; Femi never reaches this point because the WHERE drops her.',
      alternatives: 'Joining to a list of team salaries would supply the same three columns.',
      tradeoff: 'Reading the columns straight from employees keeps one row per person with no duplicates.',
      when: 'Listing members of groups that pass a test on the group.',
    },
    {
      line: 2,
      what: 'Starts counting the distinct salaries below this person’s salary.',
      why: 'A team’s number is one more than the number of team salaries below it, which is what DENSE_RANK computes.',
      how: 'For Bruno’s 5100 the candidate salaries below are 3900 and 4200.',
      alternatives: 'dense_rank() over (order by salary) on the team members gives the same number with a window.',
      tradeoff: 'The counting subquery stays inside one drawable SELECT but runs once per row.',
      when: 'Ranking without gaps when window functions are not wanted.',
    },
    {
      line: 3,
      what: 'Only salaries strictly lower than this person’s salary are counted.',
      why: 'Strictly lower means people in the same team get the same number and the lowest team gets 0 + 1 = 1.',
      how: 'For Asha’s 4200 only 3900 is lower; for Dara’s 6800 the lower salaries are 3900, 4200 and 5100.',
      alternatives: 't.salary <= e.salary without the + 1 would count the person’s own salary instead.',
      tradeoff: 'Strict comparison plus one is the usual way to spell a dense rank and handles ties naturally.',
      when: 'Turning a value into its position among distinct values.',
    },
    {
      line: 4,
      what: 'Counts a lower salary only if it is itself shared, then adds one to get team_id.',
      why: 'Unique salaries form no team, so they must not take up a team number.',
      how: 'Femi’s 3900 is held by one person and is skipped, so Asha gets 0 + 1 = 1 and Bruno gets 1 + 1 = 2.',
      alternatives: 'Ranking among all salaries would give Asha 2, which is the classic mistake here.',
      tradeoff: 'A second nested subquery is more work, but it encodes exactly which salaries are teams.',
      when: 'Ranking only the members of a filtered set.',
    },
    {
      line: 5,
      what: 'Reads every employee, calling the table e.',
      why: 'Each answer row is one employee who belongs to a team.',
      how: 'The sample has eight employees, six of whom share a salary.',
      alternatives: 'Starting from a grouped list of team salaries and joining employees back is the other shape.',
      tradeoff: 'Starting from employees keeps every person once without any join.',
      when: 'Per-person reports that filter people by a property of their group.',
    },
    {
      line: 6,
      what: 'Keeps only people whose salary is held by at least two employees.',
      why: 'Only shared salaries form teams; a unique salary means no team.',
      how: 'Femi (3900) and Gita (7300) each count 1 and are dropped; the other six count 2.',
      alternatives: 'e.salary in (select salary from employees group by salary having count(*) > 1) is the same test.',
      tradeoff: 'The correlated count reads as the definition; the IN form computes the team salaries once.',
      when: 'Keeping rows whose value occurs more than once.',
    },
    {
      line: 7,
      what: 'Orders the result by team number, then by employee id, and ends the statement.',
      why: 'The question fixes this order, and employee id breaks ties inside a team.',
      how: 'Team 1 lists Asha (1) then Chen (3); team 3 lists Dara (4) then Hugo (8).',
      alternatives: 'Ordering by salary first gives the same team order, because teams are numbered by salary.',
      tradeoff: 'Using the computed team_id alias states the required order directly.',
      when: 'Any output whose order is part of the answer and needs a full tiebreak.',
    },
  ],
  alternatives: [
    {
      name: 'DENSE_RANK over the team members',
      sql: `with team_members as (
  select employee_id, name, salary
  from employees
  where salary in (select salary from employees group by salary having count(*) > 1)
)
select employee_id, name, salary, dense_rank() over (order by salary) as team_id
from team_members
order by team_id, employee_id;`,
      verdict: 'equivalent',
      explanation: 'Removing the unique salaries first means DENSE_RANK only ever sees team salaries, so it numbers them 1, 2, 3 with no gaps.',
      readability: 'Shorter and the usual way this is written in practice.',
      performance: 'One sort for the rank instead of a subquery per row.',
      prefer: 'This in real work; the reference shows what DENSE_RANK computes.',
    },
    {
      name: 'DENSE_RANK before removing unique salaries',
      sql: `select employee_id, name, salary, team_id
from (
  select employee_id, name, salary,
         dense_rank() over (order by salary) as team_id,
         count(*) over (partition by salary) as members
  from employees
) ranked
where members > 1
order by team_id, employee_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'three-way-tie'],
      explanation: 'The rank is computed while unique salaries are still present, so Femi’s 3900 and Nia’s 1000 take rank 1 and every team number is one too high.',
      readability: 'Looks tidy, which makes the off-by-one easy to miss.',
      performance: 'Similar.',
      prefer: 'The reference: filter first, then rank.',
    },
  ],
  debugging: [
    {
      name: 'Window function in WHERE',
      sql: `select employee_id, name, salary, dense_rank() over (order by salary) as team_id
from employees
where count(*) over (partition by salary) > 1;`,
      errorPattern: 'window functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: 'count(*) over (...) in WHERE.',
      why: 'WHERE runs before window functions are computed, so it cannot use their results.',
      diagnose: 'An error saying window functions are not allowed in WHERE.',
      fix: 'Compute the count in a subquery or CTE and filter outside it, or use a correlated count.',
      prevent: 'Remember the order: FROM, WHERE, GROUP BY, HAVING, window functions, SELECT, ORDER BY.',
    },
    {
      name: 'Counting every lower salary',
      sql: `select e.employee_id, e.name, e.salary,
       (select count(distinct t.salary) from employees t where t.salary < e.salary) + 1 as team_id
from employees e
where (select count(*) from employees s where s.salary = e.salary) > 1
order by team_id, e.employee_id;`,
      errorPattern: null,
      differsOn: ['sample', 'three-way-tie'],
      what: 'No error, but the team numbers start at 2 and skip numbers.',
      where: 'The team_id subquery has no test that a lower salary is shared.',
      why: 'Unique salaries below a team, such as 3900 in the sample, are counted as if they were teams.',
      diagnose: 'The lowest team does not get team_id 1.',
      fix: 'Count only lower salaries held by more than one employee.',
      prevent: 'When ranking a filtered set, apply the same filter inside the ranking.',
    },
  ],
  experiments: [
    {
      name: 'Femi gets a colleague',
      hypothesis: 'Hiring someone else at 3900 turns that salary into team 1 and pushes every other team up by one.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employees (employee_id, name, salary) values (9, 'Ivo', 3900)"],
      why: '3900 is now shared and is the lowest team salary, so 4200 becomes team 2, 5100 team 3 and 6800 team 4.',
      conclusion: 'Team numbers depend on which salaries are shared, not only on the salaries themselves.',
      changesResult: true,
    },
    {
      name: 'A third person at 5100',
      hypothesis: 'Adding a third member to an existing team adds one row and changes no team number.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employees (employee_id, name, salary) values (10, 'Jana', 5100)"],
      why: '5100 was already a team salary, so the set of distinct team salaries is unchanged.',
      conclusion: 'A dense rank counts distinct values, so a bigger team does not shift the teams above it.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A bakery chain’s HR team wants to group staff who earn exactly the same salary so they can review pay bands one team at a time.',
    statement: 'Employees who share their salary with at least one other employee form a team; anyone with a unique salary is in no team. Number the teams by salary, lowest team salary first, starting at 1 with no gaps. Return employee_id, name, salary and team_id for every team member, ordered by team_id and then employee_id.',
    objective: 'Filter to shared values and number them without gaps, with correlated subqueries or DENSE_RANK.',
    assumptions: ['Salaries are whole numbers with no NULLs.', 'Team numbers are dense: consecutive team salaries get consecutive numbers.'],
    intuition: 'A team’s number is how many team salaries are lower than it, plus one; unique salaries are ignored both when choosing people and when counting.',
    construction: ['Keep employees whose salary is shared.', 'For each, count distinct lower salaries that are also shared.', 'Add one to get team_id.', 'Order by team_id, then employee_id.'],
    processing: 'FROM employees → WHERE salary shared (correlated count) → SELECT with the team_id subquery → ORDER BY team_id, employee_id.',
    complexity: 'Each row runs a counting subquery over the table, so about O(n²) for n employees; DENSE_RANK needs only a sort, O(n log n).',
    mistakes: ['Ranking all salaries, so unique low salaries shift the team numbers.', 'Using RANK, which leaves gaps when teams have several members.', 'Filtering on a window function in WHERE.'],
    hints: ['Which salaries occur more than once?', 'How many team salaries are below 5100 in the sample?', 'Should a unique salary below a team affect its number?'],
    edgeCases: ['A unique salary lower than every team.', 'A team of three or more.', 'Ids not inserted in order.', 'No shared salaries: empty.'],
    postgresNotes: ['DENSE_RANK and window functions behave the same in MySQL 8 and PostgreSQL; both refuse them in WHERE.', 'PostgreSQL lets ORDER BY use the SELECT alias team_id, as MySQL does.'],
    practice: 'Also return how many members each employee’s team has.',
  },
};
