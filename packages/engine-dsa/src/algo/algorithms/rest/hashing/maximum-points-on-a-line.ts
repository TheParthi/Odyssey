import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Pt = [number, number];

interface In {
  readonly points: Pt[];
}

const MAX_PTS = 8;
const LIM = 5;

const header = solveNote(
  'returns the largest number of the given points that lie together on one straight line',
  'points, a list of [x, y] pairs',
  'A plain function fits: the points go in and one count comes out.',
  'Geometry counting questions: collinear stars, aligned sensors, points sharing a direction.',
);

function parsePoints(raw: string | undefined): Parsed<In> {
  const items = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (items.length === 0) return err('points', 'Enter at least one point as "x y", one per line (or separated by ;).');
  if (items.length > MAX_PTS) return err('points', `${S(items.length)} points is over the limit of ${S(MAX_PTS)}.`);
  const points: Pt[] = [];
  const seen = new Set<string>();
  for (const [k, item] of items.entries()) {
    const parts = item.split(/[\s,]+/).filter((p) => p.length > 0);
    const at = `Point ${S(k + 1)} ("${item}")`;
    if (parts.length !== 2) return err('points', `${at} needs exactly two numbers, x and y.`);
    const [xs, ys] = parts as [string, string];
    if (!/^-?\d+$/.test(xs) || !/^-?\d+$/.test(ys)) return err('points', `${at}: x and y must be whole numbers.`);
    const x = Number(xs);
    const y = Number(ys);
    if (Math.abs(x) > LIM || Math.abs(y) > LIM) return err('points', `${at}: x and y must be between -${S(LIM)} and ${S(LIM)}.`);
    const key = `${S(x)},${S(y)}`;
    if (seen.has(key)) return err('points', `${at} repeats an earlier point; every point must be different.`);
    seen.add(key);
    points.push([x, y]);
  }
  return { ok: true, input: { points } };
}

/** The plane from -LIM to LIM, each point shown by its index; i (and j) lit, k shaded. */
function plane(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const size = 2 * LIM + 1;
  const cells = Array.from({ length: size }, () => Array.from({ length: size }, () => '·'));
  const tones = Array.from({ length: size }, () => Array.from({ length: size }, (): 'plain' | 'on' | 'done' | 'muted' => 'muted'));
  const idx = (name: string): number => {
    const val = v[name];
    return typeof val === 'number' && val < input.points.length ? val : -1;
  };
  const i = idx('i');
  const j = idx('j');
  const k = idx('k');
  input.points.forEach(([x, y], n) => {
    const row = LIM - y;
    const col = x + LIM;
    const line = cells[row];
    const toneRow = tones[row];
    if (line === undefined || toneRow === undefined) return;
    line[col] = S(n);
    toneRow[col] = n === i || n === j ? 'on' : n === k ? 'done' : 'plain';
  });
  return gridViz(cells, {
    tones,
    rowLabels: Array.from({ length: size }, (_, r) => `y ${S(LIM - r)}`),
    colLabels: Array.from({ length: size }, (_, c) => S(c - LIM)),
    depsLabel: 'each point is shown by its index; lit: the points defining the line (i, j); shaded: the point being tested (k)',
  });
}

