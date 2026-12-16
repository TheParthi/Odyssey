import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select a.ad_id,
       round(coalesce(100.0 * sum(case when a.action = 'Clicked' then 1 else 0 end)
             / nullif(sum(case when a.action in ('Clicked', 'Viewed') then 1 else 0 end), 0), 0), 2) as ctr
from ads a
group by a.ad_id
order by ctr desc, a.ad_id;`;

export const adsClickThroughRate: SqlProblemDef = {
  id: 'ads-click-through-rate',
  title: 'Click-through rate of each ad',
  catalogueIds: ['lc1322'],
  interpreted: false,
  area: 10,
  concepts: ['GROUP BY with conditional sums', 'CASE turns an action into 1 or 0', 'NULLIF guards a zero denominator', 'COALESCE turns “no rate” into 0', 'numeric division and ROUND'],
  tables: [
    {
      name: 'ads',
      meaning: 'How each user reacted to each banner ad in a recipe app. A user reacts to a given ad once.',
      columns: [
        { name: 'ad_id', type: 'integer', primaryKey: true, meaning: 'The banner ad.' },
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The user who was shown the ad.' },
        { name: 'action', type: 'text', meaning: "'Clicked' (tapped the ad), 'Viewed' (looked but did not tap) or 'Ignored' (scrolled past)." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Ad 104 has one click and nothing else (100.00), ad 102 two clicks and a view (66.67), ad 101 a click, two views and an ignore (33.33), and ads 103 and 105 have no clicks (0.00, tied, so ad_id breaks the tie).',
      rows: {
        ads: [
          [101, 1, 'Clicked'],
          [101, 2, 'Viewed'],
          [101, 3, 'Viewed'],
          [101, 4, 'Ignored'],
          [102, 1, 'Clicked'],
          [102, 5, 'Clicked'],
          [102, 6, 'Viewed'],
          [103, 2, 'Ignored'],
          [103, 3, 'Ignored'],
          [104, 4, 'Clicked'],
          [105, 1, 'Viewed'],
          [105, 5, 'Viewed'],
        ],
      },
    },
    {
      id: 'ties-and-rounding',
      name: 'Equal rates and a repeating decimal',
      why: 'Ads 3 and 7 both reach exactly 50.00 with different counts, so ad_id decides their order; ad 12 is 1 of 6 (16.67) and ad 9 was only ignored, so it has no clicks or views and shows 0.00.',
      rows: {
        ads: [
          [3, 21, 'Clicked'],
          [3, 22, 'Viewed'],
          [7, 21, 'Clicked'],
          [7, 23, 'Clicked'],
          [7, 24, 'Viewed'],
          [7, 25, 'Viewed'],
          [9, 22, 'Ignored'],
          [12, 21, 'Clicked'],
          [12, 22, 'Viewed'],
          [12, 23, 'Viewed'],
          [12, 24, 'Viewed'],
          [12, 25, 'Viewed'],
          [12, 26, 'Viewed'],
        ],
      },
    },
    {
      id: 'no-ads',
      name: 'No ad reactions recorded',
      why: 'With no rows there is no ad to report a rate for, so the answer is empty.',
      rows: { ads: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['ad_id', 'ctr'],
      rows: [[104, '100.00'], [102, '66.67'], [101, '33.33'], [103, '0.00'], [105, '0.00']],
    },
    'ties-and-rounding': {
      columns: ['ad_id', 'ctr'],
      rows: [[3, '50.00'], [7, '50.00'], [12, '16.67'], [9, '0.00']],
    },
    'no-ads': {
      columns: ['ad_id', 'ctr'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the ad each output row is about.',
      why: 'The answer has one row per ad that appears in the table.',
      how: 'The sample has five distinct ads, 101 to 105, so the answer has five rows.',
      alternatives: 'Joining to a separate ads catalogue would be needed only to list ads nobody was shown.',
      tradeoff: 'Taking ad_id from the reactions table reports exactly the ads that have reactions.',
      when: 'Per-item rates computed from an event table.',
    },
    {
      line: 2,
      what: 'Counts the clicks and scales them to a percentage with a numeric 100.0.',
      why: 'CTR is clicks divided by (clicks + views) times 100, and the 100.0 makes the division numeric.',
      how: "For ad 101 the CASE gives 1 for user 1's click and 0 for the other three rows, so the numerator is 100.0 × 1 = 100.0.",
      alternatives: "count(*) filter (where a.action = 'Clicked') counts the clicks without a CASE.",
      tradeoff: 'CASE inside SUM works in every SQL dialect; FILTER is PostgreSQL-specific but shorter.',
      when: 'Whenever a rate needs the count of one kind of event in a group.',
    },
    {
      line: 3,
      what: 'Divides by clicks plus views, guarding zero, then turns no rate into 0 and rounds to two places.',
      why: 'Ignored rows do not count, and an ad with no clicks or views must show 0.00 instead of failing.',
      how: 'Ad 101 has 1 click and 2 views: 100.0 / 3 = 33.33. Ad 103 has 0, so NULLIF makes it NULL, the division is NULL, and COALESCE gives 0.00.',
      alternatives: 'A CASE WHEN denominator = 0 THEN 0 ELSE … END says the same thing more verbosely.',
      tradeoff: 'NULLIF plus COALESCE is compact but needs reading inside out; CASE is wordier but linear.',
      when: 'Any division whose denominator can be zero for some groups.',
    },
    {
      line: 4,
      what: 'Reads every reaction row, calling the table `a`.',
      why: 'Clicks, views and ignores all live in this one table.',
      how: 'Twelve reaction rows in the sample, spread over five ads.',
      alternatives: 'Filtering out Ignored rows in WHERE would lose ads that were only ignored, like ad 103.',
      tradeoff: 'Reading all rows and ignoring Ignored in the arithmetic keeps every ad in the answer.',
      when: 'When groups with no relevant rows must still be reported.',
    },
    {
      line: 5,
      what: 'Makes one group of reaction rows per ad.',
      why: 'The click-through rate is reported per ad.',
      how: 'Ad 102’s three rows (two clicks, one view) form one group.',
      alternatives: 'Grouping by ad_id and user_id would give one row per reaction, not per ad.',
      tradeoff: 'Group by exactly the columns that identify an output row.',
      when: 'Per-item aggregates over event tables.',
    },
    {
      line: 6,
      what: 'Sorts by rate, highest first, then by ad number for ties, and ends the statement.',
      why: 'The question asks for ctr descending with ad_id ascending as the tie-breaker.',
      how: 'Order is 104 (100.00), 102 (66.67), 101 (33.33), then the tied 103 and 105 at 0.00 by ad_id.',
      alternatives: 'Writing the whole expression again instead of the alias ctr also works but is longer.',
      tradeoff: 'Using the output alias is short; it works because PostgreSQL resolves ORDER BY names against the SELECT list.',
      when: 'Ranked lists where ties need a stable, documented order.',
    },
  ],
  alternatives: [
    {
      name: 'Average of 100s and 0s over clicks and views',
      sql: `select ad_id,
       round(coalesce(avg(case when action = 'Clicked' then 100.0
                               when action = 'Viewed' then 0 end), 0), 2) as ctr
