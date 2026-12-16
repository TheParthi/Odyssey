import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with user_day as (
  select user_id, spend_date,
         case when count(*) = 2 then 'both' else min(platform) end as platform,
         sum(amount) as amount
  from spending
  group by user_id, spend_date
)
select d.spend_date, p.platform,
       coalesce(sum(u.amount), 0) as total_amount,
       count(u.user_id) as total_users
from (select distinct spend_date from spending) d
cross join (values ('desktop'), ('mobile'), ('both')) as p(platform)
left join user_day u on u.spend_date = d.spend_date and u.platform = p.platform
group by d.spend_date, p.platform
order by d.spend_date, p.platform;`;

export const platformSpendSplit: SqlProblemDef = {
  id: 'platform-spend-split',
  title: 'Daily spend split into mobile-only, desktop-only and both',
  catalogueIds: ['lc1127'],
  interpreted: false,
  area: 14,
  concepts: [
    'classify each user-day before totalling',
    'CROSS JOIN builds every date × category pair',
    'LEFT JOIN plus COALESCE shows empty groups as zeros',
    'COUNT(column) ignores the NULLs of unmatched pairs',
    'a CTE as a named intermediate step',
  ],
  tables: [
    {
      name: 'spending',
      meaning: 'What each customer of an online grocery shop spent per day on each platform.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The customer.' },
        { name: 'spend_date', type: 'date', primaryKey: true, meaning: 'The day of the purchases.' },
        { name: 'platform', type: 'text', primaryKey: true, meaning: "Where they shopped: 'desktop' or 'mobile'." },
        { name: 'amount', type: 'integer', meaning: 'Total spent on that platform that day, in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'On 2025-03-10 user 1 shops on both platforms (200), users 2 and 4 only on mobile (105) and user 3 only on desktop (300). On 2025-03-11 nobody uses both, so that row must still appear with zeros.',
      rows: {
        spending: [
          [1, '2025-03-10', 'mobile', 120],
          [1, '2025-03-10', 'desktop', 80],
          [2, '2025-03-10', 'mobile', 45],
          [3, '2025-03-10', 'desktop', 300],
          [4, '2025-03-10', 'mobile', 60],
          [1, '2025-03-11', 'desktop', 150],
          [3, '2025-03-11', 'mobile', 90],
        ],
      },
    },
    {
      id: 'zero-groups',
      name: 'Days with empty categories',
      why: 'On 2025-04-01 both users shop on both platforms, so desktop-only and mobile-only are zero rows; on 2025-04-02 only desktop is used, so mobile and both are zeros.',
      rows: {
        spending: [
          [7, '2025-04-01', 'desktop', 10],
          [7, '2025-04-01', 'mobile', 15],
          [8, '2025-04-01', 'desktop', 20],
          [8, '2025-04-01', 'mobile', 5],
          [7, '2025-04-02', 'desktop', 40],
        ],
      },
    },
    {
      id: 'no-spending',
      name: 'No purchases',
      why: 'With no spending rows there are no dates to report on, so the answer is empty rather than three rows of zeros.',
      rows: { spending: [] },
    },
  ],
  orderMatters: false,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['spend_date', 'platform', 'total_amount', 'total_users'],
      rows: [['2025-03-10', 'both', '200', 1], ['2025-03-10', 'desktop', '300', 1], ['2025-03-10', 'mobile', '105', 2], ['2025-03-11', 'both', '0', 0], ['2025-03-11', 'desktop', '150', 1], ['2025-03-11', 'mobile', '90', 1]],
    },
    'zero-groups': {
      columns: ['spend_date', 'platform', 'total_amount', 'total_users'],
      rows: [['2025-04-01', 'both', '50', 2], ['2025-04-01', 'desktop', '0', 0], ['2025-04-01', 'mobile', '0', 0], ['2025-04-02', 'both', '0', 0], ['2025-04-02', 'desktop', '40', 1], ['2025-04-02', 'mobile', '0', 0]],
    },
    'no-spending': {
      columns: ['spend_date', 'platform', 'total_amount', 'total_users'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a named step, user_day, holding one row per customer per day.',
      why: 'A customer’s category for a day depends on all their rows that day, so it must be decided before totalling.',
      how: 'User 1 on 2025-03-10 has a mobile and a desktop row, which become one user_day row.',
      alternatives: 'The same SELECT could be written as a derived table inside the FROM clause.',
      tradeoff: 'A CTE names the step and reads top to bottom, but the trace cannot draw it.',
      when: 'Multi-step reports where one aggregation feeds another.',
    },
    {
      line: 2,
      what: 'Keeps the customer and the day as the identity of each user_day row.',
      why: 'The category and the amount are both per customer per day.',
      how: 'The sample’s seven rows become six user-days: user 1 twice, users 2, 3 and 4 once on the 10th, user 3 on the 11th.',
      alternatives: 'Selecting the platform directly here would need it in GROUP BY and would split user 1 again.',
      tradeoff: 'Grouping by the two columns collapses exactly the rows that must be classified together.',
      when: 'Turning a per-platform table into a per-person table.',
    },
    {
      line: 3,
      what: 'Labels the user-day as both when there are two platform rows, otherwise as the one platform used.',
      why: 'The key allows at most one row per platform, so two rows mean desktop and mobile.',
      how: 'User 1 on 2025-03-10 has two rows and becomes both; user 2 has one row and min(platform) is mobile.',
      alternatives: 'count(distinct platform) = 2, or bool_or tests on each platform, express the same rule.',
      tradeoff: 'count(*) = 2 relies on the key; count(distinct) is safer if duplicates were possible.',
      when: 'Classifying a group by which values it contains.',
    },
    {
      line: 4,
      what: 'Adds up what the customer spent that day across platforms.',
      why: 'A both customer’s total includes their desktop and mobile spending together.',
      how: 'User 1 on 2025-03-10 spends 120 + 80 = 200.',
      alternatives: 'Keeping desktop and mobile sums separately would allow a richer breakdown.',
      tradeoff: 'One total is exactly what the report needs and nothing more.',
      when: 'Combining a person’s spending across channels.',
    },
    {
      line: 5,
      what: 'Reads the spending rows for the user_day step.',
      why: 'Every classification starts from the raw per-platform rows.',
      how: 'All seven sample rows are read here.',
      alternatives: 'A pre-built daily summary table would remove this step but is not part of the schema.',
      tradeoff: 'Reading the base table keeps the report always in step with the data.',
      when: 'The first stage of a staged aggregation.',
    },
    {
      line: 6,
      what: 'Groups the spending rows per customer and day.',
      why: 'This is what turns platform rows into one classified user-day.',
      how: 'User 1’s two rows on 2025-03-10 form one group; their 2025-03-11 row forms another.',
      alternatives: 'Grouping by user only would mix different days together.',
      tradeoff: 'Both columns are needed because the category can change from day to day.',
      when: 'Any per-person-per-day rollup.',
    },
    {
      line: 8,
      what: 'Returns the date and the category for each row of the final report.',
      why: 'The report has one row per date and category, including empty categories.',
      how: 'The sample has two dates and three categories, so six rows.',
      alternatives: 'u.spend_date and u.platform would be NULL for empty categories, so d and p are used.',
      tradeoff: 'Take labels from the complete grid, not from the side that may be missing.',
      when: 'Reports whose rows are fixed by a grid of labels.',
    },
    {
      line: 9,
      what: 'Totals the spending of the customers in each date and category, with 0 for none.',
      why: 'sum over only NULLs is NULL, but the report asks for 0 in an empty category.',
      how: 'Mobile on 2025-03-10 is 45 + 60 = 105; both on 2025-03-11 has no users and becomes 0.',
      alternatives: 'sum(coalesce(u.amount, 0)) also gives 0 because the grid row brings one NULL to sum.',
      tradeoff: 'COALESCE outside the SUM states the intent: an empty group totals zero.',
      when: 'Totals that must show zero for empty groups after a LEFT JOIN.',
    },
    {
      line: 10,
      what: 'Counts the customers in each date and category.',
      why: 'count(u.user_id) skips the NULL that an empty grid cell carries, so empty categories show 0.',
      how: 'Mobile on 2025-03-10 counts users 2 and 4, so 2; both on 2025-03-11 counts nothing, so 0.',
      alternatives: 'count(*) would count the grid row itself and show 1 for empty categories.',
      tradeoff: 'Counting a column from the optional side is the standard way to get honest zeros.',
      when: 'Counting matches after a LEFT JOIN.',
    },
    {
      line: 11,
      what: 'Lists each date that has any spending, once.',
      why: 'Every date in the data must get all three categories.',
      how: 'The sample gives two dates: 2025-03-10 and 2025-03-11.',
      alternatives: 'select distinct spend_date from user_day gives the same dates from the CTE.',
      tradeoff: 'Dates with no spending at all are not reported, which matches the source.',
      when: 'Building the date side of a reporting grid.',
    },
    {
      line: 12,
      what: 'Pairs every date with each of the three categories.',
      why: 'A CROSS JOIN creates the rows that must exist even when nobody fits a category.',
      how: 'Two dates times three categories gives six grid rows in the sample.',
      alternatives: "A CTE of select 'desktop' union all select 'mobile' union all select 'both' gives the same list.",
      tradeoff: 'VALUES is the shortest way to write a small fixed list inline.',
      when: 'Reports that must show every combination of two label sets.',
    },
    {
      line: 13,
      what: 'Attaches the classified user-days that match each date and category, keeping empty pairs.',
      why: 'A LEFT JOIN keeps grid rows with no customers, which become the zero rows.',
      how: 'The grid row (2025-03-11, both) finds no user-day and keeps NULLs on the u side.',
      alternatives: 'Correlated subqueries for the sum and count per grid row avoid the join.',
      tradeoff: 'An inner join here would remove exactly the zero rows the report requires.',
      when: 'Filling a fixed grid with data that may be sparse.',
    },
    {
      line: 14,
      what: 'Makes one group per date and category.',
      why: 'Several customers can fall into the same cell, and they are totalled together.',
      how: 'Mobile on 2025-03-10 gets two user-days (users 2 and 4) in one group.',
      alternatives: 'Grouping by u.platform would put all empty cells of a date into one NULL group.',
      tradeoff: 'Grouping by the grid’s own columns keeps exactly one row per cell.',
      when: 'Aggregating over a date × category grid.',
    },
    {
      line: 15,
      what: 'Sorts by date and then category and ends the statement.',
      why: 'Any order is accepted; this keeps each date’s three rows together.',
      how: 'Within 2025-03-10 the rows come as both, desktop, mobile in text order.',
      alternatives: 'A CASE in ORDER BY could force desktop, mobile, both as in the source example.',
      tradeoff: 'Plain text order is deterministic and needs no extra code.',
      when: 'Presenting a grid report grouped by date.',
    },
  ],
  alternatives: [
    {
      name: 'Separate CTEs for dates and platforms',
      sql: `with platforms as (
  select 'desktop' as platform
  union all select 'mobile'
  union all select 'both'
),
dates as (
  select distinct spend_date from spending
),
user_day as (
  select user_id, spend_date,
         case when count(distinct platform) = 2 then 'both' else min(platform) end as platform,
         sum(amount) as amount
  from spending
  group by user_id, spend_date
)
select d.spend_date, p.platform,
       coalesce(sum(u.amount), 0) as total_amount,
       count(u.user_id) as total_users
