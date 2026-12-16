import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select country, gold_medals, silver_medals, bronze_medals
from olympic
order by gold_medals desc, silver_medals desc, bronze_medals desc,
         country;`;

export const olympicMedalTableSort: SqlProblemDef = {
  id: 'olympic-medal-table-sort',
  title: 'Sort a medal table: gold, then silver, then bronze, then name',
  catalogueIds: ['lc2377'],
  interpreted: false,
  area: 8,
  concepts: ['ORDER BY on several keys', 'DESC belongs to one column, not the whole list', 'a final tie-breaker makes the order deterministic', 'ascending is the default direction'],
  tables: [
    {
      name: 'olympic',
      meaning: 'The medal count of every nation at a regional multi-sport games, one row per nation.',
      columns: [
        { name: 'country', type: 'text', primaryKey: true, meaning: 'The nation’s name, unique in the table.' },
        { name: 'gold_medals', type: 'integer', meaning: 'How many gold medals the nation won (first place finishes).' },
        { name: 'silver_medals', type: 'integer', meaning: 'How many silver medals the nation won (second place finishes).' },
        { name: 'bronze_medals', type: 'integer', meaning: 'How many bronze medals the nation won (third place finishes).' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Five nations with different gold counts except Kenya and Ethiopia, whose tie on gold is settled by silver; the rows are stored in no particular order.',
      rows: {
        olympic: [
          ['Kenya', 6, 4, 9],
          ['Japan', 11, 7, 5],
          ['Ethiopia', 6, 8, 2],
          ['Uzbekistan', 3, 10, 12],
          ['Brazil', 9, 2, 14],
        ],
      },
    },
    {
      id: 'tie-ladder',
      name: 'Ties at every level',
      why: 'Peru and Chile tie on gold and silver so bronze decides; Norway and Austria tie on all three counts so only the name can order them; two nations won nothing at all.',
      rows: {
        olympic: [
          ['Peru', 4, 3, 1],
          ['Norway', 2, 5, 5],
          ['Chile', 4, 3, 6],
          ['Austria', 2, 5, 5],
          ['Malta', 0, 0, 0],
          ['Iceland', 0, 0, 0],
          ['Ghana', 4, 1, 9],
        ],
      },
    },
    {
      id: 'one-nation',
      name: 'A single nation',
      why: 'With only one row there is nothing to compare, and the table comes back unchanged as one row.',
      rows: {
        olympic: [['Fiji', 1, 0, 2]],
      },
    },
    {
      id: 'no-nations',
      name: 'Empty table',
      why: 'Before the games start the table holds no nations, so the sorted table is empty too.',
      rows: { olympic: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['country', 'gold_medals', 'silver_medals', 'bronze_medals'],
      rows: [['Japan', 11, 7, 5], ['Brazil', 9, 2, 14], ['Ethiopia', 6, 8, 2], ['Kenya', 6, 4, 9], ['Uzbekistan', 3, 10, 12]],
    },
    'tie-ladder': {
      columns: ['country', 'gold_medals', 'silver_medals', 'bronze_medals'],
      rows: [['Chile', 4, 3, 6], ['Peru', 4, 3, 1], ['Ghana', 4, 1, 9], ['Austria', 2, 5, 5], ['Norway', 2, 5, 5], ['Iceland', 0, 0, 0], ['Malta', 0, 0, 0]],
    },
    'one-nation': {
      columns: ['country', 'gold_medals', 'silver_medals', 'bronze_medals'],
      rows: [['Fiji', 1, 0, 2]],
    },
    'no-nations': {
      columns: ['country', 'gold_medals', 'silver_medals', 'bronze_medals'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns all four columns of each nation, exactly as stored in the table.',
      why: 'The question asks for the same table back, only in a different row order, so nothing is computed.',
      how: 'Japan comes back as Japan, 11, 7, 5 and Brazil as Brazil, 9, 2, 14: values are untouched.',
      alternatives: 'select * would return the same four columns in table order, but naming them documents the output shape.',
      tradeoff: 'Listing the columns is longer than * but survives a column being added to the table later.',
      when: 'Whenever the output columns are fixed by the question, name them explicitly rather than using *.',
    },
    {
      line: 2,
      what: 'Reads every row of the olympic table, one row per nation.',
      why: 'Every nation must appear in the result, so no filtering or joining is needed at all.',
      how: 'In the sample five rows are read: Kenya, Japan, Ethiopia, Uzbekistan and Brazil.',
      alternatives: 'A WHERE clause could drop nations with no medals, but the question keeps every row.',
      tradeoff: 'A full scan is the only way to sort all rows, and the table is small anyway.',
      when: 'Pure reordering problems read the whole table with no condition.',
    },
    {
      line: 3,
      what: 'Sorts by gold descending, then silver descending, then bronze descending.',
      why: 'More gold ranks higher; silver only matters when gold ties, and bronze only when both tie.',
      how: 'Japan (11 gold) is first; Kenya and Ethiopia both have 6 gold, so silver 8 puts Ethiopia above Kenya with 4.',
      alternatives: 'order by 2 desc, 3 desc, 4 desc uses column positions instead of names and gives the same order.',
      tradeoff: 'Positions are shorter but break silently if the select list is reordered; names are safer.',
      when: 'Any ranking with a primary measure and lower-priority tie-breaking measures.',
    },
    {
      line: 4,
      what: 'Breaks any remaining tie by country name, A to Z, and ends the statement.',
      why: 'Two nations with identical medal counts still need a fixed order, and the question says name ascending.',
      how: 'In the tie-ladder case Austria and Norway both have 2, 5, 5, so Austria is listed before Norway.',
      alternatives: 'Writing country asc spells out the direction; ascending is already the default when none is given.',
      tradeoff: 'The extra key costs nothing and is what makes the output the same on every run.',
      when: 'Always end an ORDER BY with a unique column when the earlier keys can tie.',
    },
  ],
  alternatives: [
    {
      name: 'Sort by column positions',
      sql: `select country, gold_medals, silver_medals, bronze_medals
