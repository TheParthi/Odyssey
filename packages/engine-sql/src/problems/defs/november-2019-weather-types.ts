import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select c.country_name,
       case when avg(w.weather_state) <= 15 then 'Cold'
            when avg(w.weather_state) >= 25 then 'Hot'
            else 'Warm' end as weather_type
from countries c
join weather w on w.country_id = c.country_id
where w.day between '2019-11-01' and '2019-11-30'
group by c.country_id, c.country_name
order by c.country_name;`;

export const november2019WeatherTypes: SqlProblemDef = {
  id: 'november-2019-weather-types',
  title: 'Weather type of each country in November 2019',
  catalogueIds: ['lc1294'],
  interpreted: false,
  area: 11,
  concepts: ['filter a calendar month with an inclusive date range', 'CASE on an aggregate', 'inclusive thresholds (<= and >=)', 'AVG of integers is a decimal in PostgreSQL'],
  tables: [
    {
      name: 'countries',
      meaning: 'Countries covered by a travel company’s seasonal weather guide.',
      columns: [
        { name: 'country_id', type: 'integer', primaryKey: true, meaning: 'Country number in the guide.' },
        { name: 'country_name', type: 'text', meaning: 'The country’s name.' },
      ],
    },
    {
      name: 'weather',
      meaning: 'Daily weather readings sent in by local partners, at most one per country per day.',
      columns: [
        { name: 'country_id', type: 'integer', primaryKey: true, references: 'countries.country_id', meaning: 'The country the reading is for.' },
        { name: 'weather_state', type: 'integer', meaning: 'The partner’s weather score for the day; higher is warmer.' },
        { name: 'day', type: 'date', primaryKey: true, meaning: 'The day of the reading.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Iceland averages 4 (Cold), Kenya 29 (Hot), Chile 20 (Warm); Vietnam’s October reading of 10 must be ignored, leaving 26 (Hot); Portugal has only a December reading and is not listed.',
      rows: {
        countries: [
          [11, 'Iceland'],
          [12, 'Kenya'],
          [13, 'Chile'],
          [14, 'Vietnam'],
          [15, 'Portugal'],
        ],
        weather: [
          [11, 2, '2019-11-03'],
          [11, 6, '2019-11-17'],
          [12, 27, '2019-11-05'],
          [12, 31, '2019-11-20'],
          [13, 18, '2019-11-10'],
          [13, 22, '2019-11-24'],
          [14, 26, '2019-11-12'],
          [14, 10, '2019-10-30'],
          [15, 19, '2019-12-02'],
        ],
      },
    },
    {
      id: 'thresholds-and-month-ends',
      name: 'Exactly on the thresholds and the month’s ends',
      why: 'Nepal averages exactly 15 only if 30 November is included (Cold); Ghana averages exactly 25 once 31 October and 1 December are left out (Hot); Fiji averages 15.5, which is Warm and must not be rounded down to 15.',
      rows: {
        countries: [
          [21, 'Nepal'],
          [22, 'Ghana'],
          [23, 'Fiji'],
        ],
        weather: [
          [21, 20, '2019-11-01'],
          [21, 10, '2019-11-30'],
          [22, 40, '2019-10-31'],
          [22, 25, '2019-11-15'],
          [22, 5, '2019-12-01'],
          [23, 15, '2019-11-08'],
          [23, 16, '2019-11-09'],
        ],
      },
    },
    {
      id: 'no-november',
      name: 'No November readings',
      why: 'Every reading falls in October or December 2019 or in November 2018, so no country can be classified and the answer is empty.',
      rows: {
        countries: [
          [31, 'Laos'],
          [32, 'Oman'],
        ],
        weather: [
          [31, 21, '2019-10-31'],
          [31, 23, '2019-12-01'],
          [32, 30, '2018-11-15'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['country_name', 'weather_type'],
      rows: [['Chile', 'Warm'], ['Iceland', 'Cold'], ['Kenya', 'Hot'], ['Vietnam', 'Hot']],
    },
    'thresholds-and-month-ends': {
      columns: ['country_name', 'weather_type'],
      rows: [['Fiji', 'Warm'], ['Ghana', 'Hot'], ['Nepal', 'Cold']],
    },
    'no-november': {
      columns: ['country_name', 'weather_type'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the country’s name as the first output column.',
      why: 'The guide prints names, not internal country numbers.',
      how: 'Names come from countries through the join, such as Iceland for country 11.',
      alternatives: 'Returning country_id as well would help joins later but is not asked for.',
      tradeoff: 'Only the requested columns keep the answer comparable.',
      when: 'Reports meant for people rather than other queries.',
    },
    {
      line: 2,
      what: 'Labels a country Cold when its November average is 15 or less.',
      why: 'The Cold threshold includes 15 itself.',
      how: 'Iceland’s readings 2 and 6 average 4, so it is Cold.',
      alternatives: 'Computing avg once in a derived table and testing the column avoids repeating avg().',
      tradeoff: 'Repeating avg() is cheap; PostgreSQL computes the aggregate once per group anyway.',
      when: 'Bucketing a group by its aggregate value.',
    },
    {
      line: 3,
      what: 'Labels it Hot when the average is 25 or more.',
      why: 'The Hot threshold includes 25 itself.',
      how: 'Kenya’s 27 and 31 average 29, so it is Hot.',
      alternatives: 'The two WHEN branches can be swapped because no average is both ≤ 15 and ≥ 25.',
      tradeoff: 'Ordering branches from cold to hot reads naturally.',
      when: 'Ranges with inclusive edges on both sides.',
    },
    {
      line: 4,
      what: 'Labels everything in between Warm and names the column weather_type.',
      why: 'Any average strictly between 15 and 25 is Warm.',
      how: 'Chile’s 18 and 22 average 20, so it is Warm.',
      alternatives: 'An explicit when avg(…) > 15 and avg(…) < 25 then \'Warm\' is longer but leaves no ELSE.',
      tradeoff: 'ELSE catches the middle band without restating both thresholds.',
      when: 'The last band of a CASE classification.',
    },
    {
      line: 5,
      what: 'Reads the countries in the guide, calling the table c.',
      why: 'Country names live here, not in the weather readings.',
      how: 'Five countries in the sample, one of which has no November reading.',
      alternatives: 'Starting from weather and joining countries afterwards gives the same rows.',
      tradeoff: 'Either side can drive an inner join; the result is the same.',
      when: 'Name lookups for grouped figures.',
    },
    {
      line: 6,
      what: 'Attaches each country’s readings, dropping countries with none.',
      why: 'A country with no readings has no average and is not classified.',
      how: 'Iceland gets two reading rows; Portugal gets one, the December one.',
      alternatives: 'A LEFT JOIN would keep unclassified countries, but they would show as Warm because a NULL average fails both tests.',
      tradeoff: 'An inner join avoids inventing a Warm label for missing data.',
      when: 'Aggregates that only make sense when data exists.',
    },
    {
      line: 7,
      what: 'Keeps only readings from 1 to 30 November 2019, both days included.',
      why: 'The guide is for November 2019 only.',
      how: 'Vietnam’s 30 October reading and Portugal’s 2 December reading are dropped here.',
      alternatives: "w.day >= '2019-11-01' and w.day < '2019-12-01' is the half-open form of the same month.",
      tradeoff: 'BETWEEN is clear for a date column; the half-open form also works for timestamps.',
      when: 'Restricting data to one calendar month.',
    },
    {
      line: 8,
      what: 'Makes one group per country, so each gets one average.',
      why: 'The classification is per country; the name is grouped too because it is selected.',
      how: 'Vietnam has one November row left after the WHERE, so its group averages 26.',
      alternatives: 'group by c.country_id alone is valid PostgreSQL because country_id is the primary key.',
      tradeoff: 'Listing the name as well works everywhere and in Odyssey’s trace.',
      when: 'Per-entity aggregates that show descriptive columns.',
    },
    {
      line: 9,
      what: 'Sorts countries alphabetically and ends the statement.',
      why: 'Any order is accepted; alphabetical order is easy to read in a guide.',
      how: 'The sample prints Chile, Iceland, Kenya and Vietnam.',
      alternatives: 'Ordering by weather_type would group the Cold, Hot and Warm countries together.',
      tradeoff: 'Sorting is optional here and costs little.',
      when: 'Lists people will scan by name.',
    },
  ],
  alternatives: [
    {
      name: 'Half-open month range',
      sql: `select c.country_name,
       case when avg(w.weather_state) <= 15 then 'Cold'
            when avg(w.weather_state) >= 25 then 'Hot'
            else 'Warm' end as weather_type