from dates d
cross join platforms p
left join user_day u on u.spend_date = d.spend_date and u.platform = p.platform
group by d.spend_date, p.platform
order by d.spend_date, p.platform;`,
      verdict: 'equivalent',
      explanation: 'The grid’s two sides are named CTEs, and the classification counts distinct platforms instead of rows.',
      readability: 'Every step has a name, which helps when the report grows.',
      performance: 'The same plan in practice.',
      prefer: 'This when the report will be extended; the reference for brevity.',
    },
    {
      name: 'Group the classified user-days without a grid',
      sql: `with user_day as (
  select user_id, spend_date,
         case when count(*) = 2 then 'both' else min(platform) end as platform,
         sum(amount) as amount
  from spending
  group by user_id, spend_date
)
select spend_date, platform, sum(amount) as total_amount, count(*) as total_users
from user_day
group by spend_date, platform
order by spend_date, platform;`,
      verdict: 'differs',
      differsOn: ['sample', 'zero-groups'],
      explanation: 'Only categories that have customers appear, so both on 2025-03-11 and the empty categories of April are missing instead of showing zeros.',
      readability: 'Shorter and natural, which is why the empty rows are easily forgotten.',
      performance: 'Cheaper: no grid and no outer join.',
      prefer: 'The reference: the report must list all three categories for every date.',
    },
  ],
  debugging: [
    {
      name: 'Totalling raw platform rows',
      sql: `select spend_date, platform, sum(amount) as total_amount, count(*) as total_users
