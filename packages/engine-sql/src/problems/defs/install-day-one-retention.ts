import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select a.event_date as install_dt,
       count(*) as installs,
       round(count(b.player_id)::numeric / count(*), 2) as "Day1_retention"
from activity a
left join activity b
  on b.player_id = a.player_id and b.event_date = a.event_date + 1
where a.event_date = (select min(f.event_date) from activity f where f.player_id = a.player_id)
group by a.event_date
order by a.event_date;`;

export const installDayOneRetention: SqlProblemDef = {
  id: 'install-day-one-retention',
  title: 'Installs and day-one retention per install date',
  catalogueIds: ['lc1097'],
  interpreted: false,
  area: 14,
  concepts: [
    'install date as a correlated MIN subquery',
    'self LEFT JOIN to the next calendar day',
    'a rate as a count of matches over a count of rows',
    'numeric division and ROUND to two decimals',
    'date + integer arithmetic across month and year edges',
  ],
  tables: [
    {
      name: 'activity',
      meaning: 'One row per player per day on which they opened a mobile puzzle game.',
      columns: [
        { name: 'player_id', type: 'integer', primaryKey: true, meaning: 'The player who logged in.' },
        { name: 'device_id', type: 'integer', meaning: 'The phone or tablet the player used that day.' },
        { name: 'event_date', type: 'date', primaryKey: true, meaning: 'The calendar day of the login.' },
        { name: 'games_played', type: 'integer', meaning: 'How many puzzles the player finished that day (may be 0).' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three players install on 2025-02-03 and two of them (11 and 13) come back on 2025-02-04, so 0.67; two install on 2025-02-05 and only player 15 returns the next day, so 0.50. Player 12 has a later back-to-back pair that must not count.',
      rows: {
        activity: [
          [11, 301, '2025-02-03', 4],
          [11, 301, '2025-02-04', 2],
          [11, 302, '2025-02-09', 1],
          [12, 305, '2025-02-03', 6],
          [12, 305, '2025-02-06', 3],
          [12, 305, '2025-02-07', 0],
          [13, 310, '2025-02-03', 2],
          [13, 310, '2025-02-04', 5],
          [14, 312, '2025-02-05', 1],
          [15, 318, '2025-02-05', 7],
          [15, 318, '2025-02-06', 2],
        ],
      },
    },
    {
      id: 'month-year-edges',
      name: 'Year end, leap day and thirds',
      why: 'The next day of 2024-12-31 is 2025-01-01, of 2024-02-28 is the leap day 2024-02-29, and of 2023-02-28 is 2023-03-01. Three installs on 2024-12-31 with one return give 0.33, which tests the rounding.',
      rows: {
        activity: [
          [21, 401, '2024-12-31', 3],
          [21, 401, '2025-01-01', 2],
          [22, 402, '2024-02-28', 1],
          [22, 402, '2024-02-29', 1],
          [23, 403, '2024-02-28', 5],
          [23, 403, '2024-03-01', 2],
          [24, 404, '2023-02-28', 0],
          [24, 404, '2023-03-01', 4],
          [25, 405, '2024-12-31', 2],
          [25, 405, '2025-01-02', 2],
          [26, 406, '2024-12-31', 9],
        ],
      },
    },
    {
      id: 'no-activity',
      name: 'No logins yet',
      why: 'Before anyone has opened the game there are no install dates, so the report is empty.',
      rows: { activity: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['install_dt', 'installs', 'Day1_retention'],
      rows: [['2025-02-03', 3, '0.67'], ['2025-02-05', 2, '0.50']],
    },
    'month-year-edges': {
      columns: ['install_dt', 'installs', 'Day1_retention'],
      rows: [['2023-02-28', 1, '1.00'], ['2024-02-28', 2, '0.50'], ['2024-12-31', 3, '0.33']],
    },
    'no-activity': {
      columns: ['install_dt', 'installs', 'Day1_retention'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Reports the install date, which is the login date of the row kept by the WHERE filter.',
      why: 'After the filter only each player’s first login is left, so its date is that player’s install date.',
      how: 'Players 11, 12 and 13 leave rows dated 2025-02-03; players 14 and 15 leave rows dated 2025-02-05.',
      alternatives: 'A window form computes min(event_date) over (partition by player_id) and groups by that column.',
      tradeoff: 'The correlated subquery keeps one plain SELECT that the logical trace can draw step by step.',
      when: 'Whenever a “first event” date defines a cohort that later rows are compared against.',
    },
    {
      line: 2,
      what: 'Counts how many players installed on that date.',
      why: 'Each player has exactly one install row, and the join adds at most one partner row, so rows equal players.',
      how: 'The 2025-02-03 group has three rows (players 11, 12, 13), so installs is 3.',
      alternatives: 'count(distinct a.player_id) gives the same number and survives a join that could duplicate rows.',
      tradeoff: 'count(*) is safe here only because (player_id, event_date) is the key, so the join cannot fan out.',
      when: 'Counting cohort members after a one-to-at-most-one join.',
    },
    {
      line: 3,
      what: 'Divides the returners by the installers and rounds the share to two decimals.',
      why: 'count(b.player_id) only counts rows where the next-day partner exists, because NULLs are skipped.',
      how: 'On 2025-02-03 two of three rows found a 2025-02-04 partner: 2 / 3 = 0.666… which rounds to 0.67.',
      alternatives: 'avg(case when b.player_id is not null then 1 else 0 end) produces the same share as an average.',
      tradeoff: 'The ::numeric cast is essential; without it 2 / 3 is integer division and becomes 0.',
      when: 'Any retention, conversion or completion rate computed per group.',
    },
    {
      line: 4,
      what: 'Reads every login row and calls this copy of the table `a` (the install side).',
      why: 'The cohort is built from the logins themselves; there is no separate players table.',
      how: 'All eleven sample rows enter, then the WHERE filter keeps only the five first logins.',
      alternatives: 'Starting from a list of players would need another table that this schema does not have.',
      tradeoff: 'Using one table twice (a and b) needs clear aliases so each role stays readable.',
      when: 'Self-joins that compare a row with another row of the same table.',
    },
    {
      line: 5,
      what: 'Joins the same table again as `b`, the possible next-day login, keeping rows with no partner.',
      why: 'A player who never came back must still be counted as an install, with a NULL partner.',
      how: 'Player 12 has no 2025-02-04 row, so their install row keeps NULLs on the b side and counts 0.',
      alternatives: 'An EXISTS subquery inside a CASE tests the next day without joining at all.',
      tradeoff: 'An inner join here would drop non-returners and inflate the rate to 1.00 on every date.',
      when: 'Checking whether a follow-up event exists while keeping rows that have none.',
    },
    {
      line: 6,
      what: 'Matches the same player on exactly the calendar day after the install row.',
      why: 'Day-one retention means a login on install date + 1, not any later login.',
      how: 'In PostgreSQL date + 1 is the next date: 2024-12-31 + 1 = 2025-01-01, 2024-02-28 + 1 = 2024-02-29.',
      alternatives: "a.event_date + interval '1 day' also works but returns a timestamp that is then compared to a date.",
      tradeoff: 'date + integer stays a date and handles month, leap-year and year ends without any special code.',
      when: 'Next-day or previous-day comparisons on a date column.',
    },
    {
      line: 7,
      what: 'Keeps only each player’s first login, which is their install row.',
      why: 'Retention is measured from the install date, so later logins must not start their own cohort.',
      how: 'For player 12 the subquery returns 2025-02-03, so the 2025-02-06 and 2025-02-07 rows are dropped.',
      alternatives: 'NOT EXISTS (an earlier login by the same player) keeps the same rows without MIN.',
      tradeoff: 'The subquery runs per row, which is fine for small tables; a window or CTE scales better.',
      when: 'Selecting the first (or last) event of each entity without window functions.',
    },
    {
      line: 8,
      what: 'Makes one group per install date.',
      why: 'The report has one row for each date on which at least one player installed.',
      how: 'The five sample install rows form two groups: 2025-02-03 (three rows) and 2025-02-05 (two rows).',
      alternatives: 'Grouping by the alias install_dt also works in PostgreSQL because it names a select column.',
      tradeoff: 'Grouping by the real column keeps the query portable and clear about what is grouped.',
      when: 'Cohort reports keyed by a start date.',
    },
    {
      line: 9,
      what: 'Lists install dates from the earliest and ends the statement.',
      why: 'Any order is accepted, but date order makes the cohorts easy to read and check.',
      how: '2025-02-03 comes before 2025-02-05 in the sample output.',
      alternatives: 'Ordering by "Day1_retention" desc would show the stickiest cohort first.',
      tradeoff: 'Sorting costs a little on large results but nothing that matters at this size.',
      when: 'Presenting a dated report to a person.',
    },
  ],
  alternatives: [
    {
      name: 'Window and CTE form',
      sql: `with t as (
  select player_id, event_date,
         min(event_date) over (partition by player_id) as install_dt
  from activity
)
select install_dt,
       count(distinct player_id) as installs,
       round(count(*) filter (where event_date = install_dt + 1)::numeric / count(distinct player_id), 2) as "Day1_retention"
