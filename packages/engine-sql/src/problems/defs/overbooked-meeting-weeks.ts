import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.employee_id, e.employee_name, e.department,
       count(distinct date_trunc('week', m.meeting_date)) as meeting_heavy_weeks
from employees e
join meetings m on m.employee_id = e.employee_id
where (select sum(x.duration_hours)
       from meetings x
       where x.employee_id = m.employee_id
         and date_trunc('week', x.meeting_date) = date_trunc('week', m.meeting_date)) > 20
group by e.employee_id, e.employee_name, e.department
having count(distinct date_trunc('week', m.meeting_date)) >= 2
order by meeting_heavy_weeks desc, e.employee_name, e.employee_id;`;

const CTE_FORM = `with weekly as (
  select employee_id, date_trunc('week', meeting_date) as week_start, sum(duration_hours) as hours
  from meetings
  group by employee_id, date_trunc('week', meeting_date)
)
select e.employee_id, e.employee_name, e.department, count(*) as meeting_heavy_weeks
from weekly w
join employees e on e.employee_id = w.employee_id
where w.hours > 20
group by e.employee_id, e.employee_name, e.department
having count(*) >= 2
order by meeting_heavy_weeks desc, e.employee_name, e.employee_id;`;

export const overbookedMeetingWeeks: SqlProblemDef = {
  id: 'overbooked-meeting-weeks',
  title: 'Employees with several meeting-heavy weeks',
  catalogueIds: ['lc3611'],
  interpreted: false,
  area: 14,
  concepts: ['Monday-to-Sunday weeks with date_trunc', 'a per-week total through a correlated subquery', 'counting distinct weeks per employee', 'HAVING on a count of groups', 'weeks that cross a month or year edge'],
  tables: [
    {
      name: 'employees',
      meaning: 'Staff of a consulting firm.',
      columns: [
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'Employee number.' },
        { name: 'employee_name', type: 'text', meaning: 'Full name of the employee.' },
        { name: 'department', type: 'text', meaning: 'Department the employee belongs to.' },
      ],
    },
    {
      name: 'meetings',
      meaning: 'Every meeting an employee attended, with how long it lasted.',
      columns: [
        { name: 'meeting_id', type: 'integer', primaryKey: true, meaning: 'Meeting attendance number.' },
        { name: 'employee_id', type: 'integer', references: 'employees.employee_id', meaning: 'The employee who attended.' },
        { name: 'meeting_date', type: 'date', meaning: 'Day of the meeting.' },
        { name: 'meeting_type', type: 'text', meaning: "Kind of meeting, such as 'Client', 'Team' or 'Training'." },
        { name: 'duration_hours', type: 'numeric(5,2)', meaning: 'Length of the meeting in hours.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Tomasz has three weeks over 20 hours and Meera two; Ana has only one; Kwame has 29 hours around one weekend but split 16 and 13 across two weeks.',
      rows: {
        employees: [
          [1, 'Meera Iyer', 'Sales'],
          [2, 'Tomasz Wojcik', 'Engineering'],
          [3, 'Ana Ruiz', 'Finance'],
          [4, 'Kwame Boateng', 'Engineering'],
        ],
        meetings: [
          [101, 1, '2025-03-03', 'Client', 8],
          [102, 1, '2025-03-05', 'Team', 7.5],
          [103, 1, '2025-03-07', 'Client', 6],
          [104, 1, '2025-03-10', 'Client', 9],
          [105, 1, '2025-03-12', 'Training', 9],
          [106, 1, '2025-03-14', 'Team', 4],
          [107, 1, '2025-03-18', 'Team', 5],
          [108, 2, '2025-03-04', 'Team', 10],
          [109, 2, '2025-03-06', 'Client', 11],
          [110, 2, '2025-03-11', 'Training', 12],
          [111, 2, '2025-03-13', 'Team', 9.5],
          [112, 2, '2025-03-17', 'Client', 6],
          [113, 2, '2025-03-19', 'Team', 8],
          [114, 2, '2025-03-21', 'Client', 7.25],
          [115, 3, '2025-03-03', 'Training', 8],
          [116, 3, '2025-03-04', 'Training', 8],
          [117, 3, '2025-03-05', 'Training', 9],
          [118, 3, '2025-03-12', 'Team', 10],
          [119, 4, '2025-03-07', 'Client', 8],
          [120, 4, '2025-03-09', 'Client', 8],
          [121, 4, '2025-03-10', 'Team', 8],
          [122, 4, '2025-03-11', 'Team', 5],
        ],
      },
    },
    {
      id: 'week-edges',
      name: 'Year edge, exactly 20 hours, repeated week numbers and a name tie',
      why: 'Priya’s heavy week runs from 29 December into January; Diego has exactly 20 hours twice, which is not over 20; Hana’s week 11 appears in two different years and must not be merged; Aaron and Priya tie on 2 weeks and are ordered by name.',
      rows: {
        employees: [
          [11, 'Priya Nair', 'Legal'],
          [12, 'Diego Alves', 'Support'],
          [13, 'Hana Sato', 'Design'],
          [14, 'Aaron Kim', 'Sales'],
        ],
        meetings: [
          [201, 11, '2025-12-30', 'Client', 11],
          [202, 11, '2026-01-02', 'Client', 10.5],
          [203, 11, '2026-01-05', 'Team', 7],
          [204, 11, '2026-01-06', 'Team', 7],
          [205, 11, '2026-01-07', 'Training', 7],
          [206, 12, '2025-05-05', 'Team', 12],
          [207, 12, '2025-05-07', 'Team', 8],
          [208, 12, '2025-05-12', 'Client', 10],
          [209, 12, '2025-05-16', 'Client', 10],
          [210, 12, '2025-05-19', 'Client', 20.5],
          [211, 13, '2025-03-10', 'Team', 12],
          [212, 13, '2026-03-09', 'Team', 12],
          [213, 13, '2025-03-17', 'Training', 21],
          [214, 14, '2025-06-02', 'Client', 21],
          [215, 14, '2025-06-10', 'Client', 11],
          [216, 14, '2025-06-13', 'Team', 11],
        ],
      },
    },
    {
      id: 'no-heavy-pairs',
      name: 'Nobody reaches two heavy weeks',
      why: 'One employee has a single week over 20 hours and the other never goes over 20, so nobody qualifies and the answer is empty.',
      rows: {
        employees: [
          [21, 'Lena Fischer', 'Marketing'],
          [22, 'Omar Haddad', 'Operations'],
        ],
        meetings: [
          [301, 21, '2025-09-01', 'Client', 22],
          [302, 21, '2025-09-08', 'Team', 6],
          [303, 22, '2025-09-02', 'Team', 15],
          [304, 22, '2025-09-09', 'Team', 15],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['employee_id', 'employee_name', 'department', 'meeting_heavy_weeks'],
      rows: [[2, 'Tomasz Wojcik', 'Engineering', 3], [1, 'Meera Iyer', 'Sales', 2]],
    },
    'week-edges': {
      columns: ['employee_id', 'employee_name', 'department', 'meeting_heavy_weeks'],
      rows: [[14, 'Aaron Kim', 'Sales', 2], [11, 'Priya Nair', 'Legal', 2]],
    },
    'no-heavy-pairs': {
      columns: ['employee_id', 'employee_name', 'department', 'meeting_heavy_weeks'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the employee’s number, name and department.',
      why: 'The answer identifies each overbooked employee with these three columns.',
      how: 'Tomasz Wojcik of Engineering and Meera Iyer of Sales come out of the sample with their numbers 2 and 1.',
      alternatives: 'Only the id could be grouped and the name looked up later, but that needs a second join.',
      tradeoff: 'Grouping by all three columns keeps the query to one join and one pass.',
      when: 'Per-person reports that show descriptive columns beside a count.',
    },
    {
      line: 2,
      what: 'Counts how many different weeks survived the heavy-week filter for this employee.',
      why: 'Several meetings fall in the same week, so meetings must be collapsed to weeks before counting.',
      how: 'date_trunc maps 3, 5 and 7 March to Monday 3 March, so Meera’s six heavy-week meetings count as 2 weeks.',
      alternatives: 'A CTE that first builds one row per employee and week lets a plain count(*) do this.',
      tradeoff: 'count(distinct …) avoids a second level of grouping but hides the weekly totals.',
      when: 'Counting periods (days, weeks, months) in which something happened.',
    },
    {
      line: 3,
      what: 'Reads the employees, calling the table `e`.',
      why: 'Name and department live here, not in the meetings table.',
      how: 'Four employees in the sample: Meera, Tomasz, Ana and Kwame.',
      alternatives: 'Starting from meetings and joining employees is the same inner join.',
      tradeoff: 'Either order works; employees first reads naturally as “for each person”.',
      when: 'Whenever the report is about people and their activity.',
    },
    {
      line: 4,
      what: 'Attaches each meeting to the employee who attended it.',
      why: 'Hours are counted per employee, so meetings need their owner’s details.',
      how: 'Meera gets seven meeting rows, Kwame four, Tomasz seven and Ana four.',
      alternatives: 'A LEFT JOIN would keep employees with no meetings, who can never qualify anyway.',
      tradeoff: 'The inner join drops people with no meetings early, which is what we want.',
      when: 'Combining a list of people with the events they took part in.',
    },
    {
      line: 5,
      what: 'Starts a subquery that totals the hours of the meeting’s whole week.',
      why: 'A week is heavy because of its total, which no single meeting row knows.',
      how: 'For Meera’s meeting on 5 March the subquery adds 8 + 7.5 + 6 = 21.5.',
      alternatives: 'A window sum over (partition by employee, week) gives the same total on each row.',
      tradeoff: 'The correlated subquery is easy to trace but repeats the sum for every meeting row.',
      when: 'Filtering rows by a total of the group they belong to.',
    },
    {
      line: 6,
      what: 'Reads meetings again, calling this copy `x`, inside the subquery.',
      why: 'The total needs every meeting of the week, not only the outer row.',
      how: 'For Kwame’s 9 March meeting the inner copy sees all four of his meetings before filtering.',
      alternatives: 'A pre-aggregated weekly table in a CTE avoids rereading meetings per row.',
      tradeoff: 'Rereading is cheap on small data and keeps the query a single SELECT.',
      when: 'Correlated subqueries that compare a row with its own group.',
    },
    {
      line: 7,
      what: 'Keeps only meetings of the same employee as the outer row.',
      why: 'Each person’s week is totalled separately; another person’s hours must not leak in.',
      how: 'For Tomasz’s 11 March meeting only meetings 108 to 114 are candidates.',
      alternatives: 'Matching on e.employee_id would be the same because of the join condition.',
      tradeoff: 'Matching on m keeps the subquery tied to the meeting row it describes.',
      when: 'Any correlated subquery scoped to one entity.',
    },
    {
      line: 8,
      what: 'Keeps only meetings in the same Monday-to-Sunday week and compares the total with 20.',
      why: 'The rule is about weeks starting on Monday, and only totals strictly over 20 count.',
      how: 'Kwame’s 9 March (Sunday) belongs to the week of 3 March: 8 + 8 = 16, not heavy; 10 and 11 March make 13, not heavy either.',
      alternatives: 'extract(isoyear …) with extract(week …) identifies the same weeks by year and number.',
      tradeoff: 'date_trunc gives one value per week, so the year is never forgotten.',
      when: 'Weekly reports where weeks must start on Monday.',
    },
    {
      line: 9,
      what: 'Makes one group per employee from the surviving heavy-week meetings.',
      why: 'The heavy weeks are counted per employee.',
      how: 'Tomasz’s seven meetings all survive and form one group; Kwame has none left and disappears.',
      alternatives: 'Grouping by employee_id alone works in PostgreSQL because it is the key.',
      tradeoff: 'Listing all three columns is explicit and portable.',
      when: 'Per-employee aggregates that show descriptive columns.',
    },
    {
      line: 10,
      what: 'Keeps employees with at least two heavy weeks.',
      why: 'One heavy week is a bad week; two or more is a pattern worth reporting.',
      how: 'Ana has only the week of 3 March (25 hours), so her count of 1 fails this test.',
      alternatives: 'The count could be filtered in an outer query, which needs a derived table.',
      tradeoff: 'HAVING filters groups in place without another level of nesting.',
      when: 'Thresholds on how many sub-groups a group contains.',
    },
    {
      line: 11,
      what: 'Puts most heavy weeks first, then names alphabetically, then the id.',
      why: 'The question asks for that order; the id makes even equal names deterministic.',
      how: 'Tomasz (3) comes before Meera (2) in the sample.',
      alternatives: 'Ordering by position (4 desc, 2) works but breaks if columns move.',
      tradeoff: 'Naming the alias keeps the intent readable.',
      when: 'Ranked lists with an alphabetical tie-break.',
    },
  ],
  alternatives: [
    {
      name: 'Weekly totals in a CTE',
      sql: CTE_FORM,
      verdict: 'equivalent',
      explanation: 'First build one row per employee and week with its total, then count the weeks over 20 per employee.',
      readability: 'Each step is named, and the weekly totals can be inspected on their own.',
      performance: 'Aggregates the meetings once instead of once per meeting row.',
      prefer: 'This in production; the reference when the logical trace should draw every step.',
    },
    {
      name: 'ISO year and week number',
      sql: `select e.employee_id, e.employee_name, e.department,
       count(distinct (extract(isoyear from m.meeting_date), extract(week from m.meeting_date))) as meeting_heavy_weeks
