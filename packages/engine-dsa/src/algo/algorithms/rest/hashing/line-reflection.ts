import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly points: number[][];
}

const MAX_POINTS = 8;
const LIM = 20;

const header = solveNote(
  'tells whether one vertical line mirrors the set of points onto itself',
  'points, a list of [x, y] pairs',
  'A plain function fits: the points are only read and one yes/no answer comes back.',
  'Checking a drawing, a layout or a molecule picture for left–right symmetry.',
);

function parsePoints(raw: string | undefined): Parsed<In> {
  const items = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (items.length === 0) return err('points', 'Enter at least one point as "x y", one per line (or separated by ;).');
  if (items.length > MAX_POINTS) return err('points', `${S(items.length)} points is over the limit of ${S(MAX_POINTS)}.`);
  const points: number[][] = [];
  for (const item of items) {
    const parts = item.split(/[\s,]+/).filter((p) => p.length > 0);
    if (parts.length !== 2 || !parts.every((p) => /^-?\d+$/.test(p))) return err('points', `"${item}" should be two whole numbers: x y.`);
    const [x, y] = parts.map(Number) as [number, number];
    if (Math.abs(x) > LIM || Math.abs(y) > LIM) return err('points', `"${item}": coordinates must be from ${S(-LIM)} to ${S(LIM)}.`);
    points.push([x, y]);
  }
  return { ok: true, input: { points } };
}

/** Index of the first point equal to (x, y), or null. */
function indexOf(points: ReadonlyArray<ReadonlyArray<number>>, x: unknown, y: unknown): number | null {
  if (typeof x !== 'number' || typeof y !== 'number') return null;
  const k = points.findIndex((p) => p[0] === x && p[1] === y);
  return k < 0 ? null : k;
}

