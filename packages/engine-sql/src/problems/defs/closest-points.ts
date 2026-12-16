import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select min(b.x - a.x) as shortest
from point a
join point b on b.x > a.x;`;

export const closestPoints: SqlProblemDef = {
  id: 'closest-points',
  title: 'Shortest distance between two points on a line',
  catalogueIds: ['tuf81'],
  interpreted: true,
  area: 11,
  concepts: ['self-join on an inequality', 'each pair once', 'MIN of a computed value', 'NULL when there is no pair'],
  tables: [
    {
      name: 'point',
      meaning: 'Points on a number line, one row each. No two points are at the same position.',
      columns: [{ name: 'x', type: 'integer', primaryKey: true, meaning: 'The point’s position.' }],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Points at -1, 0 and 2: the closest pair is -1 and 0, one apart.',
      rows: { point: [[-1], [0], [2]] },
    },
    {
      id: 'unsorted',
      name: 'Stored out of order',
      why: 'The rows are not in position order, so “neighbouring rows” are not neighbouring points; the closest pair is 10 and 13.',
      rows: { point: [[30], [10], [20], [13]] },
    },
    {
      id: 'one-point',
      name: 'A single point',
      why: 'With one point there is no pair, so the minimum is over nothing: one row holding NULL.',
      rows: { point: [[5]] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['shortest'],
      rows: [[1]],
    },
    unsorted: {
      columns: ['shortest'],
      rows: [[3]],
    },
    'one-point': {
      columns: ['shortest'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the smallest distance among all pairs of points.',
      why: 'The shortest distance is the minimum over every pair.',
      how: 'Because b is always to the right of a, b.x - a.x is the positive distance. MIN without GROUP BY gives one row; with no pairs, it is NULL.',
      alternatives: '`min(abs(a.x - b.x))` with `a.x <> b.x` gives the same minimum but looks at every pair twice.',
      tradeoff: 'Ordering the pair (b > a) halves the work and removes the need for ABS.',
      when: 'Smallest or largest difference between any two rows.',
    },
    {
      line: 2,
      what: 'Reads every point as the left end of a pair, under the alias a.',
      why: 'Each point is compared with the others.',
      how: 'The three sample points are each a candidate left end.',
      alternatives: 'There is no other table: pairs come from the same table.',
      tradeoff: 'A self-join is the way to form pairs of rows.',
      when: 'Pairwise comparisons within one table.',
    },
    {
      line: 3,
      what: 'Pairs each point with every point to its right.',
      why: 'Each pair is then formed once, and the distance is never negative.',
      how: 'For -1: 0 and 2. For 0: 2. For 2: none. Three pairs, distances 1, 3 and 2.',
      alternatives: '`b.x <> a.x` forms each pair twice, as (a, b) and (b, a).',
      tradeoff: 'An inequality that orders the pair avoids duplicates and self-pairs together.',
      when: 'Forming unordered pairs from one table.',
    },
  ],
  alternatives: [
    {
      name: 'Every pair twice, with ABS',
      sql: `select min(abs(a.x - b.x)) as shortest
from point a
join point b on a.x <> b.x;`,
      verdict: 'equivalent',
      explanation: 'Looks at (a, b) and (b, a), takes the absolute difference, and finds the same minimum.',
      readability: 'Reads like the definition of distance.',
      performance: 'Twice as many pairs.',
      prefer: 'The reference.',
    },
    {
      name: 'Including the point itself',
      sql: `select min(abs(a.x - b.x)) as shortest
from point a
cross join point b;`,
      verdict: 'differs',
      differsOn: ['sample', 'unsorted', 'one-point'],
      explanation: 'Every point is paired with itself at distance 0, so the answer is always 0.',
      readability: 'Shortest, and always wrong.',
      performance: 'Same as the ABS version plus n self-pairs.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Column without its table',
      sql: `select min(b.x - x) as shortest
from point a
join point b on b.x > a.x;`,
      errorPattern: 'column reference "x" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: '`x` inside MIN.',
      why: 'Both copies of point have x.',
      diagnose: 'Qualify the column the message names.',
      fix: '`b.x - a.x`.',
      prevent: 'Qualify every column in a self-join.',
    },
    {
      name: 'Subtraction the wrong way',
      sql: `select min(a.x - b.x) as shortest
from point a
join point b on b.x > a.x;`,
      errorPattern: null,
      differsOn: ['sample', 'unsorted'],
      what: 'No error; a negative number: the LARGEST distance, negated.',
      where: '`a.x - b.x`.',
      why: 'With b to the right, a.x - b.x is negative, and the smallest negative number is the biggest distance.',
      diagnose: 'A negative distance is impossible.',
      fix: '`b.x - a.x`.',
      prevent: 'Subtract the left end from the right end.',
    },
  ],
  experiments: [
    {
      name: 'All the pairs',
      hypothesis: 'Without MIN, the join lists each pair once with its distance.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select a.x as left_x, b.x as right_x, b.x - a.x as distance
from point a
join point b on b.x > a.x
order by distance;`,
      why: 'Three pairs: (-1, 0) at 1, (0, 2) at 2, (-1, 2) at 3.',
      conclusion: 'MIN picks the first of these.',
      changesResult: true,
    },
    {
      name: 'A point squeezed in',
      hypothesis: 'A new point at 1 creates more pairs one apart, but none closer, so the answer stays 1.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into point (x) values (1)'],
      why: '(-1, 0), (0, 1) and (1, 2) are all one apart; nothing is closer than 1.',
      conclusion: 'A new row only changes MIN if it creates a smaller value.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'Sensors are placed along a straight rail at whole-number positions; engineers need the smallest gap between any two of them.',
    statement: 'Return the shortest distance between any two points in the point table, named shortest. With fewer than two points, return a single row with NULL.',
    objective: 'Form each pair of rows once with a self-join on an inequality, and take the minimum of a computed difference.',
    assumptions: ['Positions are distinct integers.', 'Distance is the absolute difference of positions.'],
    intuition: 'Pair every point with each point to its right, measure the gap, keep the smallest.',
    construction: ['Self-join point a with point b on b.x > a.x.', 'Compute b.x - a.x.', 'Take MIN.', 'No GROUP BY: one row.'],
    processing: 'Logically: FROM point a JOIN point b ON b.x > a.x (each pair once) → one group → SELECT MIN(b.x - a.x).',
    complexity: 'All pairs: O(n²). Sorting the points and comparing neighbours would be O(n log n), but needs window functions.',
    mistakes: ['Pairing a point with itself.', 'Subtracting the wrong way.', 'Assuming rows are stored in position order.'],
    hints: ['How do you form each pair exactly once?', 'Which way round is the distance positive?', 'What should happen with one point?'],
    edgeCases: ['Points stored out of order.', 'Several pairs at the same minimum.', 'One point: NULL.'],
    practice: 'Return the two points that are closest together, not just the distance.',
  },
};
