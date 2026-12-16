import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly points: number[][];
}

const header = solveNote(
  'returns true when every given point lies on one straight line, otherwise false',
  'points',
  'A plain function is enough; the checks only need a few numbers at a time.',
  'Geometry checks such as "are these readings on one line" or collinearity tests in graphics.',
);

const LIM = 10000;

function parsePoints(raw: string | undefined): Parsed<number[][]> {
  const text = (raw ?? '').trim();
  if (text === '') return err('points', 'Enter at least two points as "x y", separated by semicolons.');
  const parts = text.split(/[;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  const out: number[][] = [];
  for (const part of parts) {
    const xy = part.split(/[\s,]+/);
    if (xy.length !== 2 || !xy.every((t) => /^-?\d+$/.test(t))) return err('points', `"${part}" should be two whole numbers "x y".`);
    const [x, y] = xy.map(Number) as [number, number];
    if (Math.abs(x) > LIM || Math.abs(y) > LIM) return err('points', `"${part}" has a coordinate outside -10000 to 10000.`);
    if (out.some(([a, b]) => a === x && b === y)) return err('points', `The point (${S(x)}, ${S(y)}) appears twice; points must be different.`);
    out.push([x, y]);
  }
  if (out.length < 2) return err('points', 'Enter at least 2 points.');
  if (out.length > 8) return err('points', `${S(out.length)} points is over the limit of 8.`);
  return { ok: true, input: out };
}

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

/** The direction from p to q, reduced and with a fixed sign, as text. */
function direction(p: number[], q: number[]): string {
  let dx = (q[0] ?? 0) - (p[0] ?? 0);
  let dy = (q[1] ?? 0) - (p[1] ?? 0);
  const g = gcd(dx, dy);
  dx /= g;
  dy /= g;
  if (dx < 0 || (dx === 0 && dy < 0)) {
    dx = -dx;
    dy = -dy;
  }
  return `${S(dx)}/${S(dy)}`;
}

function pointsPic(points: number[][], hot: number[]): Viz {
  const cells = [points.map((p) => S(p[0])), points.map((p) => S(p[1]))];
  const tones = [0, 1].map(() => points.map((_, k): 'on' | 'plain' => (hot.includes(k) ? 'on' : 'plain')));
  return gridViz(cells, { rowLabels: ['x', 'y'], colLabels: points.map((_, k) => `p${S(k)}`), tones, depsLabel: 'points being compared' });
}

export const checkIfPointsLieOnAStraightLine = problem<In, boolean>({
  id: 'check-if-points-lie-on-a-straight-line',
  title: 'Check if Points Lie on a Straight Line',
  source: restCredit(1352, 'Check if Points Lie on a Straight Line', [
    page('TakeUForward practice page: "Check if Points Lie on a Straight Line"', 'https://takeuforward.org/practice/dsa/check-if-points-lie-on-a-straight-line'),
  ]),
  family: 'math',
  catalogueIds: ['t1352'],
  fields: [{ name: 'points', label: 'Points', hint: 'Pairs "x y" separated by semicolons, e.g. 0 1; 2 5. 2 to 8 different points, coordinates -10000 to 10000.' }],
  limits: '2–8 different points, coordinates from -10000 to 10000. (The original allows up to 1000 points; eight keep every comparison visible.)',
  parse(raw): Parsed<In> {
    const p = parsePoints(raw['points']);
    if (!p.ok) return p;
    return { ok: true, input: { points: p.input } };
  },
  oracle({ points }) {
    const first = points[0] ?? [0, 0];
    const want = direction(first, points[1] ?? [0, 0]);
    return points.slice(2).every((q) => direction(first, q) === want);
  },
  format: (o) => (o ? 'true' : 'false'),
  pic(v, input) {
    const hot: number[] = [];
    for (const name of ['i', 'j', 'k']) if (typeof v[name] === 'number' && v[name] < input.points.length) hot.push(v[name]);
    if (typeof v['dx'] === 'number') hot.push(0, 1);
    return pointsPic(input.points, hot);
  },
  brute: {
    name: 'Test every triple of points',
    idea: 'Three points lie on one line exactly when the cross product of the two vectors from the first point is 0. Checking every triple i < j < k answers the question directly, at the cost of about n³/6 checks.',
    watch: ['n', 'i', 'j', 'k', 'cross'],
    listing: `function solve({ points }) {
  const n = points.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        const cross = (points[j][0] - points[i][0]) * (points[k][1] - points[i][1]) - (points[j][1] - points[i][1]) * (points[k][0] - points[i][0]);
        if (cross !== 0) {
          return false;
        }
      }
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Stores the number of points as n.', 'The three loops all stop at n, so naming it keeps them readable.', 'points.length read once into a constant.', 'Reading points.length in each loop gives the same result.', 'Any nested-loop search over one list.'),
      N(3, 'Chooses the first point i of a triple.', 'Every triple needs a smallest index, and i takes each one in turn.', 'i runs over every index from 0 up to n - 1.', 'Fixing i = 0 forever is the faster idea used by the optimal version.', 'The outer loop of an all-triples search.'),
      N(4, 'Chooses the second point j, after i.', 'Starting after i lists each unordered triple once.', 'j runs from i + 1 to n - 1.', 'Starting at 0 would repeat triples in other orders.', 'Enumerating combinations without repeats.'),
      N(5, 'Chooses the third point k, after j.', 'k completes the triple i < j < k.', 'k runs from j + 1 to n - 1; with only two points it never runs.', 'Any order works as long as each triple is tested once.', 'The innermost loop of a three-way enumeration.'),
      N(6, 'Computes the cross product of vectors i→j and i→k.', 'It is zero exactly when the three points are on one line.', '(xj - xi)(yk - yi) - (yj - yi)(xk - xi), using only whole numbers.', 'Comparing slopes with division fails on vertical lines and invites rounding.', 'Any orientation or collinearity test in geometry.'),
      N(7, 'Checks whether this triple bends away from a line.', 'One bent triple is enough to prove the points are not collinear.', 'A non-zero cross product means a left or right turn.', 'Collecting all bad triples would only matter if we had to list them.', 'Early exit on the first counter-example.'),
      N(8, 'Returns false because a triple is not on one line.', 'If three of the points disagree, all of them cannot share a line.', 'The function stops at once; later triples are not needed.', 'Setting a flag and breaking three loops is clumsier.', 'Answering a "for all" question the moment it fails.'),
      N(13, 'Returns true after every triple passed.', 'No triple bends, so every point lies on the same line.', 'Two points alone reach here directly, since two points always make a line.', 'Returning the line equation would answer a different question.', 'The end of an exhaustive check that found no counter-example.'),
    ],
    complexity: { time: 'O(n^3)', space: 'O(1)', reason: 'Three nested loops visit n(n - 1)(n - 2)/6 triples; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Compare every point with the first two',
    idea: 'The first two points already fix the only possible line. Keep the direction from point 0 to point 1, then each other point must give a zero cross product with that direction. One pass, no division.',
    watch: ['x0', 'y0', 'dx', 'dy', 'k', 'cross'],
    listing: `function solve({ points }) {
  const [x0, y0] = points[0];
  const dx = points[1][0] - x0;
  const dy = points[1][1] - y0;
  for (let k = 2; k < points.length; k++) {
    const cross = dx * (points[k][1] - y0) - dy * (points[k][0] - x0);
    if (cross !== 0) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Takes the first point as the anchor (x0, y0).', 'Every vector below starts from this point, so the line passes through it.', 'Array destructuring pulls x and y out of points[0].', 'Any of the points could be the anchor; the first is simplest.', 'Fixing a reference point before comparing directions.'),
      N(3, 'Stores the x-step from the anchor to the second point.', 'Together with dy it is the direction of the only possible line.', 'points[1][0] - x0; the points are distinct, so dx and dy are not both zero.', 'Reducing dx/dy by their gcd is not needed for the cross product test.', 'Building a direction vector from two points.'),
      N(4, 'Stores the y-step from the anchor to the second point.', 'It is the other half of the line direction.', 'points[1][1] - y0.', 'A slope dy / dx would break when dx is 0 (a vertical line).', 'Building a direction vector from two points.'),
      N(5, 'Walks every remaining point k from index 2 on.', 'Points 0 and 1 define the line, so only the others need checking.', 'k starts at 2; for exactly two points the loop does not run.', 'Starting at 1 would just test point 1 against itself, giving 0.', 'A single pass that checks each item against a fixed rule.'),
      N(6, 'Computes the cross product of the line direction and anchor→k.', 'It is zero exactly when point k is on the line through points 0 and 1.', 'dx·(yk - y0) - dy·(xk - x0), whole numbers only.', 'Comparing fractions would need care with zero denominators.', 'A collinearity test against a known direction.'),
      N(7, 'Checks whether point k is off the line.', 'One stray point settles the answer as false.', 'A non-zero cross product means k sits to one side.', 'Counting stray points is unnecessary for a yes/no answer.', 'Early exit in a "for all" check.'),
      N(8, 'Returns false because point k is off the line.', 'All points cannot share a line if this one misses it.', 'The function stops immediately.', 'Breaking and returning a flag later does the same with more code.', 'Answering a "for all" question on the first failure.'),
      N(11, 'Returns true after every point passed.', 'Each point lies on the line through the first two.', 'With two points the loop was skipped and the answer is true.', 'Returning the direction too would describe the line.', 'The end of a one-pass check.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each point after the first two gets one cross product; only a handful of numbers are stored.' },
  },
  teaching: {
    statement: 'You are given a list of distinct points on a flat plane, each with whole-number coordinates x and y. Decide whether a single straight line passes through all of them.',
    inputFormat: 'points: a list of at least two different pairs [x, y].',
    outputFormat: 'true if all points are on one straight line, otherwise false.',
    intuition: 'Two distinct points fix exactly one line. So the first two points decide the line, and every other point just has to lie on it. Whether a point is on the line is a cross-product test, which needs no division and works for vertical lines too.',
    bruteForce: 'Check every triple of points with a cross product and fail on the first bent one: O(n³) time, O(1) memory.',
    optimal: 'Use the first two points as the line and check each remaining point once with a cross product: O(n) time, O(1) memory.',
    edgeCases: ['Exactly two points → always true.', 'A vertical line (all x equal) → slopes would divide by zero, the cross product does not care.', 'Negative coordinates → the differences still work, nothing special is needed.', 'Points listed out of order along the line → still true.'],
    mistakes: ['Computing slopes with division, which fails on vertical lines and can suffer from rounding.', 'Using the slope between consecutive points only after sorting, and forgetting the sort.', 'Overflowing 32-bit integers on much larger coordinates (here products stay below about 4·10^8).'],
    hints: ['How many points do you need to pin down a line?', 'How can you test "same direction" without dividing?'],
    interview: 'Mention the division-by-zero trap of slopes first, then the cross product test. State that two points fix the line, so one pass is enough: O(n) time and O(1) memory.',
  },
  examples: [
    { name: 'Points on a rising line', raw: { points: '0 1; 2 5; -1 -1; 3 7' }, why: 'Every point fits y = 2x + 1, including a negative one, so the answer is true.' },
    { name: 'One point off the line', raw: { points: '1 1; 3 3; 4 5; 6 6' }, why: 'The third point breaks the line, so the check stops early with false.' },
    { name: 'Two points', raw: { points: '-5 2; 7 -3' }, why: 'The smallest input: two points always share a line and no loop body runs.' },
    { name: 'Vertical line', raw: { points: '4 -2; 4 9; 4 0' }, why: 'All x are equal; a slope would divide by zero but the cross product handles it.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 8);
    const pts: number[][] = [];
    const onLine = rand() < 0.5;
    const ax = randInt(rand, -20, 20);
    const ay = randInt(rand, -20, 20);
    const dx = randInt(rand, -3, 3);
    const dy = dx === 0 ? randInt(rand, 1, 3) : randInt(rand, -3, 3);
    let t = -6;
    while (pts.length < n) {
      const off = !onLine && pts.length === n - 1 && n > 2 ? randInt(rand, 0, 2) : 0;
      const p = [ax + t * dx + off, ay + t * dy];
      if (!pts.some(([a, b]) => a === p[0] && b === p[1])) pts.push(p);
      t += randInt(rand, 1, 2);
    }
    return { points: pts.map((p) => p.join(' ')).join('; ') };
  },
});
