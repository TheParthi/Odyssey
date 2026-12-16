import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select round(min(sqrt(power(p2.x - p1.x, 2) + power(p2.y - p1.y, 2)))::numeric, 2) as shortest
from point_2d p1
join point_2d p2 on p1.x < p2.x or (p1.x = p2.x and p1.y < p2.y);`;

export const planeShortestDistance: SqlProblemDef = {
  id: 'plane-shortest-distance',
  title: 'Closest pair of drone landing pads on a grid',
  catalogueIds: ['lc612'],
  interpreted: false,
  area: 11,
  concepts: ['self-join that meets each pair once', 'Euclidean distance with SQRT and POWER', 'MIN of a computed value', 'ROUND needs numeric in PostgreSQL'],
  tables: [
    {
      name: 'point_2d',
      meaning: 'Landing pads for delivery drones on a warehouse roof, placed on an integer grid. No two pads share a grid cell.',
      columns: [
        { name: 'x', type: 'integer', primaryKey: true, meaning: 'East-west grid coordinate of the pad, in metres.' },
        { name: 'y', type: 'integer', primaryKey: true, meaning: 'North-south grid coordinate of the pad, in metres.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Five pads. The closest pair is (4, 7) and (6, 8), whose distance is the square root of 5, about 2.24.',
      rows: { point_2d: [[0, 0], [4, 7], [6, 8], [-3, 5], [10, -2]] },
    },
    {
      id: 'same-column-and-rounding',
      name: 'Pads stacked in one column',
      why: 'Two pads share x = 2, so the pair is only reachable through the tie-break on y; their gap of exactly 3 beats the diagonal 3.16, and both round cleanly.',
      rows: { point_2d: [[2, 1], [2, 4], [5, 5], [-1, 0]] },
    },
    {
      id: 'one-pad',
      name: 'A single pad',
      why: 'With one pad there is no pair to measure, so MIN over nothing gives one row holding NULL.',
      rows: { point_2d: [[7, 7]] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['shortest'],
      rows: [['2.24']],
    },
    'same-column-and-rounding': {
      columns: ['shortest'],
      rows: [['3.00']],
    },
    'one-pad': {
      columns: ['shortest'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Computes the straight-line distance of every pair, keeps the smallest and rounds it to two decimals.',
      why: 'The question asks for the single shortest Euclidean distance, rounded to 2 decimal places.',
      how: 'For (4, 7) and (6, 8): sqrt(2² + 1²) = sqrt(5) = 2.236…, the smallest of the ten pairs, shown as 2.24.',
      alternatives: 'Take min(power(dx, 2) + power(dy, 2)) first and sqrt only the winner; the square root keeps order.',
      tradeoff: 'Rooting every pair is simpler to read; rooting once is cheaper but less obvious.',
      when: 'Nearest-neighbour questions on small point sets.',
    },
    {
      line: 2,
      what: 'Reads every pad as the first end of a pair, calling it p1.',
      why: 'A distance needs two pads, so the table is read twice under two names.',
      how: 'All five sample pads, from (0, 0) to (10, -2), can be the first end.',
      alternatives: 'A spatial index (PostGIS) answers nearest-neighbour questions without a full pairing.',
      tradeoff: 'The self-join is O(n²) but needs no extension and stays transparent.',
      when: 'Point sets of a few thousand rows or fewer.',
    },
    {
      line: 3,
      what: 'Pairs each pad with every pad that comes after it in (x, y) order.',
      why: 'Each unordered pair should be measured once, and a pad must never be paired with itself (distance 0).',
      how: '(4, 7) pairs with (6, 8) and (10, -2); in the second case (2, 1) pairs with (2, 4) through the y tie-break.',
      alternatives: 'Writing (p1.x, p1.y) < (p2.x, p2.y) is the same row comparison; p1.x <> p2.x or p1.y <> p2.y keeps both orders.',
      tradeoff: 'Ordering halves the pairs; the inequality on both columns is needed so pads in one column still meet.',
      when: 'Unordered pairs from a table with a composite key.',
    },
  ],
  alternatives: [
    {
      name: 'Square root only once',
      sql: `select round(sqrt(min(power(p2.x - p1.x, 2) + power(p2.y - p1.y, 2)))::numeric, 2) as shortest
from point_2d p1
join point_2d p2 on p1.x < p2.x or (p1.x = p2.x and p1.y < p2.y);`,
      verdict: 'equivalent',
      explanation: 'The square root never changes which value is smallest, so the minimum squared distance is rooted once at the end.',
      readability: 'Slightly less obvious, but a classic trick.',
      performance: 'One SQRT instead of one per pair.',
      prefer: 'This on large inputs; the reference when the formula should read plainly.',
    },
    {
      name: 'Pairs ordered only by x',
      sql: `select round(min(sqrt(power(p2.x - p1.x, 2) + power(p2.y - p1.y, 2)))::numeric, 2) as shortest
