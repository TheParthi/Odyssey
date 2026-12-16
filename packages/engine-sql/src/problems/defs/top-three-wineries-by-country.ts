import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with totals as (
  select country, winery, sum(points) as points
  from wineries
  group by country, winery
), ranked as (
  select country, winery || ' (' || points || ')' as label,
         row_number() over (partition by country order by points desc, winery) as place
  from totals
)
select country,
       max(case when place = 1 then label end) as top_winery,
       coalesce(max(case when place = 2 then label end), 'No second winery') as second_winery,
       coalesce(max(case when place = 3 then label end), 'No third winery') as third_winery
from ranked
group by country
order by country;`;

export const topThreeWineriesByCountry: SqlProblemDef = {
  id: 'top-three-wineries-by-country',
  title: 'Top three wineries in every country',
  catalogueIds: ['lc2991'],
  interpreted: false,
  area: 14,
  concepts: ['sum first, then rank the sums', 'ROW_NUMBER per country with a name tie-break', 'pivot places into columns with MAX(CASE …)', 'COALESCE labels a missing place'],
  tables: [
    {
      name: 'wineries',
      meaning: 'Scores a wine guide gave out. One winery can be scored several times, and each score adds to its total.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Number of the score entry.' },
        { name: 'country', type: 'text', meaning: 'Country the winery is in.' },
        { name: 'points', type: 'integer', meaning: 'Points this entry gave the winery.' },
        { name: 'winery', type: 'text', meaning: 'Name of the winery.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Colle Alto has two Italian entries (40 + 35 = 75) and beats Terra Bianca’s single 61. Chile has only two wineries and Portugal only one, so their missing places get the labels.',
      rows: {
        wineries: [
          [1, 'Italy', 40, 'Colle Alto'],
          [2, 'Italy', 52, 'Vigna Rossa'],
          [3, 'Italy', 35, 'Colle Alto'],
          [4, 'Italy', 61, 'Terra Bianca'],
          [5, 'Italy', 20, 'Monte Sole'],
          [6, 'Chile', 88, 'Valle Andino'],
          [7, 'Chile', 47, 'Rio Claro'],
          [8, 'Portugal', 70, 'Quinta Douro'],
        ],
      },
    },
    {
      id: 'ties-and-split-scores',
      name: 'Equal totals and split scores',
      why: 'In Spain three wineries total 50 (Alta Sierra from 30 + 20), so the name decides their places and Duero Fino with 49 is fourth. In Greece Kiklos wins with 45 + 45 = 90 over a single 89.',
      rows: {
        wineries: [
          [11, 'Spain', 50, 'Casa Verde'],
          [12, 'Spain', 30, 'Alta Sierra'],
          [13, 'Spain', 50, 'Bodega Luna'],
          [14, 'Spain', 49, 'Duero Fino'],
          [15, 'Spain', 20, 'Alta Sierra'],
          [16, 'Greece', 89, 'Santorini Gold'],
          [17, 'Greece', 45, 'Kiklos'],
          [18, 'Greece', 45, 'Kiklos'],
        ],
      },
    },
    {
      id: 'no-scores',
      name: 'No scores yet',
      why: 'Before the guide has scored anything there is no country to report, so the answer is empty.',
      rows: { wineries: [] },
    },
  ],
  orderMatters: true,
  traceRefused: 'Window functions are outside the first-release curriculum',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['country', 'top_winery', 'second_winery', 'third_winery'],
      rows: [['Chile', 'Valle Andino (88)', 'Rio Claro (47)', 'No third winery'], ['Italy', 'Colle Alto (75)', 'Terra Bianca (61)', 'Vigna Rossa (52)'], ['Portugal', 'Quinta Douro (70)', 'No second winery', 'No third winery']],
    },
    'ties-and-split-scores': {
      columns: ['country', 'top_winery', 'second_winery', 'third_winery'],
      rows: [['Greece', 'Kiklos (90)', 'Santorini Gold (89)', 'No third winery'], ['Spain', 'Alta Sierra (50)', 'Bodega Luna (50)', 'Casa Verde (50)']],
    },
    'no-scores': {
      columns: ['country', 'top_winery', 'second_winery', 'third_winery'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Opens a named step, totals, that holds one row per winery and country.',
      why: 'A winery can have several entries, and the ranking must use their sum, not any single entry.',
      how: 'Colle Alto’s two Italian entries, 40 and 35, will become one row with 75.',
      alternatives: 'A subquery in FROM could hold the same totals without a name.',
      tradeoff: 'A named step reads top to bottom; a nested subquery keeps it in one statement but is harder to read.',
      when: 'Whenever rows must be aggregated before they can be ranked.',
    },
    {
      line: 2,
      what: 'Keeps the country and winery and adds up the points of each pair.',
      why: 'The total per winery is what the places are decided by.',
      how: 'Italy/Colle Alto sums to 75, Italy/Terra Bianca stays 61, Chile/Valle Andino stays 88.',
      alternatives: 'count(*) would count entries instead of points, which is a different ranking.',
      tradeoff: 'Reusing the name points for the sum is convenient but hides that it is now a total.',
      when: 'Any leaderboard built from many small scores.',
    },
    {
      line: 3,
      what: 'Reads every score entry from the wineries table.',
      why: 'All entries contribute to the totals, whatever their id.',
      how: 'The sample has eight entries across Italy, Chile and Portugal.',
      alternatives: 'Filtering here (for example one country) would rank only part of the guide.',
      tradeoff: 'Reading everything is right because every country must appear in the answer.',
      when: 'Reports that cover the whole table.',
    },
    {
      line: 4,
      what: 'Makes one group per country and winery pair.',
      why: 'A winery’s total belongs to its country, and the same name could exist in two countries.',
      how: 'Italy’s five entries form four groups because Colle Alto appears twice.',
      alternatives: 'Grouping by winery alone would merge two different wineries that share a name abroad.',
      tradeoff: 'Grouping by both columns is safe and costs nothing extra.',
      when: 'Totals inside a partitioning column such as country.',
    },
    {
      line: 5,
      what: 'Closes totals and opens a second named step, ranked, built on it.',
      why: 'The window function must run on the summed rows, so it needs its own step after the totals.',
      how: 'ranked will read the seven per-winery rows of the sample, not the eight raw entries.',
      alternatives: 'The ranking could be nested as a subquery in FROM of the final select.',
      tradeoff: 'Two named steps make the order of work explicit at the cost of a longer statement.',
      when: 'Pipelines of aggregate, then rank, then pivot.',
    },
    {
      line: 6,
      what: 'Builds each winery’s label, its name followed by its total in brackets.',
      why: 'The answer shows the winery and its points together in one cell.',
      how: "Colle Alto with 75 becomes 'Colle Alto (75)'; || turns the number into text for us.",
      alternatives: "concat(winery, ' (', points, ')') or format('%s (%s)', winery, points) give the same text.",
      tradeoff: '|| is short; concat ignores NULLs where || would make the whole label NULL.',
      when: 'Display columns that combine a name and a number.',
    },
    {
      line: 7,
      what: 'Numbers the wineries of each country from 1, highest total first, name breaking ties.',
      why: 'Places 1, 2 and 3 must be unique, and equal totals are settled alphabetically.',
      how: 'Italy: Colle Alto 1, Terra Bianca 2, Vigna Rossa 3, Monte Sole 4. In Spain the three 50s go Alta Sierra, Bodega Luna, Casa Verde.',
      alternatives: 'rank() gives the same numbers here because (points, winery) never ties within a country.',
      tradeoff: 'row_number guarantees one winery per place even if the tie-break were ever incomplete.',
      when: 'Top-N per group with a full tie-break.',
    },
    {
      line: 8,
      what: 'Takes its rows from the totals step defined above.',
      why: 'The ranking must see one row per winery, already summed.',
      how: 'Seven rows in the sample: four Italian, two Chilean and one Portuguese.',
      alternatives: 'Reading wineries directly would rank individual entries instead of wineries.',
      tradeoff: 'Chaining named steps keeps each one simple.',
      when: 'Any second step that builds on an earlier aggregate.',
    },
    {
      line: 10,
      what: 'Starts the final result with one row per country.',
      why: 'The answer has a single row for each country, with its places as columns.',
      how: 'Chile, Italy and Portugal each produce one output row in the sample.',
      alternatives: 'Selecting from the place-1 rows and joining places 2 and 3 also gives one row per country.',
      tradeoff: 'Grouping plus MAX(CASE) avoids two extra joins.',
      when: 'Turning ranked rows into a wide summary.',
    },
    {
      line: 11,
      what: 'Picks the label of the winery in place 1 for the top_winery column.',
      why: 'Inside a country group, only one row has place 1, so MAX simply returns its label.',
      how: "For Italy the CASE yields 'Colle Alto (75)' on one row and NULL on the other three; MAX returns the label.",
      alternatives: 'With FILTER: max(label) filter (where place = 1) does the same job.',
      tradeoff: 'MAX(CASE) works in every SQL dialect; FILTER is shorter but PostgreSQL-specific.',
      when: 'Pivoting a known, small set of places or categories into columns.',
    },
    {
      line: 12,
      what: 'Picks the place-2 label, or the text No second winery when there is none.',
      why: 'A country with one winery has no place 2, and MAX over only NULLs is NULL.',
      how: "Portugal has only Quinta Douro, so MAX gives NULL and COALESCE replaces it with 'No second winery'.",
      alternatives: 'A CASE WHEN max(...) IS NULL THEN … ELSE … END is longer but equivalent.',
      tradeoff: 'COALESCE states the fallback in one call and is standard SQL.',
      when: 'Any pivot where a column may have no value.',
    },
    {
      line: 13,
      what: 'Picks the place-3 label, or the text No third winery when there is none.',
      why: 'Countries with fewer than three wineries still need a third column with the label.',
      how: "Chile has two wineries, so its third_winery is 'No third winery'; Italy’s is 'Vigna Rossa (52)'.",
      alternatives: 'IFNULL in MySQL; PostgreSQL has no IFNULL and uses COALESCE.',
      tradeoff: 'The same pattern as line 12 keeps the three columns easy to compare.',
      when: 'Pivots with optional trailing places.',
    },
    {
      line: 14,
      what: 'Reads the ranked, labelled winery rows.',
      why: 'The pivot needs each winery’s place and label, which only ranked has.',
      how: 'Seven ranked rows in the sample feed three country groups.',
      alternatives: 'Joining ranked to itself three times would also reach places 2 and 3.',
      tradeoff: 'One scan of ranked with grouping is cheaper than three joins.',
      when: 'The last step of a rank-then-pivot query.',
    },
    {
      line: 15,
      what: 'Makes one group per country.',
      why: 'Each country becomes one output row holding its top three.',
      how: 'Italy’s four ranked rows collapse into one row; Portugal’s single row stays one row.',
      alternatives: 'Grouping by country and place would keep places on separate rows instead of columns.',
      tradeoff: 'Grouping by country alone is exactly the row shape the question wants.',
      when: 'Pivots that put a group’s members side by side.',
    },
    {
      line: 16,
      what: 'Sorts the countries alphabetically and ends the statement.',
      why: 'The question asks for the result ordered by country.',
      how: 'Chile, then Italy, then Portugal in the sample.',
      alternatives: 'Ordering by the top winery’s points would show the strongest country first.',
      tradeoff: 'Country is unique per row, so this order is fully determined.',
      when: 'Whenever the output order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'RANK with two left self-joins',
      sql: `with totals as (
  select country, winery, sum(points) as points
  from wineries
  group by country, winery
), ranked as (
  select country, winery || ' (' || points || ')' as label,
         rank() over (partition by country order by points desc, winery) as place
  from totals
)
select a.country,
       a.label as top_winery,
       coalesce(b.label, 'No second winery') as second_winery,
       coalesce(c.label, 'No third winery') as third_winery
