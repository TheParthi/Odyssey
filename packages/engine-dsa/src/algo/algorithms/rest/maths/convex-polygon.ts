import type { Parsed } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

type Pt = [number, number];

interface In {
  readonly points: Pt[];
}

const header = solveNote(
  'returns true when the polygon through the points, in the given order, is convex',
  'points',
  'A plain function: the test is a sweep of cross products, no state worth a class.',
  'Geometry checks such as validating a shape before a fast convex-only algorithm runs on it.',
);

const cross3 = (a: Pt, b: Pt, c: Pt): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

function onSegment(a: Pt, b: Pt, p: Pt): boolean {
  return Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1]);
}

function segmentsMeet(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const d1 = cross3(c, d, a);
  const d2 = cross3(c, d, b);
  const d3 = cross3(a, b, c);
  const d4 = cross3(a, b, d);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
  return (d1 === 0 && onSegment(c, d, a)) || (d2 === 0 && onSegment(c, d, b)) || (d3 === 0 && onSegment(a, b, c)) || (d4 === 0 && onSegment(a, b, d));
}

/** Why the closed path through `pts` is not a simple polygon, or null when it is one. */
function notSimple(pts: ReadonlyArray<Pt>): string | null {
  const n = pts.length;
  const at = (i: number): Pt => pts[((i % n) + n) % n] ?? [0, 0];
  for (let i = 0; i < n; i++) {
    const a = at(i - 1);
    const b = at(i);
    const c = at(i + 1);
    const back = (a[0] - b[0]) * (c[0] - b[0]) + (a[1] - b[1]) * (c[1] - b[1]);
    if (cross3(a, b, c) === 0 && back > 0) return `the edges meeting at point ${S(i + 1)} fold back over each other`;
  }
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segmentsMeet(at(i), at(i + 1), at(j), at(j + 1))) return `edge ${S(i + 1)}→${S(((i + 1) % n) + 1)} touches edge ${S(j + 1)}→${S(((j + 1) % n) + 1)}`;
    }
  }
  return null;
}

function parsePoints(raw: string | undefined): Parsed<Pt[]> {
  const text = (raw ?? '').trim();
  if (text === '') return err('points', 'Enter at least three points, written as x,y and separated by semicolons.');
  const parts = text.split(';').map((p) => p.trim()).filter((p) => p !== '');
  const pts: Pt[] = [];
  for (const p of parts) {
    const m = /^(-?\d+)\s*,\s*(-?\d+)$/.exec(p);
    if (m === null) return err('points', `"${p}" is not a point written as x,y with whole numbers.`);
    const x = Number(m[1]);
    const y = Number(m[2]);
    if (Math.abs(x) > 50 || Math.abs(y) > 50) return err('points', `(${S(x)}, ${S(y)}) is outside -50 to 50.`);
    pts.push([x, y]);
  }
  if (pts.length < 3 || pts.length > 10) return err('points', `${S(pts.length)} points given; enter 3 to 10.`);
  const keys = new Set(pts.map((p) => `${S(p[0])},${S(p[1])}`));
  if (keys.size !== pts.length) return err('points', 'Every point must be different.');
  const why = notSimple(pts);
  if (why !== null) return err('points', `The points do not trace a simple polygon: ${why}.`);
  return { ok: true, input: pts };
}

function twiceArea(pts: ReadonlyArray<Pt>): number {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i] ?? [0, 0];
    const b = pts[(i + 1) % pts.length] ?? [0, 0];
    s += a[0] * b[1] - a[1] * b[0];
  }
  return Math.abs(s);
}

