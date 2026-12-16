import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select case
         when a + b <= c or a + c <= b or b + c <= a then 'Not A Triangle'
         when a = b and b = c then 'Equilateral'
         when a = b or b = c or a = c then 'Isosceles'
         else 'Scalene'
       end as triangle_type
from triangles;`;

export const triangleTypeBySideLengths: SqlProblemDef = {
  id: 'triangle-type-by-side-lengths',
  title: 'Classify triangles by their side lengths',
  catalogueIds: ['lc3053'],
  interpreted: false,
  area: 7,
  concepts: ['CASE evaluates its WHEN branches in order', 'the triangle inequality as a boolean test', 'AND / OR combinations', 'labels computed per row'],
  tables: [
    {
      name: 'triangles',
      meaning: 'Sets of three steel rods a workshop has cut, measured in centimetres, waiting to be welded into triangular frames.',
      columns: [
        { name: 'a', type: 'integer', primaryKey: true, meaning: 'Length of the first rod, in centimetres.' },
        { name: 'b', type: 'integer', primaryKey: true, meaning: 'Length of the second rod, in centimetres.' },
        { name: 'c', type: 'integer', primaryKey: true, meaning: 'Length of the third rod, in centimetres.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'One frame of each kind: 7-7-7 equilateral, 5-5-8 and 12-7-12 isosceles, 6-8-10 and 9-4-6 scalene, and 3-4-9 which cannot close.',
      rows: {
        triangles: [
          [7, 7, 7],
          [5, 5, 8],
          [6, 8, 10],
          [3, 4, 9],
          [9, 4, 6],
          [12, 7, 12],
        ],
      },
    },
    {
      id: 'degenerate-sides',
      name: 'Two sides exactly equal to the third',
      why: '2-2-4, 3-5-8 and 10-4-6 lie flat (two sides add up to exactly the third), so they are Not A Triangle even though 2-2-4 has two equal sides; 4-4-7 and 1-1-1 are real triangles.',
      rows: {
        triangles: [
          [2, 2, 4],
          [3, 5, 8],
          [10, 4, 6],
          [4, 4, 7],
          [1, 1, 1],
        ],
      },
    },
    {
      id: 'no-rods',
      name: 'No rod sets',
      why: 'With no rod sets cut yet there is nothing to classify, so the correct answer is empty.',
      rows: { triangles: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['triangle_type'],
      rows: [['Equilateral'], ['Isosceles'], ['Scalene'], ['Not A Triangle'], ['Scalene'], ['Isosceles']],
    },
    'degenerate-sides': {
      columns: ['triangle_type'],
      rows: [['Not A Triangle'], ['Not A Triangle'], ['Not A Triangle'], ['Isosceles'], ['Equilateral']],
    },
    'no-rods': {
      columns: ['triangle_type'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Opens a CASE expression that produces one label per row.',
      why: 'Every rod set gets exactly one of four labels, chosen by rules.',
      how: 'Each of the six sample rows runs through the WHEN branches from the top.',
      alternatives: 'Nested CASE expressions would work but are harder to read than one flat list.',
      tradeoff: 'A flat CASE relies on branch order, so the order must be chosen with care.',
      when: 'Mapping each row to one category from several rules.',
    },
    {
      line: 2,
      what: 'Labels a rod set Not A Triangle when two sides do not exceed the third.',
      why: 'Three lengths only close into a triangle when every pair is longer than the remaining side.',
      how: '3 + 4 = 7 is not more than 9, so 3-4-9 is Not A Triangle; 2 + 2 = 4 equals 4, so 2-2-4 also fails.',
      alternatives: 'a + b + c <= 2 * greatest(a, b, c) tests the same with one comparison.',
      tradeoff: 'Three explicit checks are longer but obvious; the greatest() form is shorter but needs a moment of algebra.',
      when: 'Validity checks must run before any classification of a valid shape.',
    },
    {
      line: 3,
      what: 'Labels a valid set Equilateral when all three sides are equal.',
      why: 'Equilateral is the most specific kind, so it is tested before Isosceles.',
      how: '7-7-7 matches here; 5-5-8 does not, because b and c differ.',
      alternatives: 'a = b and a = c is the same test written another way.',
      tradeoff: 'Two equalities are enough: equality is transitive.',
      when: 'The narrower category goes first in a CASE.',
    },
    {
      line: 4,
      what: 'Labels a valid set Isosceles when exactly one pair of sides is equal.',
      why: 'Equilateral sets have already been caught, so any equal pair here means exactly two.',
      how: '5-5-8 matches a = b; 12-7-12 matches a = c.',
      alternatives: 'Counting equal pairs with CASE and checking the total is 1 states “exactly two” directly.',
      tradeoff: 'Relying on branch order is shorter, but moving this line up would break it.',
      when: 'Catch-all categories that depend on earlier branches having filtered rows out.',
    },
    {
      line: 5,
      what: 'Labels every remaining valid set Scalene.',
      why: 'A valid triangle with no equal sides is the only thing left at this point.',
      how: '6-8-10 and 9-4-6 reach the ELSE because no pair of their sides is equal.',
      alternatives: "when a <> b and b <> c and a <> c then 'Scalene' would spell out the rule.",
      tradeoff: 'ELSE is safe only because every other case was handled above it.',
      when: 'The last category of an exhaustive classification.',
    },
    {
      line: 6,
      what: 'Closes the CASE and names the output column triangle_type.',
      why: 'The question asks for one column called triangle_type.',
      how: 'Six sample rows produce six labels in this column.',
      alternatives: 'Returning a, b and c too would help a reader check the answer.',
      tradeoff: 'Only the label is asked for, so only the label is returned.',
      when: 'Naming any computed column.',
    },
    {
      line: 7,
      what: 'Reads every rod set from the triangles table.',
      why: 'Every row gets a label; nothing is filtered out.',
      how: 'All six sample rows reach the CASE, including the invalid 3-4-9.',
      alternatives: 'Filtering invalid rows with WHERE would lose the Not A Triangle label.',
      tradeoff: 'Classifying instead of filtering keeps every row visible.',
      when: 'Per-row labelling queries.',
    },
  ],
  alternatives: [
    {
      name: 'Triangle check with GREATEST',
      sql: `select case
         when a + b + c <= 2 * greatest(a, b, c) then 'Not A Triangle'
         when a = b and b = c then 'Equilateral'
         when a = b or b = c or a = c then 'Isosceles'
         else 'Scalene'
       end as triangle_type