from ranked a
left join ranked b on b.country = a.country and b.place = 2
left join ranked c on c.country = a.country and c.place = 3
where a.place = 1
order by a.country;`,
      verdict: 'equivalent',
      explanation: 'Starts from each country’s place-1 row and attaches places 2 and 3 with LEFT JOINs, so a missing place becomes NULL and then the label.',
      readability: 'Each column comes from its own alias, which some find easier to follow than MAX(CASE).',
      performance: 'Two extra joins on the ranked rows; negligible for a guide’s size.',
      prefer: 'Either; the grouped pivot scales more easily to a top 5.',
    },
    {
      name: 'Rank raw entries instead of totals',
      sql: `with ranked as (
  select country, winery || ' (' || points || ')' as label,
         row_number() over (partition by country order by points desc, winery) as place
  from wineries
)
select country,
       max(case when place = 1 then label end) as top_winery,
       coalesce(max(case when place = 2 then label end), 'No second winery') as second_winery,
       coalesce(max(case when place = 3 then label end), 'No third winery') as third_winery
from ranked
group by country
order by country;`,
      verdict: 'differs',
      differsOn: ['sample', 'ties-and-split-scores'],
      explanation: 'Without summing first, a winery with several entries appears several times with partial points and can take two places.',
      readability: 'Shorter by one step, which is exactly what makes it wrong.',
      performance: 'Slightly cheaper, but answers a different question.',
      prefer: 'The reference: places are for wineries, not for single entries.',
    },
  ],
  debugging: [
    {
      name: 'IFNULL from MySQL',
      sql: `with totals as (
  select country, winery, sum(points) as points
  from wineries
  group by country, winery
), ranked as (
  select country, winery || ' (' || points || ')' as label,
         row_number() over (partition by country order by points desc, winery) as place
  from totals
)
select country,
       max(case when place = 1 then label end) as top_winery,
       ifnull(max(case when place = 2 then label end), 'No second winery') as second_winery,
       ifnull(max(case when place = 3 then label end), 'No third winery') as third_winery
