import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select name, population, area_km2
from countries
where area_km2 >= 3000000
   or population >= 25000000
order by name;`;

export const bigCountries: SqlProblemDef = {
  id: 'big-countries',
  title: 'Big countries',
  catalogueIds: ['lc595'],
  interpreted: true,
  area: 6,
  concepts: ['WHERE', 'OR', 'comparison operators', 'boundary values'],
  tables: [
    {
      name: 'countries',
      meaning: 'One row per country in a small geography quiz.',
      columns: [
        { name: 'name', type: 'text', primaryKey: true, meaning: 'The country’s name.' },
        { name: 'continent', type: 'text', meaning: 'Which continent it is on.' },
        { name: 'area_km2', type: 'integer', meaning: 'Land area in square kilometres.' },
        { name: 'population', type: 'integer', meaning: 'Number of people living there.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'One country is big by area only, one by population only, one by both, and two by neither.',
      rows: {
        countries: [
          ['Avalon', 'Europe', 120000, 9000000],
          ['Borealis', 'Asia', 3500000, 18000000],
          ['Cascadia', 'America', 900000, 31000000],
          ['Dravia', 'Asia', 4100000, 52000000],
          ['Elmora', 'Africa', 640000, 7000000],
        ],
      },
    },
    {
      id: 'boundary',
      name: 'Exactly on the thresholds',
      why: 'One country has exactly 3,000,000 km² and another exactly 25,000,000 people. “At least” includes the boundary, so both belong — a strict `>` would miss them.',
      rows: {
        countries: [
          ['Fenwick', 'Europe', 3000000, 1000000],
          ['Galora', 'Asia', 20000, 25000000],
          ['Hestia', 'Africa', 2999999, 24999999],
        ],
      },
    },
    {
      id: 'none-big',
      name: 'No big country',
      why: 'Nothing passes either test, so the correct answer is no rows at all.',
      rows: {
        countries: [
          ['Iona', 'Europe', 70000, 5000000],
          ['Jorvik', 'Europe', 41000, 800000],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['name', 'population', 'area_km2'],
      rows: [
        ['Borealis', 18000000, 3500000],
        ['Cascadia', 31000000, 900000],
        ['Dravia', 52000000, 4100000],
      ],
    },
    boundary: {
      columns: ['name', 'population', 'area_km2'],
      rows: [
        ['Fenwick', 1000000, 3000000],
        ['Galora', 25000000, 20000],
      ],
    },
    'none-big': { columns: ['name', 'population', 'area_km2'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns three columns — name, population and area — in that order.',
      why: 'The question asks for the big countries together with the two figures that make them big, so a reader can see why each one qualifies.',
      how: 'SELECT picks columns from each row that survives WHERE. The order written here is the order of the output columns; `continent` is not listed, so it is not returned.',
      alternatives: '`select *` returns every column, including continent, in table order.',
      tradeoff: 'Naming columns makes the result’s shape fixed and readable; `select *` changes whenever the table gains a column, which breaks anything that reads the result by position.',
      when: 'Always in code that is kept; `select *` only while exploring a table.',
    },
    {
      line: 2,
      what: 'Reads the countries table.',
      why: 'Every fact the question needs — area and population — is in this one table.',
      how: 'FROM is logically first: it produces all five rows of the sample, and WHERE decides which survive.',
      alternatives: 'Nothing else is needed; a join would only be needed if population lived in a separate table.',
      tradeoff: 'One table, no join: the simplest possible input.',
      when: 'Whenever every fact a filter needs sits on one table’s rows.',
    },
    {
      line: 3,
      what: 'Keeps a country whose area is at least 3,000,000 km²…',
      why: 'The first of the two ways a country counts as big. `>=` because the rule says “at least”.',
      how: 'Evaluated once per row. Borealis (3,500,000) and Dravia (4,100,000) pass; on the boundary case, Fenwick at exactly 3,000,000 passes too.',
      alternatives: '`area_km2 > 2999999` means the same for whole numbers, but hides the threshold the question actually states.',
      tradeoff: 'Writing the threshold exactly as the requirement states it is what lets a reviewer check it at a glance.',
      when: 'Any “at least” or “no less than” rule.',
    },
    {
      line: 4,
      what: '…OR whose population is at least 25,000,000.',
      why: 'The second way to count as big. OR means one test passing is enough.',
      how: 'A row is kept when either side is true. Cascadia fails on area but passes here; Dravia passes both and still appears once — WHERE keeps or drops a row, it never copies it.',
      alternatives: 'Two queries combined with UNION: `select … where area_km2 >= 3000000 union select … where population >= 25000000`. UNION removes the duplicate Dravia.',
      tradeoff: 'One WHERE with OR reads the table once and cannot produce duplicates; UNION runs two queries and must de-duplicate. UNION is outside the first-release curriculum.',
      when: 'Whenever any one of several conditions is enough. Use AND when all must hold.',
    },
    {
      line: 5,
      what: 'Sorts the result by name, for readability only, and ends the statement.',
      why: 'Without ORDER BY the order of rows is not defined; an alphabetical list is easier to read. The checker does not compare row order on this problem, so the same rows in any order pass.',
      how: 'Applied after SELECT to the final rows; ascending by default.',
      alternatives: 'Leave it out (still accepted), or `order by population desc` to put the most populous first.',
      tradeoff: 'A sort costs time on big results; it makes the output stable for a reader, which this question does not require.',
      when: 'Whenever a person reads the list; optional when only the set of rows matters, as here.',
    },
  ],
  alternatives: [
    {
      name: 'UNION of two filters',
      sql: `select name, population, area_km2 from countries where area_km2 >= 3000000