from spending
group by spend_date, platform
order by spend_date, platform;`,
      errorPattern: null,
      differsOn: ['sample', 'zero-groups'],
      what: 'No error, but there is never a both row, and customers who used both platforms are counted twice.',
      where: 'Grouping spending directly by its platform column.',
      why: 'The table has one row per platform, so a both customer is split into a desktop row and a mobile row.',
      diagnose: 'The both category is missing and desktop plus mobile users exceed the number of customers.',
      fix: 'Classify each customer-day first, then total by the classification.',
      prevent: 'Ask whether the category belongs to a row or to a group of rows.',
    },
    {
      name: 'Counting grid rows',
      sql: `with user_day as (
  select user_id, spend_date,
         case when count(*) = 2 then 'both' else min(platform) end as platform,
         sum(amount) as amount
  from spending
  group by user_id, spend_date
)
select d.spend_date, p.platform,
       coalesce(sum(u.amount), 0) as total_amount,
       count(*) as total_users
from (select distinct spend_date from spending) d
cross join (values ('desktop'), ('mobile'), ('both')) as p(platform)
left join user_day u on u.spend_date = d.spend_date and u.platform = p.platform
group by d.spend_date, p.platform
order by d.spend_date, p.platform;`,
      errorPattern: null,
      differsOn: ['sample', 'zero-groups'],
      what: 'No error, but empty categories show 1 user with a total of 0.',
      where: '`count(*)` for total_users.',
      why: 'The LEFT JOIN keeps one row for an empty grid cell, and count(*) counts that row.',
      diagnose: 'A category with total_amount 0 claims one user.',
      fix: 'Count a column from the optional side: `count(u.user_id)`.',
      prevent: 'After a LEFT JOIN, count a column of the right-hand table, never *.',
    },
    {
      name: 'MySQL IF()',
      sql: `select user_id, spend_date,
       if(count(*) = 2, 'both', min(platform)) as platform,
       sum(amount) as amount