from olympic
order by 2 desc, 3 desc, 4 desc, 1;`,
      verdict: 'equivalent',
      explanation: 'ORDER BY 2 means the second column of the select list, gold_medals, and so on; the order is identical.',
      readability: 'Short, but a reader must count columns to know what is being sorted.',
      performance: 'Identical: PostgreSQL resolves the positions to the same columns before sorting.',
      prefer: 'The reference with names; positions are handy only for quick ad-hoc queries.',
    },
    {
      name: 'Sort by total medals instead',
      sql: `select country, gold_medals, silver_medals, bronze_medals
from olympic
order by gold_medals + silver_medals + bronze_medals desc, country;`,
      verdict: 'differs',
      differsOn: ['sample', 'tie-ladder'],
      explanation: 'Ranking by the total is a different rule: Uzbekistan’s 25 medals put it first even though it has the fewest golds.',
      readability: 'Simple, but answers a different question from the one asked.',
      performance: 'The same single sort, on one computed key instead of three columns.',
      prefer: 'The reference: the question ranks by gold first, the way medal tables usually do.',
    },
  ],
  debugging: [
    {
      name: 'DESC written only once at the end',
      sql: `select country, gold_medals, silver_medals, bronze_medals
from olympic
order by gold_medals, silver_medals, bronze_medals desc, country;`,
      errorPattern: null,
      differsOn: ['sample', 'tie-ladder'],
      what: 'No error, but the nation with the fewest golds is listed first.',
      where: 'The ORDER BY list: only bronze_medals carries DESC.',
      why: 'Each sort key has its own direction; a key with none is ascending, so gold and silver sort smallest first.',
      diagnose: 'Look at the first row: Uzbekistan with 3 gold sits above Japan with 11.',
      fix: 'Write DESC after gold_medals, silver_medals and bronze_medals separately.',
      prevent: 'Read each ORDER BY key with its own direction, as if they were separate instructions.',
    },
    {
      name: 'Country sorted descending too',
      sql: `select country, gold_medals, silver_medals, bronze_medals
from olympic
order by gold_medals desc, silver_medals desc, bronze_medals desc, country desc;`,
      errorPattern: null,
      differsOn: ['tie-ladder'],
      what: 'No error, and most rows are right, but fully tied nations come out Z to A.',
      where: 'The last key, country desc.',
      why: 'The name tie-breaker should be ascending; copying DESC onto it reverses Norway and Austria.',
      diagnose: 'Only rows tied on all three medal counts are wrong, which points at the last key.',
      fix: 'Drop DESC from country (or write ASC).',
      prevent: 'Check the direction of each key against the question, especially the final tie-breaker.',
    },
    {
      name: 'MySQL backtick quoting',
      sql: `select country, gold_medals, silver_medals, bronze_medals
