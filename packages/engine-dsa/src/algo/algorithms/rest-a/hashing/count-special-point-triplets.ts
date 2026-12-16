import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly points: number[][];
}

const TITLE = 'Count Special Point Triplets';
const MAX = 6;

const header = solveNote(
  'returns how many ordered triplets (i, j, k) have point i equally far from points j and k',
  'points',
  'A plain function is enough: the answer is one count built from distances.',
  'Counting symmetric pairs around a centre: equal-range sensors, isosceles shapes, "boomerang" patterns.',
);

function parsePoints(raw: string | undefined): Parsed<number[][]> {
  const parts = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (parts.length === 0) return err('points', 'Enter the points as "x y" pairs separated by ; — for example 0 0; 1 2.');
  if (parts.length > MAX) return err('points', `${S(parts.length)} points is over the limit of ${S(MAX)}.`);
  const pts: number[][] = [];
  const seen = new Set<string>();
  for (const [i, part] of parts.entries()) {
    const xy = part.split(/[\s,]+/).filter((p) => p.length > 0);
    if (xy.length !== 2) return err('points', `Point ${S(i + 1)} ("${part}") must have exactly two numbers, x and y.`);
    const bad = xy.find((p) => !/^-?\d+$/.test(p) || Math.abs(Number(p)) > 9);
    if (bad !== undefined) return err('points', `Point ${S(i + 1)}: "${bad}" is not a whole number from -9 to 9.`);
    const pt = xy.map((p): number => (Number(p) === 0 ? 0 : Number(p)));
    const key = pt.join(',');
    if (seen.has(key)) return err('points', `Point ${S(i + 1)} (${key}) appears twice; all points must be distinct.`);
    seen.add(key);
    pts.push(pt);
  }
  return { ok: true, input: pts };
}

const sq = (a: ReadonlyArray<number>, b: ReadonlyArray<number>): number => ((a[0] ?? 0) - (b[0] ?? 0)) ** 2 + ((a[1] ?? 0) - (b[1] ?? 0)) ** 2;

/** The point table with the roles of the current triplet lit. */
function tablePic(v: Vars, input: In): Viz {
  const roles: Array<[string, unknown]> = [['i', v['i']], ['j', v['j']], ['k', v['k']]];
  const n = input.points.length;
  return gridViz(
    input.points.map((p, r) => [S(p[0]), S(p[1]), roles.filter(([, x]) => x === r).map(([name]) => name).join(' ')]),
    {
      colLabels: ['x', 'y', 'role'],
      rowLabels: input.points.map((_, r) => `p${S(r)}`),
      tones: input.points.map((_, r) => [0, 1, 2].map((): 'plain' | 'on' | 'done' => (v['i'] === r ? 'done' : (v['j'] === r || v['k'] === r) && typeof v['k'] === 'number' && (v['k'] as number) < n ? 'on' : 'plain'))),
      depsLabel: 'i is the centre (dark); j and k are compared with it',
    },
  );
}

/** Squared distances from the current centre, with the distance counter. */
function mapPic(v: Vars, input: In): Viz {
  const x = v['x'];
  const y = v['y'];
  if (typeof x !== 'number' || typeof y !== 'number') return hashViz([], [], null, null);
  const dists = input.points.map((p) => sq(p, [x, y]));
  const at = input.points.findIndex((p) => p[0] === v['px'] && p[1] === v['py']);
  const seen = v['seen'] instanceof Map ? (v['seen'] as Map<number, number>) : new Map<number, number>();
  return hashViz(dists, seen, at >= 0 ? at : null, typeof v['d'] === 'number' ? S(v['d']) : null, typeof v['before'] === 'number' ? v['before'] > 0 : null);
}

