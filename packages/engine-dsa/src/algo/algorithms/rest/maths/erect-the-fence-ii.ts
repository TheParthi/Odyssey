import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

type Pt = [number, number];
type Circle = [number, number, number];

interface In {
  readonly trees: Pt[];
}

const header = solveNote(
  'returns the centre x, centre y and radius of the smallest circle that has every tree inside it or on its edge',
  'trees',
  'A plain function: the circle is rebuilt from the points, no state outlives the call.',
  'Smallest enclosing circle: siting one radio mast or sprinkler to reach every target, or a bounding circle for collision tests.',
);

const MAX_N = 6;
const SIDE = 10;

/** Rounds to 5 decimals; a nudge of 10⁻⁶ in the last place keeps float noise from flipping a value that sits on a rounding boundary, and -0 prints as 0. */
function fmt(v: number): string {
  const r = Math.round(v * 1e5 + 1e-6) / 1e5;
  return S(r === 0 ? 0 : r);
}

function parseTrees(raw: string | undefined): Parsed<Pt[]> {
  const text = (raw ?? '').trim();
  if (text === '') return err('trees', 'Enter at least one tree, written as x,y; separate trees with semicolons.');
  const parts = text.split(';').map((p) => p.trim()).filter((p) => p !== '');
  if (parts.length > MAX_N) return err('trees', `${S(parts.length)} trees is over the limit of ${S(MAX_N)}.`);
  const pts: Pt[] = [];
  for (const p of parts) {
    const m = /^(\d+)\s*,\s*(\d+)$/.exec(p);
    if (m === null) return err('trees', `"${p}" is not a tree written as x,y with whole numbers from 0 to ${S(SIDE - 1)}.`);
    const x = Number(m[1]);
    const y = Number(m[2]);
    if (x >= SIDE || y >= SIDE) return err('trees', `"${p}" is outside the field: x and y must be from 0 to ${S(SIDE - 1)}.`);
    pts.push([x, y]);
  }
  return { ok: true, input: pts };
}

function asCircle(x: unknown): Circle | null {
  return Array.isArray(x) && x.length === 3 && x.every((t) => typeof t === 'number') ? (x as Circle) : null;
}

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const circle = asCircle(v['c']) ?? asCircle(v['tri']) ?? asCircle(v['cand']) ?? asCircle(v['best']);
  const cells: string[][] = Array.from({ length: SIDE }, () => Array.from({ length: SIDE }, () => '·'));
  const tones = Array.from({ length: SIDE }, () => Array.from({ length: SIDE }, () => 'plain' as 'plain' | 'off' | 'on' | 'done' | 'muted'));
  const hot = new Set(['i', 'j', 'k'].map((name) => v[name]).filter((t): t is number => typeof t === 'number'));
  input.trees.forEach(([x, y], idx) => {
    const row = cells[SIDE - 1 - y];
    const tone = tones[SIDE - 1 - y];
    if (row === undefined || tone === undefined) return;
    row[x] = 'T';
    const inside = circle === null || Math.hypot(x - circle[0], y - circle[1]) <= circle[2] + 1e-9;
    tone[x] = hot.has(idx) ? 'on' : inside ? 'done' : 'off';
  });
  if (circle !== null) {
    const cx = Math.round(circle[0]);
    const cy = Math.round(circle[1]);
    const row = cells[SIDE - 1 - cy];
    if (row !== undefined && cx >= 0 && cx < SIDE) row[cx] = row[cx] === 'T' ? 'T+' : '+';
  }
  return gridViz(cells, {
    rowLabels: Array.from({ length: SIDE }, (_, r) => S(SIDE - 1 - r)),
    colLabels: Array.from({ length: SIDE }, (_, c) => S(c)),
    tones,
    depsLabel: 'T = tree (green: inside the current circle), + = circle centre (nearest cell)',
  });
}