from triangles;`,
      verdict: 'equivalent',
      explanation: 'The other two sides exceed the longest exactly when the total exceeds twice the longest, so one comparison replaces three.',
      readability: 'Shorter, but the algebra needs explaining.',
      performance: 'The same: one pass, a few arithmetic operations per row.',
      prefer: 'The reference for teaching; this when the rule is already familiar.',
    },
    {
      name: 'Isosceles checked before validity',
      sql: `select case
         when a = b and b = c then 'Equilateral'
         when a = b or b = c or a = c then 'Isosceles'
         when a + b <= c or a + c <= b or b + c <= a then 'Not A Triangle'
         else 'Scalene'
       end as triangle_type
from triangles;`,
      verdict: 'differs',
      differsOn: ['degenerate-sides'],
      explanation: 'A flat 2-2-4 set has two equal sides, so it is labelled Isosceles before the validity check ever runs.',
      readability: 'Looks natural because it lists shapes first.',
      performance: 'The same.',
      prefer: 'The reference: an invalid set is not any kind of triangle.',
    },
  ],
  debugging: [
    {
      name: 'Strict comparison in the triangle check',
      sql: `select case
         when a + b < c or a + c < b or b + c < a then 'Not A Triangle'
         when a = b and b = c then 'Equilateral'
         when a = b or b = c or a = c then 'Isosceles'
         else 'Scalene'
       end as triangle_type
from triangles;`,
      errorPattern: null,
      differsOn: ['degenerate-sides'],
      what: 'No error, but flat sets such as 3-5-8 are labelled Scalene and 2-2-4 Isosceles.',
      where: 'The < comparisons on the first WHEN line.',
      why: 'When two sides add up to exactly the third the rods lie in a straight line; that is not a triangle, so equality must fail too.',
      diagnose: 'Look for rows where one side equals the sum of the other two.',
      fix: 'Use <= so equality also means Not A Triangle.',
      prevent: 'Test boundary values (sums exactly equal) whenever a rule has an inequality.',
    },
    {
      name: 'Adding booleans, MySQL style',
      sql: `select case
         when a + b <= c or a + c <= b or b + c <= a then 'Not A Triangle'
         when (a = b) + (b = c) + (a = c) = 3 then 'Equilateral'
         when (a = b) + (b = c) + (a = c) = 1 then 'Isosceles'
         else 'Scalene'
       end as triangle_type
