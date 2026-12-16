import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select x, y, z,
       case when x + y > z and x + z > y and y + z > x then 'Yes' else 'No' end as triangle
from triangle
order by x, y, z;`;

export const triangleCheckXyz: SqlProblemDef = {
  id: 'triangle-check-xyz',
  title: 'Do three lengths form a triangle?',
  catalogueIds: ['tuf53'],
  interpreted: false,
  area: 7,
  concepts: ['a searched CASE that returns text', 'three conditions joined by AND', 'strict inequality: a flat triangle does not count', 'a label column on every row'],
  tables: [
    {
      name: 'triangle',
      meaning: 'One row per set of three wooden struts a kite workshop has cut, with each strut’s length in centimetres.',
      columns: [
        { name: 'x', type: 'integer', primaryKey: true, meaning: 'Length of the first strut.' },
        { name: 'y', type: 'integer', primaryKey: true, meaning: 'Length of the second strut.' },
        { name: 'z', type: 'integer', primaryKey: true, meaning: 'Length of the third strut.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two sets close into a triangle and two do not; in the set (10, 30, 15) the first two struts are long enough together, but 10 + 15 is shorter than 30, so it fails.',
      rows: {
        triangle: [
          [6, 8, 11],
          [10, 30, 15],
          [9, 9, 4],
          [2, 25, 7],
        ],
      },
    },
    {
      id: 'flat-and-tight',
      name: 'Flat and barely valid',
      why: 'When two struts add up exactly to the third, the shape collapses into a line, so (4, 3, 7) and (1, 3, 2) are No; (5, 5, 9) is just valid and is Yes.',
      rows: {
        triangle: [
          [4, 3, 7],
          [1, 3, 2],
          [5, 5, 9],
        ],
      },
    },
    {
      id: 'no-struts',
      name: 'Nothing cut yet',
      why: 'Every row is labelled and returned, so the only way to get an empty answer is an empty table: no rows in, no rows out.',
      rows: {},
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['x', 'y', 'z', 'triangle'],
      rows: [
        [2, 25, 7, 'No'],
        [6, 8, 11, 'Yes'],
        [9, 9, 4, 'Yes'],
        [10, 30, 15, 'No'],
      ],
    },
    'flat-and-tight': {
      columns: ['x', 'y', 'z', 'triangle'],
      rows: [
        [1, 3, 2, 'No'],
        [4, 3, 7, 'No'],
        [5, 5, 9, 'Yes'],
      ],
    },
    'no-struts': { columns: ['x', 'y', 'z', 'triangle'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the three lengths of each set unchanged.',
      why: 'The answer shows every set with its lengths so the label can be checked against them.',
      how: 'x, y and z are copied straight from the table; the CASE on the next line adds the fourth column.',
      alternatives: 'select *, followed by the CASE, would also return the three lengths, but names no columns explicitly.',
      tradeoff: 'Listing the columns fixes the output shape even if the table later gains a column.',
      when: 'Returning every row with a computed label beside it.',
    },
    {
      line: 2,
      what: 'Labels the set Yes when every pair of lengths is longer than the remaining one, and No otherwise, in a column named triangle.',
      why: 'Three lengths form a triangle exactly when each pair sums to strictly more than the third (the triangle inequality).',
      how: 'The searched CASE tests the three AND-ed comparisons; if all are true it returns \'Yes\', otherwise the ELSE returns \'No\'. The comparisons use >, so a pair that only equals the third gives No.',
      alternatives: 'x + y + z > 2 * greatest(x, y, z) is one comparison: the two shorter lengths beat the longest exactly when the total is more than twice the longest.',
      tradeoff: 'The three comparisons read like the definition; the greatest() form is shorter but needs a moment’s algebra to trust.',
      when: 'Turning a multi-part condition into a text label.',
    },
    {
      line: 3,
      what: 'Reads every set of struts.',
      why: 'Every set gets a label, so no row is filtered out.',
      how: 'There is no WHERE: all rows flow to the SELECT, which computes the label per row.',
      alternatives: 'Adding WHERE x + y > z and … would return only the valid sets instead of labelling all of them.',
      tradeoff: 'Labelling keeps the whole picture; filtering answers a different question.',
      when: 'A per-row calculation over a whole table.',
    },
    {
      line: 4,
      what: 'Sorts by the three lengths and ends the statement.',
      why: 'Any order is accepted; sorting by the key makes the list easy to scan.',
      how: 'Rows are ordered by x, then y, then z, all ascending.',
      alternatives: 'order by triangle, x, y, z would group the No rows before the Yes rows.',
      tradeoff: 'Sorting by the key is predictable; grouping by the label shows the failures together.',
      when: 'Presenting a labelled list.',
    },
  ],
  alternatives: [
    {
      name: 'Total against twice the longest',
      sql: `select x, y, z,
       case when x + y + z > 2 * greatest(x, y, z) then 'Yes' else 'No' end as triangle
from triangle
order by x, y, z;`,
      verdict: 'equivalent',
      explanation: 'If m is the longest length, the only condition that can fail is (sum of the other two) > m, which is the same as x + y + z > 2m.',
      readability: 'Shorter, but the reader has to see why one comparison is enough.',
      performance: 'The same: a few arithmetic operations per row.',
      prefer: 'The reference for teaching; either in practice.',
    },
    {
      name: 'Non-strict comparisons',
      sql: `select x, y, z,
       case when x + y >= z and x + z >= y and y + z >= x then 'Yes' else 'No' end as triangle
