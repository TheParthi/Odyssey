import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select c.id,
       coalesce(c.drink,
                (select p.drink
                 from coffee_shop p
                 where p.row_position < c.row_position
                   and p.drink is not null
                 order by p.row_position desc
                 limit 1)) as drink
from coffee_shop c
order by c.row_position;`;

export const coffeeDrinkFillForward: SqlProblemDef = {
  id: 'coffee-drink-fill-forward',
  title: 'Fill each missing drink with the last drink above it',
  catalogueIds: ['lc2388'],
  interpreted: false,
  area: 14,
  concepts: ['carrying the last non-NULL value forward', 'a correlated subquery that finds the nearest earlier row', 'COALESCE keeps known values', 'row order must be an explicit column', 'the running-count window form'],
  tables: [
    {
      name: 'coffee_shop',
      meaning: 'A café’s order slip copied line by line from a paper pad; when a barista wrote nothing on a line it meant “same drink as the line above”.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'The order ticket number. Ticket numbers were torn from a shuffled roll, so they are unique but not in line order.' },
        { name: 'drink', type: 'text', nullable: true, meaning: 'The drink written on the line, or NULL when the line was left blank to mean “same as above”. The first line is never blank.' },
        { name: 'row_position', type: 'integer', meaning: 'The line’s position on the pad, 1 for the first line. This is the “input order”, stored as data because a PostgreSQL table has no order of its own.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Seven lines whose ticket numbers jump around; two blank lines follow the Cortado, one follows the Cold Brew and one follows the Flat White.',
      rows: {
        coffee_shop: [
          [14, 'Cortado', 1],
          [5, null, 2],
          [22, null, 3],
          [8, 'Cold Brew', 4],
          [31, null, 5],
          [2, 'Flat White', 6],
          [17, null, 7],
        ],
      },
    },
    {
      id: 'long-blank-run',
      name: 'A long run of blanks and a repeated drink',
      why: 'Three blank lines in a row must all take the Mocha from line 1, not only the line directly below it; the Mocha written again on line 5 starts a new run of the same value.',
      rows: {
        coffee_shop: [
          [1, 'Mocha', 1],
          [2, null, 2],
          [3, null, 3],
          [4, null, 4],
          [5, 'Mocha', 5],
          [6, null, 6],
          [7, 'Affogato', 7],
        ],
      },
    },
    {
      id: 'no-blanks',
      name: 'Every line filled in',
      why: 'With no blank lines nothing is replaced, but the rows must still come back in pad order, which is not ticket-number order.',
      rows: {
        coffee_shop: [
          [40, 'Espresso', 1],
          [12, 'Americano', 2],
          [27, 'Masala Chai Latte', 3],
        ],
      },
    },
    {
      id: 'empty-pad',
      name: 'An empty pad',
      why: 'Before the first order of the day the table has no lines, so the filled-in list is empty as well.',
      rows: { coffee_shop: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id', 'drink'],
      rows: [[14, 'Cortado'], [5, 'Cortado'], [22, 'Cortado'], [8, 'Cold Brew'], [31, 'Cold Brew'], [2, 'Flat White'], [17, 'Flat White']],
    },
    'long-blank-run': {
      columns: ['id', 'drink'],
      rows: [[1, 'Mocha'], [2, 'Mocha'], [3, 'Mocha'], [4, 'Mocha'], [5, 'Mocha'], [6, 'Mocha'], [7, 'Affogato']],
    },
    'no-blanks': {
      columns: ['id', 'drink'],
      rows: [[40, 'Espresso'], [12, 'Americano'], [27, 'Masala Chai Latte']],
    },
    'empty-pad': {
      columns: ['id', 'drink'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the ticket number of each line, read from the outer copy of the table named c.',
      why: 'Every line of the pad appears once in the answer, with its own ticket number unchanged.',
      how: 'All seven sample tickets come back: 14, 5, 22, 8, 31, 2 and 17.',
      alternatives: 'Selecting c.row_position as well would show the order, but the question asks only for id and drink.',
      tradeoff: 'Keeping row_position out of the output matches the required shape while still sorting by it.',
      when: 'Fill-forward reports that keep the original rows and only repair one column.',
    },
    {
      line: 2,
      what: 'Keeps the written drink when there is one, and otherwise uses the value found by the subquery.',
      why: 'Only blank lines need repair; a line with a drink must keep exactly what was written.',
      how: 'Ticket 14 keeps Cortado because its drink is not NULL; ticket 5 is NULL so the subquery answer is used.',
      alternatives: 'case when c.drink is null then (subquery) else c.drink end says the same thing at greater length.',
      tradeoff: 'COALESCE is shorter; PostgreSQL only evaluates the subquery when it is needed in either form.',
      when: 'Whenever a NULL should fall back to a computed default value.',
    },
    {
      line: 3,
      what: 'Opens a correlated subquery that returns one drink from another line of the same table, called p.',
      why: 'The replacement for a blank line comes from a different row, so a second copy of the table is needed.',
      how: 'For ticket 22 on line 3, the subquery looks at the lines above it: tickets 14 and 5.',
      alternatives: 'A window function over the whole table can carry values forward without a subquery per row.',
      tradeoff: 'The subquery is easy to read and drawable; it runs once per blank line, which is fine for small tables.',
      when: 'Looking up “the nearest previous row that satisfies a condition” for each row.',
    },
    {
      line: 4,
      what: 'Reads the candidate earlier lines from a second copy of coffee_shop named p.',
      why: 'The outer row c and the candidate row p are both pad lines, so the table is read twice under two names.',
      how: 'While the outer query is on ticket 31, p ranges over all seven lines of the sample pad.',
      alternatives: 'A self-join on p.row_position < c.row_position followed by grouping could find the same line.',
      tradeoff: 'The self-join produces many pairs to group; the subquery stops at the first line it needs.',
      when: 'Any time a row must be compared with other rows of the same table.',
    },
    {
      line: 5,
      what: 'Keeps only lines that sit above the current line on the pad.',
      why: 'A blank line means “same as above”, so only earlier lines can supply its drink.',
      how: 'For ticket 31 at position 5, lines 1 to 4 qualify: Cortado, NULL, NULL and Cold Brew.',
      alternatives: 'Comparing p.id < c.id would use ticket order, which is not the pad order in this data.',
      tradeoff: 'Using row_position is the only correct choice because ticket numbers are shuffled.',
      when: 'Whenever “previous” must follow an explicit sequence column rather than a key.',
    },
    {
      line: 6,
      what: 'Ignores earlier lines that are themselves blank.',
      why: 'A blank line above has no drink of its own; the answer is the last line that was actually written.',
      how: 'For ticket 22, line 2 (ticket 5) is blank and skipped, leaving line 1 with Cortado.',
      alternatives: 'Without this condition the nearest line could be NULL, and the blank would stay blank.',
      tradeoff: 'One extra condition handles runs of any length, so no recursion is required.',
      when: 'Carrying values across several consecutive missing rows.',
    },
    {
      line: 7,
      what: 'Puts the qualifying earlier lines nearest-first, by descending pad position.',
      why: 'The drink to copy is the closest written line above, not the first line of the pad.',
      how: 'For ticket 17 at line 7 the written lines above are at 6, 4 and 1; position 6 (Flat White) comes first.',
      alternatives: 'p.row_position = (select max(q.row_position) …) finds the same line with a nested MAX.',
      tradeoff: 'ORDER BY with LIMIT is direct to read; the MAX form avoids sorting inside the subquery.',
      when: 'Picking the latest or nearest matching row inside a correlated subquery.',
    },
    {
      line: 8,
      what: 'Takes only that nearest line, names the output column drink and closes the COALESCE.',
      why: 'A scalar subquery must return at most one row, and the nearest written line is the one wanted.',
      how: 'Ticket 17 receives Flat White; ticket 31 receives Cold Brew from line 4.',
      alternatives: 'Without LIMIT 1 the subquery would return several rows and PostgreSQL would raise an error.',
      tradeoff: 'LIMIT 1 relies on the ORDER BY above it, so the two lines must be read together.',
      when: 'Every scalar subquery that could match more than one row.',
    },
    {
      line: 9,
      what: 'Reads every line of the pad as the outer row c, one result row per line.',
      why: 'Each pad line, blank or written, must appear exactly once in the answer.',
      how: 'The sample pad has seven lines, so the answer has seven rows.',
      alternatives: 'Filtering to blank lines only would repair them but drop the written lines from the output.',
      tradeoff: 'Reading the whole table keeps the answer complete; the subquery decides what changes.',
      when: 'Repair queries that return the full table with some values filled in.',
    },
    {
      line: 10,
      what: 'Returns the lines in pad order, the same order they were written, and ends the statement.',
      why: 'The question wants the rows in input order, and in PostgreSQL that order exists only as the row_position column.',
      how: 'The sample comes back as tickets 14, 5, 22, 8, 31, 2, 17, matching lines 1 to 7.',
      alternatives: 'order by c.id would return tickets 2, 5, 8, … which is a different order from the pad.',
      tradeoff: 'Sorting by a column that is not in the output is allowed and is exactly what is needed here.',
      when: 'Whenever “original order” matters, store it as data and sort by it explicitly.',
    },
  ],
  alternatives: [
    {
      name: 'Running count of written lines, then the first drink of each run',
      sql: `select id,
       first_value(drink) over (partition by run_no order by row_position) as drink