from t
group by install_dt
order by install_dt;`,
      verdict: 'equivalent',
      explanation: 'Every login row is labelled with its player’s install date; within each install date, rows dated install_dt + 1 are the returners.',
      readability: 'Compact once window functions are familiar, and it never joins the table to itself.',
      performance: 'One scan and one sort for the window, usually cheaper than a per-row subquery on large tables.',
      prefer: 'This in production; the reference while learning, because the trace can draw it.',
    },
    {
      name: 'Any later login counts as retained',
      sql: `select a.event_date as install_dt,
       count(*) as installs,
       round(avg(case when exists (select 1 from activity b where b.player_id = a.player_id and b.event_date > a.event_date) then 1 else 0 end), 2) as "Day1_retention"
from activity a
where a.event_date = (select min(f.event_date) from activity f where f.player_id = a.player_id)
group by a.event_date
order by a.event_date;`,
      verdict: 'differs',
      differsOn: ['sample', 'month-year-edges'],
      explanation: 'This measures “ever came back”, not “came back the next day”. Player 12 (back on 2025-02-06) and players 23 and 25 (back two days later) wrongly count as retained.',
      readability: 'The EXISTS reads naturally, which makes the wrong definition easy to miss.',
      performance: 'Similar: one correlated probe per install row.',
      prefer: 'The reference; day-one retention is about exactly install date + 1.',
    },
  ],
  debugging: [
    {
      name: 'Integer division',
      sql: `select a.event_date as install_dt,
       count(*) as installs,
       round(count(b.player_id) / count(*), 2) as "Day1_retention"