from spending
group by user_id, spend_date;`,
      errorPattern: 'function if\\(boolean, unknown, text\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: "`if(count(*) = 2, 'both', min(platform))`.",
      why: 'IF() is a MySQL function; PostgreSQL has no function called if.',
      diagnose: 'A “function if(boolean, unknown, text) does not exist” error.',
      fix: "Write `case when count(*) = 2 then 'both' else min(platform) end`.",
      prevent: 'Use CASE for conditional values; it is standard SQL and works in MySQL too.',
    },
  ],
  experiments: [
    {
      name: 'User 3 also buys on desktop on 2025-03-11',
      hypothesis: 'A desktop purchase moves user 3 from mobile-only to both on that day.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into spending (user_id, spend_date, platform, amount) values (3, '2025-03-11', 'desktop', 20)"],
      why: 'User 3 now has two rows on 2025-03-11, so they become both with 90 + 20 = 110, and mobile drops to zero.',
      conclusion: 'A customer is counted in exactly one category per day, decided by all of their rows that day.',
      changesResult: true,
    },
    {
      name: 'Classify with count(distinct platform)',
      hypothesis: 'Counting distinct platforms instead of rows gives the same report, because the key forbids duplicates.',
      caseId: 'sample',
      before: REFERENCE,
      after: `with user_day as (
  select user_id, spend_date,
         case when count(distinct platform) = 2 then 'both' else min(platform) end as platform,
         sum(amount) as amount
  from spending
  group by user_id, spend_date
)
select d.spend_date, p.platform,
       coalesce(sum(u.amount), 0) as total_amount,
       count(u.user_id) as total_users