from countries c
join weather w on w.country_id = c.country_id
where w.day >= '2019-11-01' and w.day < '2019-12-01'
group by c.country_id, c.country_name
order by c.country_name;`,
      verdict: 'equivalent',
      explanation: 'From the first of November up to but not including the first of December is the same set of dates.',
      readability: 'No need to know how many days the month has.',
      performance: 'The same index range scan.',
      prefer: 'This for timestamps or when the month is a parameter; BETWEEN is fine for dates.',
    },
    {
      name: 'Month end left out',
      sql: `select c.country_name,
       case when avg(w.weather_state) <= 15 then 'Cold'
            when avg(w.weather_state) >= 25 then 'Hot'
            else 'Warm' end as weather_type
from countries c
join weather w on w.country_id = c.country_id
where w.day >= '2019-11-01' and w.day < '2019-11-30'
group by c.country_id, c.country_name
order by c.country_name;`,
      verdict: 'differs',
      differsOn: ['thresholds-and-month-ends'],
      explanation: 'Readings on 30 November are lost, so Nepal’s average becomes 20 and it is labelled Warm instead of Cold.',
      readability: 'Looks like a half-open range, but with the wrong upper bound.',
      performance: 'The same.',
      prefer: 'The reference: the last day of the month counts.',
    },
  ],
  debugging: [
    {
      name: 'Integer division instead of AVG',
      sql: `select c.country_name,
       case when sum(w.weather_state) / count(*) <= 15 then 'Cold'
            when sum(w.weather_state) / count(*) >= 25 then 'Hot'
            else 'Warm' end as weather_type
