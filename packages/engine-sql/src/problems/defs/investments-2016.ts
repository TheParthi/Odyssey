import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select round(sum(i.tiv_2016), 2) as tiv_2016
from insurance i
where (select count(*) from insurance x where x.tiv_2015 = i.tiv_2015) > 1
  and (select count(*) from insurance y where y.lat = i.lat and y.lon = i.lon) = 1;`;

export const investments2016: SqlProblemDef = {
  id: 'investments-2016',
  title: 'Total 2016 value under two conditions',
  catalogueIds: ['lc585'],
  interpreted: false,
  area: 14,
  concepts: ['correlated COUNT subqueries', 'shared with someone else versus unique', 'matching on two columns at once', 'exact numeric instead of float'],
  tables: [
    {
      name: 'insurance',
      meaning: 'Home-insurance policies: the insured value in 2015 and 2016, and where the home is.',
      columns: [
        { name: 'pid', type: 'integer', primaryKey: true, meaning: 'Policy number.' },
        { name: 'tiv_2015', type: 'numeric(12,2)', meaning: 'Total insured value in 2015, in lakh rupees.' },
        { name: 'tiv_2016', type: 'numeric(12,2)', meaning: 'Total insured value in 2016, in lakh rupees.' },
        { name: 'lat', type: 'numeric(8,4)', meaning: 'Latitude of the home.' },
        { name: 'lon', type: 'numeric(8,4)', meaning: 'Longitude of the home.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Policies 1, 2 and 4 share a 2015 value of 12.50; 1 and 4 are at unique places but 2 shares its place with 3. Only 1 and 4 count: 18.25 + 22.40 = 40.65.',
      rows: {
        insurance: [
          [1, '12.50', '18.25', '13.0827', '80.2707'],
          [2, '12.50', '30.00', '12.9716', '77.5946'],
          [3, '9.75', '11.10', '12.9716', '77.5946'],
          [4, '12.50', '22.40', '19.0760', '72.8777'],
          [5, '8.00', '9.00', '28.7041', '77.1025'],
        ],
      },
    },
    {
      id: 'same-lat-different-lon',
      name: 'Same latitude, different longitude',
      why: 'Policies 1 and 2 have the same latitude but different longitudes, so both places are unique; both share their 2015 value and both count: 5.55 + 7.45 = 13.00.',
      rows: {
        insurance: [
          [1, '4.00', '5.55', '17.3850', '78.4867'],
          [2, '4.00', '7.45', '17.3850', '78.4900'],
          [3, '6.00', '6.60', '26.9124', '75.7873'],
        ],
      },
    },
    {
      id: 'none',
      name: 'Nobody qualifies',
      why: 'Every 2015 value is different, so the first condition fails for all; a SUM over no rows is NULL, so the answer is one row holding NULL.',
      rows: {
        insurance: [
          [1, '3.00', '3.30', '22.5726', '88.3639'],
          [2, '4.00', '4.40', '23.0225', '72.5714'],
        ],
      },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['tiv_2016'],
      rows: [['40.65']],
    },
    'same-lat-different-lon': {
      columns: ['tiv_2016'],
      rows: [['13.00']],
    },
    none: {
      columns: ['tiv_2016'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Adds up the 2016 values of the policies that pass both tests, rounded to two decimals.',
      why: 'The question asks for one total, to two decimal places.',
      how: 'The values are numeric, so ROUND(…, 2) is allowed; SUM over no rows gives NULL, which is the one-row answer for “nobody”.',
      alternatives: 'With float columns ROUND would need a `::numeric` cast in PostgreSQL.',
      tradeoff: 'Exact numeric avoids both the cast and floating-point surprises when comparing values.',
      when: 'Money-like totals reported to two decimal places.',
    },
    {
      line: 2,
      what: 'Reads every policy, calling the table `i`.',
      why: 'Each policy is tested against all the others.',
      how: 'Five policies in the sample, each checked on its own.',
      alternatives: 'Window counts (count(*) over (partition by …)) can tag every row in one pass.',
      tradeoff: 'Subqueries are easy to read; windows are faster on large tables.',
      when: 'Per-row tests that compare with the whole table.',
    },
    {
      line: 3,
      what: 'First test: at least one other policy has the same 2015 value.',
      why: 'The question keeps policies whose 2015 value is shared with someone else.',
      how: 'The count includes the policy itself, so “shared” means a count above 1.',
      alternatives: '`exists (select 1 from insurance x where x.tiv_2015 = i.tiv_2015 and x.pid <> i.pid)`.',
      tradeoff: 'EXISTS can stop at the first match; COUNT reads all matches but states the idea plainly.',
      when: 'Duplicate detection on one column.',
    },
    {
      line: 4,
      what: 'Second test: no other policy is at the same place (latitude and longitude both equal).',
      why: 'The question keeps policies whose location is unique.',
      how: 'Both coordinates must match for two homes to share a place; a count of exactly 1 means only the policy itself.',
      alternatives: '`not exists (… y.lat = i.lat and y.lon = i.lon and y.pid <> i.pid)`.',
      tradeoff: 'Matching on the pair (lat, lon) is the key point; matching on one coordinate is a common mistake.',
      when: 'Uniqueness on a combination of columns.',
    },
  ],
  alternatives: [
    {
      name: 'Window counts',
      sql: `select round(sum(tiv_2016), 2) as tiv_2016