export const countSpecialPointTriplets = problem<In, number>({
  id: 'count-special-point-triplets',
  title: TITLE,
  source: restCredit(1332, TITLE, [tufPage('count-special-point-triplets', TITLE)]),
  family: 'hashing',
  catalogueIds: ['t1332'],
  fields: [{ name: 'points', label: 'points', hint: 'Distinct "x y" pairs separated by ; — coordinates from -9 to 9, 1 to 6 points.' }],
  limits: '1–6 distinct points, coordinates -9 to 9. (The original allows 500 points with coordinates up to ±10^4; six points keep every triplet visible.)',
  parse(raw): Parsed<In> {
    const p = parsePoints(raw['points']);
    if (!p.ok) return p;
    return { ok: true, input: { points: p.input } };
  },
  oracle({ points }) {
    let total = 0;
    for (const centre of points) {
      const ds = points.map((p) => sq(p, centre)).sort((a, b) => a - b);
      let run = 1;
      for (let t = 1; t <= ds.length; t++) {
        if (t < ds.length && ds[t] === ds[t - 1]) run++;
        else {
          total += run * (run - 1);
          run = 1;
        }
      }
    }
    return total;
  },
  format: (o) => S(o),
  pic: (v, input) => mapPic(v, input),
  brute: {
    name: 'Check every ordered triplet',
    idea: 'Try every centre i and every ordered pair (j, k) of other distinct points, compute the two squared distances and count the triplet when they match. Squared distances are whole numbers, so the comparison is exact. n points give n³ triplets.',
    watch: ['n', 'count', 'i', 'j', 'k', 'dj', 'dk'],
    pic: (v, input) => tablePic(v, input),
    listing: `function solve({ points }) {
  const n = points.length;
  let count = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      for (let k = 0; k < n; k++) {
        if (i !== j && i !== k && j !== k) {
          const dj = (points[j][0] - points[i][0]) ** 2 + (points[j][1] - points[i][1]) ** 2;
          const dk = (points[k][0] - points[i][0]) ** 2 + (points[k][1] - points[i][1]) ** 2;
          if (dj === dk) {
            count++;
          }
        }
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Reads the number of points into n.', 'All three loops run over the same set of indices.', 'points.length is read once.', 'Reading points.length in each loop works but is noisier.', 'Nested loops over one collection.'),
      N(3, 'Starts the triplet count at zero.', 'No triplet has been checked yet.', 'A plain counter that grows by one per match.', 'Collecting the triplets in a list would cost memory for nothing.', 'Counting matches in a search.'),
      N(4, 'Picks the centre point i.', 'Every point may be the one that is equally far from two others.', 'i walks all indices.', 'Fixing the pair first and searching for centres is the same work.', 'Outer loop of an all-triplets search.'),
      N(5, 'Picks the first partner j.', 'Order matters, so j runs over all points, not only those after i.', 'j walks all indices.', 'Starting j at i + 1 would miss ordered triplets.', 'Ordered pairs in nested loops.'),
      N(6, 'Picks the second partner k.', '(i, j, k) and (i, k, j) are different triplets, so k also runs over all points.', 'k walks all indices.', 'Starting k at j + 1 and doubling the count also works.', 'Ordered pairs in nested loops.'),
      N(7, 'Keeps only triplets of three different points.', 'A point is not a partner of itself, and j and k must differ.', 'Three inequality checks on the indices.', 'Skipping with continue would do the same in more lines.', 'Excluding repeated indices.'),
      N(8, 'Computes the squared distance from i to j.', 'Equal distances have equal squares, and squares stay whole numbers.', 'dx² + dy² with the ** operator.', 'Math.hypot would give floating values that may not compare exactly.', 'Exact distance comparison on integer points.'),
      N(9, 'Computes the squared distance from i to k.', 'It is compared with the distance to j.', 'Same formula with k in place of j.', 'Caching distances in a table avoids recomputing them.', 'Exact distance comparison on integer points.'),
      N(10, 'Checks whether j and k are equally far from i.', 'That is exactly the rule for a special triplet.', 'Compares the two squared distances.', 'Comparing square roots would risk rounding errors.', 'Testing the defining condition.'),
      N(11, 'Counts this triplet.', 'It meets the rule.', 'count++ adds one.', 'Adding two at once for (j, k) and (k, j) needs k to start after j.', 'Tallying matches.'),
      N(17, 'Returns the number of special triplets.', 'Every ordered triplet has been checked.', 'count is returned as it stands.', 'Dividing by two would count unordered pairs, which is a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'Three nested loops over n points; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Per centre, count equal distances in a hash map',
    idea: 'Fix the centre. Every pair of partners at the same distance gives two ordered triplets. Walk the other points, look up how many earlier points had the same squared distance, add twice that number, then record this distance. n centres times n points gives O(n²).',
    watch: ['count', 'x', 'y', 'seen', 'px', 'py', 'd', 'before'],
    listing: `function solve({ points }) {
  let count = 0;
  for (const [x, y] of points) {
    const seen = new Map();
    for (const [px, py] of points) {
      const d = (px - x) ** 2 + (py - y) ** 2;
      const before = seen.get(d) ?? 0;
      count += 2 * before;
      seen.set(d, before + 1);
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the triplet count at zero.', 'Counts from every centre are added into one total.', 'A plain running sum.', 'Summing per-centre results later would need a list.', 'Accumulating over groups.'),
      N(3, 'Takes each point (x, y) as the centre.', 'The rule is about distances from one fixed point, so each centre is counted separately.', 'for…of with array destructuring reads the two coordinates.', 'Looping over indices works the same but needs points[i][0] everywhere.', 'Grouping work by one fixed element.'),
      N(4, 'Creates an empty map from squared distance to how many points sit there.', 'Partners must share a distance, so grouping by distance finds them.', 'A fresh Map per centre; distances from another centre do not mix.', 'Sorting the distances and counting runs also works in O(n log n) per centre.', 'Frequency maps for "how many pairs share a key".'),
      N(5, 'Visits every point (px, py) as a possible partner.', 'Any point other than the centre can be j or k.', 'The centre itself is visited too; its distance 0 never repeats.', 'Skipping the centre by index works but needs an index variable.', 'Inner loop of a per-group count.'),
      N(6, 'Computes the squared distance from the centre.', 'Squares are whole numbers, so equal distances match exactly.', 'dx² + dy² with the ** operator.', 'Using Math.hypot would give floats that may not compare as equal.', 'Integer keys for geometric hashing.'),
      N(7, 'Reads how many earlier points share this distance.', 'Each of them pairs with the new point.', 'Map.get with ?? 0 for a distance seen for the first time.', 'Checking has() then get() is the same in two calls.', 'Counting pairs as items arrive.'),
      N(8, 'Adds two triplets for each earlier point at this distance.', 'The new point and one earlier point form (j, k) and (k, j).', 'count grows by 2 × before.', 'Adding c × (c - 1) per distance after the loop gives the same total.', 'Incremental pair counting.'),
      N(9, 'Records this point at its distance.', 'Later points at the same distance must pair with it too.', 'Stores before + 1 under d.', 'Updating before reading would pair the point with itself.', 'Updating a frequency map after using it.'),
      N(12, 'Returns the number of special triplets.', 'Every centre and every pair at a shared distance has been counted.', 'count is returned as it stands.', 'Halving it would count unordered pairs instead.', 'Reading a total after grouped counting.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n centres scans n points with O(1) map work; one map holds at most n distances.' },
  },
  teaching: {
    statement: 'You get a list of distinct points on a plane, each with whole-number coordinates. An ordered triplet of indices (i, j, k) is special when j and k are different points and point i is exactly as far from point j as from point k. (i, j, k) and (i, k, j) count separately. Return the number of special triplets.',
    inputFormat: 'points: "x y" pairs separated by ; — all points distinct.',
    outputFormat: 'One number: how many ordered special triplets exist.',
    intuition: 'Fix the middle point i. Draw circles around it: every pair of other points on the same circle gives two triplets. So for each centre, group the other points by squared distance; a group of c points contributes c × (c - 1).',
    bruteForce: 'Check all n³ ordered triplets of different indices and compare the two squared distances: O(n³) time, O(1) memory.',
    optimal: 'For each centre, count squared distances in a hash map; each new point at distance d adds 2 × (points already at d). O(n²) time, O(n) memory.',
    edgeCases: ['One point → no triplet: 0.', 'Two points → a centre has only one partner: 0.', 'Negative coordinates → squaring removes the sign, nothing changes.', 'All points distinct → the centre\'s own distance 0 is never shared, so it adds nothing.', 'Many points on one circle around a centre → c points give c × (c - 1) triplets.'],
    mistakes: ['Counting unordered pairs and forgetting the factor of two.', 'Comparing real distances with square roots and getting rounding mismatches.', 'Reusing one map for all centres, which mixes distances from different points.', 'Updating the map before reading it, which pairs a point with itself.'],
    hints: ['Fix the point in the middle of the triplet first.', 'Which partners can a fixed centre pair up?', 'If c points are at the same distance, how many ordered pairs do they make?'],
    interview: 'Clarify that order matters and that points are distinct. Give the O(n³) check, then the per-centre hash map of squared distances for O(n²). Mention using squared distances to stay in integers and that the counts can reach about n³, which still fits in 32 bits for n = 500.',
  },
  examples: [
    { name: 'A centre with three partners on one circle', raw: { points: '0 0; 2 0; 0 2; -2 0' }, why: 'Around (0, 0) three points are at squared distance 4: 3 × 2 = 6. Around (0, 2) the points (2, 0) and (-2, 0) both sit at 8: 2 more. Total 8.' },
    { name: 'Three points on a diagonal', raw: { points: '0 0; 1 1; 2 2' }, why: 'Only the middle point has two partners at the same distance: 2 ordered triplets.' },
    { name: 'Single point', raw: { points: '3 -1' }, why: 'No partners at all: 0.' },
    { name: 'No equal distances', raw: { points: '0 0; 1 0; 3 0' }, why: 'From every centre the two other points are at different distances: 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : MAX);
    const span = rand() < 0.5 ? 2 : 9;
    const pts: number[][] = [];
    const seen = new Set<string>();
    while (pts.length < n) {
      const p: number[] = [randInt(rand, -span, span), randInt(rand, -span, span)];
      const key = p.join(',');
      if (!seen.has(key)) {
        seen.add(key);
        pts.push(p);
      }
    }
    return { points: pts.map((p) => p.join(' ')).join('; ') };
  },
});