from employees e
join meetings m on m.employee_id = e.employee_id
where (select sum(x.duration_hours)
       from meetings x
       where x.employee_id = m.employee_id
         and extract(isoyear from x.meeting_date) = extract(isoyear from m.meeting_date)
         and extract(week from x.meeting_date) = extract(week from m.meeting_date)) > 20
group by e.employee_id, e.employee_name, e.department
having count(distinct (extract(isoyear from m.meeting_date), extract(week from m.meeting_date))) >= 2
order by meeting_heavy_weeks desc, e.employee_name, e.employee_id;`,
      verdict: 'equivalent',
      explanation: 'An ISO week is identified by its ISO year and week number; 30 December 2025 is week 1 of ISO year 2026, together with 2 January.',
      readability: 'Longer, and the pair of values is easy to get half wrong.',
      performance: 'Similar; more expressions per row.',
      prefer: 'date_trunc: one value per week and no chance of mixing calendar and ISO years.',
    },
  ],
  debugging: [
    {
      name: 'Week number without the year',
      sql: `select e.employee_id, e.employee_name, e.department,
       count(distinct extract(week from m.meeting_date)) as meeting_heavy_weeks
from employees e
join meetings m on m.employee_id = e.employee_id
where (select sum(x.duration_hours)
       from meetings x
       where x.employee_id = m.employee_id
         and extract(week from x.meeting_date) = extract(week from m.meeting_date)) > 20