from (select distinct spend_date from spending) d
cross join (values ('desktop'), ('mobile'), ('both')) as p(platform)
left join user_day u on u.spend_date = d.spend_date and u.platform = p.platform
group by d.spend_date, p.platform
order by d.spend_date, p.platform;`,
      why: 'The key (user_id, spend_date, platform) means a user-day has at most one row per platform.',
      conclusion: 'count(*) = 2 is safe under this key; count(distinct) keeps working if the key ever changes.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'An online grocery shop sells through a website and a mobile app. The product team wants to know, day by day, how many customers shopped only on mobile, only on desktop, or on both, and how much each group spent.',
    statement: 'For every date that has spending, return spend_date, platform (desktop, mobile or both), total_amount and total_users. A customer who used both platforms that day counts once under both with their combined spending. Every date shows all three categories, with 0 and 0 when a category has nobody. Any order is accepted.',
    objective: 'Classify each customer-day in a CTE, build a date × category grid with CROSS JOIN, and fill it with a LEFT JOIN so empty categories show zeros.',
    assumptions: [
      'Each customer has at most one row per day per platform, as the key guarantees.',
      'Only dates that appear in spending are reported; with no spending the answer is empty.',
      'Empty categories appear with total_amount 0 and total_users 0.',
    ],
    intuition: 'First decide which bucket each customer falls into for each day. Then lay out every date with all three buckets and drop the customers into them; empty buckets keep their zeros.',
    construction: [
      'Group spending by customer and day; label two platforms as both, one as that platform; sum the amount.',
      'List the distinct dates and cross join them with the three labels.',
      'LEFT JOIN the classified user-days on date and label.',
      'Group by date and label; COALESCE the sum to 0 and count u.user_id.',
    ],
    processing: 'CTE user_day (FROM spending → GROUP BY user, day → CASE label and SUM) → FROM dates CROSS JOIN labels → LEFT JOIN user_day → GROUP BY date, label → SUM, COUNT → SELECT → ORDER BY.',
    complexity: 'One grouping pass over spending, a grid of 3 × dates rows and one join and grouping over it: about O(n + 3d) with hashing.',
    mistakes: [
      'Grouping raw rows by platform, so there is no both category and both customers count twice.',
      'Forgetting the grid, so empty categories disappear.',
      'Counting * after the LEFT JOIN, so empty categories show 1 user.',
      'Using MySQL’s IF() instead of CASE.',
    ],
    hints: [
      'Is “both” a property of one row or of a customer’s day?',
      'Which rows must exist even if nobody is in them, and how can you create them?',
      'What does count(*) count for a grid row that matched nothing?',
    ],
    edgeCases: [
      'A day where nobody uses both platforms: a both row with zeros.',
      'A day where everyone uses both: desktop and mobile rows with zeros.',
      'The same customer in different categories on different days.',
      'No spending at all: an empty answer.',
    ],
    postgresNotes: [
      'MySQL ENUM columns become text here; a CHECK constraint or PostgreSQL enum type could restrict the values.',
      'MySQL’s IF(cond, a, b) becomes CASE WHEN cond THEN a ELSE b END in PostgreSQL.',
      "PostgreSQL can write a small fixed list inline as (values ('desktop'), ('mobile'), ('both')) as p(platform); MySQL 8 needs VALUES ROW(...) or a UNION.",
    ],
    practice: 'Add a fourth column, avg_amount, with each category’s average spend per customer rounded to two decimals, showing 0.00 for empty categories.',
  },
};