from activity a
left join activity b
  on b.player_id = a.player_id and b.event_date = a.event_date + 1
where a.event_date = (select min(f.event_date) from activity f where f.player_id = a.player_id)
group by a.event_date
order by a.event_date;`,
      errorPattern: null,
      differsOn: ['sample', 'month-year-edges'],
      what: 'No error, but every partial rate becomes 0.00; only a cohort where everyone returned shows 1.00.',
      where: '`count(b.player_id) / count(*)` divides one bigint by another.',
      why: 'PostgreSQL drops the fraction when both sides are integers, so 2 / 3 is 0 before ROUND ever sees it.',
      diagnose: 'The retention column only ever shows 0.00 or 1.00.',
      fix: 'Cast the numerator: `count(b.player_id)::numeric / count(*)`.',
      prevent: 'Whenever you divide two counts, make one side numeric first.',
    },
    {
      name: 'MySQL DATEDIFF',
      sql: `select a.event_date as install_dt,
       count(*) as installs,
       round(count(b.player_id)::numeric / count(*), 2) as "Day1_retention"
from activity a
left join activity b
  on b.player_id = a.player_id and datediff(b.event_date, a.event_date) = 1
where a.event_date = (select min(f.event_date) from activity f where f.player_id = a.player_id)
group by a.event_date;`,
      errorPattern: 'function datediff\\(date, date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`datediff(b.event_date, a.event_date)` in the join condition.',
      why: 'DATEDIFF is a MySQL function; PostgreSQL subtracts dates directly and returns whole days.',
      diagnose: 'A “function datediff(date, date) does not exist” error.',
      fix: 'Write `b.event_date = a.event_date + 1` or `b.event_date - a.event_date = 1`.',
      prevent: 'Translate MySQL date helpers into plain date arithmetic before running on PostgreSQL.',
    },
    {
      name: 'Forgetting to keep only the install row',
      sql: `select a.event_date as install_dt,
       count(*) as installs,
       round(count(b.player_id)::numeric / count(*), 2) as "Day1_retention"
from activity a
left join activity b
  on b.player_id = a.player_id and b.event_date = a.event_date + 1