export const maximumPointsOnALine = problem<In, number>({
  id: 'maximum-points-on-a-line',
  title: 'Maximum Points on a Line',
  source: restCredit(215, 'Maximum Points on a Line', [tufPage('maximum-points-on-a-line', 'Maximum Points on a Line')]),
  family: 'hashing',
  catalogueIds: ['t0215'],
  fields: [
    {
      name: 'points',
      label: 'Points',
      hint: `One point per line (or separated by ;) as "x y". x and y are whole numbers from -${S(LIM)} to ${S(LIM)}; no point repeated. 1 to ${S(MAX_PTS)} points.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_PTS)} different points with coordinates from -${S(LIM)} to ${S(LIM)}. (The original allows 500 points with coordinates up to ±10⁴; the small plane keeps every point visible. Points are taken to be distinct.)`,
  parse: (raw) => parsePoints(raw['points']),
  oracle({ points }) {
    if (points.length <= 2) return points.length;
    let most = 2;
    for (const [ax, ay] of points) {
      for (const [bx, by] of points) {
        if (ax === bx && ay === by) continue;
        const on = points.filter(([px, py]) => (bx - ax) * (py - ay) === (by - ay) * (px - ax)).length;
        most = Math.max(most, on);
      }
    }
    return most;
  },
  format: (o) => S(o),
  pic: (v, input) => plane(v, input),
  brute: {
    name: 'Every pair defines a line; count the points on it',
    idea: 'Any line through two or more points is fixed by two of them. For every pair (i, j), test every point k with the cross product: k is on line i–j exactly when (j − i) × (k − i) is zero. Keep the largest count. Three nested loops make it O(n³).',
    watch: ['i', 'j', 'dx', 'dy', 'k', 'cross', 'count', 'best'],
    listing: `function solve({ points }) {
  let best = 1;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const dx = points[j][0] - points[i][0];
      const dy = points[j][1] - points[i][1];
      let count = 0;
      for (let k = 0; k < points.length; k++) {
        const cross = dx * (points[k][1] - points[i][1]) - dy * (points[k][0] - points[i][0]);
        if (cross === 0) {
          count++;
        }
      }
      best = Math.max(best, count);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 1.', 'There is at least one point, and one point alone always lies on a line.', 'If no pair exists the loops do nothing and 1 is returned.', 'Starting at 0 would be wrong for a single point.', 'Seeding a running maximum with the smallest possible answer.'),
      N(3, 'Picks the first point i of the pair.', 'Every line through two points has some lowest-index point among them.', 'i runs over every index.', 'Stopping i at the second-to-last index saves one empty pass.', 'The outer loop of an all-pairs search.'),
      N(4, 'Picks the second point j, always after i.', 'Each unordered pair is tried once and a point is never paired with itself.', 'j runs from i + 1 to the last index.', 'Starting j at 0 would try each line twice.', 'Enumerating unordered pairs.'),
      N(5, 'Computes dx, the x-step from point i to point j.', 'The direction of the line is the step from i to j.', 'Subtracts the x of i from the x of j.', 'Using a slope dy/dx would need a special case for vertical lines.', 'Describing a line by a direction vector.'),
      N(6, 'Computes dy, the y-step from point i to point j.', 'Together with dx it gives the line\'s direction.', 'Subtracts the y of i from the y of j.', 'A division would bring floating-point error; this stays in whole numbers.', 'Describing a line by a direction vector.'),
      N(7, 'Starts the count of points on line i–j at zero.', 'Every point, including i and j themselves, is about to be tested.', 'A fresh counter for each pair.', 'Starting at 2 and skipping i and j saves two tests but adds checks.', 'Counting with a running tally.'),
      N(8, 'Picks a point k to test against line i–j.', 'Any point may lie on the line.', 'k runs over every index, including i and j.', 'Testing only k > j would miss points before i that are on the line.', 'Checking every candidate against a rule.'),
      N(9, 'Computes the cross product of (dx, dy) and the step from i to k.', 'It is zero exactly when k lies on the line through i and j.', 'dx·(yk − yi) − dy·(xk − xi), all whole numbers, so the test is exact.', 'Comparing slopes as fractions would fail for vertical lines and round badly.', 'The standard exact collinearity test.'),
      N(10, 'Checks whether k is on the line.', 'Only points on the line add to its count.', 'A zero cross product means the three points are in a straight line.', 'An area-of-triangle test is the same formula, halved.', 'Filtering points by a geometric test.'),
      N(11, 'Adds one to the count for line i–j.', 'Another point lies on this line.', 'count grows by one.', 'Collecting the indices would also show which points they are.', 'Tallying matches.'),
      N(14, 'Keeps the larger of best and this line\'s count.', 'The answer is the most crowded line over all pairs.', 'Math.max returns the bigger number.', 'An if (count > best) assignment does the same.', 'Updating a running maximum.'),
      N(17, 'Returns the largest count found.', 'Every line through two points has been measured.', 'best is 1 when there was only one point.', 'Returning the pair too would need it stored when best changes.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'About n²/2 pairs, and for each pair all n points are tested; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Fix one point, group the others by reduced direction',
    idea: 'All lines through point i are told apart by their direction. Reduce each step (dx, dy) from i to a later point j by their gcd and give it one sign, so equal directions get equal keys. A hash map counts points per key; the biggest group plus point i is the best line through i.',
    watch: ['i', 'slopes', 'j', 'dx', 'dy', 'g', 'key', 'count', 'best', 'a', 'b'],
    listing: `function solve({ points }) {
  let best = 1;
  for (let i = 0; i < points.length; i++) {
    const slopes = new Map();
    for (let j = i + 1; j < points.length; j++) {
      let dx = points[j][0] - points[i][0];
      let dy = points[j][1] - points[i][1];
      const g = gcd(Math.abs(dx), Math.abs(dy));
      dx = dx / g;
      dy = dy / g;
      if (dx < 0 || (dx === 0 && dy < 0)) {
        dx = -dx;
        dy = -dy;
      }
      const key = dx + '/' + dy;
      const count = (slopes.get(key) ?? 1) + 1;
      slopes.set(key, count);
      best = Math.max(best, count);
    }
  }
  return best;
}
function gcd(a, b) {
  while (b !== 0) {
    [a, b] = [b, a % b];
  }
  return a;
}`,
    notes: [
      header,
      N(2, 'Starts best at 1.', 'One point alone is on a line, and there is always at least one point.', 'If there is no pair the loops do nothing and 1 is returned.', 'Starting at 0 would be wrong for a single point.', 'Seeding a running maximum with the smallest possible answer.'),
      N(3, 'Picks the anchor point i.', 'Every line with two or more points has a lowest-index point; anchoring there finds it.', 'i runs over every index.', 'Anchoring on every point and looking at all others also works, with twice the work.', 'Fixing one end of a pair.'),
      N(4, 'Starts an empty map slopes from direction key to point count.', 'Lines through i are told apart only by direction, so one map per anchor is enough.', 'A new Map for each i; the old one is dropped.', 'Sorting the directions and counting runs would cost O(n log n) per anchor.', 'Grouping items by a computed key.'),
      N(5, 'Picks a later point j to group by its direction from i.', 'Points before i were already handled when they were the anchor.', 'j runs from i + 1 to the last index.', 'Starting j at 0 repeats lines already counted.', 'Enumerating pairs from one anchor.'),
      N(6, 'Computes dx, the x-step from i to j.', 'The direction of line i–j is (dx, dy).', 'Subtracts x of i from x of j; let, because it is reduced next.', 'A slope dy/dx as a float breaks on vertical lines and rounds.', 'Describing a line by a direction vector.'),
      N(7, 'Computes dy, the y-step from i to j.', 'With dx it gives the direction.', 'Subtracts y of i from y of j.', 'Keeping whole numbers keeps the comparison exact.', 'Describing a line by a direction vector.'),
      N(8, 'Finds g, the greatest common divisor of |dx| and |dy|.', 'Steps like (2, 4) and (1, 2) point the same way; dividing by g makes them equal.', 'Calls the gcd helper below; g is never 0 because the points are different.', 'Storing the fraction as a float would merge directions only up to rounding.', 'Normalising a fraction to lowest terms.'),
      N(9, 'Divides dx by g.', 'Brings the direction to lowest terms.', 'g divides dx exactly, so the result is whole.', 'Integer division with Math.trunc gives the same result here.', 'Reducing a fraction.'),
      N(10, 'Divides dy by g.', 'Completes the reduced direction.', 'g divides dy exactly too.', 'Skipping this would leave (2, 4) and (1, 2) apart.', 'Reducing a fraction.'),
      N(11, 'Checks whether the direction points "backwards" (left, or straight down).', '(1, -2) and (-1, 2) are the same line; one sign rule makes their keys equal.', 'Flip when dx is negative, or dx is 0 and dy is negative.', 'Forcing dy positive instead is an equally good rule.', 'Choosing one canonical form for equal objects.'),
      N(12, 'Flips the sign of dx.', 'The direction now points to the right (or straight up).', 'Negation; a zero dx becomes -0, which prints as 0.', 'Multiplying by -1 does the same.', 'Canonicalising a direction.'),
      N(13, 'Flips the sign of dy to match.', 'Both parts must flip together to keep the same line.', 'Negation of dy, the y part of the step.', 'Flipping only one part would describe a different line.', 'Canonicalising a direction.'),
      N(15, 'Builds the text key for the reduced direction, such as "1/2".', 'A Map compares arrays by identity, so the pair is turned into a string.', 'Joins dx and dy with a slash.', 'A number key like dx * 100 + dy works only for small coordinates.', 'Turning a compound key into a hashable value.'),
      N(16, 'Works out how many points line i–j now holds.', 'A new direction holds i and j, so 2; a known one gains j.', 'get returns the stored count or undefined; ?? 1 makes a new key start from i alone.', 'Storing counts without i and adding 1 at the end works too.', 'Counting with a hash map and a default.'),
      N(17, 'Stores the new count under the key.', 'Later points with the same direction must see it.', 'set overwrites the old count.', 'A plain object keyed by string works the same.', 'Updating a frequency map.'),
      N(18, 'Keeps the larger of best and this count.', 'The answer is the fullest line over all anchors.', 'Math.max returns the bigger number.', 'Taking the map\'s maximum after the j loop gives the same.', 'Updating a running maximum.'),
      N(21, 'Returns the largest count found.', 'Every line through two points was grouped under its lowest-index point.', 'best stays 1 for a single point.', 'Returning the direction too would need it stored with best.', 'The end of a grouping search.'),
      N(23, 'Declares gcd(a, b), the greatest common divisor.', 'Directions are reduced by it so equal directions get one key.', 'Called with two non-negative whole numbers, not both zero.', 'A recursive version is shorter but adds call frames.', 'Reducing fractions; Euclid\'s algorithm.'),
      N(24, 'Repeats while b is not zero.', 'When b reaches zero, a holds the gcd.', 'Each pass shrinks b, and quickly: the numbers at least halve every two passes.', 'Subtracting instead of taking remainders is much slower.', 'The repeating step of Euclid\'s algorithm.'),
      N(25, 'Replaces (a, b) with (b, a mod b).', 'Any common divisor of a and b also divides a mod b, so the gcd is unchanged.', 'Array destructuring swaps in both new values at once.', 'A temporary variable does the same in three lines.', 'One step of Euclid\'s algorithm.'),
      N(27, 'Returns a, the greatest common divisor.', 'b is zero, so a is the last non-zero remainder.', 'gcd(5, 0) is 5, so a lone non-zero part reduces to 1.', 'Returning b would always give 0.', 'The end of Euclid\'s algorithm.'),
    ],
    complexity: { time: 'O(n² log C)', space: 'O(n)', reason: 'About n²/2 pairs, each with one gcd of O(log C) steps (C the coordinate range) and one map update; one map holds at most n keys at a time.' },
  },
  teaching: {
    statement: 'You are given distinct points on a flat plane, each as whole-number coordinates (x, y). Find the largest number of these points that lie together on one straight line. Any line counts: horizontal, vertical or slanted.',
    inputFormat: 'points: one point per line as "x y"; coordinates may be negative.',
    outputFormat: 'One number: the most points found on any single straight line.',
    intuition: 'A line with two or more points is fixed by its lowest-index point and a direction. From each anchor, points on the same line share the same direction, so counting directions in a hash map counts lines. Reducing the direction with gcd and fixing its sign makes equal directions equal keys, with no floating point.',
    bruteForce: 'For every pair of points, test every point with the cross product: O(n³) time, O(1) memory.',
    optimal: 'For each anchor, group later points by reduced direction in a hash map: O(n² log C) time, O(n) memory.',
    edgeCases: ['One point → the answer is 1.', 'Two points → always 2, since any two points make a line.', 'Vertical lines (dx = 0) and horizontal lines (dy = 0) must not break the slope.', 'Negative coordinates: directions like (-1, 2) and (1, -2) are the same line.'],
    mistakes: ['Storing the slope as a float dy/dx: vertical lines divide by zero and close slopes round together.', 'Not normalising the sign, so (1, -2) and (-1, 2) become different keys.', 'Forgetting to count the anchor point itself (answers one too small).', 'Returning 0 instead of 1 for a single point.'],
    hints: ['If you fix one point, what tells two lines through it apart?', 'How can you compare the directions (2, 4) and (-1, -2) exactly, without dividing?'],
    interview: 'Ask whether points may repeat (duplicates join every line through that spot and need their own counter). Start from the O(n³) cross-product check, then the per-anchor hash map of reduced directions; explain gcd reduction and the sign rule clearly, since that is where most bugs are.',
  },
  examples: [
    { name: 'Slanted line beats the rest', raw: { points: '-3 -2\n-1 -1\n1 0\n3 1\n0 3\n2 -4' }, why: 'Four points share the direction (2, 1); the other two are off it, so the answer is 4.' },
    { name: 'Single point', raw: { points: '4 -5' }, why: 'The smallest case: one point is a line of one.' },
    { name: 'Vertical, horizontal and mirrored directions', raw: { points: '2 -3\n2 0\n2 4\n-1 0\n5 0\n4 -2\n0 2' }, why: 'Three points on x = 2 and three on y = 0 tie; several steps have a negative dx and must be flipped so equal directions share one key.' },
    { name: 'No three in a row', raw: { points: '0 0\n1 2\n3 1' }, why: 'Every line holds only two points, so the answer is 2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.25 ? MAX_PTS : MAX_PTS - 3);
    const span = rand() < 0.5 ? 2 : LIM;
    const seen = new Set<string>();
    const lines: string[] = [];
    for (let t = 0; t < 60 && lines.length < n; t++) {
      const x = randInt(rand, -span, span);
      const y = randInt(rand, -span, span);
      const key = `${S(x)} ${S(y)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      lines.push(key);
    }
    return { points: lines.join('\n') };
  },
});