from olympic
order by \`gold_medals\` desc, silver_medals desc, bronze_medals desc, country;`,
      errorPattern: 'syntax error at or near',
      what: 'PostgreSQL refuses the statement with a syntax error.',
      where: 'The backticks around gold_medals.',
      why: 'MySQL quotes identifiers with backticks; PostgreSQL uses double quotes and reads a backtick as an operator symbol, so the expression stops making sense a word later.',
      diagnose: 'A syntax error on a line whose only unusual characters are the backticks; PostgreSQL may name a nearby word such as desc instead of the backtick itself.',
      fix: 'Remove the backticks, or use "gold_medals" in double quotes.',
      prevent: 'In PostgreSQL quote identifiers only with double quotes, and only when needed.',
    },
  ],
  experiments: [
    {
      name: 'Kenya wins four more silvers',
      hypothesis: 'With 8 silvers Kenya ties Ethiopia on gold and silver, so bronze decides and Kenya (9 bronze) moves above Ethiopia (2).',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update olympic set silver_medals = 8 where country = 'Kenya'"],
      changesResult: true,
      why: 'The first two keys now tie, so the third key, bronze descending, sets the order between them.',
      conclusion: 'Lower-priority keys only act when every key before them ties.',
    },
    {
      name: 'Drop the country tie-breaker on a table without full ties',
      hypothesis: 'In the sample no two nations tie on all three counts, so removing the country key leaves the order unchanged.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select country, gold_medals, silver_medals, bronze_medals
from olympic
order by gold_medals desc, silver_medals desc, bronze_medals desc;`,
      changesResult: false,
      why: 'The medal keys already give every sample nation a unique position, so the name is never consulted.',
      conclusion: 'A tie-breaker is invisible until a tie exists, which is exactly why it must be written before one appears.',
    },
  ],
  teaching: {
    scenario: 'The results desk of a regional multi-sport games publishes a medal table after every day of competition and needs it sorted the official way.',
    statement: 'Return every row of olympic (country, gold_medals, silver_medals, bronze_medals) ordered by gold medals from most to fewest; ties by silver from most to fewest; then by bronze from most to fewest; and remaining ties by country name in ascending order.',
    objective: 'Write an ORDER BY with several keys, each with its own direction, ending in a unique tie-breaker.',
    assumptions: ['country is unique, so the four keys together always give one fixed order.', 'Medal counts are non-negative integers and never NULL.', 'Country names are compared with PostgreSQL’s default text ordering; the data uses plain capitalised names so that this matches alphabetical order.'],
    intuition: 'Compare two nations the way a person would: look at gold first, and only if gold is equal look at silver, then bronze, then the name.',
    construction: ['Select the four columns from olympic.', 'Order by gold_medals desc.', 'Add silver_medals desc and bronze_medals desc as tie-breakers.', 'Finish with country ascending so fully tied nations have a fixed order.'],
    processing: 'FROM olympic → SELECT the four columns → ORDER BY gold desc, silver desc, bronze desc, country asc. There is no WHERE, GROUP BY or LIMIT.',
    complexity: 'One sort of n rows: O(n log n) comparisons, each looking at up to four keys.',
    mistakes: ['Writing DESC once and expecting it to apply to every key.', 'Leaving out the country tie-breaker, so tied nations come back in an arbitrary order.', 'Sorting by total medals instead of gold first.'],
    hints: ['Each key in ORDER BY can have its own ASC or DESC.', 'When do silver medals start to matter?', 'What decides the order of two nations with identical counts?'],
    edgeCases: ['Ties on gold only, on gold and silver, and on all three counts.', 'Nations with no medals at all.', 'A single nation.', 'An empty table.'],
    postgresNotes: ['ORDER BY with several keys and per-key directions works the same in MySQL and PostgreSQL.', 'MySQL quotes identifiers with backticks; PostgreSQL uses double quotes.', 'Text ordering follows the database collation; with mixed case or accents the two systems can order names differently.'],
    practice: 'Add a total_medals column to the output and show only the top three nations under the same ordering.',
  },
};