from point_2d p1
join point_2d p2 on p1.x < p2.x;`,
      verdict: 'differs',
      differsOn: ['same-column-and-rounding'],
      explanation: 'Pads that share an x value never meet, so a vertical pair like (2, 1) and (2, 4) is missed and a longer diagonal wins.',
      readability: 'Looks like the line version of the problem, which is the trap.',
      performance: 'Fewer pairs, but wrong.',
      prefer: 'The reference: both coordinates must take part in the tie-break.',
    },
  ],
  debugging: [
    {
      name: 'Rounding a double precision value',
      sql: `select round(min(sqrt(power(p2.x - p1.x, 2) + power(p2.y - p1.y, 2))), 2) as shortest
from point_2d p1
join point_2d p2 on p1.x < p2.x or (p1.x = p2.x and p1.y < p2.y);`,
      errorPattern: 'function round\\(double precision, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'round(…, 2) around a SQRT result.',
      why: 'SQRT and POWER return double precision, and PostgreSQL only has a two-argument ROUND for numeric.',
      diagnose: 'An error naming round(double precision, integer).',
      fix: 'Cast first: round(min(…)::numeric, 2).',
      prevent: 'Whenever you round to decimal places in PostgreSQL, make the argument numeric.',
    },
    {
      name: 'Self-pairs left in',
      sql: `select round(min(sqrt(power(p2.x - p1.x, 2) + power(p2.y - p1.y, 2)))::numeric, 2) as shortest
from point_2d p1
cross join point_2d p2;`,
      errorPattern: null,
      differsOn: ['sample', 'same-column-and-rounding', 'one-pad'],
      what: 'No error; the answer is always 0.00.',
      where: 'The cross join pairs every pad with itself.',
      why: 'A pad is 0 metres from itself, and 0 beats every real distance.',
      diagnose: 'A shortest distance of 0 although pads are distinct.',
      fix: 'Join on an ordering of (x, y) so a pad never meets itself.',
      prevent: 'In every self-join, check the row-meets-itself pair.',
    },
  ],
  experiments: [
    {
      name: 'Add a pad right next to (0, 0)',
      hypothesis: 'A pad at (1, 1) is sqrt(2) = 1.41 from (0, 0), which beats 2.24.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into point_2d (x, y) values (1, 1)'],
      why: 'The new diagonal pair is shorter than the old best pair.',
      conclusion: 'Adding a point can only keep or lower the minimum distance.',
      changesResult: true,
    },
    {
      name: 'List the three shortest pairs',
      hypothesis: 'Showing pairs with their distances, shortest first, reveals the winner and the runners-up.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select p1.x as x1, p1.y as y1, p2.x as x2, p2.y as y2,
       round(sqrt(power(p2.x - p1.x, 2) + power(p2.y - p1.y, 2))::numeric, 2) as distance
from point_2d p1
join point_2d p2 on p1.x < p2.x or (p1.x = p2.x and p1.y < p2.y)
order by distance, x1, y1
limit 3;`,
      why: 'The first listed pair, (4, 7) and (6, 8), is the one the MIN picks.',
      conclusion: 'MIN reports only a number; ordering the pairs shows which pair produced it.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A logistics company places drone landing pads on a warehouse roof grid. Safety rules care about the two pads that sit closest together.',
    statement: 'Return one column, shortest: the smallest straight-line (Euclidean) distance between any two different pads in point_2d, rounded to 2 decimal places.',
    objective: 'Pair every two points once with a self-join, compute the Euclidean distance and take the minimum, rounding correctly in PostgreSQL.',
    assumptions: ['No two pads share both coordinates.', 'Rounding is ordinary half-up rounding of the true distance to two decimals.', 'With fewer than two pads the answer is a single NULL.'],
    intuition: 'Measure every pair with Pythagoras, then keep the smallest measurement.',
    construction: ['Read point_2d twice as p1 and p2.', 'Keep pairs where p1 comes before p2 in (x, y) order.', 'Compute sqrt(dx² + dy²).', 'Take MIN, cast to numeric and round to 2.'],
    processing: 'FROM point_2d p1 → JOIN point_2d p2 ON the ordering → MIN over every pair (no GROUP BY) → ::numeric → ROUND → SELECT.',
    complexity: 'O(n²) pairs from the self-join; each distance is constant work.',
    mistakes: ['Ordering pairs by x only, which never compares pads in the same column.', 'Rounding a double precision value directly.', 'Letting a pad meet itself and getting 0.'],
    hints: ['Which pairs does p1.x < p2.x leave out?', 'What type does SQRT return, and which ROUND accepts it?'],
    edgeCases: ['Pads in the same column or row.', 'Negative coordinates.', 'A single pad: NULL.'],
    postgresNotes: ['PostgreSQL ROUND(x, n) needs a numeric argument: cast the double precision distance to numeric first; MySQL rounds doubles directly.', 'POWER and SQRT exist in both, and both return double precision.'],
    practice: 'Return the two pads that form the closest pair as well as the distance.',
  },
};