from triangles;`,
      errorPattern: 'operator does not exist: boolean \\+ boolean',
      what: 'PostgreSQL refuses the statement.',
      where: '(a = b) + (b = c), which adds two comparison results.',
      why: 'MySQL treats true and false as 1 and 0; PostgreSQL has a real boolean type with no + operator.',
      diagnose: 'An “operator does not exist: boolean + boolean” error.',
      fix: 'Write the rule with AND/OR, or turn each comparison into a number with CASE or ::int.',
      prevent: 'Never do arithmetic on comparisons in PostgreSQL without converting them first.',
    },
  ],
  experiments: [
    {
      name: 'Cut a flat 8-8-16 set',
      hypothesis: 'A set whose two equal rods add up to exactly the third adds one more Not A Triangle label.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into triangles (a, b, c) values (8, 8, 16)'],
      why: '8 + 8 = 16 is not more than 16, so the first WHEN fires before Isosceles is tried.',
      conclusion: 'Validity is checked first, so equal sides never rescue an invalid set.',
      changesResult: true,
    },
    {
      name: 'Swap the first two WHEN branches',
      hypothesis: 'Testing Equilateral before validity changes nothing, because three equal positive sides always form a triangle.',
      caseId: 'degenerate-sides',
      before: REFERENCE,
      after: `select case
         when a = b and b = c then 'Equilateral'
         when a + b <= c or a + c <= b or b + c <= a then 'Not A Triangle'
         when a = b or b = c or a = c then 'Isosceles'
         else 'Scalene'
       end as triangle_type
from triangles;`,
      why: 'x + x is always more than x for a positive length, so no equilateral set is ever invalid.',
      conclusion: 'Only branches whose conditions can overlap depend on order; these two never overlap.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A metal workshop cuts sets of three rods for triangular frames. Before welding, each set is checked and labelled by shape, and sets that cannot close are flagged.',
    statement: "For every row of triangles return triangle_type: 'Equilateral' when all three sides are equal, 'Isosceles' when exactly two are equal, 'Scalene' when all differ, and 'Not A Triangle' when the three lengths cannot form a triangle. Any order is accepted.",
    objective: 'Use a CASE whose branch order encodes the rules: validity first, then the most specific shape.',
    assumptions: [
      'All lengths are positive integers.',
      'Three lengths form a triangle only when each pair adds up to strictly more than the third; a flat set (sum exactly equal) is Not A Triangle.',
      'A set that is not a triangle gets only the Not A Triangle label, even if it has equal sides.',
    ],
    intuition: 'Ask the questions in the order a welder would: will these rods close at all? If yes, are all three the same? If not, are two the same? Otherwise they are all different.',
    construction: [
      'Write the triangle inequality for all three pairs.',
      'Test all three equal.',
      'Test any pair equal.',
      'Fall through to Scalene with ELSE.',
    ],
    processing: 'FROM triangles → SELECT evaluates the CASE once per row, stopping at the first WHEN that is true.',
    complexity: 'One pass over the table with constant work per row: O(n).',
    mistakes: [
      'Checking Isosceles before validity, which labels 2-2-4 Isosceles.',
      'Using < instead of <=, which accepts flat sets.',
      'Adding comparison results as numbers, which PostgreSQL rejects.',
    ],
    hints: [
      'What should 2-2-4 be: Isosceles or Not A Triangle?',
      'CASE stops at the first true branch — which branch must come first?',
      'Is 3 + 5 = 8 a triangle?',
    ],
    edgeCases: [
      'Two sides exactly equal to the third: Not A Triangle.',
      'Equal sides on an invalid set: still Not A Triangle.',
      'Equal pair in any position (a = c, b = c).',
      'No rows: empty.',
    ],
    postgresNotes: [
      'The source names its columns A, B and C; PostgreSQL folds unquoted names to lower case, so they are a, b and c here and “A” would need double quotes.',
      'MySQL lets you add comparisons ((a = b) + (b = c)); PostgreSQL needs CASE or ::int to turn a boolean into a number.',
    ],
    practice: 'Also return the perimeter of every rod set that forms a real triangle, and NULL for the others.',
  },
};