export const lineReflection = problem<In, boolean>({
  id: 'line-reflection',
  title: 'Line Reflection',
  source: restCredit(434, 'Line Reflection', [
    tufPage('line-reflection', 'Line Reflection'),
    doocs(356, 'Line Reflection'),
    page('Code360: "Line Reflection" (similar problem, not checked)', 'https://www.naukri.com/code360/problems/line-reflection_1467109', 'related'),
    leetcode('line-reflection', 356, 'Line Reflection'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0434'],
  fields: [
    {
      name: 'points',
      label: 'Points',
      hint: `One point per line (or separated by ;) as "x y" or "x, y". 1 to ${S(MAX_POINTS)} points, coordinates from ${S(-LIM)} to ${S(LIM)}. Repeats are allowed.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_POINTS)} points, coordinates from ${S(-LIM)} to ${S(LIM)}. (The original allows 10,000 points with coordinates up to ±100,000,000; a few points keep the check readable.)`,
  parse: (raw) => parsePoints(raw['points']),
  oracle({ points }) {
    const keys = new Set(points.map(([x, y]) => `${S(x)}:${S(y)}`));
    const xs = points.map(([x]) => x ?? 0);
    for (const a of xs) {
      for (const b of xs) {
        if (points.every(([x, y]) => keys.has(`${S(a + b - (x ?? 0))}:${S(y)}`))) return true;
      }
    }
    return false;
  },
  format: (o) => S(o),
  pic(v, input) {
    const seen = v['seen'] instanceof Set ? (v['seen'] as Set<string>) : new Set<string>();
    const table = [...seen].map((key) => [key, 'stored'] as const);
    const at = indexOf(input.points, v['x'], v['y']);
    const s = typeof v['s'] === 'number' ? v['s'] : null;
    const x = typeof v['x'] === 'number' ? v['x'] : null;
    const y = typeof v['y'] === 'number' ? v['y'] : null;
    const hot = s !== null && x !== null && y !== null ? `${S(s - x)},${S(y)}` : x !== null && y !== null ? `${S(x)},${S(y)}` : null;
    return hashViz(
      input.points.map((p) => p[0] ?? 0),
      table,
      at,
      hot,
      hot === null ? null : seen.has(hot),
    );
  },
  brute: {
    name: 'Find the line, then search for each mirror point',
    idea: 'If a mirror line exists it must sit halfway between the leftmost and the rightmost x, so s = minX + maxX is twice its position and the mirror of (x, y) is (s - x, y). Then, for every point, scan the whole list for its mirror. The scan makes it O(n²).',
    watch: ['minX', 'maxX', 's', 'x', 'y', 'x2', 'y2', 'found'],
    listing: `function solve({ points }) {
  let minX = points[0][0];
  let maxX = points[0][0];
  for (const [x] of points) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
  }
  const s = minX + maxX;
  for (const [x, y] of points) {
    let found = false;
    for (const [x2, y2] of points) {
      if (x2 === s - x && y2 === y) {
        found = true;
        break;
      }
    }
    if (!found) {
      return false;
    }
  }
  return true;
}`,
    pic(v, input) {
      const at = indexOf(input.points, v['x'], v['y']);
      const other = indexOf(input.points, v['x2'], v['y2']);
      const marks: Record<string, number> = {};
      if (at !== null) marks['p'] = at;
      if (other !== null) marks['q'] = other;
      return arrayViz(input.points.map((p) => p[0] ?? 0), { marks, highlight: Object.values(marks) });
    },
    notes: [
      header,
      N(2, 'Starts the smallest x at the first point\'s x.', 'The leftmost point fixes one end of the mirror\'s span.', 'Any real x works as a start; the loop below lowers it where needed.', 'Starting at Infinity also works but prints less clearly.', 'Starting a running minimum from the first element.'),
      N(3, 'Starts the largest x at the first point\'s x.', 'The rightmost point fixes the other end of the span.', 'The loop below raises it where needed.', 'Starting at -Infinity also works but prints less clearly.', 'Starting a running maximum from the first element.'),
      N(4, 'Takes the x of the next point.', 'Every point may be the leftmost or the rightmost.', 'Destructuring [x] reads only the first coordinate.', 'Sorting the points by x would find both ends at O(n log n).', 'A single pass for minimum and maximum.'),
      N(5, 'Lowers minX if this x is further left.', 'minX must end as the leftmost x of all points.', 'Math.min keeps the smaller value.', 'An if (x < minX) does the same.', 'Updating a running minimum.'),
      N(6, 'Raises maxX if this x is further right.', 'maxX must end as the rightmost x of all points.', 'Math.max keeps the larger value.', 'An if (x > maxX) does the same.', 'Updating a running maximum.'),
      N(8, 'Computes s, twice the x of the only possible mirror line.', 'The leftmost and rightmost points must mirror each other, so the line is at (minX + maxX) / 2.', 'Keeping the doubled value avoids halves: the mirror of x is s - x.', 'Using (minX + maxX) / 2 directly would bring in fractions like 0.5.', 'Fixing a symmetry axis from the extremes.'),
      N(9, 'Takes the next point (x, y) to check.', 'Every point must have its mirror in the set.', 'Destructuring gives its two coordinates.', 'Checking only half the points is not enough: each point needs its own mirror.', 'Checking a condition for every item.'),
      N(10, 'Assumes the mirror has not been found yet.', 'The scan below flips this once it finds the mirror.', 'A boolean flag that only ever turns true.', 'Array.some would hide the scan in one call.', 'An "exists" search with a flag.'),
      N(11, 'Takes a candidate point (x2, y2) from the whole list.', 'The mirror of (x, y) could be any point, even (x, y) itself.', 'for…of over all points, destructured.', 'A Set of points would make this lookup O(1), which is the optimal approach.', 'A linear search for a match.'),
      N(12, 'Checks whether (x2, y2) is the mirror of (x, y).', 'The mirror keeps y and moves x to s - x.', 'Both coordinates are compared; && stops at the first mismatch.', 'Comparing x2 + x with s is the same test written differently.', 'Testing one candidate against a target.'),
      N(13, 'Records that the mirror exists.', 'This point is fine; the next one can be checked.', 'The flag turns true.', 'Returning early from a helper would skip the flag.', 'Recording a successful search.'),
      N(14, 'Stops scanning for this point\'s mirror.', 'One mirror is enough.', 'break leaves only the inner loop.', 'Scanning on would only find duplicates.', 'Early exit from an "exists" search.'),
      N(17, 'Checks whether the mirror was missing.', 'One point without a mirror breaks the symmetry.', 'Reads the flag, still false if no candidate matched.', 'Counting matches would say the same.', 'Acting on the result of a search.'),
      N(18, 'Answers false: this point has no mirror.', 'No vertical line can work, because s was the only candidate.', 'return ends the check at once.', 'Checking the remaining points cannot change the answer.', 'Failing fast on the first counter-example.'),
      N(21, 'Answers true: every point has its mirror.', 'The line x = s / 2 maps the set onto itself.', 'Reached only when no point failed.', 'Returning s / 2 as well would also say where the line is.', 'The success ending of an "every item" check.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Finding the extremes is O(n); then each of the n points may scan all n points for its mirror. Only a few numbers are stored.' },
  },
  optimal: {
    name: 'Store the points in a set, then look up each mirror',
    idea: 'In one pass, put every point into a set as the text "x,y" and find the smallest and largest x. The mirror line is at (minX + maxX) / 2, so each point (x, y) needs the point (minX + maxX - x, y). A second pass looks every mirror up in the set in O(1).',
    watch: ['seen', 'minX', 'maxX', 's', 'x', 'y'],
    listing: `function solve({ points }) {
  const seen = new Set();
  let minX = points[0][0];
  let maxX = points[0][0];
  for (const [x, y] of points) {
    seen.add(x + ',' + y);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
  }
  const s = minX + maxX;
  for (const [x, y] of points) {
    if (!seen.has((s - x) + ',' + y)) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Creates the set of points written as "x,y".', 'Asking "is this point in the set?" must take O(1).', 'A Set of text keys; arrays cannot be compared by value inside a Set.', 'A Map from x to a set of y values works too, with two lookups.', 'Hashing composite values by turning them into text.'),
      N(3, 'Starts the smallest x at the first point\'s x.', 'The leftmost point fixes one end of the mirror\'s span.', 'The loop below lowers it where needed.', 'Starting at Infinity also works but prints less clearly.', 'Starting a running minimum from the first element.'),
      N(4, 'Starts the largest x at the first point\'s x.', 'The rightmost point fixes the other end of the span.', 'The loop below raises it where needed.', 'Starting at -Infinity also works but prints less clearly.', 'Starting a running maximum from the first element.'),
      N(5, 'Takes the next point (x, y).', 'Each point must be stored and may be an extreme.', 'Destructuring gives its two coordinates.', 'Two separate passes would read the list twice for no gain.', 'Doing several jobs in one pass.'),
      N(6, 'Stores the point as the text "x,y".', 'Its mirror will be looked up by the same text later.', 'The comma keeps (1, 23) and (12, 3) apart; repeats simply land on the same key.', 'Without a separator, different points could build the same key.', 'Building an unambiguous key from two numbers.'),
      N(7, 'Lowers minX if this x is further left.', 'minX must end as the leftmost x.', 'Math.min keeps the smaller value.', 'An if (x < minX) does the same.', 'Updating a running minimum.'),
      N(8, 'Raises maxX if this x is further right.', 'maxX must end as the rightmost x.', 'Math.max keeps the larger value.', 'An if (x > maxX) does the same.', 'Updating a running maximum.'),
      N(10, 'Computes s, twice the x of the only possible mirror line.', 'The leftmost and rightmost points must swap places, so the line is at (minX + maxX) / 2.', 'Keeping the doubled value avoids fractions: the mirror of x is s - x.', 'Halving would give values like 0.5 that make the text keys fragile.', 'Fixing a symmetry axis from the extremes.'),
      N(11, 'Takes the next point (x, y) to check.', 'Every point needs its mirror in the set.', 'Destructuring gives its two coordinates.', 'Looping over the set instead would skip repeated points, which is also fine.', 'Checking a condition for every item.'),
      N(12, 'Checks whether the mirror point (s - x, y) is missing.', 'A missing mirror means the line does not reflect the set onto itself.', 'Builds the mirror\'s key and asks the set in O(1).', 'Scanning the list for it would cost O(n) per point.', 'The hash lookup that replaces a linear search.'),
      N(13, 'Answers false: this point has no mirror.', 'No other vertical line could work, because s was the only candidate.', 'return ends the check at once.', 'Checking the rest cannot change the answer.', 'Failing fast on the first counter-example.'),
      N(16, 'Answers true: every point has its mirror.', 'The line x = s / 2 maps the set onto itself.', 'Reached only when no lookup failed.', 'Returning s / 2 as well would say where the line is.', 'The success ending of an "every item" check.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes over the points with O(1) average set work each; the set holds up to n point keys.' },
  },
  teaching: {
    statement: 'You get points on a flat plane, each with whole-number coordinates (x, y); the same point may be listed more than once. Decide whether there is a vertical line (parallel to the y-axis) such that mirroring every point across it gives back exactly the same set of points. Return true if such a line exists, otherwise false.',
    inputFormat: 'points: one or more pairs [x, y] of whole numbers, which may be negative; repeats are allowed.',
    outputFormat: 'true if some vertical line mirrors the set onto itself, otherwise false.',
    intuition: 'Mirroring swaps the leftmost and the rightmost points, so the only possible line is halfway between them: x = (minX + maxX) / 2. Fix it, then every point (x, y) must have the partner (minX + maxX - x, y). Storing the points in a set makes each partner check O(1).',
    bruteForce: 'Find minX and maxX, then for each point scan the whole list for its mirror: O(n²) time, O(1) memory.',
    optimal: 'Put every point in a hash set while finding minX and maxX, then look up each point\'s mirror: O(n) time, O(n) memory.',
    edgeCases: ['A single point: the line through it mirrors it onto itself, so the answer is true.', 'Points on the line itself are their own mirrors.', 'Negative coordinates: the doubled position s = minX + maxX can be negative or zero.', 'Repeated points count once as a set; they never break the symmetry on their own.'],
    mistakes: ['Halving minX + maxX and getting fractions, then comparing them as text keys.', 'Building the key without a separator, so (1, 23) and (12, 3) collide.', 'Trying many candidate lines when the extremes already fix the only one.'],
    hints: ['If a mirror line exists, which point must the leftmost point be mirrored onto?', 'Once the line is known, how can you check a point\'s partner without scanning the whole list?'],
    interview: 'Clarify whether repeated points matter (they do not change the set). Derive the line from the extremes, use the doubled position to stay in whole numbers, and store the points in a hash set for O(n) overall.',
  },
  examples: [
    { name: 'Symmetric set with a point on the line', raw: { points: '-2 3\n4 3\n1 0\n0 2\n2 2' }, why: 'The line is x = 1: (-2, 3) and (4, 3) swap, (0, 2) and (2, 2) swap, and (1, 0) sits on the line.' },
    { name: 'Not symmetric', raw: { points: '1 1\n-1 -1' }, why: 'The only candidate line is x = 0, but the mirror of (1, 1) would be (-1, 1), which is missing.' },
    { name: 'One point', raw: { points: '3 -2' }, why: 'The smallest input: a line through the point mirrors it onto itself, so the answer is true.' },
    { name: 'Repeated points', raw: { points: '0 0\n2 0\n1 5\n1 5' }, why: '(1, 5) is listed twice and lies on the line x = 1; the repeats do not break the symmetry.' },
  ],
  generate(rand) {
    const s = randInt(rand, -10, 10);
    const pts: Array<[number, number]> = [];
    const target = randInt(rand, 1, MAX_POINTS);
    while (pts.length < target) {
      const x = randInt(rand, -10, 10);
      const y = randInt(rand, -LIM, LIM);
      pts.push([x, y]);
      if (pts.length < target && rand() < 0.75) pts.push([s - x, y]);
    }
    if (rand() < 0.3) {
      const k = randInt(rand, 0, pts.length - 1);
      const p = pts[k];
      if (p !== undefined) pts[k] = [p[0], Math.max(-LIM, Math.min(LIM, p[1] + 1))];
    }
    for (let k = pts.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const a = pts[k];
      const b = pts[j];
      if (a !== undefined && b !== undefined) {
        pts[k] = b;
        pts[j] = a;
      }
    }
    return { points: pts.map(([x, y]) => `${S(x)} ${S(y)}`).join('\n') };
  },
});
