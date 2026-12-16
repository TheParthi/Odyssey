import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select city
from listings
group by city
having avg(price) > (select avg(price) from listings)
order by city;`;

export const expensiveCitiesAboveOverallAverage: SqlProblemDef = {
  id: 'expensive-cities-above-overall-average',
  title: 'Cities priced above the overall average',
  catalogueIds: ['lc2987'],
  interpreted: false,
  area: 10,
  concepts: ['GROUP BY city', 'HAVING compares a group aggregate', 'scalar subquery for the overall average', 'average of rows versus average of averages'],
  tables: [
    {
      name: 'listings',
      meaning: 'Homes currently advertised on a property portal, one row per advertised home.',
      columns: [
        { name: 'listing_id', type: 'integer', primaryKey: true, meaning: 'Number of the advertisement.' },
        { name: 'city', type: 'text', meaning: 'City the home is in.' },
        { name: 'price', type: 'integer', meaning: 'Asking price in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Eight listings average 468 125; Nagpur (690 000) and Pune (535 000) are above it, while Kochi (400 000) and Jaipur (325 000) are below.',
      rows: {
        listings: [
          [1, 'Pune', 520000],
          [2, 'Pune', 610000],
          [3, 'Pune', 475000],
          [4, 'Kochi', 390000],
          [5, 'Kochi', 410000],
          [6, 'Jaipur', 300000],
          [7, 'Jaipur', 350000],
          [8, 'Nagpur', 690000],
        ],
      },
    },
    {
      id: 'on-the-line',
      name: 'A city exactly on the overall average',
      why: 'Indore’s average is exactly the overall average of 300 000, so a strict comparison must leave it out while Goa and Surat stay in.',
      rows: {
        listings: [
          [11, 'Mysuru', 100000],
          [12, 'Mysuru', 100000],
          [13, 'Mysuru', 100000],
          [14, 'Goa', 700000],
          [15, 'Surat', 300000],
          [16, 'Surat', 500000],
          [17, 'Indore', 250000],
          [18, 'Indore', 350000],
        ],
      },
    },
    {
      id: 'skewed-by-volume',
      name: 'One city with many cheap listings',
      why: 'Thane’s five cheap homes pull the overall average down to about 271 429, so Vizag (300 000) is above it even though it is below the average of the three city averages (about 366 667).',
      rows: {
        listings: [
          [21, 'Thane', 200000],
          [22, 'Thane', 200000],
          [23, 'Thane', 200000],
          [24, 'Thane', 200000],
          [25, 'Thane', 200000],
          [26, 'Vizag', 300000],
          [27, 'Agra', 600000],
        ],
      },
    },
    {
      id: 'all-level',
      name: 'Every city at the same average',
      why: 'Bhopal and Ranchi both average 300 000, which is also the overall average, so no city is strictly above it and the answer is empty.',
      rows: {
        listings: [
          [31, 'Bhopal', 250000],
          [32, 'Bhopal', 350000],
          [33, 'Ranchi', 300000],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['city'],
      rows: [['Nagpur'], ['Pune']],
    },
    'on-the-line': {
      columns: ['city'],
      rows: [['Goa'], ['Surat']],
    },
    'skewed-by-volume': {
      columns: ['city'],
      rows: [['Agra'], ['Vizag']],
    },
    'all-level': {
      columns: ['city'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the name of each city that passes the price test, and nothing else.',
      why: 'The question only wants the list of expensive cities, not their averages.',
      how: 'In the sample the groups that survive HAVING are Nagpur and Pune, so those two names are returned.',
      alternatives: 'Adding round(avg(price)) as a second column would show why each city qualified, but changes the output shape.',
      tradeoff: 'Returning only the city keeps to the required output; showing the average is useful while checking your work.',
      when: 'Filtered group lists where the group key is the whole answer.',
    },
    {
      line: 2,
      what: 'Reads every advertised home from the listings table.',
      why: 'Both the per-city averages and the overall average are computed from the same listings.',
      how: 'All eight sample listings are read: three in Pune, two each in Kochi and Jaipur, one in Nagpur.',
      alternatives: 'A WHERE clause here (for example only homes above a minimum price) would change both averages at once.',
      tradeoff: 'The outer query and the subquery read the same table, which is simple but scans it twice.',
      when: 'Comparing groups with the population they come from.',
    },
    {
      line: 3,
      what: 'Makes one group per city so each city gets its own average price.',
      why: 'The test is about a city’s average, so the listings must be gathered city by city.',
      how: 'Pune’s group holds 520 000, 610 000 and 475 000; its average is 535 000.',
      alternatives: 'Grouping by city and listing_id would make one group per listing, which defeats the averaging.',
      tradeoff: 'Grouping by the reported column alone is exactly what the question needs.',
      when: 'Any per-category summary such as averages per city, region or product line.',
    },
    {
      line: 4,
      what: 'Keeps only cities whose average price is strictly greater than the average over all listings.',
      why: 'HAVING filters groups after they are aggregated, and the scalar subquery supplies the overall benchmark.',
      how: 'The subquery gives 3 745 000 / 8 = 468 125; Pune (535 000) and Nagpur (690 000) pass, Kochi and Jaipur do not.',
      alternatives: 'Averaging the city averages would give 487 500 here; it weights every city equally instead of every listing.',
      tradeoff: 'The overall average of rows is what the question asks; the average of averages is a different, equally-weighted benchmark.',
      when: 'Comparing each group with the overall mean of the same measure.',
    },
    {
      line: 5,
      what: 'Sorts the qualifying cities alphabetically and ends the statement.',
      why: 'The question asks for the cities in ascending order of name.',
      how: 'Nagpur sorts before Pune; city names are unique per group, so the order is fully determined.',
      alternatives: 'Ordering by avg(price) desc would rank the cities by how expensive they are.',
      tradeoff: 'Alphabetical order is what is asked; a ranking would need the average in the output to be useful.',
      when: 'Presenting a list of names.',
    },
  ],
  alternatives: [
    {
      name: 'Benchmark from the city totals',
      sql: `select city
