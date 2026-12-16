import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select state,
       string_agg(city, ', ' order by city) as cities
from cities
group by state
order by state;`;

export const citiesListedPerState: SqlProblemDef = {
  id: 'cities-listed-per-state',
  title: 'Each state with its cities in one sorted list',
  catalogueIds: ['lc3198'],
  interpreted: false,
  area: 10,
  concepts: ['GROUP BY one row per state', 'string_agg joins text across a group', 'ORDER BY inside an aggregate', 'separator is part of the answer'],
  tables: [
    {
      name: 'cities',
      meaning: 'Cities a courier company serves, each filed under its state.',
      columns: [
        { name: 'state', type: 'text', primaryKey: true, meaning: 'Name of the state the city belongs to.' },
        { name: 'city', type: 'text', primaryKey: true, meaning: 'Name of a city served in that state.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three states whose cities were entered out of alphabetical order, so the list must be sorted inside each string as well as across states.',
      rows: {
        cities: [
          ['Kerala', 'Thrissur'],
          ['Punjab', 'Ludhiana'],
          ['Kerala', 'Kochi'],
          ['Goa', 'Panaji'],
          ['Punjab', 'Amritsar'],
          ['Kerala', 'Alappuzha'],
          ['Punjab', 'Patiala'],
          ['Goa', 'Margao'],
          ['Punjab', 'Jalandhar'],
        ],
      },
    },
    {
      id: 'one-city-and-prefixes',
      name: 'A lone city, a shared name and a prefix',
      why: 'Sikkim has one city so its string has no separator; Aurangabad exists in two states and must appear in both; Gaya must sort before Gayaghat.',
      rows: {
        cities: [
          ['Sikkim', 'Gangtok'],
          ['Bihar', 'Patna'],
          ['Bihar', 'Gayaghat'],
          ['Maharashtra', 'Pune'],
          ['Bihar', 'Gaya'],
          ['Maharashtra', 'Aurangabad'],
          ['Bihar', 'Aurangabad'],
        ],
      },
    },
    {
      id: 'no-cities',
      name: 'No cities yet',
      why: 'With an empty table there are no states to group, so the answer has no rows at all.',
      rows: { cities: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['state', 'cities'],
      rows: [['Goa', 'Margao, Panaji'], ['Kerala', 'Alappuzha, Kochi, Thrissur'], ['Punjab', 'Amritsar, Jalandhar, Ludhiana, Patiala']],
    },
    'one-city-and-prefixes': {
      columns: ['state', 'cities'],
      rows: [['Bihar', 'Aurangabad, Gaya, Gayaghat, Patna'], ['Maharashtra', 'Aurangabad, Pune'], ['Sikkim', 'Gangtok']],
    },
    'no-cities': {
      columns: ['state', 'cities'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the state name as the first output column.',
      why: 'The answer has one row per state, and state is the grouping column, so it may be selected bare.',
      how: 'The sample produces three rows: Goa, Kerala and Punjab.',
      alternatives: 'Selecting city here instead would be refused, because city is neither grouped nor aggregated.',
      tradeoff: 'Only grouped columns and aggregates can appear in the select list of a grouped query.',
      when: 'Any report that shows one row per value of a grouping column.',
    },
    {
      line: 2,
      what: 'Glues the state’s cities into one text value, sorted, with a comma and a space between them.',
      why: 'The question wants all of a state’s cities in a single cell, in alphabetical order.',
      how: "Kerala's rows Thrissur, Kochi and Alappuzha become 'Alappuzha, Kochi, Thrissur'; Goa becomes 'Margao, Panaji'.",
      alternatives: "array_to_string(array_agg(city order by city), ', ') builds an array first and then joins it.",
      tradeoff: 'string_agg does it in one step; the array form is handy when you also need the array itself.',
      when: 'Whenever several rows must be shown as one readable list in a single column.',
    },
    {
      line: 3,
      what: 'Reads every row of the cities table.',
      why: 'All the data the answer needs, state and city, sits in this one table.',
      how: 'The sample has nine rows spread over three states.',
      alternatives: 'A WHERE clause here could restrict the report to some states before grouping.',
      tradeoff: 'Filtering before grouping is cheaper than filtering groups afterwards with HAVING.',
      when: 'Single-table summaries with no joins.',
    },
    {
      line: 4,
      what: 'Makes one group for each distinct state.',
      why: 'string_agg must collect the cities of one state at a time, not of the whole table.',
      how: 'Punjab’s four rows Ludhiana, Amritsar, Patiala and Jalandhar form one group.',
      alternatives: 'Without GROUP BY the whole table becomes one group and one long string of every city.',
      tradeoff: 'Grouping by the state text is enough because the key (state, city) makes each city unique per state.',
      when: 'Every per-category summary, including text aggregation.',
    },
    {
      line: 5,
      what: 'Sorts the result rows by state name and ends the statement.',
      why: 'The question asks for states in ascending order; the sorting inside each string is a separate matter.',
      how: 'Goa comes before Kerala, which comes before Punjab.',
      alternatives: 'ORDER BY 1 would sort by the first column too, but less readably.',
      tradeoff: 'The outer ORDER BY orders rows; only the ORDER BY inside string_agg orders the cities.',
      when: 'Whenever the output order of rows is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'Build an array, then join it',
      sql: `select state,
       array_to_string(array_agg(city order by city), ', ') as cities
