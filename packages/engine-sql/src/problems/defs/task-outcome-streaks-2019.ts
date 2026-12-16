import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select period_state, min(day) as start_date, max(day) as end_date
from (
  select 'failed' as period_state, fail_date as day,
         fail_date - (row_number() over (order by fail_date))::int as grp
  from failed
  where fail_date between '2019-01-01' and '2019-12-31'
  union all
  select 'succeeded', success_date,
         success_date - (row_number() over (order by success_date))::int
  from succeeded
  where success_date between '2019-01-01' and '2019-12-31'
) as days
group by period_state, grp
order by start_date;`;

export const taskOutcomeStreaks2019: SqlProblemDef = {
  id: 'task-outcome-streaks-2019',
  title: 'Streaks of failed and succeeded days in 2019',
  catalogueIds: ['lc1225', 'tuf44'],
  interpreted: false,
  area: 13,
  concepts: ['gaps and islands: date minus row number', 'UNION ALL of two tables into one shape', 'filter before numbering', 'date arithmetic in PostgreSQL'],
  tables: [
    {
      name: 'failed',
      meaning: 'Days on which a warehouse’s nightly stock-sync job failed. The job runs at most once a day.',
      columns: [
        { name: 'fail_date', type: 'date', primaryKey: true, meaning: 'A day whose nightly sync failed.' },
      ],
    },
    {
      name: 'succeeded',
      meaning: 'Days on which the same nightly stock-sync job succeeded. A day is never in both tables.',
      columns: [
        { name: 'success_date', type: 'date', primaryKey: true, meaning: 'A day whose nightly sync succeeded.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Ten days in March 2019 alternate in blocks: two failures, three successes, one failure, two successes. Each block is one period.',
      rows: {
        failed: [['2019-03-01'], ['2019-03-02'], ['2019-03-06']],
        succeeded: [['2019-03-03'], ['2019-03-04'], ['2019-03-05'], ['2019-03-07'], ['2019-03-08']],
      },
    },
    {
      id: 'year-and-gap-edges',
      name: 'Year edges, a month edge and a missing day',
      why: 'A failure streak starting in December 2018 is cut at 2019-01-01; 28 February and 1 March 2019 are consecutive; 10 and 12 June are separated by a day with no run; a success on 31 December continues into 2020 but must stop at 2019-12-31.',
      rows: {
        failed: [['2018-12-30'], ['2018-12-31'], ['2019-01-01'], ['2019-01-02'], ['2019-02-28'], ['2019-03-01'], ['2019-12-30']],
        succeeded: [['2019-01-03'], ['2019-06-10'], ['2019-06-12'], ['2019-12-31'], ['2020-01-01']],
      },
    },
    {
      id: 'outside-2019',
      name: 'Nothing in 2019',
      why: 'Every run falls in 2018 or 2020, so after keeping only 2019 there is no period to report and the answer is empty.',
      rows: {
        failed: [['2018-11-04'], ['2018-11-05']],
        succeeded: [['2020-02-01'], ['2020-02-02']],
      },
    },
  ],
  orderMatters: true,
  traceRefused: 'Window functions are outside the first-release curriculum',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['period_state', 'start_date', 'end_date'],
      rows: [['failed', '2019-03-01', '2019-03-02'], ['succeeded', '2019-03-03', '2019-03-05'], ['failed', '2019-03-06', '2019-03-06'], ['succeeded', '2019-03-07', '2019-03-08']],
    },
    'year-and-gap-edges': {
      columns: ['period_state', 'start_date', 'end_date'],
      rows: [['failed', '2019-01-01', '2019-01-02'], ['succeeded', '2019-01-03', '2019-01-03'], ['failed', '2019-02-28', '2019-03-01'], ['succeeded', '2019-06-10', '2019-06-10'], ['succeeded', '2019-06-12', '2019-06-12'], ['failed', '2019-12-30', '2019-12-30'], ['succeeded', '2019-12-31', '2019-12-31']],
    },
    'outside-2019': {
      columns: ['period_state', 'start_date', 'end_date'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Reports each streak’s state with its first and last day.',
      why: 'A streak is a group of days; its start is the smallest day and its end the largest.',
      how: 'The sample’s success block of 3, 4 and 5 March becomes succeeded, 2019-03-03, 2019-03-05.',
      alternatives: 'Correlated subqueries can find each streak start and its end without any grouping.',
      tradeoff: 'MIN and MAX per group are short once the groups are labelled correctly.',
      when: 'Summarising islands of consecutive values into start and end.',
    },
    {
      line: 2,
      what: 'Opens a derived table that puts both kinds of day into one list.',
      why: 'The streaks are computed over one combined shape: state, day and group label.',
      how: 'The inner query yields eight rows for the sample, three failed and five succeeded.',
      alternatives: 'A WITH clause (CTE) would name the same list before the main query.',
      tradeoff: 'A CTE reads top-down; a derived table keeps it one statement in place.',
      when: 'Whenever rows must be reshaped before they can be grouped.',
    },
    {
      line: 3,
      what: 'Labels each failure day with the state text failed and calls the date day.',
      why: 'The output needs the state as text, and both branches must share column names.',
      how: '2019-03-01, 2019-03-02 and 2019-03-06 become three rows tagged failed.',
      alternatives: 'A table column with the state could replace the literal if the data had one.',
      tradeoff: 'The literal costs nothing and documents where the row came from.',
      when: 'Merging two tables whose meaning is carried by which table a row is in.',
    },
    {
      line: 4,
      what: 'Subtracts each failure’s position from its date, giving the same value to consecutive days.',
      why: 'Inside a run of consecutive days, date and position both grow by 1, so their difference stays fixed.',
      how: 'Positions 1, 2, 3 for 1, 2 and 6 March give 28 Feb, 28 Feb and 3 Mar: two groups.',
      alternatives: 'LAG can flag where a new run starts and a running SUM can number the runs.',
      tradeoff: 'Date minus row number is one expression; LAG plus SUM is easier to explain but longer.',
      when: 'Islands of consecutive dates or integers with no duplicates.',
    },
    {
      line: 5,
      what: 'Reads the failure days from the failed table.',
      why: 'The failed table holds every day whose job failed.',
      how: 'Three rows in the sample case.',
      alternatives: 'Reading both tables through a FULL JOIN on the date would also combine them.',
      tradeoff: 'A plain read per branch is simplest because each table has one column.',
      when: 'The first branch of any union.',
    },
    {
      line: 6,
      what: 'Keeps only failures inside 2019, both ends included.',
      why: 'Only periods in 2019 are reported, and the numbering must not see other years.',
      how: 'In the edge case 30 and 31 December 2018 are dropped, so the streak starts at 2019-01-01.',
      alternatives: 'fail_date >= date \'2019-01-01\' and fail_date < date \'2020-01-01\' is the half-open form.',
      tradeoff: 'BETWEEN on a date is inclusive and clear; the half-open form is safer for timestamps.',
      when: 'Restricting a period report to a calendar year.',
    },
    {
      line: 7,
      what: 'Stacks the success rows under the failure rows, keeping every row.',
      why: 'Both states must be grouped and sorted together in one result.',
      how: 'The sample’s three failure rows and five success rows make a list of eight.',
      alternatives: 'UNION (without ALL) would also work here because the state text keeps rows distinct.',
      tradeoff: 'UNION ALL skips a pointless duplicate check, so it is cheaper.',
      when: 'Combining rows from tables that never overlap.',
    },
    {
      line: 8,
      what: 'Labels each success day with the state succeeded, in the same columns.',
      why: 'The second branch must match the first branch column by column.',
      how: '3, 4, 5, 7 and 8 March become five rows tagged succeeded.',
      alternatives: 'Repeating the aliases here is allowed but ignored; the first branch names the columns.',
      tradeoff: 'Leaving the aliases off avoids suggesting they matter.',
      when: 'The second and later branches of a union.',
    },
    {
      line: 9,
      what: 'Computes the same date-minus-position label for successes, numbered separately.',
      why: 'Success runs are counted only among success days, so they get their own numbering.',
      how: 'Positions 1 to 5 for 3, 4, 5, 7 and 8 March give 2, 2, 2, 3 and 3 March: two groups.',
      alternatives: 'One numbering over both tables with PARTITION BY state is the same idea.',
      tradeoff: 'Separate numbering per branch keeps each branch self-contained.',
      when: 'Islands that must be computed per category.',
    },
    {
      line: 10,
      what: 'Reads the success days from the succeeded table.',
      why: 'The succeeded table holds every day whose job worked.',
      how: 'Five rows in the sample case.',
      alternatives: 'A single table with a status column would avoid the union altogether.',
      tradeoff: 'The schema is fixed by the question, so the union is needed.',
      when: 'The second branch of the union.',
    },
    {
      line: 11,
      what: 'Keeps only successes inside 2019, both ends included.',
      why: 'The same calendar-year rule applies to both states.',
      how: 'In the edge case 2020-01-01 is dropped, so the last streak ends on 2019-12-31.',
      alternatives: 'extract(year from success_date) = 2019 says the same thing but cannot use an index.',
      tradeoff: 'A range comparison on the raw column stays index-friendly.',
      when: 'Year filters on date columns.',
    },
    {
      line: 12,
      what: 'Closes the derived table and names it days.',
      why: 'PostgreSQL requires every subquery in FROM to have a name.',
      how: 'The eight sample rows are now readable as days.period_state, days.day and days.grp.',
      alternatives: 'PostgreSQL 16 and later accept an unnamed subquery, but older versions do not.',
      tradeoff: 'Naming it always works and makes the outer query easier to read.',
      when: 'Every derived table in a FROM clause.',
    },
    {
      line: 13,
      what: 'Makes one group per state and label, so each group is one streak.',
      why: 'A label alone could repeat across states, so the state is part of the key.',
      how: 'In the sample, failed with 28 Feb, failed with 3 Mar, succeeded with 2 Mar and succeeded with 3 Mar are four streaks.',
      alternatives: 'Grouping by the label only would merge a failure streak with a success streak sharing a label.',
      tradeoff: 'Including the state costs nothing and is always correct.',
      when: 'Gaps-and-islands done per category.',
    },
    {
      line: 14,
      what: 'Lists the streaks in calendar order.',
      why: 'The question asks for the periods sorted by their first day.',
      how: 'The sample prints 1 Mar, 3 Mar, 6 Mar and 7 Mar starts in that order.',
      alternatives: 'Ordering by min(day) spells out the same thing without the alias.',
      tradeoff: 'Start dates never tie, because a day belongs to one streak only.',
      when: 'Timelines and period reports.',
    },
  ],
  alternatives: [
    {
      name: 'Start and end found with NOT EXISTS',
      sql: `select 'failed' as period_state, s.fail_date as start_date,
       (select min(e.fail_date) from failed e
        where e.fail_date >= s.fail_date and e.fail_date <= '2019-12-31'
          and not exists (select 1 from failed n where n.fail_date = e.fail_date + 1 and n.fail_date <= '2019-12-31')) as end_date
