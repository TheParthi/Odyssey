import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface QuadInput {
  /** Square region: lower-left corner and side length. */
  readonly x0: number;
  readonly y0: number;
  readonly size: number;
  /** A quadrant holding more points than this splits, unless it is at maxDepth. */
  readonly capacity: number;
  readonly maxDepth: number;
  readonly points: ReadonlyArray<readonly [number, number]>;
}

export interface QuadOutput {
  readonly leaves: number;
  readonly nonEmptyLeaves: number;
  readonly depth: number;
  /** Leaves above capacity because they hit maxDepth. */
  readonly overfull: number;
}

export function solve(input: QuadInput, rec: Recorder): QuadOutput {
  const { x0, y0, size, capacity, maxDepth } = input;
  if (!(size > 0) || !Number.isInteger(capacity) || capacity < 1 || !Number.isInteger(maxDepth) || maxDepth < 0) throw new Error('size > 0, capacity ≥ 1 and maxDepth ≥ 0 are required');
  for (const [x, y] of input.points) if (x < x0 || x >= x0 + size || y < y0 || y >= y0 + size) throw new Error(`Point (${String(x)}, ${String(y)}) is outside the region`);
  const out = { leaves: 0, nonEmptyLeaves: 0, depth: 0, overfull: 0 };
  const build = (x: number, y: number, s: number, d: number, pts: ReadonlyArray<readonly [number, number]>): void => {
    if (pts.length <= capacity || d === maxDepth) {
      out.leaves++;
      if (pts.length > 0) out.nonEmptyLeaves++;
      if (pts.length > capacity) out.overfull++;
      out.depth = Math.max(out.depth, d);
      rec.step(`Leaf [${String(x)}, ${String(y)}] size ${String(s)} depth ${String(d)}: ${String(pts.length)} point(s)`, { ...out });
      return;
    }
    const h = s / 2;
    const mx = x + h;
    const my = y + h;
    rec.step(`Split [${String(x)}, ${String(y)}] size ${String(s)}: ${String(pts.length)} points > ${String(capacity)}`, { d });
    build(x, y, h, d + 1, pts.filter(([px, py]) => px < mx && py < my));
    build(mx, y, h, d + 1, pts.filter(([px, py]) => px >= mx && py < my));
    build(x, my, h, d + 1, pts.filter(([px, py]) => px < mx && py >= my));
    build(mx, my, h, d + 1, pts.filter(([px, py]) => px >= mx && py >= my));
  };
  build(x0, y0, size, 0, input.points);
  return out;
}

