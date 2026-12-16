import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly nums1: number[];
  readonly nums2: number[];
}

const header = solveNote(
  'returns the indices [i, j] of the closest pair of points (Manhattan distance), the smallest such pair on a tie',
  'nums1 (the x values) and nums2 (the y values)',
  'A plain function; the points are read straight from the two arrays.',
  'Closest-pair questions: nearest shops, duplicate sensor readings, collision checks.',
);

const idx = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);

interface Base {
  readonly cells: string[][];
  readonly rowLabels: string[];
  readonly colLabels: string[];
}

const bases = new WeakMap<In, Base>();

/** The grid of points for one input, built once: column = x (nums1), row = y (nums2), each cell lists the indices there. */
function baseOf(input: In): Base {
  const got = bases.get(input);
  if (got !== undefined) return got;
  const maxX = Math.max(...input.nums1);
  const maxY = Math.max(...input.nums2);
  const cells: string[][] = [];
  for (let y = 0; y <= maxY; y++) cells.push(new Array<string>(maxX + 1).fill(''));
  for (let k = 0; k < input.nums1.length; k++) {
    const row = cells[input.nums2[k] ?? 0] as string[];
    const x = input.nums1[k] ?? 0;
    row[x] = row[x] === '' ? S(k) : `${row[x] ?? ''}/${S(k)}`;
  }
  const base = { cells, rowLabels: cells.map((_, y) => `y=${S(y)}`), colLabels: (cells[0] ?? []).map((_, x) => `x=${S(x)}`) };
  bases.set(input, base);
  return base;
}

/** The points on a grid; the pair being measured is lit, the best pair so far is marked done. */
function pointsPic(v: Vars, input: In): Viz {
  const hot: number[] = [];
  if (typeof v['i'] === 'number') hot.push(v['i']);
  if (typeof v['j'] === 'number') hot.push(v['j']);
  const cand = idx(v['cand']);
  if (cand.length === 3) hot.push(cand[1] ?? -1, cand[2] ?? -1);
  const done = [...idx(v['pair']), ...idx(v['dup'])];
  const best = idx(v['best']);
  if (best.length === 3) done.push(best[1] ?? -1, best[2] ?? -1);
  const base = baseOf(input);
  const tones = base.cells.map((r) => r.map(() => 'plain' as 'plain' | 'on' | 'done'));
  for (let k = 0; k < input.nums1.length; k++) {
    const tr = tones[input.nums2[k] ?? 0] as ('plain' | 'on' | 'done')[];
    const x = input.nums1[k] ?? 0;
    if (hot.includes(k)) tr[x] = 'on';
    else if (done.includes(k) && tr[x] !== 'on') tr[x] = 'done';
  }
  return gridViz(base.cells, { tones, rowLabels: base.rowLabels, colLabels: base.colLabels });
}

