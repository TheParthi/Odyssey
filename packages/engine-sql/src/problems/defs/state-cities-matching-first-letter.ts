import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select state,
       string_agg(city, ', ' order by city) as cities,
       sum(case when upper(left(city, 1)) = upper(left(state, 1)) then 1 else 0 end) as matching_letter_count
from cities
group by state
having count(*) >= 3
   and sum(case when upper(left(city, 1)) = upper(left(state, 1)) then 1 else 0 end) > 0
order by matching_letter_count desc, state;`;

export const stateCitiesMatchingFirstLetter: SqlProblemDef = {
  id: 'state-cities-matching-first-letter',
  title: 'States with three cities and a matching first letter',
  catalogueIds: ['lc3328'],
  interpreted: false,
  area: 10,
  concepts: ['string_agg with ORDER BY inside the aggregate', 'counting a condition with SUM(CASE …)', 'two conditions in HAVING', 'comparing first letters without caring about case'],
  tables: [
    {
      name: 'cities',
      meaning: 'A travel guide’s index of the cities it covers, filed under their state. A city is listed once per state.',
      columns: [
        { name: 'state', type: 'text', primaryKey: true, meaning: 'Name of the state the city is in.' },
        { name: 'city', type: 'text', primaryKey: true, meaning: 'Name of the city as the editor typed it.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Texas has two cities starting with T and leads; Florida and Georgia each have one match and are ordered by name; Kansas has no match and Nevada has only two cities, so both are left out.',
      rows: {
        cities: [
          ['Texas', 'Austin'],
          ['Texas', 'Tyler'],
          ['Texas', 'Temple'],
          ['Texas', 'Dallas'],
          ['Kansas', 'Wichita'],
          ['Kansas', 'Topeka'],
          ['Kansas', 'Lawrence'],
          ['Nevada', 'North Las Vegas'],
          ['Nevada', 'Reno'],
          ['Georgia', 'Atlanta'],
          ['Georgia', 'Savannah'],
          ['Georgia', 'Macon'],
          ['Georgia', 'Gainesville'],
          ['Florida', 'Miami'],
          ['Florida', 'Orlando'],
          ['Florida', 'Fort Myers'],
          ['Florida', 'Tampa'],
        ],
      },
    },
    {
      id: 'case-and-boundary',
      name: 'Lower-case entry and exactly three cities',
      why: 'Ohio has exactly three cities and its only match, oxford, was typed in lower case: it still counts. Michigan has two M cities and comes first. Vermont has three cities but none starts with V.',
      rows: {
        cities: [
          ['Ohio', 'Akron'],
          ['Ohio', 'Dayton'],
          ['Ohio', 'oxford'],
          ['Michigan', 'Detroit'],
          ['Michigan', 'Flint'],
          ['Michigan', 'Midland'],
          ['Michigan', 'Marquette'],
          ['Vermont', 'Burlington'],
          ['Vermont', 'Rutland'],
          ['Vermont', 'Montpelier'],
        ],
      },
    },
    {
      id: 'nobody-qualifies',
      name: 'Nobody qualifies',
      why: 'Idaho matches its letter but has only two cities, and Oregon has three cities with no O among them, so the answer is empty.',
      rows: {
        cities: [
          ['Idaho', 'Idaho Falls'],
          ['Idaho', 'Boise'],
          ['Oregon', 'Portland'],
          ['Oregon', 'Salem'],
          ['Oregon', 'Eugene'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['state', 'cities', 'matching_letter_count'],
      rows: [['Texas', 'Austin, Dallas, Temple, Tyler', 2], ['Florida', 'Fort Myers, Miami, Orlando, Tampa', 1], ['Georgia', 'Atlanta, Gainesville, Macon, Savannah', 1]],
    },
    'case-and-boundary': {
      columns: ['state', 'cities', 'matching_letter_count'],
      rows: [['Michigan', 'Detroit, Flint, Marquette, Midland', 2], ['Ohio', 'Akron, Dayton, oxford', 1]],
    },
    'nobody-qualifies': {
      columns: ['state', 'cities', 'matching_letter_count'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the state name as the first output column of every group.',
      why: 'The answer has exactly one row per qualifying state, so the state names the row.',
      how: 'In the sample, Texas, Florida and Georgia each become one row of the result.',
      alternatives: 'Selecting min(state) would also work, but the plain grouped column is clearer.',
      tradeoff: 'A grouped column can be selected directly, with no aggregate around it.',
      when: 'Any per-group report where the group key is part of the output.',
    },
    {
      line: 2,
      what: 'Joins all of the state’s cities into one text value, alphabetically, separated by a comma and a space.',
      why: 'The question wants the full list of cities of the state as one comma-separated string.',
      how: "Texas's four rows become 'Austin, Dallas, Temple, Tyler' because the ORDER BY inside the aggregate sorts them first.",
      alternatives: 'array_to_string(array_agg(city order by city), \', \') builds the same text in two steps.',
      tradeoff: 'string_agg is one call; without its inner ORDER BY the city order is not guaranteed.',
      when: 'Whenever many rows of one group must collapse into a readable list.',
    },
    {
      line: 3,
      what: 'Counts the cities whose first letter is the state’s first letter, ignoring upper or lower case.',
      why: 'That count is an output column and also decides the order of the rows.',
      how: 'For Texas, Tyler and Temple start with T and score 1 each, Austin and Dallas score 0, so the count is 2.',
      alternatives: 'count(*) filter (where …) or count(case when … then 1 end) count the same rows.',
      tradeoff: 'SUM(CASE …) works in every database; FILTER is shorter but PostgreSQL-specific.',
      when: 'Counting how many rows of a group meet a condition next to other aggregates.',
    },
    {
      line: 4,
      what: 'Reads every row of the cities table, one row per city and state pair.',
      why: 'All the information needed, both state and city names, lives in this single table.',
      how: 'The sample holds seventeen rows across five states before any grouping happens.',
      alternatives: 'No join is needed; a separate states table would only matter for states without cities.',
      tradeoff: 'A single-table scan is the cheapest possible input for this grouping.',
      when: 'Per-group summaries of a single fact table.',
    },
    {
      line: 5,
      what: 'Forms one group for each distinct state name in the table.',
      why: 'Both the city list and the matching count are computed separately for each state.',
      how: 'The four Texas rows form one group, the two Nevada rows another, and so on for five groups.',
      alternatives: 'Grouping by an expression like upper(state) would merge differently spelled states.',
      tradeoff: 'Grouping by the raw column trusts the data to spell each state the same way.',
      when: 'Whenever the answer has one row per value of a column.',
    },
    {
      line: 6,
      what: 'Keeps only the states that have at least three cities in the table.',
      why: 'The question excludes small states; the count is per group, so it belongs in HAVING.',
      how: 'Nevada has 2 rows and is dropped here; Texas with 4 and Kansas with 3 pass this test.',
      alternatives: 'count(city) gives the same number because city is never NULL as part of the key.',
      tradeoff: 'HAVING runs after grouping, which is the only place a group size can be tested.',
      when: 'Filtering groups on their size or on any other aggregate value.',
    },
    {
      line: 7,
      what: 'Also requires at least one city of the state to share the state’s first letter.',
      why: 'A state with no matching city is excluded even when it has many cities.',
      how: 'Kansas has Wichita, Topeka and Lawrence: none starts with K, its count is 0, so it is dropped.',
      alternatives: 'bool_or(upper(left(city, 1)) = upper(left(state, 1))) tests the same thing as a boolean.',
      tradeoff: 'Repeating the CASE expression is verbose but portable and clear about what is counted.',
      when: 'Keeping groups where some member meets a condition, an “exists within the group” test.',
    },
    {
      line: 8,
      what: 'Puts the states with the most matching cities first, breaking ties by state name.',
      why: 'The question fixes this order, and the name makes the order fully deterministic.',
      how: 'Texas with 2 comes first; Florida and Georgia both have 1 and follow alphabetically.',
      alternatives: 'Ordering by position (order by 3 desc, 1) works but hides which column is meant.',
      tradeoff: 'Ordering by the output alias reads naturally and avoids repeating the CASE.',
      when: 'Ranked reports where ties must still have one fixed order.',
    },
  ],
  alternatives: [
    {
      name: 'FILTER clause instead of SUM(CASE)',
      sql: `select state,
       string_agg(city, ', ' order by city) as cities,
       count(*) filter (where upper(left(city, 1)) = upper(left(state, 1))) as matching_letter_count