from failed s
where s.fail_date between '2019-01-01' and '2019-12-31'
  and not exists (select 1 from failed p where p.fail_date = s.fail_date - 1 and p.fail_date >= '2019-01-01')
union all
select 'succeeded', s.success_date,
       (select min(e.success_date) from succeeded e
        where e.success_date >= s.success_date and e.success_date <= '2019-12-31'
          and not exists (select 1 from succeeded n where n.success_date = e.success_date + 1 and n.success_date <= '2019-12-31'))
from succeeded s
where s.success_date between '2019-01-01' and '2019-12-31'
  and not exists (select 1 from succeeded p where p.success_date = s.success_date - 1 and p.success_date >= '2019-01-01')
order by start_date;`,
      verdict: 'equivalent',
      explanation: 'A streak starts on a day whose previous day is not the same state in 2019, and ends at the first later day whose next day is not.',
      readability: 'Each rule is explicit, but the year bounds must be repeated in every subquery.',
      performance: 'Correlated subqueries per start day: fine with an index on the date, slower without.',
      prefer: 'This where window functions are unavailable; the row-number trick otherwise.',
    },
    {
      name: 'Filter whole streaks with HAVING instead of filtering days',
      sql: `select period_state, min(day) as start_date, max(day) as end_date
from (
  select 'failed' as period_state, fail_date as day,
         fail_date - (row_number() over (order by fail_date))::int as grp
  from failed
  union all
  select 'succeeded', success_date,
         success_date - (row_number() over (order by success_date))::int
  from succeeded
) as days
group by period_state, grp
having min(day) >= '2019-01-01' and max(day) <= '2019-12-31'
order by start_date;`,
      verdict: 'differs',
      differsOn: ['year-and-gap-edges'],
      explanation: 'A streak that crosses into 2018 or 2020 is thrown away whole instead of being cut at the year edge.',
      readability: 'Looks like a reasonable “keep 2019 periods” rule.',
      performance: 'Numbers every day of every year before filtering.',
      prefer: 'The reference: the question restricts the days, not the streaks.',
    },
  ],
  debugging: [
    {
      name: 'No year filter',
      sql: `select period_state, min(day) as start_date, max(day) as end_date
