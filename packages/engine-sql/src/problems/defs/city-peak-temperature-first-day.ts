import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select w.city_id, w.day, w.degree
from weather w
where w.degree = (select max(m.degree) from weather m where m.city_id = w.city_id)
  and w.day = (select min(t.day) from weather t where t.city_id = w.city_id and t.degree = w.degree)
order by w.city_id;`;

export const cityPeakTemperatureFirstDay: SqlProblemDef = {
  id: 'city-peak-temperature-first-day',
  title: 'First day each city hit its highest temperature',
  catalogueIds: ['lc2314'],
  interpreted: false,
  area: 14,
  concepts: ['the largest value per group with a correlated MAX', 'breaking ties with MIN of the date', 'ROW_NUMBER window function', 'why GROUP BY cannot return the matching day'],
  tables: [
    {
      name: 'weather',
      meaning: 'Daily highest temperature readings from a network of weather stations during 2022; one row per city per day.',
      columns: [
        { name: 'city_id', type: 'integer', primaryKey: true, meaning: 'The city the reading belongs to.' },
        { name: 'day', type: 'date', primaryKey: true, meaning: 'The calendar day of the reading.' },
        { name: 'degree', type: 'integer', meaning: 'The highest temperature that day, in whole degrees Celsius.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three cities with a few summer readings each; city 7 reaches its peak of 38 on two days, so the earlier one (14 July) is the answer.',
      rows: {
        weather: [
          [4, '2022-06-03', 31],
          [4, '2022-07-19', 35],
          [4, '2022-08-02', 33],
          [7, '2022-06-25', 36],
          [7, '2022-07-14', 38],
          [7, '2022-08-09', 38],
          [7, '2022-08-21', 29],
          [11, '2022-05-30', 27],
          [11, '2022-07-01', 30],
        ],
      },
    },
    {
      id: 'ties-and-cold',
      name: 'Ties, cold cities and a single reading',
      why: 'City 2 peaks at -3 on three days (the earliest wins, listed last in the table); city 5 has one reading; city 9 peaks on 1 January while its latest reading is on 31 December.',
      rows: {
        weather: [
          [2, '2022-12-18', -3],
          [2, '2022-12-02', -6],
          [2, '2022-11-30', -3],
          [2, '2022-11-11', -3],
          [5, '2022-04-04', 22],
          [9, '2022-12-31', 12],
          [9, '2022-01-01', 15],
          [9, '2022-06-15', 14],
        ],
      },
    },
    {
      id: 'no-readings',
      name: 'No readings',
      why: 'With no weather rows there are no cities to report, so the answer is an empty list.',
      rows: { weather: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['city_id', 'day', 'degree'],
      rows: [[4, '2022-07-19', 35], [7, '2022-07-14', 38], [11, '2022-07-01', 30]],
    },
    'ties-and-cold': {
      columns: ['city_id', 'day', 'degree'],
      rows: [[2, '2022-11-11', -3], [5, '2022-04-04', 22], [9, '2022-01-01', 15]],
    },
    'no-readings': {
      columns: ['city_id', 'day', 'degree'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the city, the day of its peak and the peak temperature.',
      why: 'These three columns describe one whole reading, so the answer is a real row of the table.',
      how: 'For city 7 the chosen reading is (7, 2022-07-14, 38).',
      alternatives: 'Returning max(degree) with GROUP BY gives the peak but cannot say on which day it happened.',
      tradeoff: 'Filtering whole rows keeps every column of the winning reading consistent.',
      when: 'Picking one complete row per group rather than a summary.',
    },
    {
      line: 2,
      what: 'Reads every reading, calling the table w for the outer row.',
      why: 'Each reading is a candidate; the WHERE keeps the one winner per city.',
      how: 'The sample has nine readings for cities 4, 7 and 11.',
      alternatives: 'A window function would number the readings here and filter them in an outer query.',
      tradeoff: 'Testing each row with subqueries keeps it to one drawable SELECT.',
      when: 'Small and medium tables where readability matters most.',
    },
    {
      line: 3,
      what: 'Keeps only readings equal to their city’s highest temperature.',
      why: 'The answer is about each city’s maximum degree.',
      how: 'City 7’s maximum is 38, so the 14 July and 9 August readings both survive this line.',
      alternatives: 'w.degree >= all (select m.degree from weather m where m.city_id = w.city_id) says the same thing.',
      tradeoff: 'MAX in a subquery is clear, but runs once per outer row unless the planner caches it.',
      when: 'Finding the rows that hold a group’s maximum.',
    },
    {
      line: 4,
      what: 'Among those, keeps only the earliest day that reached that same temperature.',
      why: 'Ties must be broken by taking the first day the peak was recorded.',
      how: 'For city 7 the days with 38 are 14 July and 9 August; min(day) is 14 July, so 9 August is dropped.',
      alternatives: 'not exists (an earlier day in the same city with the same degree) is an equivalent test.',
      tradeoff: 'A second correlated subquery is more work than one window, but needs no extra concept.',
      when: 'Tie-breaking rules such as earliest, latest or smallest id.',
    },
    {
      line: 5,
      what: 'Lists the cities by number and ends the statement.',
      why: 'The answer must be ordered by city_id ascending.',
      how: 'The sample answer lists cities 4, 7 and 11 in that order.',
      alternatives: 'Ordering by degree would show the hottest city first, which is not what was asked.',
      tradeoff: 'One row per city makes city_id alone a complete, deterministic order.',
      when: 'Per-group reports with a stated order.',
    },
  ],
  alternatives: [
    {
      name: 'ROW_NUMBER window function',
      sql: `select city_id, day, degree