from ranked
group by country
order by country;`,
      errorPattern: 'function ifnull\\(.*\\) does not exist',
      what: 'PostgreSQL refuses the statement before running it.',
      where: '`ifnull(max(…), …)` on the second_winery line.',
      why: 'IFNULL is a MySQL function; PostgreSQL does not have it.',
      diagnose: 'The error names ifnull with its argument types and says it does not exist.',
      fix: 'Use COALESCE, the standard function, which accepts any number of arguments.',
      prevent: 'Reach for COALESCE by habit; it works in both MySQL and PostgreSQL.',
    },
    {
      name: 'Labels in double quotes',
      sql: `with totals as (
  select country, winery, sum(points) as points
  from wineries
  group by country, winery
), ranked as (
  select country, winery || ' (' || points || ')' as label,
         row_number() over (partition by country order by points desc, winery) as place
  from totals
)
select country,
       max(case when place = 1 then label end) as top_winery,
       coalesce(max(case when place = 2 then label end), "No second winery") as second_winery,
       coalesce(max(case when place = 3 then label end), "No third winery") as third_winery
from ranked
group by country
order by country;`,
      errorPattern: 'column "No second winery" does not exist',
      what: 'PostgreSQL reports a missing column.',
      where: 'The double-quoted "No second winery".',
      why: 'In PostgreSQL double quotes name a column or table; only single quotes make a text value.',
      diagnose: 'The “column does not exist” message quotes your intended text as a column name.',
      fix: "Write 'No second winery' with single quotes.",
      prevent: 'Single quotes for values, double quotes only for identifiers.',
    },
    {
      name: 'Lowest total ranked first',
      sql: `with totals as (
  select country, winery, sum(points) as points
  from wineries
  group by country, winery
), ranked as (
  select country, winery || ' (' || points || ')' as label,
         row_number() over (partition by country order by points, winery) as place
  from totals
)
select country,
       max(case when place = 1 then label end) as top_winery,
       coalesce(max(case when place = 2 then label end), 'No second winery') as second_winery,
       coalesce(max(case when place = 3 then label end), 'No third winery') as third_winery
