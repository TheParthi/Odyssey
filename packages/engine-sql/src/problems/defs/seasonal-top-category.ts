import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with season_totals as (
  select case when extract(month from s.sale_date) in (12, 1, 2) then 'Winter'
              when extract(month from s.sale_date) in (3, 4, 5) then 'Spring'
              when extract(month from s.sale_date) in (6, 7, 8) then 'Summer'
              else 'Fall' end as season,
         p.category, sum(s.quantity) as total_quantity, sum(s.quantity * s.price) as total_revenue
  from sales s
  join products p on p.product_id = s.product_id
  group by 1, 2
), ranked as (
  select season, category, total_quantity, total_revenue,
         row_number() over (partition by season order by total_quantity desc, total_revenue desc, category) as rn
  from season_totals
)
select season, category, total_quantity, total_revenue
from ranked
where rn = 1
order by season;`;

const SEASON_CASE = `case when extract(month from s.sale_date) in (12, 1, 2) then 'Winter'
              when extract(month from s.sale_date) in (3, 4, 5) then 'Spring'
              when extract(month from s.sale_date) in (6, 7, 8) then 'Summer'
              else 'Fall' end`;

export const seasonalTopCategory: SqlProblemDef = {
  id: 'seasonal-top-category',
  title: 'Best-selling category in each season',
  catalogueIds: ['lc3564'],
  interpreted: false,
  area: 14,
  concepts: ['CASE maps a month to a season', 'EXTRACT(month) instead of MySQL MONTH()', 'GROUP BY two derived keys', 'ROW_NUMBER picks one winner per season', 'a three-level tie-break'],
  tables: [
    {
      name: 'products',
      meaning: 'The products an outdoor-clothing shop sells, each in one category.',
      columns: [
        { name: 'product_id', type: 'integer', primaryKey: true, meaning: 'Product number.' },
        { name: 'product_name', type: 'text', meaning: 'Name shown on the shelf label.' },
        { name: 'category', type: 'text', meaning: 'The category the product belongs to, such as Footwear.' },
      ],
    },
    {
      name: 'sales',
      meaning: 'Every till sale: which product, on which day, how many units and the unit price charged that day.',
      columns: [
        { name: 'sale_id', type: 'integer', primaryKey: true, meaning: 'Sale number.' },
        { name: 'product_id', type: 'integer', references: 'products.product_id', meaning: 'The product sold.' },
        { name: 'sale_date', type: 'date', meaning: 'The day of the sale.' },
        { name: 'quantity', type: 'integer', meaning: 'Units sold in this sale.' },
        { name: 'price', type: 'numeric(8,2)', meaning: 'Price of one unit in this sale, in dollars.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'One year of sales. In Fall, Accessories and Footwear both sell 3 units, so revenue decides and Footwear (240.00) beats Accessories (45.00). December counts as Winter with January and February.',
      rows: {
        products: [
          [1, 'Snow Boots', 'Footwear'],
          [2, 'Trail Sandals', 'Footwear'],
          [3, 'Pocket Umbrella', 'Accessories'],
          [4, 'Mineral Sunscreen', 'Skincare'],
          [5, 'Wool Scarf', 'Accessories'],
          [6, 'Lip Balm', 'Skincare'],
        ],
        sales: [
          [1, 1, '2024-01-14', 5, 80.0],
          [2, 5, '2024-12-09', 4, 25.0],
          [3, 6, '2024-02-20', 3, 4.0],
          [4, 3, '2024-03-18', 6, 15.0],
          [5, 2, '2024-04-22', 2, 30.0],
          [6, 4, '2024-05-30', 3, 12.0],
          [7, 4, '2024-06-11', 7, 12.0],
          [8, 2, '2024-07-04', 4, 30.0],
          [9, 2, '2024-08-27', 2, 30.0],
          [10, 3, '2024-09-16', 3, 15.0],
          [11, 1, '2024-10-29', 3, 80.0],
          [12, 6, '2024-11-03', 1, 4.0],
        ],
      },
    },
    {
      id: 'full-ties',
      name: 'Full ties and month edges',
      why: 'In Winter, Games and Toys tie on units (4) and revenue (20.00), so the name decides and Games wins. 29 February is Winter, 1 March is Spring, 30 November is Fall and 1 December is Winter. Summer has no sales and must not appear.',
      rows: {
        products: [
          [10, 'Box Kite', 'Toys'],
          [11, 'Jigsaw Puzzle', 'Games'],
          [12, 'Yo-yo', 'Toys'],
          [13, 'Chess Set', 'Games'],
        ],
        sales: [
          [1, 10, '2024-02-29', 4, 5.0],
          [2, 11, '2024-12-01', 4, 5.0],
          [3, 12, '2024-03-01', 3, 2.0],
          [4, 13, '2024-11-30', 1, 30.0],
          [5, 11, '2024-11-30', 1, 5.0],
          [6, 10, '2024-09-15', 2, 15.0],
        ],
      },
    },
    {
      id: 'no-sales',
      name: 'No sales yet',
      why: 'The catalogue is set up but nothing has been sold, so no season has a winner and the answer is empty.',
      rows: {
        products: [
          [1, 'Snow Boots', 'Footwear'],
          [2, 'Wool Scarf', 'Accessories'],
        ],
        sales: [],
      },
    },
  ],
  orderMatters: true,
  traceRefused: 'Window functions are outside the first-release curriculum',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['season', 'category', 'total_quantity', 'total_revenue'],
      rows: [['Fall', 'Footwear', 3, '240.00'], ['Spring', 'Accessories', 6, '90.00'], ['Summer', 'Skincare', 7, '84.00'], ['Winter', 'Footwear', 5, '400.00']],
    },
    'full-ties': {
      columns: ['season', 'category', 'total_quantity', 'total_revenue'],
      rows: [['Fall', 'Games', 2, '35.00'], ['Spring', 'Toys', 3, '6.00'], ['Winter', 'Games', 4, '20.00']],
    },
    'no-sales': {
      columns: ['season', 'category', 'total_quantity', 'total_revenue'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a named step, season_totals, holding one row per season and category.',
      why: 'The winner can only be picked after units and revenue are totalled for every category.',
      how: 'In the sample this step produces rows such as (Fall, Footwear, 3, 240.00) and (Fall, Accessories, 3, 45.00).',
      alternatives: 'The same totals could be a derived table in FROM, or the whole thing one SELECT with DISTINCT ON.',
      tradeoff: 'A CTE names each step, at the cost of a statement the logical trace does not draw.',
      when: 'Ranking groups: total first, rank second.',
    },
    {
      line: 2,
      what: 'Begins the CASE that turns a sale date into a season, starting with December to February as Winter.',
      why: 'The question groups by season, which is not stored; it is derived from the month alone.',
      how: 'The 14 January and 9 December sales both get Winter, whatever the year.',
      alternatives: 'A small seasons table of month numbers could be joined instead of a CASE.',
      tradeoff: 'CASE keeps the rule visible in the query; a table is easier to change later.',
      when: 'Bucketing values into a few named ranges.',
    },
    {
      line: 3,
      what: 'Maps March, April and May to Spring.',
      why: 'Each month must land in exactly one season, and CASE stops at the first true branch.',
      how: 'The 18 March umbrella sale and the 30 May sunscreen sale both become Spring.',
      alternatives: 'extract(month …) between 3 and 5 says the same range in a different way.',
      tradeoff: 'An IN list names the exact months, which avoids off-by-one range errors.',
      when: 'Mapping small sets of codes to labels.',
    },
    {
      line: 4,
      what: 'Maps June, July and August to Summer.',
      why: 'Summer is the third named season in the question’s calendar.',
      how: 'The 11 June sunscreen and the July and August sandal sales become Summer.',
      alternatives: 'to_char(s.sale_date, \'MM\') in (\'06\', \'07\', \'08\') compares month text instead.',
      tradeoff: 'EXTRACT returns a number, which is simpler to compare than zero-padded text.',
      when: 'Any month-based bucketing in PostgreSQL.',
    },
    {
      line: 5,
      what: 'Sends every remaining month, September to November, to Fall and names the column season.',
      why: 'After the first three branches only those three months can remain.',
      how: 'The 16 September, 29 October and 3 November sales all become Fall.',
      alternatives: 'An explicit when … in (9, 10, 11) then \'Fall\' gives the same seasons, with NULL for impossible months.',
      tradeoff: 'ELSE is shorter; the explicit branch documents the rule more fully.',
      when: 'The last bucket of a complete partition.',
    },
    {
      line: 6,
      what: 'Keeps the category and totals the units and the revenue of each season and category.',
      why: 'Units decide the winner, and revenue is the first tie-breaker, so both are needed.',
      how: 'Fall Footwear is one sale of 3 boots at 80.00, so 3 units and 240.00 revenue.',
      alternatives: 'sum(s.quantity) * avg(s.price) would be wrong whenever the price changes between sales.',
      tradeoff: 'Multiplying inside the sum uses the price of each sale, which is what revenue means.',
      when: 'Revenue from per-line quantity and price.',
    },
    {
      line: 7,
      what: 'Reads every sale, calling the table `s`.',
      why: 'Sales hold the dates, quantities and prices that all the totals come from.',
      how: 'The sample has 12 sales spread over all four seasons.',
      alternatives: 'Starting from products with a LEFT JOIN would add categories with no sales as NULL rows.',
      tradeoff: 'Only categories that sold something can win, so an inner join is right here.',
      when: 'Totals that come from a fact table.',
    },
    {
      line: 8,
      what: 'Attaches each sale’s product, which carries its category.',
      why: 'The question ranks categories, but a sale only stores a product number.',
      how: 'Sale 11 (product 1) finds Snow Boots in Footwear.',
      alternatives: 'A correlated subquery in SELECT could fetch the category per sale.',
      tradeoff: 'The join makes category an ordinary column to group by.',
      when: 'Looking up a grouping attribute in a dimension table.',
    },
    {
      line: 9,
      what: 'Groups by the first two output columns: the season and the category.',
      why: 'Each season-and-category pair needs its own totals.',
      how: 'Fall’s three sales split into Accessories, Footwear and Skincare groups.',
      alternatives: 'Repeating the whole CASE expression in GROUP BY is equivalent and longer.',
      tradeoff: 'Positions are short but break silently if the SELECT list is reordered.',
      when: 'Grouping by a long derived expression.',
    },
    {
      line: 10,
      what: 'Closes the first step and starts a second one, ranked.',
      why: 'The ranking needs the totals as ordinary columns before it can order them.',
      how: 'ranked reads the season_totals rows, one per season and category.',
      alternatives: 'A derived table could hold the window instead of a second CTE.',
      tradeoff: 'Two named steps read top to bottom like the reasoning.',
      when: 'Chaining a ranking step after an aggregation step.',
    },
    {
      line: 11,
      what: 'Carries the season, category and both totals into the ranking step.',
      why: 'The final answer reports these four columns for each winner.',
      how: 'Each row of season_totals passes through unchanged apart from its new rank.',
      alternatives: 'select *, row_number() … would carry the same columns with less typing.',
      tradeoff: 'Listing the columns makes the step’s output explicit.',
      when: 'Intermediate steps whose columns later queries rely on.',
    },
    {
      line: 12,
      what: 'Numbers the categories inside each season: most units first, then most revenue, then name.',
      why: 'Exactly one category per season must win, and the three keys settle every tie.',
      how: 'In Fall both Footwear and Accessories have 3 units; Footwear’s 240.00 beats 45.00, so it gets rn = 1.',
      alternatives: 'RANK() would give both tied rows rank 1 if the tie-breakers were left out.',
      tradeoff: 'ROW_NUMBER always yields one winner; that is only correct because the ORDER BY is complete.',
      when: 'Top-1 per group with a fully specified tie order.',
    },
    {
      line: 13,
      what: 'Reads the totals from the first step.',
      why: 'The ranking works on totals, not on individual sales.',
      how: 'In the sample season_totals has 11 rows across four seasons.',
      alternatives: 'Putting the window in the first step over aggregated values also works but is harder to read.',
      tradeoff: 'Separate steps keep each SELECT simple.',
      when: 'Reading the result of an earlier named step (a CTE).',
    },
    {
      line: 15,
      what: 'Returns the four requested columns, dropping the helper rank.',
      why: 'The answer has season, category, total_quantity and total_revenue only.',
      how: 'Fall’s winner becomes (Fall, Footwear, 3, 240.00).',
      alternatives: 'select * would leak the rn column into the answer.',
      tradeoff: 'Naming the columns keeps the output exactly as asked.',
      when: 'The final projection after a ranking step.',
    },
    {
      line: 16,
      what: 'Reads the ranked rows produced by the second step.',
      why: 'Only this step knows which category is first in each season.',
      how: 'Eleven ranked rows, exactly one with rn = 1 per season.',
      alternatives: 'Filtering with QUALIFY exists in some databases but not in PostgreSQL.',
      tradeoff: 'PostgreSQL needs the extra step to filter on a window result.',
      when: 'Filtering on a window function’s value.',
    },
    {
      line: 17,
      what: 'Keeps only the winner of each season.',
      why: 'The question asks for one category per season.',
      how: 'Winter keeps Footwear (5 units), Spring Accessories (6), Summer Skincare (7) and Fall Footwear.',
      alternatives: 'rn <= 3 would list each season’s top three categories.',
      tradeoff: 'A window value can only be filtered one level up, never in its own WHERE.',
      when: 'Top-N per group, keeping the first N rows of each partition.',
    },
    {
      line: 18,
      what: 'Sorts seasons by name and ends the statement.',
      why: 'The question orders the answer by season, ascending.',
      how: 'Alphabetically: Fall, Spring, Summer, Winter.',
      alternatives: 'A CASE in ORDER BY could sort in calendar order instead.',
      tradeoff: 'The question asks for plain ascending names, which is not calendar order.',
      when: 'Presenting one row per season.',
    },
  ],
  alternatives: [
    {
      name: 'DISTINCT ON in a single SELECT',
      sql: `select distinct on (1) ${SEASON_CASE} as season,
       p.category, sum(s.quantity) as total_quantity, sum(s.quantity * s.price) as total_revenue
