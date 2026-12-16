import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select query_name,
       round(avg(rating::numeric / position), 2) as quality,
       round(100.0 * sum(case when rating < 3 then 1 else 0 end) / count(*), 2) as poor_pct
from results
group by query_name
order by query_name;`;

export const searchQuality: SqlProblemDef = {
  id: 'search-quality',
  title: 'Search query quality',
  catalogueIds: ['lc1211'],
  interpreted: true,
  area: 14,
  concepts: ['AVG of a ratio', 'integer division', 'casting with ::numeric', 'CASE inside SUM', 'ROUND'],
  tables: [
    {
      name: 'results',
      meaning: 'One row per result a site search showed, with where it appeared and how useful a reviewer rated it.',
      columns: [
        { name: 'query_name', type: 'text', meaning: 'The search that was typed.' },
        { name: 'result', type: 'text', meaning: 'The page the search returned.' },
        { name: 'position', type: 'integer', meaning: 'Where the result appeared: 1 is the top.' },
        { name: 'rating', type: 'integer', meaning: 'A reviewer’s rating from 1 (useless) to 5 (perfect).' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Courier has a useless result far down the list; the ratios 1/50 and 5/2 are not whole numbers, which is exactly where integer division goes wrong.',
      rows: {
        results: [
          ['Courier', 'Track a parcel', 1, 5],
          ['Courier', 'Courier rates', 2, 5],
          ['Courier', 'Old press release', 50, 1],
          ['Scout', 'Scout camps', 2, 2],
          ['Scout', 'Join the scouts', 4, 4],
        ],
      },
    },
    {
      id: 'boundary',
      name: 'Rated exactly 3',
      why: 'A rating of 3 is not poor (“poor” means below 3), so Hub’s poor percentage is 0.00.',
      rows: {
        results: [
          ['Hub', 'Help centre', 1, 3],
          ['Hub', 'Contact us', 3, 3],
        ],
      },
    },
    {
      id: 'empty',
      name: 'No searches logged',
      why: 'With no results there are no queries to score, so the answer is empty.',
      rows: { results: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['query_name', 'quality', 'poor_pct'],
      rows: [
        ['Courier', '2.51', '33.33'],
        ['Scout', '1.00', '50.00'],
      ],
    },
    boundary: { columns: ['query_name', 'quality', 'poor_pct'], rows: [['Hub', '2.00', '0.00']] },
    empty: { columns: ['query_name', 'quality', 'poor_pct'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the search, then (on the next lines) its two scores.',
      why: 'One row per search with its quality and its share of poor results.',
      how: 'After grouping there is one row per query_name, so it can be returned directly.',
      alternatives: 'Add `count(*) as results` to show how many results each score is based on.',
      tradeoff: 'A count beside a percentage tells the reader how much to trust it; the question asks only for the scores.',
      when: 'Per-group score reports, one row per thing being scored.',
    },
    {
      line: 2,
      what: 'Quality: the average of rating ÷ position, rounded to 2 decimals.',
      why: 'A good result rated high and shown near the top scores well; a bad result buried low barely counts.',
      how: '`rating::numeric` turns the integer into an exact decimal before dividing. Without it, integer ÷ integer throws away the fraction: 5 / 2 is 2 and 1 / 50 is 0. Courier: (5 + 2.5 + 0.02) / 3 = 2.5067, rounded to 2.51.',
      alternatives: '`rating * 1.0 / position` also forces decimal division; `cast(rating as numeric)` is the standard spelling of `::numeric`.',
      tradeoff: '`::` is PostgreSQL shorthand; CAST is portable. Multiplying by 1.0 works but hides the intent.',
      when: 'Any average of a ratio of integers.',
    },
    {
      line: 3,
      what: 'Poor percentage: the share of results rated below 3, as a percentage with 2 decimals.',
      why: 'Shows how often a search returns something useless.',
      how: 'CASE turns each row into 1 (poor) or 0; SUM counts the poor rows; × 100.0 ÷ count(*) makes a percentage. Writing 100.0, not 100, makes the division decimal. Courier: 100.0 × 1 / 3 = 33.33.',
      alternatives: '`avg(case when rating < 3 then 100.0 else 0 end)` or `count(*) filter (where rating < 3)` give the same number.',
      tradeoff: 'SUM-of-CASE works in every SQL database; FILTER is shorter and PostgreSQL-specific.',
      when: 'Percent of rows in a group that meet a condition.',
    },
    {
      line: 4,
      what: 'Reads every logged result.',
      why: 'Each row is one result with its position and rating.',
      how: 'Five rows in the sample: three for Courier and two for Scout.',
      alternatives: 'No other table is needed; nothing here would justify a join.',
      tradeoff: 'A single table: all the evidence is on each row.',
      when: 'Scoring from a log table where each row is one event.',
    },
    {
      line: 5,
      what: 'Makes one group per search.',
      why: 'Both scores are per search.',
      how: 'Courier (3 rows) and Scout (2 rows).',
      alternatives: 'Grouping by search and position would score each slot separately.',
      tradeoff: 'The grouping key sets the grain: one row per search.',
      when: 'Per-entity scoring: one score for each search, product or page.',
    },
    {
      line: 6,
      what: 'Sorts by search name, for readability only, and ends the statement.',
      why: 'A stable, alphabetical order a reader can scan. The checker does not compare row order on this problem: the same rows in any order pass.',
      how: 'Applied to the grouped rows.',
      alternatives: '`order by quality desc` ranks the best searches first.',
      tradeoff: 'Alphabetical is neutral; by quality is a ranking.',
      when: 'Any report a person reads or compares between runs.',
    },
  ],
  alternatives: [
    {
      name: 'Percentage as an AVG of a CASE',
      sql: `select query_name,
       round(avg(rating::numeric / position), 2) as quality,
       round(avg(case when rating < 3 then 100.0 else 0 end), 2) as poor_pct