from ranked
group by country
order by country;`,
      errorPattern: null,
      differsOn: ['sample', 'ties-and-split-scores'],
      what: 'No error, but the weakest wineries take the top places.',
      where: '`order by points, winery` inside OVER.',
      why: 'ORDER BY sorts ascending by default, so place 1 goes to the smallest total.',
      diagnose: 'Monte Sole (20) shows as Italy’s top winery.',
      fix: 'Write `order by points desc, winery`.',
      prevent: 'Say desc explicitly whenever “top” means “largest”.',
    },
  ],
  experiments: [
    {
      name: 'Portugal gains a second winery',
      hypothesis: 'A new Portuguese winery replaces the No second winery label.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into wineries (id, country, points, winery) values (9, 'Portugal', 55, 'Vale Verde')"],
      changesResult: true,
      why: 'Portugal now has two totals, 70 and 55, so place 2 exists and holds Vale Verde (55).',
      conclusion: 'The labels only appear when a place is truly missing; real data fills the column.',
    },
    {
      name: 'RANK instead of ROW_NUMBER',
      hypothesis: 'Because the tie-break by name is complete, rank() gives the same places.',
      caseId: 'ties-and-split-scores',
      before: REFERENCE,
      after: REFERENCE.replace('row_number()', 'rank()'),
      changesResult: false,
      why: 'Within one country no two wineries share both total and name, so no two rows ever tie.',
      conclusion: 'The choice between ROW_NUMBER and RANK only matters when the ORDER BY leaves ties.',
    },
  ],
  teaching: {
    scenario: 'A wine guide publishes scores for wineries in several countries and wants a one-line podium per country for its yearly issue.',
    statement: "For each country, rank its wineries by their total points (the sum of all their entries), breaking equal totals by winery name. Return country, top_winery, second_winery and third_winery, each written as 'Name (total)'. When a country has no second or third winery, show 'No second winery' or 'No third winery'. Order by country.",
    objective: 'Aggregate before ranking, rank per group with a full tie-break, and pivot the first three places into columns.',
    assumptions: ['points is never NULL.', 'A winery name identifies a winery within its country.', 'Ties on total points are broken by winery name, A before Z.'],
    intuition: 'First add up each winery’s points, then line the wineries of each country up from best to worst, then read off positions 1, 2 and 3 into three columns.',
    construction: ['Sum points per country and winery.', 'Build the label and number the wineries per country with ROW_NUMBER, best first, name as tie-break.', 'Group by country and pick places 1, 2 and 3 with MAX(CASE …).', 'Replace missing places with COALESCE and order by country.'],
    processing: 'totals: FROM → GROUP BY → SUM. ranked: FROM totals → window ROW_NUMBER. Final: FROM ranked → GROUP BY country → MAX(CASE) → COALESCE → ORDER BY country.',
    complexity: 'One grouping pass, one sort per country for the window, and one more grouping pass: about O(n log n).',
    mistakes: ['Ranking single entries instead of totals.', 'Forgetting DESC so the weakest winery is “top”.', 'Using IFNULL or double-quoted text from MySQL habits.'],
    hints: ['What must happen to Colle Alto’s two entries before anything is ranked?', 'How does MAX behave when every value in a group is NULL?', 'Which column breaks a tie in points?'],
    edgeCases: ['A country with only one winery.', 'Equal totals decided by name.', 'A winery whose several small entries beat one big entry.', 'No entries at all: empty result.'],
    postgresNotes: ['MySQL’s IFNULL becomes COALESCE in PostgreSQL.', 'MySQL’s IF() becomes CASE WHEN … THEN … END.', 'Double quotes are identifiers in PostgreSQL, so text must use single quotes.'],
    practice: 'Extend the answer to a top five per country, and also return how many wineries each country has.',
  },
};