from cities
group by state
order by state;`,
      verdict: 'equivalent',
      explanation: 'array_agg collects the sorted cities into an array and array_to_string joins them with the same separator.',
      readability: 'Two nested functions instead of one.',
      performance: 'Builds an intermediate array per state; negligible for small groups.',
      prefer: 'string_agg, unless the array is needed for something else.',
    },
    {
      name: 'Cities in reverse order',
      sql: `select state,
       string_agg(city, ', ' order by city desc) as cities
from cities
group by state
order by state;`,
      verdict: 'differs',
      differsOn: ['sample', 'one-city-and-prefixes'],
      explanation: 'Every state with two or more cities gets its list backwards; a one-city state such as Sikkim looks the same.',
      readability: 'Identical shape, one keyword different.',
      performance: 'The same.',
      prefer: 'The reference: the question asks for ascending city order.',
    },
  ],
  debugging: [
    {
      name: 'GROUP_CONCAT from MySQL',
      sql: `select state,
       group_concat(city order by city separator ', ') as cities
from cities
group by state
order by state;`,
      errorPattern: 'syntax error|function group_concat',
      what: 'PostgreSQL refuses the statement.',
      where: '`group_concat(city order by city separator ...)` on the second line.',
      why: 'GROUP_CONCAT and its SEPARATOR keyword are MySQL only; PostgreSQL does not know either.',
      diagnose: 'A syntax error near separator, or a “function group_concat does not exist” error once the separator is removed.',
      fix: "Write string_agg(city, ', ' order by city): the separator is the second argument.",
      prevent: 'Learn the PostgreSQL name for each MySQL aggregate you rely on.',
    },
    {
      name: 'Comma without the space',
      sql: `select state,
       string_agg(city, ',' order by city) as cities
from cities
group by state
order by state;`,
      errorPattern: null,
      differsOn: ['sample', 'one-city-and-prefixes'],
      what: 'No error, but every multi-city string reads like Alappuzha,Kochi,Thrissur.',
      where: "The separator argument ',' on the second line.",
      why: 'The separator is copied literally between cities, so a missing space is a different string.',
      diagnose: 'Compare one multi-city string character by character with the expected one.',
      fix: "Use ', ' as the separator.",
      prevent: 'Treat separators and spacing as part of the required output format.',
    },
  ],
  experiments: [
    {
      name: 'Goa gets a third city',
      hypothesis: 'Adding Vasco to Goa slots it in alphabetically at the end of Goa’s list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into cities (state, city) values ('Goa', 'Vasco')"],
      changesResult: true,
      why: "Vasco sorts after Margao and Panaji, so Goa's string becomes 'Margao, Panaji, Vasco'.",
      conclusion: 'The order inside the string comes from the ORDER BY inside string_agg, not from the order rows were inserted.',
    },
    {
      name: 'Add DISTINCT inside the aggregate',
      hypothesis: 'string_agg(distinct city, ...) gives the same strings, because the key already forbids a repeated city in a state.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select state,
       string_agg(distinct city, ', ' order by city) as cities
from cities
group by state
order by state;`,
      changesResult: false,
      why: 'The primary key (state, city) guarantees each city appears once per state, so there is nothing to remove.',
      conclusion: 'DISTINCT inside an aggregate matters only when a group can contain duplicates.',
    },
  ],
  teaching: {
    scenario: 'A courier company keeps the list of cities it serves. The sales team wants one line per state with all its cities, ready to paste into a brochure.',
    statement: "Return state and cities, where cities is the state's city names in ascending alphabetical order joined by a comma and a space. Order the rows by state ascending.",
    objective: 'Aggregate text across a group with string_agg and control the order inside the aggregate.',
    assumptions: ['The separator is a comma followed by one space.', 'Each (state, city) pair appears once, as the primary key guarantees.'],
    intuition: 'Group the rows by state, then, inside each group, sort the city names and glue them together with ", ".',
    construction: ['Read the cities table.', 'Group by state.', "Aggregate city with string_agg(city, ', ' order by city).", 'Order the rows by state.'],
    processing: 'FROM cities → GROUP BY state → string_agg per group (sorted inside) → SELECT → ORDER BY state.',
    complexity: 'One pass to group plus a sort of the cities within each state: about O(n log n) overall.',
    mistakes: ['Forgetting the ORDER BY inside string_agg, so cities come out in storage order.', 'Using GROUP_CONCAT, which PostgreSQL does not have.', 'A separator without the space.'],
    hints: ['Which PostgreSQL aggregate joins text values?', 'Where does an ORDER BY go to sort values inside an aggregate?', 'What does the string look like for a state with only one city?'],
    edgeCases: ['A state with one city: no separator at all.', 'The same city name in two states appears in both rows.', 'A name that is a prefix of another sorts first.', 'Empty table: no rows.'],
    postgresNotes: [
      "MySQL's GROUP_CONCAT(city ORDER BY city SEPARATOR ', ') becomes string_agg(city, ', ' ORDER BY city) in PostgreSQL.",
      'GROUP_CONCAT in MySQL silently truncates long results at group_concat_max_len; string_agg has no such limit.',
      'Text sorting follows the database collation, so mixed-case or accented names can sort differently between servers.',
    ],
    practice: 'Also return how many cities each state has, and list only states with at least two cities.',
  },
};