function hull(pts: ReadonlyArray<Pt>): Pt[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const lower: Pt[] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross3(lower[lower.length - 2] ?? q, lower[lower.length - 1] ?? q, q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: Pt[] = [];
  for (const q of [...p].reverse()) {
    while (upper.length >= 2 && cross3(upper[upper.length - 2] ?? q, upper[upper.length - 1] ?? q, q) <= 0) upper.pop();
    upper.push(q);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

function randomPolygon(rand: () => number): string {
  for (let attempt = 0; attempt < 30; attempt++) {
    const n = randInt(rand, 3, 10);
    const round = rand() < 0.5;
    const r0 = randInt(rand, 15, 45);
    const angles = Array.from({ length: n }, () => rand() * 2 * Math.PI).sort((a, b) => a - b);
    if (rand() < 0.3) angles.reverse();
    const pts: Pt[] = angles.map((t) => {
      const r = round ? r0 : randInt(rand, 5, 45);
      return [Math.round(r * Math.cos(t)), Math.round(r * Math.sin(t))];
    });
    const text = pts.map((p) => `${S(p[0])},${S(p[1])}`).join('; ');
    if (parsePoints(text).ok) return text;
  }
  return '0,0; 10,0; 10,10; 0,10';
}

export const convexPolygon = problem<In, boolean>({
  id: 'convex-polygon',
  title: 'Convex Polygon',
  source: restCredit(632, 'Convex Polygon', [
    page('TakeUForward practice page: "Convex Polygon"', 'https://takeuforward.org/practice/dsa/convex-polygon'),
    doocs(469, 'Convex Polygon'),
    leetcode('convex-polygon', 469, 'Convex Polygon'),
  ]),
  family: 'math',
  catalogueIds: ['t0632'],
  fields: [{ name: 'points', label: 'Polygon corners, in order', hint: 'Points as x,y separated by semicolons, e.g. 0,0; 6,0; 3,5. 3 to 10 points, each coordinate -50 to 50.' }],
  limits: '3–10 distinct points, coordinates -50 to 50, tracing a simple polygon (edges meet only at shared corners). (The original allows 10,000 points with coordinates up to ±10,000 and also promises a simple polygon.)',
  parse(raw): Parsed<In> {
    const p = parsePoints(raw['points']);
    if (!p.ok) return p;
    return { ok: true, input: { points: p.input } };
  },
  oracle({ points }) {
    return twiceArea(hull(points)) === twiceArea(points);
  },
  format: (o) => S(o),
  pic(v, input) {
    const n = input.points.length;
    const hot = new Set<number>();
    const i = typeof v['i'] === 'number' && v['i'] < n ? v['i'] : -1;
    if (i >= 0) {
      hot.add(i);
      hot.add((i + 1) % n);
      if (typeof v['cross'] === 'number') hot.add((i + 2) % n);
    }
    const j = typeof v['j'] === 'number' && v['j'] < n ? v['j'] : -1;
    const cells = [input.points.map((p) => S(p[0])), input.points.map((p) => S(p[1]))];
    const tone = (k: number): 'on' | 'done' | 'plain' => (k === j ? 'done' : hot.has(k) ? 'on' : 'plain');
    const tones = [0, 1].map(() => input.points.map((_, k) => tone(k)));
    return gridViz(cells, { tones, rowLabels: ['x', 'y'], colLabels: input.points.map((_, k) => `P${S(k + 1)}`), depsLabel: 'corners on the current edge or turn' });
  },
  brute: {
    name: 'Every edge keeps all corners on one side',
    idea: 'A simple polygon is convex exactly when, for every edge, all the corners lie on the same side of the line through that edge (or on it). Check each edge against each corner with a cross product: n edges times n corners.',
    watch: ['i', 'j', 'side', 'pos', 'neg'],
    listing: `function solve({ points }) {
  const n = points.length;
  let pos = false;
  let neg = false;
  let side = 0;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[(i + 1) % n];
    pos = false;
    neg = false;
    for (let j = 0; j < n; j++) {
      side = (bx - ax) * (points[j][1] - ay) - (by - ay) * (points[j][0] - ax);
      if (side > 0) {
        pos = true;
      }
      if (side < 0) {
        neg = true;
      }
    }
    if (pos && neg) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Stores the number of corners.', 'It bounds both loops and wraps the last edge back to the first corner.', 'points.length, 3 or more.', 'Reading points.length everywhere works but is noisier.', 'Any cyclic walk over a polygon.'),
      N(3, 'Declares pos: some corner lies left of the current edge.', 'Seeing both left and right corners proves a dent.', 'Starts false and is reset for each edge.', 'Counting corners per side would also work.', 'Flags collected during a scan.'),
      N(4, 'Declares neg: some corner lies right of the current edge.', 'Paired with pos it detects corners on both sides.', 'Starts false and is reset for each edge.', 'One signed variable could not hold both facts.', 'Flags collected during a scan.'),
      N(5, 'Declares side, the cross product for the corner being tested.', 'Its sign says which side of the edge line the corner is on.', 'Positive is left, negative right, zero on the line.', 'Computing it inside each if would repeat the arithmetic.', 'Orientation tests in geometry.'),
      N(6, 'Takes each edge, from corner i to the next one.', 'Every edge line must keep the whole polygon on one side.', 'i runs over all n edges, the last wrapping to corner 0.', 'Skipping the closing edge would miss a dent next to corner 0.', 'Walking the edges of a closed shape.'),
      N(7, 'Reads the edge start (ax, ay).', 'The cross product is measured from this corner.', 'Array destructuring of points[i].', 'Indexing points[i][0] each time is longer.', 'Naming coordinates for readable formulas.'),
      N(8, 'Reads the edge end (bx, by), wrapping after the last corner.', 'The polygon is closed, so the last corner joins the first.', '(i + 1) % n gives 0 after n - 1.', 'An if for the last index works but is clumsier.', 'Cyclic indexing.'),
      N(9, 'Clears pos for this edge.', 'Each edge is judged on its own.', 'Set back to false.', 'Forgetting the reset would carry results from the previous edge.', 'Resetting per-group state.'),
      N(10, 'Clears neg for this edge.', 'Each edge is judged on its own.', 'Set back to false.', 'Same reason as pos.', 'Resetting per-group state.'),
      N(11, 'Tests every corner j against this edge.', 'A single corner on the wrong side is enough to break convexity.', 'j runs over all n corners, including the edge\'s own (they give 0).', 'Skipping the edge\'s own two corners saves two checks.', 'All-pairs checks in a brute force.'),
      N(12, 'Computes the cross product of the edge with the vector to corner j.', 'Its sign is the side of the edge line that corner j is on.', '(b - a) × (p - a) = (bx-ax)(py-ay) - (by-ay)(px-ax).', 'Comparing slopes would need division and special cases for vertical edges.', 'The standard orientation test.'),
      N(13, 'Checks whether corner j is to the left.', 'A left corner sets pos.', 'A strictly positive cross product.', 'Corners exactly on the line are allowed and set neither flag.', 'Classifying a sign.'),
      N(14, 'Notes a corner on the left.', 'Remembered until the edge is finished.', 'pos becomes true.', 'Returning early is impossible: the other side is not known yet.', 'Recording evidence.'),
      N(16, 'Checks whether corner j is to the right.', 'A right corner sets neg.', 'A strictly negative cross product.', 'An else would skip zero correctly too; two ifs keep each test plain.', 'Classifying a sign.'),
      N(17, 'Notes a corner on the right.', 'Remembered until the edge is finished.', 'neg becomes true.', 'A counter would also work.', 'Recording evidence.'),
      N(20, 'Checks whether corners sit on both sides of this edge.', 'Then the edge line cuts through the polygon: there is a dent.', 'Both flags true.', 'Checking only pos would depend on the corner order (clockwise or not).', 'Deciding from collected evidence.'),
      N(21, 'Answers false: the polygon is not convex.', 'One bad edge is enough.', 'Returns immediately, skipping the rest.', 'Finishing every edge first gives the same answer more slowly.', 'Early exit on a counterexample.'),
      N(24, 'Answers true: every edge kept all corners on one side.', 'That is exactly convexity for a simple polygon.', 'Reached only after all edges passed.', 'Returning true earlier would skip edges still unchecked.', 'Concluding a for-all check.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n edges tests all n corners with one cross product; only a few flags and numbers are stored.' },
  },
  optimal: {
    name: 'All turns go the same way',
    idea: 'Walk around the polygon and look at the turn made at each corner, given by the cross product of the edge arriving and the edge leaving. A simple polygon is convex exactly when every non-zero turn has the same sign (all left or all right). Straight corners give zero and are skipped.',
    watch: ['i', 'cross', 'sign'],
    listing: `function solve({ points }) {
  const n = points.length;
  let sign = 0;
  let cross = 0;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[(i + 1) % n];
    const [cx, cy] = points[(i + 2) % n];
    cross = (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
    if (cross === 0) {
      continue;
    }
    if (sign !== 0 && Math.sign(cross) !== sign) {
      return false;
    }
    sign = Math.sign(cross);
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Stores the number of corners.', 'Indices wrap around modulo n because the polygon is closed.', 'points.length, 3 or more.', 'Copying the first two points onto the end would avoid the modulo but change the input.', 'Cyclic walks over a polygon.'),
      N(3, 'Starts sign at 0: no turn direction seen yet.', 'The first real turn sets the direction every other turn must match.', '0 means unknown; later 1 (left) or -1 (right).', 'Two booleans for left and right also work.', 'Remembering the first non-trivial value seen.'),
      N(4, 'Declares cross, the turn at the current corner.', 'Kept outside the loop so each step shows it.', 'Set once per corner.', 'A const inside the loop would hide it from the trace.', 'Loop variables shown in a trace.'),
      N(5, 'Visits each corner as the middle of three consecutive corners.', 'Every corner\'s turn must agree with the others.', 'i runs over all n, wrapping with modulo.', 'Stopping at n - 2 would skip the two turns at the closing corners.', 'Sliding a window of three over a cycle.'),
      N(6, 'Reads corner a = points[i].', 'It is the start of the arriving edge.', 'Destructures x and y.', 'Indexing each time works but is harder to read.', 'Naming coordinates.'),
      N(7, 'Reads corner b, where the turn happens.', 'It ends the arriving edge and starts the leaving one.', '(i + 1) % n wraps past the end.', 'An if for the wrap is clumsier.', 'Cyclic indexing.'),
      N(8, 'Reads corner c, the end of the leaving edge.', 'The leaving edge goes from b to c.', '(i + 2) % n wraps past the end.', 'Same reason as above.', 'Cyclic indexing.'),
      N(9, 'Computes the turn at b: (b - a) × (c - b).', 'Positive means a left turn, negative a right turn, zero straight on.', 'The 2D cross product of the two edge vectors.', 'Measuring angles with atan2 is slower and inexact.', 'Orientation of three points.'),
      N(10, 'Checks for a straight corner.', 'Three corners on one line neither bend in nor out.', 'cross equals 0 exactly; integers keep it exact.', 'Counting zero as a turn would wrongly fail shapes with a corner on an edge.', 'Skipping degenerate cases.'),
      N(11, 'Skips this corner.', 'It carries no direction to compare.', 'continue moves to the next corner.', 'Leaving sign unchanged is all that is needed.', 'Ignoring neutral evidence.'),
      N(13, 'Checks whether this turn goes the other way from earlier ones.', 'A left turn and a right turn in one simple polygon mean a dent.', 'Only once a direction is known (sign is not 0).', 'Comparing cross * sign < 0 is the same test.', 'Detecting a change of sign.'),
      N(14, 'Answers false: the polygon has a dent.', 'One opposite turn proves it is not convex.', 'Returns immediately, skipping the rest.', 'Finishing the loop first gives the same answer more slowly.', 'Early exit on a counterexample.'),
      N(16, 'Remembers the turn direction.', 'Every later turn is compared with it.', 'Math.sign gives 1 or -1 here.', 'Setting it only once would be equivalent, since it never changes after.', 'Recording a reference value.'),
      N(18, 'Answers true: every turn agreed.', 'For a simple polygon that is exactly convexity.', 'Reached after all n corners.', 'Without the simple-polygon promise, a star shape would wrongly pass this test.', 'Concluding a for-all check.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One cross product per corner, n corners in all; only the current turn and the remembered sign are stored.' },
  },
  teaching: {
    statement: 'You are given the corners of a polygon in the order you meet them walking around its edge; the last corner joins back to the first. The polygon is promised to be simple: its edges meet only at shared corners. Decide whether it is convex, meaning no corner bends inward.',
    inputFormat: 'points: 3 or more distinct points written x,y and separated by semicolons, in order around the polygon (either direction).',
    outputFormat: 'true if the polygon is convex, false if it has a dent (a reflex corner).',
    intuition: 'Walking around a convex shape you always turn the same way, all left or all right. The cross product of two consecutive edges tells which way you turn; a single turn the other way is a dent.',
    bruteForce: 'For every edge, check that all corners lie on one side of its line (cross product signs never both positive and negative): O(n²).',
    optimal: 'One pass computing the turn at each corner, skipping straight corners, failing as soon as a turn disagrees with the first one: O(n) time, O(1) memory.',
    edgeCases: ['A corner lying straight on an edge (zero cross product) does not make the polygon non-convex.', 'Clockwise and counter-clockwise orders are both fine; only consistency matters.', 'Negative coordinates work the same way.', 'Every triangle is convex.'],
    mistakes: ['Treating a zero cross product as a change of direction.', 'Forgetting the two turns that wrap around the end (at the last and the first corner).', 'Assuming counter-clockwise order and testing for positive turns only.'],
    hints: ['Walk around a convex shape: which way do you turn at each corner?', 'How do you tell a left turn from a right turn using only multiplication?'],
    interview: 'Ask about collinear corners and whether the polygon is promised simple (without it, a star passes the turn test). Give the edge-side O(n²) check, then the single-pass turn test.',
  },
  examples: [
    { name: 'Convex pentagon', raw: { points: '0,0; 6,-1; 9,4; 4,8; -1,5' }, why: 'Every turn is to the left, so the shape is convex.' },
    { name: 'Notched shape', raw: { points: '0,0; 8,0; 4,3; 8,6; 0,6' }, why: 'The corner at (4,3) turns the other way: a dent, so false.' },
    { name: 'Corner on an edge', raw: { points: '0,0; 3,0; 6,0; 6,4; 0,4' }, why: '(3,0) sits straight on the bottom edge; its zero turn is skipped and the rectangle is still convex.' },
    { name: 'Triangle with negatives', raw: { points: '-5,-2; 7,-6; 1,9' }, why: 'The smallest polygon, with negative coordinates: every triangle is convex.' },
    { name: 'Clockwise square', raw: { points: '0,0; 0,5; 5,5; 5,0' }, why: 'Walking clockwise every turn is to the right; that is just as convex.' },
  ],
  generate(rand) {
    return { points: randomPolygon(rand) };
  },
});