union
select name, population, area_km2 from countries where population >= 25000000
order by name;`,
      verdict: 'equivalent',
      explanation: 'Each half finds the countries that pass one test; UNION combines them and removes rows that appear in both, such as Dravia.',
      readability: 'Longer, and the reader has to know that UNION de-duplicates.',
      performance: 'Reads the table twice and then removes duplicates. Some databases use this form to let each half use its own index; on these tables nothing is measurable — the plan shows what PostgreSQL did.',
      prefer: 'The single WHERE with OR. Set operations are outside the first-release curriculum and are shown only for comparison.',
    },
    {
      name: 'Strict greater-than',
      sql: `select name, population, area_km2
from countries
where area_km2 > 3000000
   or population > 25000000
order by name;`,
      verdict: 'differs',
      differsOn: ['boundary'],
      explanation: 'Drops Fenwick and Galora, which sit exactly on the thresholds. The other datasets have no country on a boundary, so the bug hides there.',
      readability: 'Looks the same.',
      performance: 'Same.',
      prefer: 'The reference: “at least” is `>=`.',
    },
    {
      name: 'AND instead of OR',
      sql: `select name, population, area_km2
from countries
where area_km2 >= 3000000
  and population >= 25000000
order by name;`,
      verdict: 'differs',
      differsOn: ['sample', 'boundary'],
      explanation: 'AND requires BOTH tests, so only Dravia survives in the sample and nobody on the boundary case. A different question: countries big in every way.',
      readability: 'Reads well — which is why the slip is easy to make.',
      performance: 'Same.',
      prefer: 'The reference; use AND only when every condition must hold.',
    },
  ],
  debugging: [
    {
      name: 'Text where a number is expected',
      sql: `select name
from countries
where area_km2 >= 'three million';`,
      errorPattern: 'invalid input syntax for type integer',
      what: 'PostgreSQL refuses to compare an integer column with that text.',
      where: 'The WHERE clause — the literal `\'three million\'`.',
      why: 'To compare, PostgreSQL tries to read the text as an integer, the column’s type, and it is not one.',
      diagnose: 'The message names the type it wanted and quotes the value it could not read.',
      fix: 'Write the number as a number: `3000000`.',
      prevent: 'Check the column’s type in the schema before writing a literal to compare with it.',
    },
    {
      name: 'Misspelled column',
      sql: `select name
from countries
where area >= 3000000;`,
      errorPattern: 'column "area" does not exist',
      what: 'PostgreSQL cannot find a column called `area`.',
      where: 'The WHERE clause.',
      why: 'The column is `area_km2`; PostgreSQL does not guess near-misses.',
      diagnose: 'Compare the name in the message with the schema panel, letter by letter.',
      fix: 'Use `area_km2`.',
      prevent: 'Copy column names from the schema rather than typing them from memory.',
    },
  ],
  experiments: [
    {
      name: 'OR or AND?',
      hypothesis: 'Changing OR to AND keeps only countries that are big in both ways.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select name, population, area_km2
from countries
where area_km2 >= 3000000
  and population >= 25000000
order by name;`,
      why: 'Borealis is big only by area and Cascadia only by population, so AND removes both.',
      conclusion: 'OR widens a filter; AND narrows it.',
      changesResult: true,
    },
    {
      name: 'Move a country onto the boundary',
      hypothesis: 'If Elmora’s population becomes exactly 25,000,000, it joins the result.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update countries set population = 25000000 where name = \'Elmora\''],
      why: '`>=` includes the boundary, so 25,000,000 passes the population test.',
      conclusion: 'Test the exact threshold: it is where `>` and `>=` disagree.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A geography quiz needs a list of “big” countries: large by area or by number of people.',
    statement: 'A country is big if its area is at least 3,000,000 km² or its population is at least 25,000,000. Return the name, population and area of every big country. The rows may come in any order.',
    objective: 'Filter rows with WHERE, combine two conditions with OR, and treat a boundary value correctly.',
    assumptions: ['Area and population are never NULL.', 'Country names are unique.'],
    intuition: 'Each country is judged on its own row. Write the two tests side by side and let OR say that either is enough.',
    construction: [
      'Start with `select name, population, area_km2 from countries`.',
      'Add the area test: `where area_km2 >= 3000000`.',
      'Add the population test with OR.',
      'Run the boundary dataset to check `>=` and `>`.',
      'Optionally sort with `order by name` so it reads well; any order is accepted.',
    ],
    processing: 'Logically: FROM reads countries → WHERE evaluates the OR on each row and keeps the true ones → SELECT returns three columns → ORDER BY sorts by name for display.',
    complexity: 'One pass over the table, plus a sort of the result: O(n + k log k). With indexes on area and population PostgreSQL could combine two index scans; on five rows it scans.',
    mistakes: ['Writing AND for OR.', 'Using `>` where the rule says “at least”.', 'Typing a number with separators or as text.'],
    hints: ['Can a single row tell you whether a country is big?', 'Does a country need to pass both tests, or one?', 'What happens to a country exactly on the threshold?'],
    edgeCases: ['A country passing both tests appears once.', 'Exact threshold values are included.', 'No big country: empty result.'],
    practice: 'List the countries that are big by exactly one of the two tests, not both.',
  },
};