from listings
group by city
having sum(price)::numeric / count(*) > (select sum(price)::numeric / count(*) from listings)
order by city;`,
      verdict: 'equivalent',
      explanation: 'Writes each average as a sum over a count; numeric division keeps the fractions so the comparison is the same.',
      readability: 'Longer, but it shows exactly which totals are being compared.',
      performance: 'The same two scans.',
      prefer: 'The reference: AVG says the same thing in fewer words.',
    },
    {
      name: 'Average of the city averages',
      sql: `select city
from listings
group by city
having avg(price) > (select avg(city_avg)
                     from (select avg(price) as city_avg from listings group by city) c)
order by city;`,
      verdict: 'differs',
      differsOn: ['skewed-by-volume'],
      explanation: 'Each city counts once in the benchmark, however many listings it has, so a city with many cheap homes no longer drags it down.',
      readability: 'Needs a derived table, and the nested averaging is easy to misread.',
      performance: 'An extra grouping pass for the benchmark.',
      prefer: 'The reference: the question compares with the average over all listings.',
    },
  ],
  debugging: [
    {
      name: 'Aggregate in WHERE',
      sql: `select city
from listings
where avg(price) > (select avg(price) from listings)
group by city
order by city;`,
      errorPattern: 'aggregate functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: 'where avg(price) > ..., placed before GROUP BY.',
      why: 'WHERE filters single rows before any groups exist, so there is no average to test yet.',
      diagnose: 'The error says aggregate functions are not allowed in WHERE.',
      fix: 'Move the condition after GROUP BY into a HAVING clause.',
      prevent: 'Conditions on a single row go in WHERE; conditions on a group’s aggregate go in HAVING.',
    },
    {
      name: 'At or above the average',
      sql: `select city
from listings
group by city
having avg(price) >= (select avg(price) from listings)
order by city;`,
      errorPattern: null,
      differsOn: ['on-the-line', 'all-level'],
      what: 'No error, but cities exactly on the overall average are reported as expensive.',
      where: 'The >= comparison in HAVING.',
      why: 'The question asks for averages that exceed the overall one; equal does not exceed.',
      diagnose: 'Indore appears with an average of exactly 300 000, the same as the benchmark.',
      fix: 'Use the strict > comparison.',
      prevent: 'Include a group sitting exactly on the threshold in your test data.',
    },
  ],
  experiments: [
    {
      name: 'A luxury flat comes to Kochi',
      hypothesis: 'A 900 000 listing lifts Kochi’s average to about 566 667, above the new overall average of about 516 111.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into listings (listing_id, city, price) values (9, 'Kochi', 900000)"],
      changesResult: true,
      why: 'One new listing moves both Kochi’s average and the overall average, but Kochi’s moves much further.',
      conclusion: 'A new row affects the benchmark too, so a group can cross the line even though the line itself moved.',
    },
    {
      name: 'Strict or not makes no difference here',
      hypothesis: 'No sample city sits exactly on 468 125, so changing > to >= returns the same two cities.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select city
from listings
group by city
having avg(price) >= (select avg(price) from listings)
order by city;`,
      changesResult: false,
      why: 'The two conditions only disagree for a city whose average equals the benchmark exactly.',
      conclusion: 'A boundary choice can look harmless on ordinary data; only a case on the line reveals it.',
    },
  ],
  teaching: {
    scenario: 'A property portal wants to tag cities whose homes are pricier than a typical home on the platform, to tune its pricing advice.',
    statement: 'Return the cities whose average listing price is strictly greater than the average price of all listings, ordered by city ascending.',
    objective: 'Filter groups with HAVING against a benchmark from a scalar subquery, and see why the average of rows differs from an average of averages.',
    assumptions: ['The overall average is taken over all listings, not over city averages.', '“Exceeds” is strict: a city equal to the overall average is left out.', 'Prices are never NULL.'],
    intuition: 'Work out one number for the whole table, then work out one number per city, and keep the cities whose number is bigger.',
    construction: ['Group the listings by city.', 'Compute the overall average once with a subquery.', 'Keep groups whose avg(price) is greater than it.', 'Order the cities by name.'],
    processing: 'FROM listings → GROUP BY city → AVG per city → HAVING compares with the scalar subquery (computed once) → SELECT city → ORDER BY city.',
    complexity: 'Two scans of the table, one for the benchmark and one for the grouping: O(n) plus the grouping cost.',
    mistakes: ['Putting the aggregate condition in WHERE.', 'Using >= so cities on the line are included.', 'Comparing with the average of the city averages.'],
    hints: ['Which clause can test a group’s average?', 'Does a city with five listings count five times or once in the overall average?', 'What should happen to a city that is exactly average?'],
    edgeCases: ['A city exactly on the overall average.', 'A city with many cheap listings pulling the average down.', 'A city with a single listing.', 'All cities equal, giving an empty answer.'],
    practice: 'Also return each qualifying city’s average price rounded to the nearest rupee, ordered from most to least expensive.',
  },
};