from results
group by query_name
order by query_name;`,
      verdict: 'equivalent',
      explanation: 'Averaging 100 for every poor row and 0 for every other row is the same as 100 × poor ÷ all.',
      readability: 'One aggregate instead of two.',
      performance: 'Same.',
      prefer: 'Either.',
    },
    {
      name: '“Poor” as 3 or below',
      sql: `select query_name,
       round(avg(rating::numeric / position), 2) as quality,
       round(100.0 * sum(case when rating <= 3 then 1 else 0 end) / count(*), 2) as poor_pct
from results
group by query_name
order by query_name;`,
      verdict: 'differs',
      differsOn: ['boundary'],
      explanation: 'Counts a rating of 3 as poor, so Hub becomes 100.00. On the sample no rating is exactly 3, so it agrees.',
      readability: 'Same shape; one character different.',
      performance: 'Same.',
      prefer: 'The reference: poor means below 3.',
    },
  ],
  debugging: [
    {
      name: 'Integer division',
      sql: `select query_name,
       round(avg(rating / position), 2) as quality,
       round(100.0 * sum(case when rating < 3 then 1 else 0 end) / count(*), 2) as poor_pct
from results
group by query_name
order by query_name;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; Courier’s quality comes out as 2.33 instead of 2.51.',
      where: '`rating / position` — two integers.',
      why: 'Integer ÷ integer is integer division in PostgreSQL: 5 / 2 = 2 and 1 / 50 = 0, so the average is (5 + 2 + 0) / 3. It agrees whenever every ratio is a whole number, which is why Scout and Hub look fine.',
      diagnose: 'Compute one ratio by hand; if SQL gives a whole number where you expect a fraction, both sides are integers.',
      fix: 'Cast one side: `rating::numeric / position`.',
      prevent: 'Before dividing, check the types of both sides.',
    },
    {
      name: 'Rounding a floating-point number to 2 places',
      sql: `select query_name, round(avg(rating::float / position), 2) as quality
from results
group by query_name;`,
      errorPattern: 'function round\\(double precision, integer\\) does not exist',
      what: 'PostgreSQL has no ROUND that takes a float and a number of places.',
      where: '`round(…, 2)` around a double-precision value.',
      why: '`::float` makes a double-precision number; PostgreSQL’s two-argument ROUND is defined only for numeric.',
      diagnose: 'A “function … does not exist” error lists the argument types it was given: read them.',
      fix: 'Use `::numeric`, or cast the average: `round(avg(…)::numeric, 2)`.',
      prevent: 'Use numeric for values that will be rounded and shown to people.',
    },
  ],
  experiments: [
    {
      name: 'Integer or decimal division',
      hypothesis: 'Casting to numeric changes the ratios that are not whole numbers.',
      caseId: 'sample',
      before: `select query_name, position, rating, rating / position as ratio
from results
order by query_name, position;`,
      after: `select query_name, position, rating, rating::numeric / position as ratio
from results
order by query_name, position;`,
      why: '5 / 2 is 2 as integers and 2.5 as numeric; 1 / 50 is 0 and 0.02.',
      conclusion: 'The type of the inputs decides the kind of division.',
      changesResult: true,
    },
    {
      name: 'Another poor Scout result',
      hypothesis: 'Adding a poor result raises Scout’s poor percentage and lowers its quality.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into results (query_name, result, position, rating) values (\'Scout\', \'Scout shop\', 9, 1)'],
      why: 'Scout now has 2 poor results out of 3 (66.67%), and the new ratio 1/9 pulls the average down.',
      conclusion: 'Both scores are averages over the group, so every new row moves them.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A website team reviews its site search: for each search term, how good are the results it shows, and how often is a result useless?',
    statement: 'For each search, return quality = the average of rating ÷ position, and poor_pct = the percentage of its results rated below 3, both rounded to 2 decimal places. The rows may come in any order.',
    objective: 'Average a ratio without integer division, count a condition with CASE inside SUM, and round numeric results.',
    assumptions: ['position is at least 1.', 'rating is between 1 and 5.', '“Poor” means a rating below 3.'],
    intuition: 'Score each row (its ratio, and whether it is poor), then average or count those scores per search.',
    construction: ['Group by search.', 'Average rating / position — check Courier by hand and notice the integer division.', 'Cast to numeric.', 'Count poor rows with SUM(CASE …), turn into a percentage.', 'Round both to 2 places.'],
    processing: 'Logically: FROM results → GROUP BY query_name → SELECT computes AVG of the ratio and the poor share per group, then ROUND → ORDER BY query_name (for display only).',
    complexity: 'One grouping pass over the results: about O(n log n) with a sort, or O(n) with hashing.',
    mistakes: ['Integer division.', 'Counting rating 3 as poor.', 'Writing 100 instead of 100.0, which makes the percentage an integer division too.', 'ROUND on a float.'],
    hints: ['What is 5 / 2 in PostgreSQL?', 'How can a condition become a number you can add up?', 'Which type does ROUND(x, 2) need?'],
    edgeCases: ['Ratios that are not whole numbers.', 'A rating of exactly 3 is not poor.', 'No results: empty.'],
    practice: 'Return each search’s best result (lowest position among those rated 4 or 5), or NULL if it has none.',
  },
};