from (
  select 'failed' as period_state, fail_date as day,
         fail_date - (row_number() over (order by fail_date))::int as grp
  from failed
  union all
  select 'succeeded', success_date,
         success_date - (row_number() over (order by success_date))::int
  from succeeded
) as days
group by period_state, grp
order by start_date;`,
      errorPattern: null,
      differsOn: ['year-and-gap-edges', 'outside-2019'],
      what: 'No error, but streaks from 2018 and 2020 appear, and edge streaks run past the year.',
      where: 'Both branches are missing the BETWEEN on the date.',
      why: 'Without the filter every day is numbered and grouped, whatever its year.',
      diagnose: 'A start_date in 2018 or an end_date in 2020 in the result.',
      fix: "Add where … between '2019-01-01' and '2019-12-31' to both branches, before the numbering.",
      prevent: 'Check every branch of a union for the same filters.',
    },
    {
      name: 'MySQL DATE_SUB to find the previous day',
      sql: `select f.fail_date
from failed f
where not exists (select 1 from failed p where p.fail_date = date_sub(f.fail_date, interval '1 day'));`,
      errorPattern: 'function date_sub\\(date, interval\\) does not exist',
      what: 'PostgreSQL refuses the statement when it plans the subquery.',
      where: "`date_sub(f.fail_date, interval '1 day')`.",
      why: 'DATE_SUB is a MySQL function; PostgreSQL subtracts days from a date with the minus operator.',
      diagnose: 'The error names a function date_sub(date, interval) that does not exist.',
      fix: 'Write f.fail_date - 1, which gives the previous day as a date.',
      prevent: 'In PostgreSQL, date plus or minus an integer moves by whole days.',
    },
    {
      name: 'MySQL YEAR() filter',
      sql: `select fail_date