from (select id, drink, row_position,
             count(drink) over (order by row_position) as run_no
      from coffee_shop) numbered
order by row_position;`,
      verdict: 'equivalent',
      explanation: 'count(drink) only counts non-NULL values, so the running count goes up at each written line and stays the same on the blanks after it; each run then shares the drink from its first line.',
      readability: 'Clever and compact once the running-count trick is known, but harder to explain to a beginner.',
      performance: 'Two window passes over a sorted table, O(n log n), with no per-row lookup.',
      prefer: 'This on large tables; the correlated subquery when clarity and a drawable trace matter.',
    },
    {
      name: 'Treat ticket number as the order',
      sql: `select c.id,
       coalesce(c.drink,
                (select p.drink
                 from coffee_shop p
                 where p.id < c.id
                   and p.drink is not null
                 order by p.id desc
                 limit 1)) as drink
from coffee_shop c
order by c.id;`,
      verdict: 'differs',
      differsOn: ['sample', 'no-blanks'],
      explanation: 'Ticket numbers were shuffled, so “previous ticket” is not “previous line”: ticket 5 gets the drink of ticket 2 and the rows come back in ticket order.',
      readability: 'Looks identical to the reference, which makes the mistake easy to miss.',
      performance: 'The same per-row lookup cost.',
      prefer: 'The reference: only row_position describes the input order.',
    },
  ],
  debugging: [
    {
      name: 'LAG only looks one line up',
      sql: `select id,
       coalesce(drink, lag(drink) over (order by row_position)) as drink
