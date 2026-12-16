import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select f.first_col, s.second_col
from (select first_col, row_number() over (order by first_col) as rk from data) f
join (select second_col, row_number() over (order by second_col desc) as rk from data) s on s.rk = f.rk
order by f.rk;`;

export const twoColumnsSortedIndependently: SqlProblemDef = {
  id: 'two-columns-sorted-independently',
  title: 'Sort two columns independently and pair them by position',
  catalogueIds: ['lc2159'],
  interpreted: false,
  area: 14,
  concepts: [
    'ROW_NUMBER gives each row a position in its own order',
    'joining two orderings on position',
    'why DENSE_RANK breaks with duplicates',
    'derived tables in FROM',
  ],
  tables: [
    {
      name: 'data',
      meaning: 'Pairs of readings from two separate sensors logged by a greenhouse controller; the pairing in a row carries no meaning and rows may repeat.',
      columns: [
        { name: 'first_col', type: 'integer', meaning: 'A reading from the soil-moisture sensor.' },
        { name: 'second_col', type: 'integer', meaning: 'A reading from the light sensor, unrelated to the first reading in the same row.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample readings',
      why: 'Five rows where first_col has a repeated 3; sorting each column on its own breaks the original pairs completely.',
      rows: {
        data: [
          [14, 6],
          [3, 11],
          [8, 2],
          [3, 7],
          [11, 9],
        ],
      },
    },
    {
      id: 'duplicate-rows',
      name: 'Whole rows repeated',
      why: 'The rows (5, 2) and (9, 8) appear twice and second_col repeats 2 three times, so each copy must keep its own position.',
      rows: {
        data: [
          [5, 2],
          [5, 2],
          [1, 2],
          [9, 8],
          [9, 8],
        ],
      },
    },
    {
      id: 'single-row',
      name: 'One row',
      why: 'With one row both columns are trivially sorted and the row comes back unchanged.',
      rows: {
        data: [[4, 12]],
      },
    },
    {
      id: 'empty-table',
      name: 'No readings',
      why: 'An empty table has no positions to pair, so the answer is empty.',
      rows: { data: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  traceRefused: 'Window functions are outside the first-release curriculum',
  expected: {
    sample: {
      columns: ['first_col', 'second_col'],
      rows: [[3, 11], [3, 9], [8, 7], [11, 6], [14, 2]],
    },
    'duplicate-rows': {
      columns: ['first_col', 'second_col'],
      rows: [[1, 8], [5, 8], [5, 2], [9, 2], [9, 2]],
    },
    'single-row': {
      columns: ['first_col', 'second_col'],
      rows: [[4, 12]],
    },
    'empty-table': {
      columns: ['first_col', 'second_col'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the sorted first column next to the sorted second column.',
      why: 'Each output row pairs the i-th smallest first_col with the i-th largest second_col.',
      how: 'The first output row is first_col 3 (smallest) beside second_col 11 (largest).',
      alternatives: 'Selecting both columns from one table would keep the original pairs, which the question rejects.',
      tradeoff: 'Taking each column from its own sorted copy is what makes the sorts independent.',
      when: 'Combining two independently ordered lists side by side.',
    },
    {
      line: 2,
      what: 'Numbers the first_col values 1, 2, 3, … from smallest to largest.',
      why: 'A position number is the only thing the two sorted lists have in common.',
      how: 'The sample’s 3, 3, 8, 11, 14 get positions 1 to 5; the two 3s get 1 and 2.',
      alternatives: 'A correlated count of smaller values gives the same position only when values are distinct.',
      tradeoff: 'ROW_NUMBER gives tied values different positions, which is exactly what duplicates need.',
      when: 'Turning a sort order into a joinable number.',
    },
    {
      line: 3,
      what: 'Numbers second_col from largest to smallest and joins it on the same position.',
      why: 'Position 1 of the descending list must sit beside position 1 of the ascending list.',
      how: 'The sample’s 11, 9, 7, 6, 2 get positions 1 to 5, so position 3 pairs 8 with 7.',
      alternatives: 'A CTE for each numbered list reads the same and is shown in the alternatives.',
      tradeoff: 'Both lists have one row per table row, so the join on position is one-to-one.',
      when: 'Zipping two lists of equal length together.',
    },
    {
      line: 4,
      what: 'Shows the rows in position order.',
      why: 'The answer is read row by row, so position 1 comes first.',
      how: 'Rows come out as (3, 11), (3, 9), (8, 7), (11, 6), (14, 2).',
      alternatives: 'ORDER BY f.first_col, s.second_col DESC gives the same order here.',
      tradeoff: 'Ordering by the position number states the intent directly.',
      when: 'Whenever the answer’s row order is part of the result.',
    },
  ],
  alternatives: [
    {
      name: 'Two CTEs',
      sql: `with f as (
  select first_col, row_number() over (order by first_col) as rk from data
),
s as (
  select second_col, row_number() over (order by second_col desc) as rk from data
)
select f.first_col, s.second_col
from f
join s on s.rk = f.rk
order by f.rk;`,
      verdict: 'equivalent',
      explanation: 'The same two numbered lists, named before the join instead of written inline.',
      readability: 'Easier to read when each list gets longer.',
      performance: 'Identical plan in PostgreSQL.',
      prefer: 'Either; CTEs when the lists need extra filtering.',
    },
    {
      name: 'One ORDER BY on both columns',
      sql: `select first_col, second_col