from countries c
join weather w on w.country_id = c.country_id
where w.day between '2019-11-01' and '2019-11-30'
group by c.country_id, c.country_name
order by c.country_name;`,
      errorPattern: null,
      differsOn: ['thresholds-and-month-ends'],
      what: 'No error, but Fiji is labelled Cold.',
      where: '`sum(w.weather_state) / count(*)`.',
      why: 'Both sides are integers, so 31 / 2 is 15, not 15.5, and 15 passes the Cold test.',
      diagnose: 'A country whose readings are 15 and 16 is called Cold.',
      fix: 'Use avg(w.weather_state), which returns numeric for integer input.',
      prevent: 'Never divide two integers when a fraction matters; use AVG or cast to numeric.',
    },
    {
      name: 'MySQL MONTH() filter',
      sql: `select c.country_name
from countries c
join weather w on w.country_id = c.country_id
where month(w.day) = 11;`,
      errorPattern: 'function month\\(date\\) does not exist',
      what: 'PostgreSQL refuses the filter.',
      where: '`month(w.day)`.',
      why: 'MONTH() is MySQL; PostgreSQL uses extract(month from …) or, better, a date range.',
      diagnose: 'The error names a function month(date) that does not exist.',
      fix: "Use w.day between '2019-11-01' and '2019-11-30'. (A month test alone would also mix in other years.)",
      prevent: 'Filter dates with ranges; they are portable and include the year.',
    },
    {
      name: 'Labels in double quotes',
      sql: `select c.country_name,
       case when avg(w.weather_state) <= 15 then "Cold" else "Warm" end as weather_type
