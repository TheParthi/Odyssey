import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select v.user_id,
       max(coalesce((select min(n.visit_date) from user_visits n where n.user_id = v.user_id and n.visit_date > v.visit_date), date '2021-01-01') - v.visit_date) as biggest_window
from user_visits v
group by v.user_id
order by v.user_id;`;

export const biggestVisitGap: SqlProblemDef = {
  id: 'biggest-visit-gap',
  title: 'Longest gap between a customer’s visits',
  catalogueIds: ['lc1709'],
  interpreted: false,
  area: 14,
  concepts: ['the next row found with a correlated MIN', 'COALESCE supplies “today” after the last visit', 'date minus date gives days', 'LEAD as the window version', 'duplicate rows'],
  tables: [
    {
      name: 'user_visits',
      meaning: 'Days on which loyalty-card holders visited a garden centre. There is no key: a holder who swiped twice on one day appears twice.',
      columns: [
        { name: 'user_id', type: 'integer', meaning: 'The loyalty-card holder who visited.' },
        { name: 'visit_date', type: 'date', meaning: 'The day of the visit.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 1’s gaps are 39, 17 and 17 days (the last to 2021-01-01), so 39. User 2’s longest wait is from 2020-06-20 to today, 195 days. User 4 visited once, on 2020-12-25, which is 7 days before today.',
      rows: {
        user_visits: [
          [1, '2020-10-20'],
          [1, '2020-11-28'],
          [1, '2020-12-15'],
          [2, '2020-06-01'],
          [2, '2020-06-20'],
          [4, '2020-12-25'],
        ],
      },
    },
    {
      id: 'duplicates-and-month-ends',
      name: 'Duplicate swipes, leap February and New Year’s Eve',
      why: 'User 7 swiped twice on 2020-02-28, and the next visit is 306 days later; user 8 swiped twice on 2020-12-31, one day before today; user 9’s 2020-01-31 to 2020-03-01 gap crosses leap-year February (30 days) but the longest is 305.',
      rows: {
        user_visits: [
          [7, '2020-02-28'],
          [7, '2020-02-28'],
          [7, '2020-12-30'],
          [8, '2020-12-31'],
          [8, '2020-12-31'],
          [9, '2020-01-31'],
          [9, '2020-03-01'],
          [9, '2020-12-31'],
        ],
      },
    },
    {
      id: 'no-visits',
      name: 'No visits recorded',
      why: 'With no visits there is no user and no gap to measure, so the answer is empty rather than a row of NULLs.',
      rows: { user_visits: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'biggest_window'],
      rows: [[1, 39], [2, 195], [4, 7]],
    },
    'duplicates-and-month-ends': {
      columns: ['user_id', 'biggest_window'],
      rows: [[7, 306], [8, 1], [9, 305]],
    },
    'no-visits': {
      columns: ['user_id', 'biggest_window'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the user, one row per loyalty-card holder.',
      why: 'The answer reports the biggest window for each user separately.',
      how: 'The sample has users 1, 2 and 4, so three rows.',
      alternatives: 'Without grouping, there would be one row per visit instead of one per user.',
      tradeoff: 'Grouping by user collapses the visits after their gaps are computed.',
      when: 'Per-user summaries of an event log.',
    },
    {
      line: 2,
      what: 'For each visit, finds the next later visit (or today) and keeps the user’s largest difference in days.',
      why: 'A window runs from a visit to the next visit; after the last visit it runs to 2021-01-01. Subtracting two dates gives whole days.',
      how: 'User 1’s 2020-10-20 visit is followed by 2020-11-28, 39 days; the 2020-12-15 visit has no later one, so it is compared with 2021-01-01: 17 days. The maximum is 39.',
      alternatives: "lead(visit_date, 1, date '2021-01-01') over (partition by user_id order by visit_date) gives the next date with a window.",
      tradeoff: 'The correlated MIN is drawable but runs once per visit; LEAD reads the table once.',
      when: 'Gaps between consecutive events when window functions are not wanted.',
    },
    {
      line: 3,
      what: 'Reads every visit, calling the table `v`.',
      why: 'Every visit starts a window, so every visit must be looked at.',
      how: 'The six sample visits each get a “next date” and a gap.',
      alternatives: 'Reading DISTINCT visits first would drop duplicates but needs a derived table.',
      tradeoff: 'Duplicates are harmless here because the next date is strictly later.',
      when: 'Event logs that may contain repeated rows.',
    },
    {
      line: 4,
      what: 'Makes one group per loyalty-card holder.',
      why: 'MAX must pick the biggest gap among one user’s visits.',
      how: 'User 1’s three gaps (39, 17, 17) form one group.',
      alternatives: 'Grouping by user and month would give a biggest window per month instead.',
      tradeoff: 'Grouping by the user alone matches the question exactly.',
      when: 'Any per-entity maximum over rows.',
    },
    {
      line: 5,
      what: 'Sorts users in ascending order and ends the statement.',
      why: 'The result must be ordered by user_id.',
      how: 'The sample answer comes out for users 1, 2 and 4 in that order.',
      alternatives: 'Ordering by biggest_window would show the least loyal users first.',
      tradeoff: 'user_id is unique per output row, so the order is fully deterministic.',
      when: 'Whenever the question names the output order.',
    },
  ],
  alternatives: [
    {
      name: 'LEAD with a default of today',
      sql: `select user_id, max(next_date - visit_date) as biggest_window