from cities
group by state
having count(*) >= 3
   and count(*) filter (where upper(left(city, 1)) = upper(left(state, 1))) > 0
order by matching_letter_count desc, state;`,
      verdict: 'equivalent',
      explanation: 'count(*) with a FILTER counts only the rows meeting the condition, the same number SUM(CASE …) adds up.',
      readability: 'Shorter and says “count where” directly.',
      performance: 'The same single grouping pass.',
      prefer: 'This in PostgreSQL-only code; SUM(CASE) when the query must also run in MySQL.',
    },
    {
      name: 'Case-sensitive first-letter comparison',
      sql: `select state,
       string_agg(city, ', ' order by city) as cities,
       sum(case when left(city, 1) = left(state, 1) then 1 else 0 end) as matching_letter_count
from cities
group by state
having count(*) >= 3
   and sum(case when left(city, 1) = left(state, 1) then 1 else 0 end) > 0
order by matching_letter_count desc, state;`,
      verdict: 'differs',
      differsOn: ['case-and-boundary'],
      explanation: "PostgreSQL compares text case-sensitively, so 'o' from oxford does not equal 'O' from Ohio and Ohio disappears. MySQL’s usual collation would have matched them.",
      readability: 'Slightly shorter.',
      performance: 'The same.',
      prefer: 'The reference, which reproduces the case-insensitive match the source assumes.',
    },
  ],
  debugging: [
    {
      name: 'GROUP_CONCAT from MySQL',
      sql: `select state,
       group_concat(city order by city separator ', ') as cities