group by e.employee_id, e.employee_name, e.department
having count(distinct extract(week from m.meeting_date)) >= 2
order by meeting_heavy_weeks desc, e.employee_name, e.employee_id;`,
      errorPattern: null,
      differsOn: ['week-edges'],
      what: 'No error, but Hana appears with 2 heavy weeks although she has only one.',
      where: '`extract(week from …)` used alone as the week key.',
      why: 'Week 11 of 2025 and week 11 of 2026 get the same number, so her 12 + 12 hours from two different years are added into one 24-hour week.',
      diagnose: 'List the weekly totals with the week number and the date; two years share one bucket.',
      fix: 'Use date_trunc(\'week\', …), or pair the week number with extract(isoyear …).',
      prevent: 'A period key must include every larger unit above it: the year above the week, the year above the month.',
    },
    {
      name: 'MySQL YEARWEEK',
      sql: `select e.employee_id, e.employee_name, e.department,
       count(distinct yearweek(m.meeting_date, 1)) as meeting_heavy_weeks
from employees e
join meetings m on m.employee_id = e.employee_id
where (select sum(x.duration_hours) from meetings x
       where x.employee_id = m.employee_id and yearweek(x.meeting_date, 1) = yearweek(m.meeting_date, 1)) > 20
group by e.employee_id, e.employee_name, e.department
having count(distinct yearweek(m.meeting_date, 1)) >= 2;`,
      errorPattern: 'function yearweek\\(date, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`yearweek(m.meeting_date, 1)`.',
      why: 'YEARWEEK is a MySQL function; PostgreSQL has no function with that name.',
      diagnose: 'The error names the function and its argument types.',
      fix: "Use date_trunc('week', m.meeting_date), which returns the Monday that starts the week.",
      prevent: 'Translate MySQL date helpers to date_trunc, extract and date arithmetic before running on PostgreSQL.',
    },
    {
      name: 'At least 20 instead of more than 20',
      sql: REFERENCE.replace(') > 20', ') >= 20'),
      errorPattern: null,
      differsOn: ['week-edges'],
      what: 'No error, but Diego appears with two heavy weeks.',
      where: 'The comparison after the subquery.',
      why: 'Diego’s weeks of exactly 20 hours are not over 20, but >= lets them in.',
      diagnose: 'Look for totals exactly on the threshold in the result.',
      fix: 'Use > 20: the rule says more than 20 hours.',
      prevent: 'Translate “more than” as > and “at least” as >=, and test a value exactly on the edge.',
    },
  ],
  experiments: [
    {
      name: 'Meera books a long workshop in the third week',
      hypothesis: 'Adding 16 hours to Meera’s week of 17 March makes it 21 hours, so she ties Tomasz on 3 weeks and moves ahead of him by name.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into meetings (meeting_id, employee_id, meeting_date, meeting_type, duration_hours) values (130, 1, '2025-03-20', 'Training', 16)"],
      changesResult: true,
      why: 'Her week of 17 March goes from 5 to 21 hours, which is over 20.',
      conclusion: 'A tie on the count falls back to the name order, so Meera Iyer now comes first.',
    },
    {
      name: 'Count meetings instead of weeks',
      hypothesis: 'Dropping distinct and the date_trunc from the count counts heavy-week meetings, not weeks, and inflates every number.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.employee_id, e.employee_name, e.department,
       count(*) as meeting_heavy_weeks
from employees e
join meetings m on m.employee_id = e.employee_id
where (select sum(x.duration_hours)
       from meetings x
       where x.employee_id = m.employee_id
         and date_trunc('week', x.meeting_date) = date_trunc('week', m.meeting_date)) > 20
group by e.employee_id, e.employee_name, e.department
having count(*) >= 2
order by meeting_heavy_weeks desc, e.employee_name, e.employee_id;`,
      changesResult: true,
      why: 'Every meeting of a heavy week survives the WHERE, so Tomasz counts 7 and Meera 6; even Ana’s one heavy week, with 3 meetings, passes the >= 2 test.',
      conclusion: 'The WHERE keeps meetings; collapsing them back to weeks is what count(distinct week) does.',
    },
  ],
  teaching: {
    scenario: 'A consulting firm worries that some staff spend most of their week in meetings. HR wants the people who have had more than one meeting-heavy week.',
    statement: 'Weeks run Monday to Sunday. A week is meeting-heavy for an employee when their meetings that week total more than 20 hours. Return employee_id, employee_name, department and meeting_heavy_weeks for employees with at least 2 such weeks, ordered by meeting_heavy_weeks descending, then employee_name ascending.',
    objective: 'Total hours per employee per Monday-start week, keep the heavy weeks, and count them per employee.',
    assumptions: ['Every meeting belongs to an existing employee.', 'duration_hours is positive.', 'Employees with the same count and the same name are ordered by employee_id, so the order is always fixed.'],
    intuition: 'Turn each date into the Monday of its week; a meeting is in a heavy week when its week’s total is over 20; then count the different Mondays left per employee.',
    construction: ['Join employees to meetings.', 'For each meeting, total the hours of the same employee in the same date_trunc week and keep it if the total is over 20.', 'Group by employee and count the distinct weeks.', 'Keep counts of at least 2 and order by count, then name.'],
    processing: 'FROM employees → JOIN meetings → WHERE (correlated weekly total > 20) → GROUP BY employee → HAVING count of distinct weeks >= 2 → SELECT → ORDER BY.',
    complexity: 'The correlated subquery rescans one employee’s meetings per meeting row, about O(m × k) for k meetings per employee; the CTE form is one aggregation, O(m).',
    mistakes: ['Using the week number without its year, merging the same week of different years.', 'Weeks that start on Sunday instead of Monday.', 'Counting meetings instead of distinct weeks.', 'Using >= 20 when the rule says more than 20.'],
    hints: ['What does date_trunc(\'week\', date \'2026-01-02\') return?', 'How can a meeting row know its week’s total?', 'Several meetings share a week: what must the count ignore?'],
    edgeCases: ['A week crossing a year edge (29 December to 4 January) is one week.', 'A Sunday belongs to the week that started the Monday before.', 'Exactly 20 hours is not heavy.', 'The same week number in two years is two weeks.', 'Nobody with two heavy weeks: empty.'],
    postgresNotes: ['MySQL’s YEARWEEK(d, 1) and WEEK() have no PostgreSQL equivalent; date_trunc(\'week\', d) returns the Monday that starts the ISO week.', 'extract(week …) is the ISO week number and pairs with extract(isoyear …), not extract(year …), at year edges.', 'MySQL’s DATEDIFF(a, b) becomes plain subtraction a - b of two dates in PostgreSQL.'],
    practice: 'Also return the total hours of each employee’s heaviest week, and change the rule so a week is heavy above 15 hours.',
  },
};