from ads
group by ad_id
order by ctr desc, ad_id;`,
      verdict: 'equivalent',
      explanation: 'Ignored rows become NULL and AVG skips NULLs, so the average of 100s and 0s over clicks and views is the CTR; an ad with only ignores averages nothing and COALESCE gives 0.',
      readability: 'One aggregate instead of two, but the NULL-skipping trick must be known.',
      performance: 'The same single pass.',
      prefer: 'Either; the reference shows the formula’s numerator and denominator explicitly.',
    },
    {
      name: 'Counting ignores in the denominator',
      sql: `select ad_id,
       round(100.0 * sum(case when action = 'Clicked' then 1 else 0 end) / count(*), 2) as ctr
from ads
group by ad_id
order by ctr desc, ad_id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Dividing by all reactions treats an ignore like a view, so ad 101 drops from 33.33 to 25.00.',
      readability: 'Shorter, and never divides by zero because every group has at least one row.',
      performance: 'The same.',
      prefer: 'The reference: the definition divides by clicks plus views only.',
    },
  ],
  debugging: [
    {
      name: 'No guard for a zero denominator',
      sql: `select ad_id,
       round(100.0 * sum(case when action = 'Clicked' then 1 else 0 end)
             / sum(case when action in ('Clicked', 'Viewed') then 1 else 0 end), 2) as ctr
from ads
group by ad_id
order by ctr desc, ad_id;`,
      errorPattern: 'division by zero',
      what: 'PostgreSQL stops with an error as soon as it meets an ad with no clicks or views.',
      where: 'The division by the clicks-plus-views sum.',
      why: 'Ad 103 was only ignored, so its denominator is 0, and PostgreSQL raises an error for dividing by zero.',
      diagnose: 'A “division by zero” error on data that has an ignore-only ad.',
      fix: 'Wrap the denominator in NULLIF(…, 0) and the result in COALESCE(…, 0).',
      prevent: 'Ask, for every division, which group could make the denominator zero.',
    },
    {
      name: 'Integer division',
      sql: `select ad_id,
       round(coalesce(100 * sum(case when action = 'Clicked' then 1 else 0 end)
             / nullif(sum(case when action in ('Clicked', 'Viewed') then 1 else 0 end), 0), 0), 2) as ctr
from ads
group by ad_id
order by ctr desc, ad_id;`,
      errorPattern: null,
      differsOn: ['sample', 'ties-and-rounding'],
      what: 'No error, but every rate is cut to a whole number: 33.00 instead of 33.33.',
      where: '`100 * sum(…) / nullif(sum(…), 0)` with an integer 100.',
      why: 'Both sides are integers, so PostgreSQL divides as integers and drops the fraction before ROUND sees it.',
      diagnose: 'Every ctr ends in .00 even where the ratio is clearly not whole.',
      fix: 'Use 100.0 (or cast to numeric) so the division is numeric.',
      prevent: 'Whenever you divide counts, make one side numeric first.',
    },
    {
      name: 'MySQL IFNULL',
      sql: `select ad_id,
       ifnull(round(100.0 * sum(case when action = 'Clicked' then 1 else 0 end)
             / nullif(sum(case when action in ('Clicked', 'Viewed') then 1 else 0 end), 0), 2), 0) as ctr
from ads
group by ad_id;`,
      errorPattern: 'function ifnull\\(numeric, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The IFNULL call around the rounded rate.',
      why: 'IFNULL is a MySQL function; PostgreSQL only has the standard COALESCE.',
      diagnose: 'An error saying function ifnull(numeric, integer) does not exist.',
      fix: 'Replace IFNULL with COALESCE.',
      prevent: 'Use COALESCE everywhere: it is standard and works in MySQL too.',
    },
  ],
  experiments: [
    {
      name: 'One view on ad 101 becomes a click',
      hypothesis: 'Ad 101 goes from 1 of 3 to 2 of 3 and moves up to tie with ad 102 at 66.67.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update ads set action = 'Clicked' where ad_id = 101 and user_id = 2"],
      why: 'The numerator rises to 2 and the denominator stays 3; with ctr tied, ad_id 101 is listed before 102.',
      conclusion: 'Turning a view into a click changes only the numerator, and the tie-breaker decides the new order.',
      changesResult: true,
    },
    {
      name: 'Another user ignores ad 104',
      hypothesis: 'An extra Ignored reaction does not change any rate.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into ads (ad_id, user_id, action) values (104, 6, 'Ignored')"],
      why: 'Ignored rows add 0 to both the clicks and the clicks-plus-views sums, so ad 104 stays at 1 / 1.',
      conclusion: 'Ignores are outside the CTR formula entirely; only clicks and views matter.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A recipe app shows banner ads. The ad team wants each ad’s click-through rate to decide which banners to keep running.',
    statement: 'For each ad, return ad_id and ctr = clicks / (clicks + views) × 100, rounded to two decimals; an ad with no clicks and no views has ctr 0. Order by ctr descending, then ad_id ascending.',
    objective: 'Compute a guarded percentage per group with conditional sums, NULLIF and COALESCE.',
    assumptions: ['Ignored reactions count in neither the numerator nor the denominator.', 'Each (ad_id, user_id) pair appears once.', 'ctr is a percentage (0 to 100).'],
    intuition: 'Count the clicks and count the clicks plus views; divide, but if the second count is zero, the answer is simply 0.',
    construction: ['Group the reactions by ad.', 'Sum a CASE that gives 1 for clicks: the numerator.', 'Sum a CASE that gives 1 for clicks and views: the denominator.', 'Divide numerically with NULLIF guarding zero, COALESCE to 0, round to 2.', 'Order by ctr descending, ad_id ascending.'],
    processing: 'FROM ads → GROUP BY ad_id → SUM(CASE …) twice → divide with NULLIF → COALESCE → ROUND → SELECT → ORDER BY ctr DESC, ad_id.',
    complexity: 'One grouping pass over the reactions: O(n), plus sorting the ads.',
    mistakes: ['Dividing by zero for an ignore-only ad.', 'Integer division that loses the decimals.', 'Counting ignores in the denominator.', 'Dropping Ignored rows in WHERE, which loses ignore-only ads.'],
    hints: ['Which ad in the sample has no clicks and no views?', 'What does NULLIF(0, 0) return, and what is 100.0 / NULL?', 'What is 100 * 1 / 3 with integers?'],
    edgeCases: ['An ad that was only ignored: 0.00.', 'Ads with equal ctr: ad_id decides.', 'Repeating decimals such as 1/6.', 'No reactions: empty.'],
    postgresNotes: ['MySQL IFNULL and IF() become COALESCE and CASE in PostgreSQL.', 'PostgreSQL ROUND(x, 2) needs a numeric argument; 100.0 keeps the whole expression numeric.', 'PostgreSQL integer / integer truncates (5/2 = 2) where MySQL returns a decimal, so multiply by 100.0 rather than 100.', 'MySQL’s ENUM action column becomes text here (a CHECK constraint or a PostgreSQL enum type would restrict the values).', 'MySQL returns NULL when dividing by zero; PostgreSQL raises an error, so the NULLIF guard is required, not optional.'],
    practice: 'Also return the number of clicks and the number of views for each ad next to its ctr.',
  },
};