from cities
group by state;`,
      errorPattern: 'syntax error at or near "separator"|function group_concat',
      what: 'PostgreSQL refuses the statement before running it.',
      where: '`group_concat(city order by city separator \', \')`.',
      why: 'GROUP_CONCAT and its SEPARATOR keyword are MySQL only; PostgreSQL has string_agg(value, separator ORDER BY …).',
      diagnose: 'A syntax error near "separator", or “function group_concat does not exist”.',
      fix: "Write string_agg(city, ', ' order by city).",
      prevent: 'Translate MySQL string aggregation to string_agg whenever moving a query to PostgreSQL.',
    },
    {
      name: 'Matching filter in WHERE',
      sql: `select state,
       string_agg(city, ', ' order by city) as cities,
       count(*) as matching_letter_count
from cities
where upper(left(city, 1)) = upper(left(state, 1))
group by state
having count(*) >= 3
order by matching_letter_count desc, state;`,
      errorPattern: null,
      differsOn: ['sample', 'case-and-boundary'],
      what: 'No error, but every state vanishes or loses most of its cities.',
      where: 'The first-letter test sits in WHERE instead of being counted inside the group.',
      why: 'WHERE removes the non-matching cities before grouping, so the city list is incomplete and “at least 3 cities” now means “at least 3 matching cities”.',
      diagnose: 'The cities column lists only cities with the state’s letter, and qualifying states are missing.',
      fix: 'Keep every row, count matches with SUM(CASE …), and test both conditions in HAVING.',
      prevent: 'Ask whether a condition removes rows or only decides what is counted.',
    },
  ],
  experiments: [
    {
      name: 'Kansas gets a K city',
      hypothesis: 'Adding Kansas City gives Kansas a match, so it joins the answer with a count of 1.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into cities (state, city) values ('Kansas', 'Kansas City')"],
      changesResult: true,
      why: 'Kansas already had three cities; the only missing condition was a matching letter.',
      conclusion: 'Both HAVING conditions are tested on the whole group, and one new row can satisfy the second.',
    },
    {
      name: 'Lower the size rule to two cities',
      hypothesis: 'Allowing two-city states lets Nevada in, because North Las Vegas starts with N.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE.replace('count(*) >= 3', 'count(*) >= 2'),
      changesResult: true,
      why: 'Nevada has one match but only two cities, so the size rule alone was keeping it out.',
      conclusion: 'Each HAVING condition removes its own states; changing one boundary changes the answer.',
    },
  ],
  teaching: {
    scenario: 'A travel guide wants to feature states that have a decent number of listed cities and at least one city sharing the state’s initial, for an alliteration-themed article.',
    statement: 'For each state with at least three cities, of which at least one starts with the same letter as the state, return state, cities (all its cities in alphabetical order joined by a comma and a space) and matching_letter_count (how many of its cities start with the state’s letter). Order by matching_letter_count descending, then state ascending.',
    objective: 'Build a text list per group with string_agg, count a condition per group, and filter groups on two aggregates in HAVING.',
    assumptions: [
      'The first-letter comparison ignores case; this only matters for a city typed in lower case.',
      'Every city counts toward the three, matching or not.',
      'A state and city pair appears at most once.',
    ],
    intuition: 'Group by state. In each group, glue the city names together, add 1 for every city whose initial equals the state’s initial, and keep the group only if it is big enough and the count is above zero.',
    construction: [
      'Group the cities table by state.',
      "Build the list with string_agg(city, ', ' order by city).",
      'Count matching initials with SUM(CASE … THEN 1 ELSE 0 END).',
      'Keep groups with count(*) >= 3 and a matching count above 0.',
      'Sort by the matching count descending, then by state.',
    ],
    processing: 'FROM cities → GROUP BY state → HAVING size and match tests → SELECT state, string_agg, SUM(CASE) → ORDER BY matching_letter_count DESC, state.',
    complexity: 'One scan and one grouping pass over n rows, plus sorting the cities of each group for the list: about O(n log n).',
    mistakes: [
      'Filtering matching cities in WHERE, which cuts the city list and changes the size rule.',
      'Forgetting the ORDER BY inside string_agg, so cities come out in storage order.',
      'Comparing initials case-sensitively in PostgreSQL when the data may have a lower-case entry.',
    ],
    hints: [
      'How can a SUM count only some rows of a group?',
      'Which clause can test a group’s size?',
      'Where does the sort order of the city list go?',
    ],
    edgeCases: [
      'Exactly three cities: kept if one matches.',
      'Many cities but no match: dropped.',
      'A lower-case city name.',
      'Equal matching counts: ordered by state name.',
      'No state qualifies: empty.',
    ],
    postgresNotes: [
      "MySQL GROUP_CONCAT(city ORDER BY city SEPARATOR ', ') becomes string_agg(city, ', ' ORDER BY city) in PostgreSQL.",
      'MySQL usually compares text case-insensitively; PostgreSQL compares it exactly, so upper() or lower() is needed to ignore case.',
      'LEFT(text, n) exists in both databases.',
    ],
    practice: 'Also return the first matching city of each state in alphabetical order, using min with a CASE that keeps only matching cities.',
  },
};