from failed
where year(fail_date) = 2019;`,
      errorPattern: 'function year\\(date\\) does not exist',
      what: 'PostgreSQL refuses the filter.',
      where: '`year(fail_date)`.',
      why: 'YEAR() is MySQL; PostgreSQL uses extract(year from …) or a date range.',
      diagnose: 'The error names a function year(date) that does not exist.',
      fix: "Use fail_date between '2019-01-01' and '2019-12-31'.",
      prevent: 'Prefer date ranges for year filters; they are portable and index-friendly.',
    },
  ],
  experiments: [
    {
      name: '6 March succeeds after all',
      hypothesis: 'If the job on 6 March succeeded, the two success streaks around it merge into one from 3 to 8 March.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["delete from failed where fail_date = '2019-03-06'", "insert into succeeded (success_date) values ('2019-03-06')"],
      why: 'Six success days in a row now share one label, and the lone failure streak disappears.',
      conclusion: 'One day can split or join streaks; the date-minus-number label follows automatically.',
      changesResult: true,
    },
    {
      name: 'UNION instead of UNION ALL',
      hypothesis: 'Removing duplicates changes nothing, because the state text makes every row distinct.',
      caseId: 'year-and-gap-edges',
      before: REFERENCE,
      after: `select period_state, min(day) as start_date, max(day) as end_date