export const erectTheFenceIi = problem<In, Circle>({
  id: 'erect-the-fence-ii',
  title: 'Erect the Fence II',
  source: restCredit(528, 'Erect the Fence II', [
    page('TakeUForward practice page: "Erect the Fence II"', 'https://takeuforward.org/practice/dsa/erect-the-fence-ii'),
    doocs(1924, 'Erect the Fence II'),
    leetcode('erect-the-fence-ii', 1924, 'Erect the Fence II'),
  ]),
  family: 'math',
  catalogueIds: ['t0528'],
  fields: [{ name: 'trees', label: 'Trees', hint: 'Points written as x,y and separated by semicolons, for example 1,2; 6,3; 4,8. 1 to 6 trees, x and y from 0 to 9.' }],
  limits: '1–6 trees, whole-number coordinates from 0 to 9. (The original allows 3000 trees with coordinates up to 3000; six keep the brute force over every 2- and 3-point circle small.) Output values are rounded to 5 decimals.',
  parse(raw): Parsed<In> {
    const t = parseTrees(raw['trees']);
    if (!t.ok) return t;
    return { ok: true, input: { trees: t.input } };
  },
  oracle({ trees }) {
    const centres: Array<[number, number]> = [];
    for (let i = 0; i < trees.length; i++) {
      for (let j = i; j < trees.length; j++) {
        const [x1, y1] = trees[i] ?? [0, 0];
        const [x2, y2] = trees[j] ?? [0, 0];
        centres.push([(x1 + x2) / 2, (y1 + y2) / 2]);
        for (let k = j + 1; k < trees.length; k++) {
          const [x3, y3] = trees[k] ?? [0, 0];
          const a1 = 2 * (x2 - x1);
          const b1 = 2 * (y2 - y1);
          const c1 = x2 * x2 + y2 * y2 - x1 * x1 - y1 * y1;
          const a2 = 2 * (x3 - x1);
          const b2 = 2 * (y3 - y1);
          const c2 = x3 * x3 + y3 * y3 - x1 * x1 - y1 * y1;
          const det = a1 * b2 - a2 * b1;
          if (det !== 0) centres.push([(c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det]);
        }
      }
    }
    let bestR2 = Number.POSITIVE_INFINITY;
    let best: Circle = [0, 0, 0];
    for (const [cx, cy] of centres) {
      const r2 = Math.max(...trees.map(([x, y]) => (x - cx) ** 2 + (y - cy) ** 2));
      if (r2 < bestR2 - 1e-9) {
        bestR2 = r2;
        best = [cx, cy, Math.sqrt(r2)];
      }
    }
    return best;
  },
  format: (o) => `[${o.map(fmt).join(', ')}]`,
  pic,
  brute: {
    name: 'Try every circle through two or three trees',
    idea: 'The smallest enclosing circle always touches the trees: either two of them sit at opposite ends of a diameter, or three of them lie on its edge. So build every circle with a pair of trees as its diameter (a tree paired with itself gives a circle of radius 0) and every circle through three trees, and keep the smallest one that covers all trees. That is O(n³) circles, each checked against n trees.',
    watch: ['i', 'j', 'k', 'cand', 'tri', 'best'],
    listing: `function solve({ trees }) {
  const n = trees.length;
  const covers = (c) => trees.every((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) <= c[2] + 1e-9);
  let best = null;
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      const a = trees[i];
      const b = trees[j];
      const cand = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) / 2];
      if (covers(cand) && (best === null || cand[2] < best[2])) {
        best = cand;
      }
      for (let k = j + 1; k < n; k++) {
        const p = trees[k];
        const d = 2 * (a[0] * (b[1] - p[1]) + b[0] * (p[1] - a[1]) + p[0] * (a[1] - b[1]));
        if (d === 0) {
          continue;
        }
        const sa = a[0] * a[0] + a[1] * a[1];
        const sb = b[0] * b[0] + b[1] * b[1];
        const sp = p[0] * p[0] + p[1] * p[1];
        const ux = (sa * (b[1] - p[1]) + sb * (p[1] - a[1]) + sp * (a[1] - b[1])) / d;
        const uy = (sa * (p[0] - b[0]) + sb * (a[0] - p[0]) + sp * (b[0] - a[0])) / d;
        const tri = [ux, uy, Math.hypot(a[0] - ux, a[1] - uy)];
        if (covers(tri) && (best === null || tri[2] < best[2])) {
          best = tri;
        }
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the number of trees, n.', 'Every loop below runs over the trees.', 'trees.length, read once.', 'Writing trees.length in each loop is the same.', 'Naming a size used many times.'),
      N(3, 'Defines covers(c): does circle c hold every tree?', 'A candidate circle only counts if no tree is left outside.', 'Math.hypot gives each tree\'s distance to the centre; 1e-9 forgives rounding error for trees exactly on the edge.', 'Comparing squared distances avoids the square root.', 'Checking a candidate against all constraints.'),
      N(4, 'Starts with no best circle yet.', 'The first covering candidate will replace it.', 'null means "nothing found so far".', 'A huge starting radius also works but is not a real circle.', 'A running minimum with a sentinel.'),
      N(5, 'Picks the first tree of a pair, i.', 'Every tree may be an end of the diameter.', 'i runs over all trees.', 'Nothing can be skipped without knowing the answer first.', 'The outer loop of an all-pairs search.'),
      N(6, 'Picks the second tree, j, from i onwards.', 'j = i gives the radius-0 circle on one tree, which is the answer when there is one tree (or all trees are in one place).', 'j starts at i, not i + 1, on purpose.', 'Special-casing a single tree would need its own branch.', 'Enumerating pairs, including a point with itself.'),
      N(7, 'Takes tree i as point a.', 'Short names keep the formulas below readable.', 'a is the [x, y] pair of tree i.', 'Indexing trees[i] in every formula would be longer.', 'Naming the points of a candidate.'),
      N(8, 'Takes tree j as point b.', 'b is the other end of the diameter.', 'b is the [x, y] pair of tree j.', 'Indexing trees[j] in every formula would be longer.', 'Naming the points of a candidate.'),
      N(9, 'Builds the circle with a and b at opposite ends of a diameter.', 'If two trees decide the answer, they are a diameter apart.', 'The centre is the midpoint; the radius is half the distance.', 'A circle through a and b with a bigger radius is never smaller, so only this one is needed.', 'The 2-point case of the smallest enclosing circle.'),
      N(10, 'Checks that this circle covers every tree and is smaller than the best.', 'Only a covering circle is a valid fence, and the smallest wins.', 'covers runs first; then the radius is compared.', 'Checking the radius first would skip some covers calls.', 'Filtering candidates and keeping the best.'),
      N(11, 'Keeps this circle as the best so far.', 'It covers all trees with the smallest radius seen.', 'A plain assignment of the [x, y, r] triple.', 'Keeping only the radius would lose the centre.', 'Updating a running minimum.'),
      N(13, 'Picks a third tree, k, after j.', 'If three trees decide the answer, they all lie on the circle.', 'k starts after j so each set of three is tried once.', 'Trying all orders would rebuild the same circle six times.', 'Enumerating triples.'),
      N(14, 'Takes tree k as point p.', 'The third point of the candidate circle.', 'p is the [x, y] pair of tree k.', 'Indexing trees[k] in every formula would be longer.', 'Naming the points of a candidate.'),
      N(15, 'Computes twice the signed area of triangle a, b, p.', 'It is the shared divisor of the centre formulas, and it is 0 when no circle passes through all three.', 'A cross-product of the triangle\'s sides.', 'Testing collinearity separately would repeat this work.', 'Detecting collinear points.'),
      N(16, 'Checks whether the three points are in a line (or repeat a point).', 'No circle passes through three points in a line; dividing by 0 would give nonsense.', 'With whole-number input the area is exactly 0 in that case.', 'A tolerance such as |d| < 1e-9 would be needed for fractional input.', 'Guarding a division.'),
      N(17, 'Skips this triple.', 'There is no circle through three collinear points.', 'continue moves on to the next k.', 'Two of them as a diameter is already tried by the pair loop.', 'Skipping an impossible candidate.'),
      N(19, 'Squares a\'s distance from the origin.', 'The circumcentre formula uses x² + y² of each point.', 'a[0]·a[0] + a[1]·a[1].', 'Math.hypot(...)² would add a square root and lose precision.', 'Precomputing terms of a formula.'),
      N(20, 'Squares b\'s distance from the origin.', 'Same term for the second point.', 'b[0]·b[0] + b[1]·b[1].', 'Inlining it would make the next line unreadable.', 'Precomputing terms of a formula.'),
      N(21, 'Squares p\'s distance from the origin.', 'Same term for the third point.', 'p[0]·p[0] + p[1]·p[1].', 'Inlining it would make the next line unreadable.', 'Precomputing terms of a formula.'),
      N(22, 'Computes the x of the point equally far from a, b and p.', 'That point is the centre of the circle through all three.', 'The circumcentre formula (Cramer\'s rule on the two perpendicular bisectors), divided by d.', 'Intersecting the bisector lines step by step gives the same point.', 'Circumcentre of a triangle.'),
      N(23, 'Computes the y of that centre.', 'Together with ux it fixes the circle through all three points.', 'The matching formula for y, divided by d.', 'Same alternative as for x.', 'Circumcentre of a triangle.'),
      N(24, 'Builds the circle through a, b and p.', 'Its radius is the distance from the centre to any of the three points.', 'Math.hypot from the centre to a.', 'Measuring to b or p gives the same radius up to rounding.', 'The 3-point case of the smallest enclosing circle.'),
      N(25, 'Checks that this circle covers every tree and is smaller than the best.', 'Same rule as for two-point circles.', 'covers first, then the radius comparison.', 'Merging both candidate kinds into one list would share this test.', 'Filtering candidates and keeping the best.'),
      N(26, 'Keeps this circle as the best so far.', 'It is the smallest covering circle seen.', 'A plain assignment.', 'Keeping only the radius would lose the centre.', 'Updating a running minimum.'),
      N(31, 'Returns the smallest covering circle as [x, y, r].', 'Every candidate that could be the answer has been tried.', 'The pair (i, i) always covers a lone tree, so best is never null.', 'Returning a rounded copy is left to the output format.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n⁴)', space: 'O(1)', reason: 'About n³/6 three-point circles and n²/2 two-point circles are built, and each is checked against all n trees; only a few circles are stored.' },
  },
  optimal: {
    name: 'Grow the circle one tree at a time (Welzl)',
    idea: 'Keep the smallest circle for the trees seen so far. When a new tree falls outside it, that tree must lie on the edge of the new circle, so rebuild: start from that tree alone, and whenever an earlier tree is outside, it must be on the edge too (giving a two-point circle), and a third outsider fixes the circle through all three. In a random order rebuilds are rare, so the expected work is linear.',
    watch: ['i', 'j', 'k', 'c', 'ux', 'uy'],
    listing: `function solve({ trees }) {
  const inside = (c, q) => Math.hypot(q[0] - c[0], q[1] - c[1]) <= c[2] + 1e-9;
  let c = [trees[0][0], trees[0][1], 0];
  for (let i = 1; i < trees.length; i++) {
    if (inside(c, trees[i])) {
      continue;
    }
    c = [trees[i][0], trees[i][1], 0];
    for (let j = 0; j < i; j++) {
      if (inside(c, trees[j])) {
        continue;
      }
      c = [(trees[i][0] + trees[j][0]) / 2, (trees[i][1] + trees[j][1]) / 2, Math.hypot(trees[i][0] - trees[j][0], trees[i][1] - trees[j][1]) / 2];
      for (let k = 0; k < j; k++) {
        if (!inside(c, trees[k])) {
          c = through3(trees[i], trees[j], trees[k]);
        }
      }
    }
  }
  return c;
}
function through3(a, b, p) {
  const d = 2 * (a[0] * (b[1] - p[1]) + b[0] * (p[1] - a[1]) + p[0] * (a[1] - b[1]));
  const sa = a[0] * a[0] + a[1] * a[1];
  const sb = b[0] * b[0] + b[1] * b[1];
  const sp = p[0] * p[0] + p[1] * p[1];
  const ux = (sa * (b[1] - p[1]) + sb * (p[1] - a[1]) + sp * (a[1] - b[1])) / d;
  const uy = (sa * (p[0] - b[0]) + sb * (a[0] - p[0]) + sp * (b[0] - a[0])) / d;
  return [ux, uy, Math.hypot(a[0] - ux, a[1] - uy)];
}`,
    notes: [
      header,
      N(2, 'Defines inside(c, q): is tree q in circle c or on its edge?', 'Every step of the method asks this one question.', 'Distance from the centre compared with the radius, plus 1e-9 for rounding error on the edge.', 'Squared distances would avoid the square root.', 'A point-in-circle test.'),
      N(3, 'Starts with the circle of radius 0 on the first tree.', 'It is the smallest circle for the first tree alone.', 'Centre at tree 0, radius 0.', 'Starting from a huge circle would never shrink.', 'Incremental construction from a trivial base.'),
      N(4, 'Adds tree i to the trees already enclosed.', 'After this pass, c is the smallest circle for trees 0..i.', 'i runs from the second tree to the last.', 'Shuffling the trees first makes the expected work linear; the listing keeps the given order so runs repeat exactly.', 'The outer loop of Welzl\'s method.'),
      N(5, 'Checks whether tree i is already inside the circle.', 'If it is, the current circle is still the smallest for trees 0..i.', 'One inside test.', 'Rebuilding every time would be correct but much slower.', 'Skipping work when the answer is unchanged.'),
      N(6, 'Moves on: nothing changes for this tree.', 'The circle already encloses it.', 'continue goes to the next i.', 'An else block around the rebuild does the same.', 'Early skip in an incremental algorithm.'),
      N(8, 'Restarts from a circle of radius 0 on tree i.', 'Tree i is outside, so it must lie on the edge of the new smallest circle.', 'Centre at tree i, radius 0; trees 0..i-1 are added back below.', 'Growing the old circle a little is not guaranteed to give the smallest one.', 'Rebuilding with one point fixed on the edge.'),
      N(9, 'Adds back the earlier trees, j = 0..i-1.', 'The circle must again cover every tree seen so far, with tree i on its edge.', 'j runs over all earlier trees.', 'Only trees outside the circle cause any work.', 'The middle loop of Welzl\'s method.'),
      N(10, 'Checks whether tree j is inside the current circle.', 'If so, the circle is still smallest for this stage.', 'One inside test.', 'Rebuilding regardless would repeat work.', 'Skipping work when the answer is unchanged.'),
      N(11, 'Moves on to the next earlier tree.', 'Tree j needs no change.', 'continue goes to the next j.', 'An else block would be equivalent.', 'Early skip in an incremental algorithm.'),
      N(13, 'Makes trees i and j the ends of a diameter.', 'Both must now be on the edge; the smallest circle with two points on it has them as a diameter.', 'Midpoint as centre, half their distance as radius.', 'A larger circle through both is only needed if a third tree forces it.', 'Rebuilding with two points fixed on the edge.'),
      N(14, 'Adds back the trees before j, k = 0..j-1.', 'They must be covered too, with i and j on the edge.', 'k runs over all trees before j.', 'Trees after j are not yet part of this stage.', 'The inner loop of Welzl\'s method.'),
      N(15, 'Checks whether tree k is outside the current circle.', 'An outsider here must be the third point on the edge.', 'The negated inside test.', 'Checking inside and using continue, as above, reads the same.', 'Detecting a point that forces a rebuild.'),
      N(16, 'Replaces the circle with the one through trees i, j and k.', 'Three points on the edge fix the circle completely.', 'Calls through3 below, which computes the circumcircle.', 'Writing the formula inline would make this line very long.', 'Rebuilding with three points fixed on the edge.'),
      N(21, 'Returns the smallest enclosing circle as [x, y, r].', 'After the last tree, c covers every tree with the least radius.', 'c is the [x, y, r] triple.', 'Rounding is left to the output format.', 'The end of an incremental construction.'),
      N(23, 'Declares through3, the circle through three points.', 'The main loop needs it when three trees are on the edge.', 'Takes the three [x, y] points a, b and p.', 'A one-line arrow would be unreadable with this many terms.', 'A helper for one geometric formula.'),
      N(24, 'Computes twice the signed area of triangle a, b, p.', 'It is the divisor of the centre formulas.', 'A cross-product of the triangle\'s sides.', 'In this method the three points are never in a line, because k lies outside the circle with i and j as diameter.', 'The determinant of the circumcentre system.'),
      N(25, 'Squares a\'s distance from the origin.', 'The circumcentre formula uses x² + y² of each point.', 'a[0]·a[0] + a[1]·a[1].', 'Math.hypot squared would lose precision.', 'Precomputing terms of a formula.'),
      N(26, 'Squares b\'s distance from the origin.', 'Same term for the second point.', 'b[0]·b[0] + b[1]·b[1].', 'Inlining it would make the next line unreadable.', 'Precomputing terms of a formula.'),
      N(27, 'Squares p\'s distance from the origin.', 'Same term for the third point.', 'p[0]·p[0] + p[1]·p[1].', 'Inlining it would make the next line unreadable.', 'Precomputing terms of a formula.'),
      N(28, 'Computes the x of the point equally far from a, b and p.', 'That point is the centre of the circle through all three.', 'The circumcentre formula, divided by d.', 'Intersecting two perpendicular bisectors step by step gives the same point.', 'Circumcentre of a triangle.'),
      N(29, 'Computes the y of that centre.', 'Together with ux it fixes the circle.', 'The matching formula for y, divided by d.', 'Same alternative as for x.', 'Circumcentre of a triangle.'),
      N(30, 'Returns the circle: centre and the distance to a as radius.', 'All three points are that far from the centre.', 'Math.hypot from (ux, uy) to a.', 'Measuring to b or p gives the same radius up to rounding.', 'Building a circle from its centre and one edge point.'),
    ],
    complexity: { time: 'O(n) expected, O(n³) worst', space: 'O(1)', reason: 'With the trees in random order a tree falls outside the current circle with probability at most 3/(i + 1), so rebuilds cost O(n) in expectation; a bad fixed order can force O(n³). Only the current circle is stored.' },
  },
  teaching: {
    statement: 'Trees stand at whole-number points of a field. Build one round fence, as small as possible, so that every tree is inside it or exactly on it. Return the fence as its centre x, centre y and radius.',
    inputFormat: 'trees: a list of points x,y (whole numbers), separated by semicolons. Two trees may stand at the same point.',
    outputFormat: 'Three numbers [x, y, r]: the centre and radius of the smallest enclosing circle, each rounded to 5 decimals.',
    intuition: 'The smallest enclosing circle is pinned by the trees on its edge: two trees at the ends of a diameter, or three trees around it. Knowing that, you can either try all such circles, or grow the circle tree by tree and rebuild only when a tree pokes out, because a tree that pokes out must be on the new edge.',
    bruteForce: 'Every pair as a diameter and every triple as a circumcircle, keeping the smallest that covers all trees: O(n⁴).',
    optimal: 'Welzl\'s incremental method: rebuild only when a tree falls outside, with that tree fixed on the edge. O(n) expected time in random order, O(1) extra memory.',
    edgeCases: ['A single tree → a circle of radius 0 on that tree.', 'All trees at the same point → radius 0 there.', 'All trees in a line → the two end trees form the diameter.', 'An obtuse triangle → the longest side is the diameter; the circle through all three would be larger than needed.'],
    mistakes: ['Always using the circle through three points; for an obtuse triangle that is bigger than the diameter circle.', 'Dividing by a zero area when three points are in a line.', 'Comparing distances without a small tolerance, so a tree exactly on the edge counts as outside.', 'Printing -0 or long float tails instead of a fixed rounding.'],
    hints: ['How many trees can touch the edge of the smallest circle, at least and at most that matter?', 'If a new tree lies outside the current smallest circle, where must it be on the new one?'],
    interview: 'State the 2-or-3-points property, give the O(n⁴) enumeration, then Welzl\'s method with a shuffle for expected O(n). Mention the tolerance for points on the edge and the collinear case.',
  },
  examples: [
    { name: 'Acute triangle needs three points', raw: { trees: '0,0; 6,0; 3,5' }, why: 'No pair works as a diameter; the circle through all three has centre (3, 1.6) and radius 3.4.' },
    { name: 'Trees in a line', raw: { trees: '2,3; 5,3; 9,3; 7,3' }, why: 'The two end trees are a diameter: centre (5.5, 3), radius 3.5; triples in a line are skipped.' },
    { name: 'One tree', raw: { trees: '4,7' }, why: 'The smallest case: a circle of radius 0 on the tree.' },
    { name: 'All trees at one spot', raw: { trees: '5,5; 5,5; 5,5' }, why: 'Repeated points: the answer is still radius 0.' },
    { name: 'Six scattered trees', raw: { trees: '0,4; 2,9; 8,8; 9,1; 4,0; 5,5' }, why: 'The largest input: some trees are inside early circles, others force rebuilds.' },
    { name: 'Two trees', raw: { trees: '1,1; 7,9' }, why: 'Two trees are always a diameter: centre (4, 5), radius 5.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const mode = rand();
    const pts: string[] = [];
    const lineY = randInt(rand, 0, SIDE - 1);
    for (let t = 0; t < n; t++) {
      const x = randInt(rand, 0, SIDE - 1);
      const y = mode < 0.15 ? lineY : randInt(rand, 0, SIDE - 1);
      pts.push(`${S(x)},${S(y)}`);
    }
    if (mode > 0.9 && n > 1) pts[n - 1] = pts[0] ?? '0,0';
    return { trees: pts.join('; ') };
  },
});