export const beautifulPairs = problem<In, number[]>({
  id: 'beautiful-pairs',
  title: 'Beautiful Pairs',
  source: restCredit(704, 'Beautiful Pairs', [
    page('TakeUForward practice page: "Beautiful Pairs"', 'https://takeuforward.org/practice/dsa/beautiful-pairs'),
    doocs(2613, 'Beautiful Pairs'),
    leetcode('beautiful-pairs', 2613, 'Beautiful Pairs'),
  ]),
  family: 'math',
  catalogueIds: ['t0704'],
  fields: [
    { name: 'nums1', label: 'x values (nums1)', hint: 'Whole numbers from 0 to n, separated by commas. 2 to 8 of them.' },
    { name: 'nums2', label: 'y values (nums2)', hint: 'Whole numbers from 0 to n, as many as nums1. Point k is (nums1[k], nums2[k]).' },
  ],
  limits: '2–8 points; every coordinate from 0 to n, where n is the number of points. (The original allows up to 100,000 points with the same 0..n coordinate range.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums1'], 'nums1', { min: 2, max: 8, lo: 0, hi: 8 });
    if (!a.ok) return a;
    const b = intList(raw['nums2'], 'nums2', { min: 2, max: 8, lo: 0, hi: 8 });
    if (!b.ok) return b;
    if (a.input.length !== b.input.length) return err('nums2', `nums2 has ${S(b.input.length)} numbers but nums1 has ${S(a.input.length)}; they must match.`);
    const n = a.input.length;
    if (a.input.some((x) => x > n)) return err('nums1', `Every x value must be at most n = ${S(n)}.`);
    if (b.input.some((x) => x > n)) return err('nums2', `Every y value must be at most n = ${S(n)}.`);
    return { ok: true, input: { nums1: a.input, nums2: b.input } };
  },
  oracle({ nums1, nums2 }) {
    const all: [number, number, number][] = [];
    nums1.forEach((x, i) => {
      nums1.forEach((x2, j) => {
        if (i < j) all.push([Math.abs(x - x2) + Math.abs((nums2[i] ?? 0) - (nums2[j] ?? 0)), i, j]);
      });
    });
    all.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]);
    const top = all[0] ?? [0, 0, 1];
    return [top[1], top[2]];
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: pointsPic,
  brute: {
    name: 'Measure every pair',
    idea: 'Compute the Manhattan distance of every pair i < j, visiting pairs in lexicographic order, and keep a pair only when it is strictly closer than the best so far. The first pair reaching the minimum is therefore the lexicographically smallest one.',
    watch: ['i', 'j', 'd', 'best', 'pair'],
    listing: `function solve({ nums1, nums2 }) {
  let best = -1;
  let pair = [0, 1];
  for (let i = 0; i < nums1.length; i++) {
    for (let j = i + 1; j < nums1.length; j++) {
      const d = Math.abs(nums1[i] - nums1[j]) + Math.abs(nums2[i] - nums2[j]);
      if (best === -1 || d < best) {
        best = d;
        pair = [i, j];
      }
    }
  }
  return pair;
}`,
    notes: [
      header,
      N(2, 'Starts best at -1, meaning no pair measured yet.', 'Distances are never negative, so -1 safely marks "nothing yet".', 'The first measured pair always replaces it through the best === -1 test.', 'Starting at a huge number works too; -1 makes the "empty" state explicit.', 'A running minimum that needs a clear empty state.'),
      N(3, 'Starts the answer at the pair [0, 1].', 'There are at least two points, so [0, 1] is a real pair to fall back on.', 'It is overwritten by the first measured pair anyway.', 'Leaving it null would need a null check before returning.', 'Holding the arg-min alongside the minimum.'),
      N(4, 'Chooses the first index i of the pair.', 'i is the smaller index; walking it upward gives lexicographic order.', 'i runs from 0 to the last index.', 'Any order would find the minimum, but only this order makes the tie-break free.', 'The outer loop of an all-pairs scan.'),
      N(5, 'Chooses the second index j, after i.', 'The problem only counts pairs with i < j, each pair once.', 'j runs from i + 1 to the last index.', 'Starting j at 0 would measure each pair twice and pair a point with itself.', 'Enumerating unordered pairs in lexicographic order.'),
      N(6, 'Measures the Manhattan distance between points i and j.', 'The beauty of a pair is exactly this distance: smaller is better.', 'Absolute difference of the x values plus absolute difference of the y values.', 'Euclidean distance would rank some pairs differently; the problem asks for Manhattan.', 'Scoring a candidate pair.'),
      N(7, 'Checks whether this pair is strictly closer than the best.', 'Only a strictly smaller distance may replace the best, so an earlier pair wins every tie.', 'best === -1 lets the very first pair in; d < best handles the rest.', 'Using <= would let a later pair win ties, breaking the lexicographic rule.', 'Keeping the first minimum in a scan.'),
      N(8, 'Records the new smallest distance.', 'Later pairs are compared with this value.', 'A plain assignment of d.', 'Storing only the pair and re-measuring it would repeat work.', 'Updating a running minimum.'),
      N(9, 'Records which pair achieved it.', 'The answer is the pair of indices, not the distance.', 'A fresh two-element array [i, j].', 'Two separate variables would work equally well.', 'Tracking the arg-min with the minimum.'),
      N(13, 'Returns the closest pair found.', 'Every pair was measured, and ties kept the earliest pair.', 'pair is [i, j] with i < j.', 'Returning the distance as well would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'All n(n - 1)/2 pairs are measured once; only the best distance and pair are stored.' },
  },
  optimal: {
    name: 'Duplicates first, then divide and conquer',
    idea: 'Two points at the same spot are at distance 0, so a hash map finds the best such pair at once. Otherwise all points differ: sort them by x, split in half, solve each half, then check only the points near the dividing line, in y order, stopping once the y gap alone exceeds the best distance.',
    watch: ['seen', 'j', 'key', 'i', 'dup', 'lo', 'hi', 'mid', 'midX', 'best', 'right', 'k', 'strip', 'a', 'b', 'd', 'cand'],
    say: {
      18: (_v, input) => `Builds the points [x, y, index]: ${input.nums1.map((x, k) => `[${S(x)}, ${S(input.nums2[k] ?? 0)}, ${S(k)}]`).join(' ')}.`,
      19: (_v, input) => `Sorts the points by x; the indices in x order are ${input.nums1.map((x, k) => [x, k] as const).sort((p, q) => p[0] - q[0]).map((p) => S(p[1])).join(', ')}.`,
      55: () => 'The recursion over all points is finished; res holds the best [distance, i, j].',
    },
    listing: `function solve({ nums1, nums2 }) {
  const seen = new Map();
  let dup = null;
  for (let j = 0; j < nums1.length; j++) {
    const key = nums1[j] + ',' + nums2[j];
    if (seen.has(key)) {
      const i = seen.get(key);
      if (dup === null || i < dup[0]) {
        dup = [i, j];
      }
    } else {
      seen.set(key, j);
    }
  }
  if (dup !== null) {
    return dup;
  }
  const pts = nums1.map((x, k) => [x, nums2[k], k]);
  pts.sort((s, t) => s[0] - t[0]);
  function beats(u, w) {
    return u[0] < w[0] || (u[0] === w[0] && (u[1] < w[1] || (u[1] === w[1] && u[2] < w[2])));
  }
  function rec(lo, hi) {
    if (hi - lo <= 1) {
      return [1000000, -1, -1];
    }
    const mid = (lo + hi) >> 1;
    const midX = pts[mid][0];
    let best = rec(lo, mid);
    const right = rec(mid, hi);
    if (beats(right, best)) {
      best = right;
    }
    const strip = [];
    for (let k = lo; k < hi; k++) {
      if (Math.abs(pts[k][0] - midX) <= best[0]) {
        strip.push(pts[k]);
      }
    }
    strip.sort((s, t) => s[1] - t[1]);
    for (let a = 0; a < strip.length; a++) {
      for (let b = a + 1; b < strip.length; b++) {
        if (strip[b][1] - strip[a][1] > best[0]) {
          break;
        }
        const d = Math.abs(strip[a][0] - strip[b][0]) + strip[b][1] - strip[a][1];
        const cand = [d, Math.min(strip[a][2], strip[b][2]), Math.max(strip[a][2], strip[b][2])];
        if (beats(cand, best)) {
          best = cand;
        }
      }
    }
    return best;
  }
  const res = rec(0, pts.length);
  return [res[1], res[2]];
}`,
    notes: [
      header,
      N(2, 'Creates a map from a spot "x,y" to the first index standing there.', 'Two indices on the same spot are at distance 0, which nothing can beat.', 'A Map keyed by the text "x,y" finds a repeated spot in O(1).', 'Sorting the points and comparing neighbours also finds repeats, in O(n log n).', 'Detecting exact duplicates before a geometric search.'),
      N(3, 'Starts dup as null: no repeated spot found yet.', 'If it stays null, every point is distinct and the real search is needed.', 'It will hold the smallest pair [i, j] of indices sharing a spot.', 'A boolean plus two numbers would do the same with more variables.', 'Remembering the best special-case answer.'),
      N(4, 'Visits every index j in order.', 'Each point is either a repeat of an earlier spot or the first one there.', 'j runs from 0 to the last index.', 'Visiting in index order makes the first stored index the smallest one.', 'A single pass that groups equal keys.'),
      N(5, 'Builds the text key for point j.', 'Two points share a spot exactly when their keys are equal.', 'The x value, a comma, then the y value; the comma keeps 1,12 apart from 11,2.', 'x * 11 + y would also be unique for coordinates up to 10.', 'Turning a pair of numbers into a single map key.'),
      N(6, 'Checks whether an earlier point already stands on this spot.', 'If so, (earlier index, j) is a pair at distance 0.', 'Map.has looks the key up.', 'Map.get with an undefined check does the same.', 'Spotting a repeat while scanning.'),
      N(7, 'Reads i, the first index that stood on this spot.', 'Pairing j with the first index gives the smallest pair for this spot.', 'Map.get returns the index stored when the spot was first seen.', 'Keeping every index of the spot is unnecessary; only the first matters.', 'Recovering the earlier partner of a repeat.'),
      N(8, 'Checks whether (i, j) beats the stored duplicate pair.', 'Among zero-distance pairs the smallest first index wins; j only grows, so a tie on i keeps the older pair.', 'dup === null accepts the first repeat; i < dup[0] accepts a smaller first index.', 'Comparing j too is never needed because j is visited in increasing order.', 'Keeping the lexicographically smallest candidate.'),
      N(9, 'Stores (i, j) as the best zero-distance pair.', 'It is the smallest such pair seen so far.', 'A fresh array [i, j].', 'Two separate numbers would do the same job.', 'Updating the best special-case answer.'),
      N(12, 'Remembers that index j is the first point on this spot.', 'A later point on the same spot will pair with this index.', 'Map.set stores key → j.', 'Storing a list of indices per spot would use more memory for no gain.', 'First-occurrence maps.'),
      N(15, 'Checks whether any two points share a spot.', 'A distance of 0 is the smallest possible, so such a pair is final.', 'A null test on dup.', 'Running the full search anyway would need extra tie handling for 0.', 'Returning early on a special case.'),
      N(16, 'Returns the smallest pair at distance 0.', 'No pair can be closer, and dup is the lexicographically smallest of them.', 'dup is [i, j] with i < j.', 'Continuing would cost O(n log n) for nothing.', 'An early exit once the best possible answer is known.'),
      N(18, 'Builds the list of points [x, y, index].', 'Sorting will move the points, so each keeps its original index.', 'map pairs nums1[k] with nums2[k] and k.', 'Sorting an array of indices instead would need extra lookups everywhere.', 'Carrying the original index through a sort.'),
      N(19, 'Sorts the points by x.', 'Splitting a range of the sorted list in half splits the plane with a vertical line.', 'sort with s[0] - t[0] orders by x value.', 'Splitting by y instead works just as well; one axis is needed.', 'The set-up step of the closest-pair divide and conquer.'),
      N(20, 'Defines beats, which compares two candidates [distance, i, j].', 'A pair is better if it is closer, or equally close with a smaller (i, j).', 'It is called whenever two candidates meet.', 'Comparing only distances would lose the tie-break rule.', 'Ordering answers by several keys.'),
      N(21, 'Returns true when u is strictly better than w.', 'Distance first, then the first index, then the second index.', 'Chained comparisons with && and || in that order.', 'Encoding the triple as one number (d * 1000000 + i * 1000 + j) also works for small inputs.', 'Lexicographic comparison of tuples.'),
      N(23, 'Defines rec, which solves the points pts[lo..hi) and returns the best [distance, i, j].', 'Divide and conquer: solve two halves, then the pairs that cross the middle.', 'pts stays sorted by x throughout, so every range is a vertical slab of the plane.', 'Merging the halves by y (as merge sort does) instead of sorting each strip saves a log factor.', 'The recursive core of closest pair of points.'),
      N(24, 'Checks whether the range holds fewer than two points.', 'One point has no pair, so the recursion stops here.', 'hi - lo is the number of points in the range.', 'Stopping at three points and measuring them directly is a common speed-up.', 'The base case of a split-in-half recursion.'),
      N(25, 'Returns a "no pair" candidate with a huge distance.', 'Any real pair beats it, so the parent can compare without special cases.', 'Distances here are at most 16, so 1000000 is effectively infinity.', 'Infinity would also work, but a plain number keeps the data plain.', 'A sentinel that loses every comparison.'),
      N(27, 'Finds the middle position of the range.', 'The left half is [lo, mid) and the right half is [mid, hi).', '>> 1 halves the sum and drops the remainder.', 'Math.floor((lo + hi) / 2) is the same.', 'Splitting a range in half.'),
      N(28, 'Records the x value of the dividing line.', 'Points within best of this line in x are the only ones that can form a closer crossing pair.', 'pts is sorted by x, so the point at mid sits on the boundary between the halves.', 'Averaging the two middle x values would also give a valid line.', 'Choosing the dividing line of a split.'),
      N(29, 'Solves the left half.', 'Its best pair is a candidate for the whole range.', 'A recursive call on [lo, mid).', 'An explicit stack would avoid recursion but hide the idea.', 'The first half of divide and conquer.'),
      N(30, 'Solves the right half.', 'Its best pair is the other candidate.', 'A recursive call on [mid, hi).', 'There is no shortcut: the halves are independent.', 'The second half of divide and conquer.'),
      N(31, 'Checks whether the right half\'s pair beats the left half\'s.', 'best must hold the better of the two before looking across the line.', 'beats compares distance, then indices.', 'Math.min on distances alone would break the tie rule.', 'Combining the answers of two halves.'),
      N(32, 'Takes the right half\'s pair as the best so far.', 'It is closer, or equally close with smaller indices.', 'A plain assignment.', 'Copying the array is not needed; it is never changed.', 'Keeping the better of two answers.'),
      N(34, 'Starts the strip: points close enough to the dividing line.', 'A crossing pair closer than best must have both points within best of the line.', 'Points are collected in x order here and sorted by y just below.', 'Checking every crossing pair would be quadratic again.', 'Pruning the combine step of closest pair.'),
      N(35, 'Walks over every point of the range.', 'Every point is tested for the strip.', 'k runs from lo to hi - 1.', 'Only the points near the line matter; the rest are skipped by the test.', 'Filtering a range.'),
      N(36, 'Checks whether the point is within best of the dividing line.', 'A point further away cannot be in a crossing pair as close as best.', 'Its horizontal distance to midX alone is compared with best; <= keeps ties for the tie-break.', 'Using < would miss a crossing pair at exactly the best distance with smaller indices.', 'The strip test of closest pair.'),
      N(37, 'Adds the point to the strip.', 'It may form a close crossing pair.', 'push appends it; the order is fixed by the sort below.', 'Storing indices instead of points would need extra lookups.', 'Collecting candidates.'),
      N(40, 'Sorts the strip by y.', 'In y order, the points close to a given point come right after it, so the scan can stop early.', 'sort with s[1] - t[1] orders by y value.', 'Merging the halves by y during the recursion avoids this sort and gives O(n log n).', 'Preparing the strip of closest pair for a bounded scan.'),
      N(41, 'Chooses the lower point a of a strip pair.', 'Each strip point is paired with the points just above it.', 'a runs over the strip from the bottom.', 'Pairing every strip point with every other is quadratic.', 'The outer loop of the strip scan.'),
      N(42, 'Chooses a point b above a.', 'Only the next few points above a can be close enough.', 'b starts just after a in y order.', 'A fixed limit of 7 neighbours is the textbook bound; the break below does the same job.', 'The inner loop of the strip scan.'),
      N(43, 'Checks whether b is already too high above a.', 'If the y gap alone exceeds best, b and every point above it are too far.', 'The strip is in y order, so the gap only grows with b.', 'Using >= would skip a pair at exactly the best distance, breaking ties.', 'Stopping a sorted scan early.'),
      N(44, 'Stops looking above a.', 'No later b can be closer than best.', 'break leaves the inner loop only.', 'continue would waste work on points that cannot win.', 'Early exit from a sorted scan.'),
      N(46, 'Measures the Manhattan distance between strip points a and b.', 'This is the crossing pair\'s score.', 'The y difference needs no abs: b is never lower than a.', 'Math.abs on both parts is also correct, just one call more.', 'Scoring a candidate pair.'),
      N(47, 'Builds the candidate [distance, smaller index, larger index].', 'The answer must list the smaller original index first.', 'Math.min and Math.max order the two original indices.', 'Comparing the two cases with an if would take more lines.', 'Normalising a pair before comparing.'),
      N(48, 'Checks whether the candidate beats the best so far.', 'Only a closer pair, or an equally close pair with smaller indices, may replace it.', 'beats applies the three-key comparison.', 'Comparing distance only would break the tie rule.', 'Keeping the best of many candidates.'),
      N(49, 'Takes the candidate as the best pair.', 'It is the best answer for this range so far.', 'A plain assignment; the strip test then uses the smaller distance.', 'Keeping the old value would miss the closer pair.', 'Updating the running best.'),
      N(53, 'Returns the best pair of this range.', 'It is the best within the halves and across the line.', 'The parent compares it with its other half and its own strip.', 'Returning only the distance would lose the indices.', 'The end of a divide-and-conquer call.'),
      N(55, 'Runs the divide and conquer on all points.', 'The whole list is the first range.', 'rec(0, n) returns [distance, i, j].', 'There is no simpler entry point.', 'Starting the recursion.'),
      N(56, 'Returns the two indices of the best pair.', 'The answer is the pair [i, j]; the distance was only for comparing.', 'res[1] and res[2] are the smaller and the larger index.', 'Returning res whole would include the distance.', 'Unpacking a result tuple.'),
    ],
    complexity: { time: 'O(n log² n)', space: 'O(n)', reason: 'The duplicate pass is O(n) and the x sort O(n log n); each of the log n recursion levels sorts its strips by y in O(n log n), and the strip scan checks a bounded number of neighbours per point, over log n levels.' },
  },
  teaching: {
    statement: 'You get n points on a grid as two arrays: point k sits at (nums1[k], nums2[k]). The distance between two points is the Manhattan distance |x1 - x2| + |y1 - y2|. Find the pair of indices i < j whose points are closest. If several pairs are equally close, return the smallest one: the one with the smallest i, and among those the smallest j.',
    inputFormat: 'nums1 and nums2: lists of the same length n (2 to 8 here), each value from 0 to n.',
    outputFormat: 'Two indices [i, j] with i < j: the closest pair, the lexicographically smallest one on a tie.',
    intuition: 'Two points on the same spot are at distance 0 and nothing beats them, so check for repeats first. With distinct points this is the classic closest-pair problem: split by x, solve each half, and only points near the dividing line can form a closer crossing pair; sorted by y, each of them has only a few neighbours worth checking.',
    bruteForce: 'Measure all n(n - 1)/2 pairs in lexicographic order and keep a pair only if strictly closer: O(n²) time, O(1) memory.',
    optimal: 'Hash map for repeated spots (O(n)); otherwise sort by x and divide and conquer, sorting a narrow strip by y and scanning it: O(n log² n) time, O(n) memory (merging the halves by y instead of sorting each strip brings it to O(n log n)).',
    edgeCases: ['Two points only → the answer is [0, 1].', 'Several points on the same spot → distance 0; the pair with the smallest first index wins.', 'Ties at the same positive distance → smallest i, then smallest j.', 'n up to 100,000 in the original: the O(n²) scan is far too slow there.'],
    mistakes: ['Using <= in the brute-force comparison, so a later pair wins a tie.', 'Using strict < in the strip test or >= in the early break, which skips a crossing pair at exactly the best distance and breaks the tie rule.', 'Returning the indices in sorted-by-x order instead of the original indices, smaller first.'],
    hints: ['What is the smallest possible distance, and when does it happen?', 'If you split the points by a vertical line, which crossing pairs can still beat the best pair inside each half?'],
    interview: 'Confirm the distance is Manhattan and the tie rule. State the O(n²) baseline, then the closest-pair divide and conquer; mention the duplicate check because zero distances make the tie rule tricky inside the recursion.',
  },
  examples: [
    { name: 'Repeated spots', raw: { nums1: '3, 1, 4, 1, 3', nums2: '2, 0, 4, 0, 2' }, why: 'Indices 1 and 3 share a spot, and so do 0 and 4; both are at distance 0, and [0, 4] is the smaller pair.' },
    { name: 'Tie at distance 1', raw: { nums1: '5, 0, 2, 6, 3, 1', nums2: '5, 6, 1, 5, 0, 6' }, why: 'Pairs (0, 3) and (1, 5) are both at distance 1; the smaller first index wins.' },
    { name: 'Just two points', raw: { nums1: '0, 2', nums2: '2, 0' }, why: 'The smallest input: the only pair is the answer, distance 4.' },
    { name: 'Eight scattered points', raw: { nums1: '0, 7, 4, 8, 2, 6, 1, 3', nums2: '0, 8, 5, 1, 7, 3, 4, 2' }, why: 'Distinct points with several levels of recursion; the strip scan stops early when the y gap is too big.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 8);
    const span = rand() < 0.3 ? Math.max(1, Math.floor(n / 2)) : n;
    const xs = Array.from({ length: n }, () => randInt(rand, 0, span));
    const ys = Array.from({ length: n }, () => randInt(rand, 0, n));
    return { nums1: xs.join(', '), nums2: ys.join(', ') };
  },
});