from sales s
join products p on p.product_id = s.product_id
group by 1, 2
order by 1, 3 desc, 4 desc, 2;`,
      verdict: 'equivalent',
      explanation: 'DISTINCT ON keeps the first row of each season in the ORDER BY order, which puts the winner first.',
      readability: 'Shorter, but the meaning of DISTINCT ON depends on the ORDER BY.',
      performance: 'One sort instead of a window and a filter.',
      prefer: 'This in PostgreSQL-only code; ROW_NUMBER where portability matters.',
    },
    {
      name: 'Units only, then name',
      sql: `with season_totals as (
  select ${SEASON_CASE} as season,
         p.category, sum(s.quantity) as total_quantity, sum(s.quantity * s.price) as total_revenue
  from sales s
  join products p on p.product_id = s.product_id
  group by 1, 2
), ranked as (
  select season, category, total_quantity, total_revenue,
         row_number() over (partition by season order by total_quantity desc, category) as rn
  from season_totals
)
select season, category, total_quantity, total_revenue
from ranked
where rn = 1
order by season;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Skipping the revenue tie-break lets Accessories win Fall alphabetically although Footwear earned more.',
      readability: 'One key shorter.',
      performance: 'The same.',
      prefer: 'The reference: revenue comes before the name.',
    },
  ],
  debugging: [
    {
      name: 'MySQL MONTH()',
      sql: `select month(s.sale_date) as m, sum(s.quantity) as units
from sales s
group by 1;`,
      errorPattern: 'function month\\(date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`month(s.sale_date)`.',
      why: 'MONTH() is a MySQL function; PostgreSQL extracts date parts with EXTRACT or date_part.',
      diagnose: 'A “function month(date) does not exist” error.',
      fix: 'Write `extract(month from s.sale_date)`.',
      prevent: 'Translate MySQL date helpers (MONTH, YEAR, DATE_FORMAT) before running them on PostgreSQL.',
    },
    {
      name: 'RANK on units alone',
      sql: `with season_totals as (
  select ${SEASON_CASE} as season,
         p.category, sum(s.quantity) as total_quantity, sum(s.quantity * s.price) as total_revenue
  from sales s
  join products p on p.product_id = s.product_id
  group by 1, 2
), ranked as (
  select season, category, total_quantity, total_revenue,
         rank() over (partition by season order by total_quantity desc) as rn
  from season_totals
)
select season, category, total_quantity, total_revenue
from ranked
where rn = 1
order by season;`,
      errorPattern: null,
      differsOn: ['sample', 'full-ties'],
      what: 'No error, but a season with a tie on units returns two categories.',
      where: 'The window: `rank() over (… order by total_quantity desc)`.',
      why: 'RANK gives tied rows the same rank, and with no further keys both tied categories are rank 1.',
      diagnose: 'Count the rows per season: any season with two rows has an unresolved tie.',
      fix: 'Add the revenue and name tie-breakers, and use ROW_NUMBER for a single winner.',
      prevent: 'When the question names tie-breakers, put every one of them into the window ORDER BY.',
    },
  ],
  experiments: [
    {
      name: 'A big summer sandal sale',
      hypothesis: 'Five more sandals in July lift Footwear to 11 summer units, overtaking Skincare’s 7.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into sales (sale_id, product_id, sale_date, quantity, price) values (13, 2, '2024-07-20', 5, 30.00)"],
      changesResult: true,
      why: 'Units are the first ranking key, so the category with the most units wins regardless of revenue.',
      conclusion: 'Revenue and name only matter when units tie.',
    },
    {
      name: 'Spell out Fall instead of ELSE',
      hypothesis: 'Naming September to November explicitly gives the same seasons as ELSE.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE.replace("else 'Fall' end as season", "when extract(month from s.sale_date) in (9, 10, 11) then 'Fall' end as season"),
      changesResult: false,
      why: 'Every month is one of the twelve, so after three branches ELSE only ever sees 9, 10 and 11.',
      conclusion: 'ELSE is safe here because the branches cover the calendar completely.',
    },
  ],
  teaching: {
    scenario: 'An outdoor-clothing shop plans next year’s seasonal window displays and wants to know which category sold the most units in each season.',
    statement: 'Map each sale to a season by its month (December–February Winter, March–May Spring, June–August Summer, September–November Fall). For each season, return the category with the most units sold, its total_quantity and its total_revenue (quantity × price summed). Break ties by higher revenue, then by category name. Order by season ascending.',
    objective: 'Derive a season with CASE and EXTRACT, total per season and category, and pick one winner per season with ROW_NUMBER and a complete tie order.',
    assumptions: ['The year is ignored: only the month decides the season.', 'Revenue uses the price recorded on each sale.', 'A season with no sales does not appear.'],
    intuition: 'First build a small table of totals per season and category; then, within each season, sort those rows by the three rules and keep the first.',
    construction: ['Turn sale_date into a season with CASE on EXTRACT(month).', 'Join products for the category.', 'Group by season and category; sum units and revenue.', 'Number categories within each season by units, revenue, name.', 'Keep number 1 and order by season.'],
    processing: 'season_totals: FROM sales → JOIN products → GROUP BY season, category → SUM. ranked: ROW_NUMBER over each season. Final: WHERE rn = 1 → ORDER BY season.',
    complexity: 'One pass to aggregate the sales, then a sort of the (small) season-category table for the window.',
    mistakes: ['Using MySQL MONTH() in PostgreSQL.', 'Forgetting the revenue tie-break.', 'Using RANK so tied categories both appear.', 'Computing revenue as sum(quantity) × average price.'],
    hints: ['Which function gives the month number of a date in PostgreSQL?', 'How many rows should each season keep, and what orders them?', 'Where can you filter on a window function’s result?'],
    edgeCases: ['Ties on units, settled by revenue.', 'Ties on units and revenue, settled by name.', 'Month edges: 29 February, 1 March, 30 November, 1 December.', 'A season with no sales.', 'No sales at all: empty.'],
    postgresNotes: ['MySQL MONTH(d) becomes EXTRACT(month FROM d) in PostgreSQL.', 'PostgreSQL has DISTINCT ON for top-1 per group; MySQL does not.', 'PostgreSQL has no QUALIFY, so a window result is filtered one query level up.'],
    practice: 'Return the top two categories per season instead of one, keeping the same tie rules.',
  },
};