from (
  select city_id, day, degree,
         row_number() over (partition by city_id order by degree desc, day) as rn
  from weather
) ranked
where rn = 1
order by city_id;`,
      verdict: 'equivalent',
      explanation: 'Each city’s readings are numbered from the hottest down, earliest first among equals; row 1 is the answer.',
      readability: 'The tie-break sits right in the window’s ORDER BY.',
      performance: 'One sort per city instead of two subqueries per row.',
      prefer: 'This on large tables; the reference shows the logic without windows.',
    },
    {
      name: 'Keeping every tied day',
      sql: `select w.city_id, w.day, w.degree
from weather w
where w.degree = (select max(m.degree) from weather m where m.city_id = w.city_id)
order by w.city_id, w.day;`,
      verdict: 'differs',
      differsOn: ['sample', 'ties-and-cold'],
      explanation: 'Without the second condition every day that reached the peak is returned, so cities 7 and 2 appear more than once.',
      readability: 'Simpler, but ignores the tie rule.',
      performance: 'One subquery fewer.',
      prefer: 'The reference: each city must appear exactly once.',
    },
  ],
  debugging: [
    {
      name: 'Selecting the day next to an aggregate',
      sql: `select city_id, day, max(degree) as degree
from weather
group by city_id
order by city_id;`,
      errorPattern: 'column "weather.day" must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses the statement.',
      where: '`day` in the SELECT list.',
      why: 'A city group has many days; PostgreSQL will not pick one for you. (Some MySQL setups do, returning an arbitrary day.)',
      diagnose: 'The error names weather.day and the GROUP BY clause.',
      fix: 'Filter whole rows with a subquery or a window function instead of grouping.',
      prevent: 'When you need columns of the row that holds the maximum, do not GROUP BY.',
    },
    {
      name: 'Two separate aggregates',
      sql: `select city_id, min(day) as day, max(degree) as degree
from weather
group by city_id
order by city_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but the day shown is each city’s first reading, not the day of its peak.',
      where: '`min(day)`, which looks at every reading of the city.',
      why: 'Each aggregate works on the whole group independently, so min(day) and max(degree) can come from different rows.',
      diagnose: 'Check one city by hand: city 4’s day comes out as 3 June although 35 was recorded on 19 July.',
      fix: 'Take the earliest day only among the readings equal to the maximum.',
      prevent: 'Remember that aggregates in one SELECT do not refer to the same row.',
    },
  ],
  experiments: [
    {
      name: 'City 11 gets a hotter day',
      hypothesis: 'A reading of 34 on 20 August 2022 becomes city 11’s new peak and replaces 1 July in the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into weather (city_id, day, degree) values (11, '2022-08-20', 34)"],
      changesResult: true,
      why: 'City 11’s maximum rises from 30 to 34, and only the new reading has it.',
      conclusion: 'The peak is computed from the data each time; nothing about the old answer is stored.',
    },
    {
      name: 'NOT EXISTS for the tie-break',
      hypothesis: 'Saying "no earlier day in the same city had the same degree" picks the same rows as min(day).',
      caseId: 'ties-and-cold',
      before: REFERENCE,
      after: `select w.city_id, w.day, w.degree
from weather w
where w.degree = (select max(m.degree) from weather m where m.city_id = w.city_id)
  and not exists (select 1 from weather t where t.city_id = w.city_id and t.degree = w.degree and t.day < w.day)
order by w.city_id;`,
      changesResult: false,
      why: 'The earliest tied day is exactly the one with no earlier tied day, so both tests keep 2022-11-11 for city 2.',
      conclusion: 'MIN and NOT EXISTS are two ways to state the same tie rule.',
    },
  ],
  teaching: {
    scenario: 'A regional weather service publishes a summer report: for each city it wants the hottest temperature of 2022 and the first day that temperature was reached.',
    statement: 'For every city return city_id, day and degree of the day with its highest degree. If the highest degree was recorded on several days, return the earliest of them. Order the result by city_id ascending.',
    objective: 'Pick one whole row per group: the maximum, with a tie-break on the earliest date.',
    assumptions: ['Every reading is from 2022.', 'Each city has at most one reading per day.'],
    intuition: 'A reading wins if no reading in its city is hotter, and no equally hot reading in its city is earlier.',
    construction: ['Read every reading.', 'Keep readings equal to their city’s maximum degree.', 'Of those, keep the one whose day is the earliest such day.', 'Sort by city_id.'],
    processing: 'FROM weather → WHERE runs the MAX subquery and the MIN(day) subquery for each reading → SELECT three columns → ORDER BY city_id.',
    complexity: 'Two correlated subqueries per row: O(n²) without an index on (city_id, degree); O(n log n) with the window form.',
    mistakes: ['Grouping by city and taking min(day) with max(degree), which mixes rows.', 'Selecting day beside max(degree) without grouping by it.', 'Forgetting the tie rule and returning several days.'],
    hints: ['What is each city’s highest degree?', 'Which readings reach it?', 'Among those, which one comes first?'],
    edgeCases: ['A peak reached on several days: the earliest wins.', 'Below-zero temperatures: the maximum is the value closest to zero.', 'A city with one reading.', 'No readings: empty.'],
    postgresNotes: ['PostgreSQL refuses non-aggregated columns that are not in GROUP BY, where older MySQL modes silently pick any row.', 'Dates compare correctly with MIN because they are a real date type, not text.'],
    practice: 'Return the latest day of each city’s lowest temperature instead.',
  },
};