from countries c
join weather w on w.country_id = c.country_id
group by c.country_id, c.country_name;`,
      errorPattern: 'column "Cold" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`"Cold"` and `"Warm"`.',
      why: 'Double quotes name columns in PostgreSQL; text values need single quotes.',
      diagnose: 'The error says a column called Cold does not exist.',
      fix: "Write 'Cold' and 'Warm' with single quotes.",
      prevent: 'Single quotes for values, double quotes only for identifiers.',
    },
  ],
  experiments: [
    {
      name: 'A heatwave reading for Iceland',
      hypothesis: 'Adding a reading of 40 on 29 November lifts Iceland’s average to 16, making it Warm.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into weather (country_id, weather_state, day) values (11, 40, '2019-11-29')"],
      why: '(2 + 6 + 40) / 3 = 16, just above the Cold threshold.',
      conclusion: 'One extreme reading can move a small group across a threshold.',
      changesResult: true,
    },
    {
      name: 'Test Hot before Cold',
      hypothesis: 'Swapping the first two WHEN branches changes nothing.',
      caseId: 'thresholds-and-month-ends',
      before: REFERENCE,
      after: `select c.country_name,
       case when avg(w.weather_state) >= 25 then 'Hot'
            when avg(w.weather_state) <= 15 then 'Cold'
            else 'Warm' end as weather_type
from countries c
join weather w on w.country_id = c.country_id
where w.day between '2019-11-01' and '2019-11-30'
group by c.country_id, c.country_name
order by c.country_name;`,
      why: 'No average can be both at most 15 and at least 25, so the branches never compete.',
      conclusion: 'CASE order matters only when conditions overlap.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A travel company prints a seasonal guide and wants to tag each country Cold, Warm or Hot for November 2019 from its partners’ daily weather scores.',
    statement: 'For each country with readings in November 2019, return country_name and weather_type: Cold if the average weather_state that month is at most 15, Hot if it is at least 25, and Warm otherwise. Any order is accepted.',
    objective: 'Filter one calendar month with an inclusive date range, average per group, and classify the aggregate with CASE.',
    assumptions: ['Countries with no November 2019 readings are not listed.', 'Both thresholds are inclusive: exactly 15 is Cold and exactly 25 is Hot.', 'The average is not rounded before it is compared.'],
    intuition: 'Keep only November’s readings, average them per country, then put the average into one of three bands.',
    construction: ['Join countries to weather.', 'Keep readings from 1 to 30 November 2019.', 'Group by country.', 'Classify avg(weather_state) with CASE.'],
    processing: 'FROM countries → JOIN weather → WHERE November 2019 → GROUP BY country → AVG → CASE → SELECT → ORDER BY.',
    complexity: 'One join on the country key and one grouping pass over the November readings: about O(w).',
    mistakes: ['Dropping 30 November with < \'2019-11-30\'.', 'Dividing integer sums by counts and rounding 15.5 down.', 'Filtering with MONTH() only, which mixes years and fails in PostgreSQL.', 'Using double quotes for the labels.'],
    hints: ['Which dates belong to November 2019, exactly?', 'Is 15 Cold or Warm?', 'What does 31 / 2 give in PostgreSQL?'],
    edgeCases: ['Average exactly 15: Cold.', 'Average exactly 25: Hot.', 'Average 15.5: Warm.', 'Readings on 31 October or 1 December: ignored.', 'No November readings: empty.'],
    postgresNotes: ['MySQL’s MONTH(d) and YEAR(d) become extract(month from d) and extract(year from d) in PostgreSQL; a date range is better.', 'avg() of integers returns numeric in PostgreSQL, but integer / integer drops the fraction.', 'Text values need single quotes; double quotes are identifiers.'],
    practice: 'Produce the same classification for every month of 2019, with a month column, using date_trunc(\'month\', day).',
  },
};