export const p107: BankProblem<QuadInput, QuadOutput> = {
  id: 'sd-107',
  source: { number: 107, title: 'Count Quad-Tree Quadrants', section: 'Distributed Data Structures', topics: ['Quadtree', 'Spatial Indexing', 'Arrays'], difficulty: 'Medium', access: 'free' },
  credit: credit(107, 'Count Quad-Tree Quadrants', 'Distributed Data Structures'),
  statement:
    'Build a point quadtree over a square region: a quadrant with more than `capacity` points splits into four equal quadrants (points on a midline go east/north), unless it is already at maxDepth. Points must lie in [x0, x0 + size) × [y0, y0 + size). ' +
    'Return the number of leaf quadrants, how many hold points, the deepest leaf, and how many leaves exceed capacity.',
  scenario: 'A map service indexes restaurants. Dense city centres get small cells and empty countryside stays one large cell, so each cell holds a manageable number of places.',
  requirements: ['Split rule and midline rule as stated.', 'maxDepth stops splitting.', 'Reject points outside the region.'],
  constraints: ['Static build; no inserts or deletes afterwards.'],
  input: '{ x0, y0, size, capacity, maxDepth, points[] }',
  output: '{ leaves, nonEmptyLeaves, depth, overfull }',
  concepts: ['adaptive spatial partitioning', 'recursion', 'depth limits', 'density-driven cells'],
  prerequisites: ['Recursion', 'Problem 105'],
  intuition: 'Split only where it is crowded. The tree is deep in dense areas and shallow elsewhere.',
  algorithm: ['If points ≤ capacity or at maxDepth: leaf.', 'Otherwise split into four by the midpoints and recurse.'],
  pseudocode: ['build(cell, d, pts):', '  if |pts| <= cap or d == maxDepth: leaf', '  else for q in quadrants(cell): build(q, d+1, pts in q)'],
  solve,
  code: [
    { src: 'if (pts.length <= capacity || d === maxDepth) {', what: 'The leaf rule.', why: 'Stops when small enough — or when splitting can no longer help.', how: 'Two stopping conditions.' },
    { src: 'if (pts.length > capacity) out.overfull++;', what: 'Counts leaves forced by the depth limit.', why: 'Identical points can never be separated; without maxDepth recursion would never end.', how: 'Only possible at maxDepth.' },
    { src: 'const h = s / 2;', what: 'Half the side.', why: 'Each child covers a quarter of the area.', how: 'Midpoints are x + h, y + h.' },
    { src: 'build(mx, my, h, d + 1, pts.filter(([px, py]) => px >= mx && py >= my));', what: 'The north-east child.', why: 'Midline points go east/north so each point has exactly one home.', how: 'Half-open intervals.', alternative: 'An R-tree (problem 108) groups by bounding boxes instead of fixed quadrants.' },
  ],
  sample: { x0: 0, y0: 0, size: 8, capacity: 1, maxDepth: 3, points: [[1, 1], [2, 2], [6, 6], [7, 1]] },
  cases: [
    { name: 'four points', kind: 'example', input: { x0: 0, y0: 0, size: 8, capacity: 1, maxDepth: 3, points: [[1, 1], [2, 2], [6, 6], [7, 1]] }, expected: { leaves: 7, nonEmptyLeaves: 4, depth: 2, overfull: 0 }, why: 'Root splits; the south-west quadrant splits once more.' },
    { name: 'no points', kind: 'edge', input: { x0: 0, y0: 0, size: 8, capacity: 1, maxDepth: 3, points: [] }, expected: { leaves: 1, nonEmptyLeaves: 0, depth: 0, overfull: 0 }, why: 'The root is a leaf.' },
    { name: 'duplicate points', kind: 'failure', input: { x0: 0, y0: 0, size: 8, capacity: 1, maxDepth: 2, points: [[1, 1], [1, 1]] }, expected: { leaves: 7, nonEmptyLeaves: 1, depth: 2, overfull: 1 }, why: 'They can never be separated; only maxDepth stops the splitting.' },
  ],
  invalid: [{ name: 'point on the far edge', input: { x0: 0, y0: 0, size: 8, capacity: 1, maxDepth: 3, points: [[8, 0]] }, error: 'outside the region', why: 'The region is half-open.' }],
  failureScenarios: ['Many identical locations (a stadium) make an overfull leaf (the failure case).', 'Without a depth limit the recursion never ends.'],
  alternatives: [
    { name: 'Geohash grid', tradeoff: 'Fixed cells, simple keys; uneven load.' },
    { name: 'R-tree', tradeoff: 'Handles rectangles; more complex balancing.' },
  ],
  complexity: { time: 'O(n × depth)', space: 'O(leaves + n)', note: '' },
  mistakes: ['Points on a midline placed in two quadrants.', 'No depth limit.', 'Splitting even when under capacity.'],
  hints: ['Does the root need to split?', 'Which quadrant gets each point?', 'Which children need to split again?'],
  practice: ['Add (3, 3) to the example and recount.', 'Return the leaf containing a query point.'],
  assessment: [
    { competency: 'predictive', prompt: 'One split of the root. How many leaves at least?', options: ['4', '1', '5'], answer: 0, why: 'Four children.' },
    { competency: 'conceptual', prompt: 'Why does a quadtree need a maximum depth?', answer: 'Identical or extremely close points can never be separated, so splitting would continue forever.', why: 'Termination.' },
  ],
};