from (
  select tiv_2016,
         count(*) over (partition by tiv_2015) as same_2015,
         count(*) over (partition by lat, lon) as same_place
  from insurance
) t
where same_2015 > 1 and same_place = 1;`,
      verdict: 'equivalent',
      explanation: 'Tags each row with how many share its 2015 value and its place, then sums the rows that pass.',
      readability: 'Both counts side by side, in one pass.',
      performance: 'Two sorts instead of two subqueries per row.',
      prefer: 'This on large tables. Odyssey’s trace cannot draw window functions, so the reference uses subqueries.',
    },
    {
      name: 'Unique latitude only',
      sql: `select round(sum(i.tiv_2016), 2) as tiv_2016
from insurance i
where (select count(*) from insurance x where x.tiv_2015 = i.tiv_2015) > 1
  and (select count(*) from insurance y where y.lat = i.lat) = 1;`,
      verdict: 'differs',
      differsOn: ['same-lat-different-lon'],
      explanation: 'Treats two homes on the same latitude as the same place, so both policies in the second dataset are wrongly dropped.',
      readability: 'Shorter, and wrong.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Shared 2015 value counted without the >',
      sql: `select round(sum(i.tiv_2016), 2) as tiv_2016
from insurance i
where (select count(*) from insurance x where x.tiv_2015 = i.tiv_2015) >= 1
  and (select count(*) from insurance y where y.lat = i.lat and y.lon = i.lon) = 1;`,
      errorPattern: null,
      differsOn: ['sample', 'same-lat-different-lon', 'none'],
      what: 'No error; policies whose 2015 value is unique are included too.',
      where: '`>= 1` in the first test.',
      why: 'Every policy matches itself, so the count is always at least 1 and the test keeps everyone.',
      diagnose: 'Ask what the count is for a policy with a unique value: 1, not 0.',
      fix: 'Use `> 1`, or exclude the policy itself with `x.pid <> i.pid` and test `> 0`.',
      prevent: 'Remember that a self-count includes the row itself.',
    },
    {
      name: 'ROUND on a float',
      sql: `select round(sum(i.tiv_2016)::float, 2) as tiv_2016
from insurance i;`,
      errorPattern: 'function round\\(double precision, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`round(…::float, 2)`.',
      why: 'PostgreSQL rounds to decimal places only for numeric values.',
      diagnose: 'The error names round with double precision.',
      fix: 'Keep the value numeric, or cast with `::numeric` before ROUND.',
      prevent: 'Store money-like values as numeric.',
    },
  ],
  experiments: [
    {
      name: 'Move policy 3',
      hypothesis: 'If policy 3 moves away, policy 2’s place becomes unique and its 30.00 joins the total.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update insurance set lat = '15.2993', lon = '74.1240' where pid = 3"],
      why: 'Policy 2 now passes both tests: 40.65 + 30.00 = 70.65.',
      conclusion: 'A row can pass or fail because of a change to a different row.',
      changesResult: true,
    },
    {
      name: 'Show both counts',
      hypothesis: 'Printing the two counts per policy shows exactly who passes.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select i.pid,
       (select count(*) from insurance x where x.tiv_2015 = i.tiv_2015) as same_2015,
       (select count(*) from insurance y where y.lat = i.lat and y.lon = i.lon) as same_place
from insurance i
order by i.pid;`,
      why: 'Policies 1 and 4 show same_2015 = 3 and same_place = 1; policy 2 shows same_place = 2.',
      conclusion: 'Look at the test values before trusting the total.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'An insurer wants the total 2016 insured value of policies that look like a common risk profile (their 2015 value matches another policy) but sit at a location no other policy shares.',
    statement: 'Return one row with tiv_2016: the sum of tiv_2016, rounded to two decimals, over policies whose tiv_2015 equals at least one other policy’s tiv_2015 and whose (lat, lon) pair is shared with no other policy. If no policy qualifies, return NULL.',
    objective: 'Test each row against the whole table on two different conditions, one on a column and one on a pair of columns.',
    assumptions: ['Values are exact decimals.', 'Two homes are at the same place only when both latitude and longitude match.'],
    intuition: 'For each policy, count how many have its 2015 value and how many have its exact place; keep it if the first is more than one and the second is exactly one.',
    construction: ['Count same-2015 policies per row.', 'Count same-place policies per row, matching both coordinates.', 'Keep rows with counts > 1 and = 1.', 'Sum their 2016 values and round.'],
    processing: 'FROM insurance → WHERE runs both count subqueries per row → SELECT round(sum(…), 2) over the survivors, one row.',
    complexity: 'Two subqueries per row: O(n²) in the worst case; the window version is O(n log n).',
    mistakes: ['`>= 1` instead of `> 1` (a row always matches itself).', 'Checking only latitude or only longitude.', 'ROUND on float in PostgreSQL.'],
    hints: ['Does a policy count itself when you count matches?', 'When are two homes at the same place?', 'What does SUM return when nothing passes?'],
    edgeCases: ['Same latitude, different longitude: different places.', 'A shared place disqualifies even if the 2015 value is shared.', 'Nobody qualifies: NULL.'],
    postgresNotes: [
      'The source uses float columns. Odyssey uses numeric so equality tests are exact and ROUND(x, 2) works without a cast.',
      'PostgreSQL ROUND(x, n) needs a numeric x; MySQL accepts floats.',
    ],
    practice: 'Return the policies themselves (pid and tiv_2016) instead of the total, ordered by pid.',
  },
};