group by a.event_date
order by a.event_date;`,
      errorPattern: null,
      differsOn: ['sample', 'month-year-edges'],
      what: 'No error, but every login date becomes an “install date”, such as 2025-02-04 and 2025-02-09.',
      where: 'The WHERE line with the MIN subquery is missing.',
      why: 'Without it each login row starts its own cohort, so returning players are counted as new installs.',
      diagnose: 'Dates appear on which nobody actually installed, and installs add up to more than the number of players.',
      fix: 'Filter `a` to each player’s first login before grouping.',
      prevent: 'Check that the cohort sizes add up to the number of distinct players.',
    },
  ],
  experiments: [
    {
      name: 'Player 14 comes back the next day',
      hypothesis: 'One more next-day login moves the 2025-02-05 cohort from 0.50 to 1.00.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into activity (player_id, device_id, event_date, games_played) values (14, 312, '2025-02-06', 3)"],
      why: 'Player 14 now has a 2025-02-06 row, so both 2025-02-05 installers find a next-day partner: 2 / 2.',
      conclusion: 'Only a login on exactly install date + 1 moves the rate; the installs count is unchanged.',
      changesResult: true,
    },
    {
      name: 'Count distinct players instead of rows',
      hypothesis: 'Replacing count(*) with count(distinct a.player_id) changes nothing, because the join cannot duplicate a player.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select a.event_date as install_dt,
       count(distinct a.player_id) as installs,
       round(count(b.player_id)::numeric / count(distinct a.player_id), 2) as "Day1_retention"
from activity a
left join activity b
  on b.player_id = a.player_id and b.event_date = a.event_date + 1
where a.event_date = (select min(f.event_date) from activity f where f.player_id = a.player_id)
group by a.event_date
order by a.event_date;`,
      why: 'The key (player_id, event_date) allows at most one next-day row per install row, so rows and players agree.',
      conclusion: 'count(*) is safe when the join is one-to-at-most-one; DISTINCT is insurance when that is not guaranteed.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A small studio publishes a mobile puzzle game. The growth team wants to know, for each day new players installed the game, how many of them came back the very next day.',
    statement: 'A player’s install date is their first login. For every install date return install_dt, installs (how many players installed that day) and Day1_retention: the share of those players who logged in again on the next calendar day, rounded to 2 decimals. Any order is accepted.',
    objective: 'Find each player’s first event with a correlated MIN, look for a next-day row with a self LEFT JOIN, and turn the match count into a rounded numeric rate.',
    assumptions: [
      'Each (player_id, event_date) pair appears at most once, as the key guarantees.',
      'Only install dates that have at least one installer are reported; days without installs do not appear.',
      'Retention counts a login on exactly install date + 1; a later return does not count.',
    ],
    intuition: 'Keep only each player’s first row. Ask whether the same player has a row one day later. Per install date, the share of yes answers is the retention.',
    construction: [
      'Filter activity to each player’s first login with a correlated MIN subquery.',
      'LEFT JOIN activity again on the same player and event_date + 1.',
      'Group by the install date and count the rows as installs.',
      'Count the non-NULL partners, cast to numeric, divide and round to 2 decimals.',
      'Quote "Day1_retention" so the capital D survives.',
    ],
    processing: 'FROM activity a → LEFT JOIN activity b (same player, next day) → WHERE a is the first login → GROUP BY install date → COUNT and ROUND → SELECT → ORDER BY.',
    complexity: 'The correlated MIN runs once per login row, so roughly O(n²) without an index on player_id and close to O(n log n) with one; the join and grouping are linear after that.',
    mistakes: [
      'Integer division of two counts, which turns every partial rate into 0.',
      'Counting any later login as retained instead of exactly the next day.',
      'Treating every login date as an install date by forgetting the first-login filter.',
      'Using an inner join, which drops non-returners and inflates the rate.',
    ],
    hints: [
      'Which single row of each player tells you their install date?',
      'How do you ask PostgreSQL for “the date one day later”?',
      'Which count ignores the NULLs a LEFT JOIN leaves behind?',
    ],
    edgeCases: [
      'Next day across a year end (2024-12-31 → 2025-01-01).',
      'Leap day: 2024-02-28 + 1 is 2024-02-29, so a 2024-03-01 login is not day one.',
      'Repeating decimals such as 1/3 and 2/3 that need rounding.',
      'A cohort of one player: 0.00 or 1.00.',
      'No logins at all: an empty report.',
    ],
    postgresNotes: [
      'MySQL’s DATEDIFF(a, b) becomes plain date subtraction (a - b) in PostgreSQL, and DATE_ADD becomes date + integer.',
      'PostgreSQL integer / integer truncates (2 / 3 = 0); MySQL returns a decimal. Cast one side to numeric first.',
      'ROUND(x, 2) in PostgreSQL needs a numeric argument, which the ::numeric cast also provides.',
      'Unquoted names are folded to lower case in PostgreSQL, so the Day1_retention column must be written in double quotes.',
    ],
    practice: 'Extend the report with Day7_retention: the share of installers who logged in exactly seven days after their install date.',
  },
};