from (
  select 'failed' as period_state, fail_date as day,
         fail_date - (row_number() over (order by fail_date))::int as grp
  from failed
  where fail_date between '2019-01-01' and '2019-12-31'
  union
  select 'succeeded', success_date,
         success_date - (row_number() over (order by success_date))::int
  from succeeded
  where success_date between '2019-01-01' and '2019-12-31'
) as days
group by period_state, grp
order by start_date;`,
      why: 'No failed row can equal a succeeded row, and each table’s dates are unique.',
      conclusion: 'UNION only adds a de-duplication step here; UNION ALL is the honest choice.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A warehouse runs a stock-sync job every night. Operations wants a 2019 timeline of how long the job kept failing or kept working, to match outages to incidents.',
    statement: 'Using the failed and succeeded days, report every maximal period of consecutive days with the same outcome between 2019-01-01 and 2019-12-31 inclusive. Return period_state (failed or succeeded), start_date and end_date, ordered by start_date.',
    objective: 'Combine two tables with UNION ALL and find islands of consecutive dates with the date-minus-row-number trick.',
    assumptions: ['The job runs at most once a day, so a date is in at most one table.', 'Days outside 2019 are ignored, and a streak crossing the year edge is cut at the edge.', 'A day with no run breaks a streak, because the days are no longer consecutive.'],
    intuition: 'Number the days of one state in order. In a run of consecutive days the date and the number rise together, so date minus number stays the same; it jumps at every break.',
    construction: ['Read failures in 2019 and tag them failed.', 'Number them in date order and subtract the number from the date.', 'Do the same for successes.', 'UNION ALL the two lists.', 'Group by state and label, taking MIN and MAX of the day.', 'Order by start date.'],
    processing: 'Inner: FROM each table → WHERE 2019 → window ROW_NUMBER → SELECT label; UNION ALL. Outer: FROM days → GROUP BY state, label → MIN/MAX → SELECT → ORDER BY start_date.',
    complexity: 'Each table is sorted once for the numbering, O(n log n), then one grouping pass.',
    mistakes: ['Filtering the year after grouping, which drops or stretches edge streaks.', 'Numbering both states together without PARTITION BY.', 'Using YEAR() or DATE_SUB from MySQL.'],
    hints: ['In a run of consecutive dates, what does date minus position look like?', 'Should 30 December 2018 affect a streak that starts on 1 January 2019?', 'How do you make two one-column tables look like one table with a state column?'],
    edgeCases: ['A streak crossing into 2019 or out of it is cut at the year edge.', '28 February and 1 March 2019 are consecutive.', 'A missing day splits a streak.', 'A single day is a streak of length one.', 'No 2019 days: empty.'],
    postgresNotes: ['date - integer gives a date in PostgreSQL; MySQL needs DATE_SUB(d, INTERVAL n DAY).', 'row_number() returns bigint; cast it to int before subtracting it from a date.', 'MySQL’s YEAR(d) is extract(year from d) in PostgreSQL.', 'Text values use single quotes; double quotes are identifiers, and a bare table name in double quotes even means the whole row.'],
    practice: 'Add a column with the length of each period in days, and keep only periods of at least three days.',
  },
};