from coffee_shop
order by row_position;`,
      errorPattern: null,
      differsOn: ['sample', 'long-blank-run'],
      what: 'No error, but the second blank in a run stays NULL.',
      where: 'lag(drink) returns the value of the line directly above, even if that line is blank too.',
      why: 'LAG has no notion of “last non-NULL”; after two blanks in a row it hands back a NULL.',
      diagnose: 'Look for NULLs left in the output: they sit right after another blank line.',
      fix: 'Search back to the nearest written line, as the correlated subquery does, or use the running-count window form.',
      prevent: 'Test with at least two consecutive missing values.',
    },
    {
      name: 'Nearest-first sort forgotten',
      sql: `select c.id,
       coalesce(c.drink,
                (select p.drink
                 from coffee_shop p
                 where p.row_position < c.row_position
                   and p.drink is not null
                 order by p.row_position
                 limit 1)) as drink
from coffee_shop c
order by c.row_position;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but every blank gets the drink from the very first line of the pad.',
      where: 'The subquery’s ORDER BY is ascending, so LIMIT 1 keeps the earliest written line.',
      why: 'Ascending order puts line 1 first, so later blanks copy Cortado instead of the nearest drink.',
      diagnose: 'Tickets 31 and 17 show Cortado although Cold Brew and Flat White are written just above them.',
      fix: 'Sort the candidates by row_position DESC so the nearest one comes first.',
      prevent: 'When using LIMIT 1 to pick “the nearest”, say out loud which end of the order it takes.',
    },
    {
      name: 'MySQL IFNULL',
      sql: `select c.id,
       ifnull(c.drink,
              (select p.drink
               from coffee_shop p
               where p.row_position < c.row_position
                 and p.drink is not null
               order by p.row_position desc
               limit 1)) as drink
from coffee_shop c
order by c.row_position;`,
      errorPattern: 'function ifnull\\(text, text\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The call to ifnull on the second line.',
      why: 'IFNULL is a MySQL function; PostgreSQL provides the standard COALESCE instead.',
      diagnose: 'A “function ifnull(text, text) does not exist” error.',
      fix: 'Replace ifnull with coalesce; the arguments stay the same.',
      prevent: 'Use COALESCE in every database: it is standard SQL and takes any number of arguments.',
    },
  ],
  experiments: [
    {
      name: 'Write a drink on line 3',
      hypothesis: 'If ticket 22 gets Iced Latte written on it, it keeps that drink and no other line changes, because no blank line sits directly below it.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update coffee_shop set drink = 'Iced Latte' where id = 22"],
      changesResult: true,
      why: 'Ticket 22 now has its own drink, so COALESCE keeps it; line 4 is already written, so nothing below needs Iced Latte.',
      conclusion: 'A written value only affects the blank lines between it and the next written line.',
    },
    {
      name: 'Blank out line 4',
      hypothesis: 'Erasing Cold Brew from ticket 8 makes tickets 8 and 31 copy Cortado from line 1, so the Cortado run grows to five lines.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update coffee_shop set drink = null where id = 8'],
      changesResult: true,
      why: 'The nearest written line above ticket 8 and ticket 31 is now line 1, because lines 2 to 4 are all blank.',
      conclusion: 'The search skips any number of blanks, so a run can be as long as the data makes it.',
    },
  ],
  teaching: {
    scenario: 'A café copies its paper order pad into a table. Baristas left a line blank to mean “same drink as above”, and the owner wants every line to show its real drink.',
    statement: 'Return id and drink for every line of coffee_shop, where a NULL drink is replaced by the drink of the nearest earlier line (by row_position) that has one. The first line always has a drink. Return the rows in row_position order, which is the input order.',
    objective: 'Carry the last non-NULL value forward with a correlated subquery, and keep the original order using an explicit order column.',
    assumptions: ['The output keeps the input order, and ids are not in numeric order. PostgreSQL tables have no stored order, so row_position holds the input order.', 'The first line (row_position 1) always has a drink.', 'row_position values are unique.'],
    intuition: 'For each blank line, walk upwards until you find a line with something written on it, and copy that drink.',
    construction: ['Read every line of coffee_shop as c.', 'For a blank line, look at earlier lines p with a drink.', 'Pick the nearest one with ORDER BY p.row_position DESC LIMIT 1.', 'COALESCE the line’s own drink with that answer.', 'Sort the output by row_position.'],
    processing: 'FROM coffee_shop c → for each row, SELECT evaluates COALESCE, running the correlated subquery (FROM p → WHERE earlier and written → ORDER BY desc → LIMIT 1) when the drink is NULL → ORDER BY c.row_position.',
    complexity: 'For n lines the subquery may scan up to n rows per blank line: O(n²) in the worst case. The window alternative is O(n log n).',
    mistakes: ['Using LAG, which fails on two blanks in a row.', 'Using the id as the order although ids are shuffled.', 'Sorting the candidates ascending so LIMIT 1 takes the first line of the pad.', 'Relying on the order rows happen to come back in without an ORDER BY.'],
    hints: ['Where does “input order” live in a PostgreSQL table?', 'Which earlier lines can supply a drink?', 'Of those, which one is nearest?'],
    edgeCases: ['Several blank lines in a row.', 'The same drink written twice.', 'No blank lines at all.', 'Ticket numbers that are not in line order.', 'An empty table.'],
    postgresNotes: ['PostgreSQL tables have no insertion order; the “input order” must be an explicit column such as row_position, and every query that needs it must ORDER BY it.', 'MySQL solutions often use session variables (@drink := …) to carry a value forward; PostgreSQL has no such variables in queries, so use a correlated subquery or window functions.', 'MySQL’s IFNULL is COALESCE in PostgreSQL.'],
    practice: 'Also return, for each line, the row_position of the line its drink was copied from (its own position when the drink was written).',
  },
};