from (
  select user_id, visit_date,
         lead(visit_date, 1, date '2021-01-01') over (partition by user_id order by visit_date) as next_date
  from user_visits
) gaps
group by user_id
order by user_id;`,
      verdict: 'equivalent',
      explanation: 'LEAD reads the next visit in date order and falls back to 2021-01-01 after the last one. A duplicate date gives a 0-day gap, which never wins the maximum.',
      readability: 'The usual pattern for gaps between consecutive rows.',
      performance: 'One sort per user; no repeated lookups.',
      prefer: 'This on real data; the correlated form when the steps should be traced.',
    },
    {
      name: 'Forgetting today',
      sql: `select user_id, max(next_date - visit_date) as biggest_window
from (
  select user_id, visit_date,
         lead(visit_date) over (partition by user_id order by visit_date) as next_date
  from user_visits
) gaps
group by user_id
order by user_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'duplicates-and-month-ends'],
      explanation: 'Without a default, the last visit’s gap is NULL and MAX ignores it, so the wait since the last visit never counts and one-visit users get NULL.',
      readability: 'One argument shorter.',
      performance: 'The same.',
      prefer: 'The default of 2021-01-01: the question measures the last visit against today.',
    },
  ],
  debugging: [
    {
      name: 'MySQL DATEDIFF',
      sql: `select v.user_id,
       max(datediff(coalesce((select min(n.visit_date) from user_visits n where n.user_id = v.user_id and n.visit_date > v.visit_date), date '2021-01-01'), v.visit_date)) as biggest_window
from user_visits v
group by v.user_id
order by v.user_id;`,
      errorPattern: 'function datediff\\(date, date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`datediff(…, v.visit_date)`.',
      why: 'DATEDIFF is a MySQL function. In PostgreSQL one date minus another already gives the number of days as an integer.',
      diagnose: 'A “function datediff(date, date) does not exist” error.',
      fix: 'Write `later_date - earlier_date`.',
      prevent: 'Translate MySQL date functions to PostgreSQL date arithmetic.',
    },
    {
      name: 'First to last visit',
      sql: `select user_id, max(visit_date) - min(visit_date) as biggest_window
from user_visits
group by user_id
order by user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'duplicates-and-month-ends'],
      what: 'No error; the numbers are the span from first to last visit.',
      where: '`max(visit_date) - min(visit_date)`.',
      why: 'The span adds up every gap between the first and last visit and ignores the wait until today, so it is neither the biggest single gap nor the right last window.',
      diagnose: 'One-visit users show 0, and users with many visits show suspiciously large numbers.',
      fix: 'Compute one gap per visit (to the next visit or today), then take the maximum.',
      prevent: 'Check the answer on a user with three or more visits by hand.',
    },
  ],
  experiments: [
    {
      name: 'Today is New Year’s Eve instead',
      hypothesis: 'Moving “today” one day earlier shortens every last-visit window by one, changing users whose biggest gap is the wait since their last visit.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select v.user_id,
       max(coalesce((select min(n.visit_date) from user_visits n where n.user_id = v.user_id and n.visit_date > v.visit_date), date '2020-12-31') - v.visit_date) as biggest_window
from user_visits v
group by v.user_id
order by v.user_id;`,
      why: 'User 2 drops from 195 to 194 and user 4 from 7 to 6; user 1’s biggest gap (39) is between two visits and stays.',
      conclusion: 'The fixed “today” matters only where the last window is the largest.',
      changesResult: true,
    },
    {
      name: 'A duplicate swipe for user 1',
      hypothesis: 'Recording user 1’s 2020-11-28 visit twice does not change any biggest window.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into user_visits (user_id, visit_date) values (1, '2020-11-28')"],
      why: 'The next strictly later visit of both copies is 2020-12-15, so both give the same 17-day gap and the maximum stays 39.',
      conclusion: 'Looking for a strictly later date makes duplicate rows harmless.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A garden centre’s loyalty team wants to know, for each card holder, the longest they ever went without visiting, counting the wait since their latest visit up to 1 January 2021.',
    statement: 'For each user_id in user_visits, return biggest_window: the largest number of days between a visit and that user’s next visit, where the last visit is compared with 2021-01-01. Order by user_id.',
    objective: 'Pair each event with the next one using a correlated MIN, fill the last gap with a fixed date, and take a per-user maximum.',
    assumptions: ['“Today” is fixed at 2021-01-01.', 'Every visit is on or before 2021-01-01.', 'Duplicate rows are repeated swipes on the same day and add no new gap.'],
    intuition: 'Line up each user’s visits by date; each visit waits until the next one, the last waits until today, and the longest wait is the answer.',
    construction: ['For each visit, find the earliest strictly later visit of the same user.', 'If there is none, use 2021-01-01.', 'Subtract the visit date to get days.', 'Take the maximum per user and order by user.'],
    processing: 'FROM user_visits → per row, correlated MIN of later dates → COALESCE with today → subtract → GROUP BY user → MAX → ORDER BY user_id.',
    complexity: 'The correlated form is O(n²) per user without an index; the LEAD form sorts once, O(n log n).',
    mistakes: ['Forgetting the window from the last visit to today.', 'Using MySQL’s DATEDIFF.', 'Taking first-to-last span instead of the biggest single gap.'],
    hints: ['What is the window after a user’s last visit?', 'What does date minus date give in PostgreSQL?', 'How do duplicate dates affect “the next later visit”?'],
    edgeCases: ['A single visit: the gap to today.', 'A visit on 2020-12-31: 1 day.', 'Duplicate rows.', 'Gaps across a leap-year February.', 'No visits: empty.'],
    postgresNotes: ['MySQL’s DATEDIFF(a, b) becomes a - b on two dates in PostgreSQL, giving an integer number of days.', "A date literal is written date '2021-01-01'; MySQL accepts the looser '2021-1-1' string in date functions."],
    practice: 'Return, for each user, the date their biggest window started as well as its length.',
  },
};