from triangle
order by x, y, z;`,
      verdict: 'differs',
      differsOn: ['flat-and-tight'],
      explanation: 'With >= a set whose two lengths add up exactly to the third is labelled Yes, so (1, 3, 2) and (4, 3, 7) change. The sample has no such flat set and the empty table has nothing to label, so there the results agree.',
      readability: 'Looks harmless, and accepts a straight line as a triangle.',
      performance: 'The same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Double quotes around the labels',
      sql: `select x, y, z,
       case when x + y > z and x + z > y and y + z > x then "Yes" else "No" end as triangle
from triangle;`,
      errorPattern: 'column "Yes" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'Line 2: "Yes" and "No" are in double quotes.',
      why: 'In PostgreSQL double quotes name a column; text values take single quotes. MySQL accepts both by default, which is where the habit comes from.',
      diagnose: 'An error saying a “column” does not exist when you meant a piece of text.',
      fix: 'Write \'Yes\' and \'No\' in single quotes.',
      prevent: 'Single quotes for values, double quotes only for names.',
    },
    {
      name: 'Only one pair checked',
      sql: `select x, y, z,
       case when x + y > z then 'Yes' else 'No' end as triangle
from triangle
order by x, y, z;`,
      errorPattern: null,
      differsOn: ['sample', 'flat-and-tight'],
      what: 'No error; some sets that cannot close are labelled Yes.',
      where: 'Line 2: only x + y > z is tested.',
      why: 'The check assumes z is the longest strut. In (10, 30, 15), (2, 25, 7) and (1, 3, 2) it is not, so x + y > z holds while another pair is too short.',
      diagnose: 'Find a Yes row and add up its two shortest lengths: if that does not beat the longest, a comparison is missing.',
      fix: 'Test all three pairs, or compare the total with twice greatest(x, y, z).',
      prevent: 'Never assume the columns are sorted by size unless the data guarantees it.',
    },
  ],
  experiments: [
    {
      name: 'Strict versus non-strict',
      hypothesis: 'Changing > to >= turns the flat sets into Yes.',
      caseId: 'flat-and-tight',
      before: REFERENCE,
      after: `select x, y, z,
       case when x + y >= z and x + z >= y and y + z >= x then 'Yes' else 'No' end as triangle
from triangle
order by x, y, z;`,
      changesResult: true,
      why: 'In (4, 3, 7) and (1, 3, 2) one pair adds up exactly to the third, which satisfies >= but not >.',
      conclusion: 'The triangle rule is strict: equal sums give a straight line, not a triangle.',
    },
    {
      name: 'An equilateral set is cut',
      hypothesis: 'Adding three equal struts adds one row labelled Yes and changes no other label.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into triangle (x, y, z) values (7, 7, 7)'],
      changesResult: true,
      why: 'Every pair sums to 14, which is more than 7, so the new row is Yes; each row is labelled on its own lengths, so the others are untouched.',
      conclusion: 'The label is a per-row calculation: adding a row adds exactly one labelled row.',
    },
  ],
  teaching: {
    scenario: 'A kite workshop cuts struts in sets of three and wants each set marked as able or unable to form a triangular frame before assembly.',
    statement: 'Return x, y and z for every row, together with a column named triangle that is Yes when the three lengths can form a triangle (each pair of lengths adds up to strictly more than the third) and No otherwise. Any order is accepted.',
    objective: 'Use a searched CASE to turn a three-part AND condition into a text label on every row, and apply the strict triangle inequality.',
    assumptions: ['x, y and z are positive whole numbers and never NULL.', 'The lengths are in no particular order; any of them may be the longest.'],
    intuition: 'Try to close the frame: the two shorter struts must reach past the longest. Checking all three pairs covers every possible “longest”.',
    construction: ['Select x, y and z from triangle.', 'Write the three comparisons x + y > z, x + z > y and y + z > x joined by AND.', 'Wrap them in CASE WHEN … THEN \'Yes\' ELSE \'No\' END and name it triangle.', 'Check a flat set such as (1, 3, 2) by hand.'],
    processing: 'Logically: FROM triangle → (no WHERE) → SELECT computes the CASE for each row → ORDER BY x, y, z.',
    complexity: 'Constant work per row, O(n) overall; the output has exactly as many rows as the table.',
    mistakes: ['Using >=, which labels a flat set as a triangle.', 'Checking only x + y > z, which assumes z is the longest.', 'Writing "Yes" in double quotes, which PostgreSQL reads as a column name.'],
    hints: ['If the three lengths are a, b and c, which sums must be compared with which lengths?', 'What happens to the shape when two lengths add up exactly to the third?', 'Which construct turns a condition into a text value?'],
    edgeCases: ['Two lengths summing exactly to the third: No.', 'The longest length in x or y rather than z: still judged correctly.', 'An empty table: an empty result, since every row is returned.'],
    postgresNotes: [
      'The source names the table Triangle; unquoted identifiers fold to lower case in PostgreSQL, so Odyssey uses triangle. A column may share the table’s name, as the output column triangle does.',
      'MySQL also offers IF(condition, \'Yes\', \'No\'); PostgreSQL has no IF function in queries, so CASE is the portable way to write it.',
    ],
    practice: 'Extend the label so a valid set is called Equilateral, Isosceles or Scalene, and an invalid one Not A Triangle.',
  },
};