from data
order by first_col, second_col desc;`,
      verdict: 'differs',
      differsOn: ['sample', 'duplicate-rows'],
      explanation: 'This keeps each original row together and only uses second_col to break ties in first_col, so the columns are not sorted independently.',
      readability: 'Looks like the obvious answer.',
      performance: 'One sort instead of two.',
      prefer: 'The reference: the question separates the columns.',
    },
  ],
  debugging: [
    {
      name: 'DENSE_RANK instead of ROW_NUMBER',
      sql: `select f.first_col, s.second_col
from (select first_col, dense_rank() over (order by first_col) as rk from data) f
join (select second_col, dense_rank() over (order by second_col desc) as rk from data) s on s.rk = f.rk
order by f.rk;`,
      errorPattern: null,
      differsOn: ['sample', 'duplicate-rows'],
      what: 'No error, but repeated values share a number, so the join multiplies some positions and loses others.',
      where: '`dense_rank()` in both derived tables.',
      why: 'The two 3s in the sample both get 1, while second_col’s numbers run 1 to 5, so 11 is paired twice and 2 is never used.',
      diagnose: 'The output has a different number of rows from the table, or a value appears more often than it should.',
      fix: 'Use ROW_NUMBER, which gives every row its own position.',
      prevent: 'Pairing by position needs unique positions: ROW_NUMBER, never RANK or DENSE_RANK.',
    },
    {
      name: 'ROW_NUMBER without OVER',
      sql: `select first_col, row_number() as rk from data;`,
      errorPattern: 'window function row_number requires an OVER clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`row_number()` with nothing after it.',
      why: 'ROW_NUMBER numbers rows in some order, so it needs an OVER clause saying which order.',
      diagnose: 'A “window function row_number requires an OVER clause” error.',
      fix: 'Write `row_number() over (order by first_col)`.',
      prevent: 'Always give a numbering function an ORDER BY inside OVER.',
    },
  ],
  experiments: [
    {
      name: 'Add a reading (0, 0)',
      hypothesis: 'The new 0 goes first in first_col and last in second_col, so every pair shifts.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into data (first_col, second_col) values (0, 0)'],
      why: 'Both lists grow by one, and the new value takes position 1 in one list and position 6 in the other.',
      conclusion: 'Pairs depend only on positions, not on which row a value came from.',
      changesResult: true,
    },
    {
      name: 'Order by the other list’s position',
      hypothesis: 'Sorting by s.rk instead of f.rk gives the same rows in the same order.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select f.first_col, s.second_col
from (select first_col, row_number() over (order by first_col) as rk from data) f
join (select second_col, row_number() over (order by second_col desc) as rk from data) s on s.rk = f.rk
order by s.rk;`,
      why: 'The join condition makes s.rk equal f.rk on every output row.',
      conclusion: 'After an equality join, either side’s key can be used for ordering.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A greenhouse controller logged two sensors into one table, but the pairing in each row is meaningless. An analyst wants both columns sorted on their own to compare their spreads.',
    statement: 'Return first_col sorted ascending and second_col sorted descending, each sorted independently of the other, placed side by side so that row i holds the i-th smallest first_col and the i-th largest second_col. Rows are shown in that position order.',
    objective: 'Give each column its own position with ROW_NUMBER and join the two numbered lists on position.',
    assumptions: ['Rows may repeat; every copy keeps its own position.', 'Neither column contains NULL.', 'The output has exactly as many rows as the table.'],
    intuition: 'Sort the first column alone and number it; sort the second column alone (largest first) and number it; then put the two lists next to each other by number.',
    construction: [
      'Number first_col ascending with ROW_NUMBER.',
      'Number second_col descending with ROW_NUMBER.',
      'Join the two lists on the position number.',
      'Order the result by position.',
    ],
    processing: 'Each derived table: FROM data → window ROW_NUMBER over its own order. Outer: JOIN on rk → SELECT → ORDER BY rk.',
    complexity: 'Two sorts of n rows and a join on position: O(n log n).',
    mistakes: ['ORDER BY first_col, second_col DESC, which keeps the original pairs.', 'DENSE_RANK or RANK, whose tied numbers duplicate or lose rows.', 'Forgetting DESC on the second list.'],
    hints: ['What number could link the 3rd smallest of one column to the 3rd largest of the other?', 'What happens to two equal values under DENSE_RANK?', 'How many rows should the answer have?'],
    edgeCases: ['Whole rows repeated: each copy keeps its own position.', 'Ties inside one column.', 'A single row: returned unchanged.', 'Empty table: empty answer.'],
    postgresNotes: ['Older MySQL answers number rows with user variables (@rn := @rn + 1); PostgreSQL has no user variables, so ROW_NUMBER() OVER (…) is the way.', 'Every derived table in FROM needs an alias in PostgreSQL (and in MySQL).'],
    practice: 'Return the three columns position, first_col and second_col, sorting first_col descending and second_col ascending instead.',
  },
};
