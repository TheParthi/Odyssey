import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, problem, randInt, restCredit, page, solveNote } from '../../rest/kit.js';

interface In {
  readonly seq: number[];
}

const header = solveNote(
  'returns every minimal framed interval of the permutation as 1-based [L, R] pairs, ordered by L',
  'seq',
  'A plain function is enough: the work is a scan of the array with a few stacks and a table.',
  'Finding the smallest self-contained blocks in an ordering, such as conserved gene blocks in genome comparison.',
);

export const findAllMinimalFramedIntervals = problem<In, number[][]>({
  id: 'find-all-minimal-framed-intervals',
  title: 'Find All Minimal Framed Intervals',
  source: restCredit(1304, 'Find All Minimal Framed Intervals', [
    page('TakeUForward practice page: "Find All Minimal Framed Intervals"', 'https://takeuforward.org/practice/dsa/find-all-minimal-framed-intervals'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t1304'],
  fields: [{ name: 'seq', label: 'Permutation', hint: '4 to 10 numbers: each of 0 to n - 1 once, starting with 0, ending with n - 1, and never a number followed directly by the next number up.' }],
  limits: '4–10 numbers forming a permutation of 0..n - 1 that starts with 0, ends with n - 1 and never has x followed by x + 1. (The original allows up to 100,000 numbers; ten keeps every step readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['seq'], 'seq', { min: 4, max: 10, lo: 0, hi: 9 });
    if (!a.ok) return a;
    const s = a.input;
    const n = s.length;
    const seen = new Set(s);
    if (seen.size !== n || s.some((x) => x >= n)) return err('seq', `Each of 0 to ${S(n - 1)} must appear exactly once.`);
    if (s[0] !== 0) return err('seq', 'The first number must be 0.');
    if (s[n - 1] !== n - 1) return err('seq', `The last number must be ${S(n - 1)} (n - 1).`);
    for (let i = 0; i + 1 < n; i++) {
      if (s[i + 1] === (s[i] ?? 0) + 1) return err('seq', `${S(s[i])} is followed directly by ${S(s[i + 1])}; x may never be followed by x + 1.`);
    }
    return { ok: true, input: { seq: s } };
  },
  oracle({ seq }) {
    const all: Array<[number, number]> = [];
    for (let l = 0; l < seq.length; l++) {
      for (let r = l + 1; r < seq.length; r++) {
        const part = seq.slice(l, r + 1);
        const sorted = [...part].sort((x, y) => x - y);
        const run = sorted.every((x, k) => x === (sorted[0] ?? 0) + k);
        if (run && part[0] === sorted[0] && part[part.length - 1] === sorted[sorted.length - 1]) all.push([l, r]);
      }
    }
    const keep = all.filter(([l, r]) => !all.some(([x, y]) => (x !== l || y !== r) && l <= x && y <= r));
    return keep.sort((p, q) => p[0] - q[0]).map(([l, r]): number[] => [l + 1, r + 1]);
  },
  format: (o) => o.map((p) => `[${S(p[0])}, ${S(p[1])}]`).join(' '),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['R'] === 'number' && v['R'] < input.seq.length) marks['R'] = v['R'];
    if (typeof v['L'] === 'number' && v['L'] >= 0) marks['L'] = v['L'];
    if (typeof v['fence'] === 'number' && v['fence'] >= 0) marks['fence'] = v['fence'];
    const range: [number, number] | null = marks['L'] !== undefined && marks['R'] !== undefined && marks['L'] < marks['R'] ? [marks['L'], marks['R']] : null;
    const mins = Array.isArray(v['mins']) ? (v['mins'] as number[]) : [];
    return arrayViz(input.seq, { marks, highlight: mins, range });
  },
  brute: {
    name: 'List every framed interval, then drop the ones holding another',
    idea: 'For every start L, extend R to the right while tracking the minimum and maximum: [L, R] is framed when seq[L] is the minimum, seq[R] is the maximum, and max - min equals R - L (so no value is missing). Then keep only the framed intervals that contain no shorter framed interval.',
    watch: ['n', 'L', 'R', 'lo', 'hi', 'framed', 'a', 'b', 'minimal', 'result'],
    pic(v, input) {
      const marks: Record<string, number> = {};
      if (typeof v['L'] === 'number' && v['L'] < input.seq.length) marks['L'] = v['L'];
      if (typeof v['R'] === 'number' && v['R'] < input.seq.length) marks['R'] = v['R'];
      const range: [number, number] | null = marks['L'] !== undefined && marks['R'] !== undefined ? [marks['L'], marks['R']] : null;
      const best: [number, number] | null = typeof v['a'] === 'number' && typeof v['b'] === 'number' ? [v['a'], v['b']] : null;
      return arrayViz(input.seq, { marks, highlight: Object.values(marks), range, best });
    },
    listing: `function solve({ seq }) {
  const n = seq.length;
  const framed = [];
  for (let L = 0; L < n; L++) {
    let lo = seq[L];
    let hi = seq[L];
    for (let R = L + 1; R < n; R++) {
      lo = Math.min(lo, seq[R]);
      hi = Math.max(hi, seq[R]);
      if (lo === seq[L] && hi === seq[R] && hi - lo === R - L) {
        framed.push([L, R]);
      }
    }
  }
  const result = [];
  for (const [L, R] of framed) {
    let minimal = true;
    for (const [a, b] of framed) {
      if (L <= a && b <= R && b - a < R - L) {
        minimal = false;
      }
    }
    if (minimal) {
      result.push([L + 1, R + 1]);
    }
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Stores the length of the permutation as n.', 'Both loops below run up to n.', 'Reads seq.length once.', 'Reading seq.length in each loop works too.', 'Naming a size used by several loops.'),
      N(3, 'Starts an empty list of every framed interval found.', 'Minimality can only be judged once all framed intervals are known.', 'Each entry will be a 0-based [L, R] pair.', 'Checking minimality on the fly needs the cleverer order of the optimal approach.', 'Collect first, filter second.'),
      N(4, 'Picks each possible start L.', 'A framed interval can start anywhere.', 'L runs over every index.', 'Stopping L early is possible but not needed at this size.', 'The outer loop of an all-intervals search.'),
      N(5, 'Starts the running minimum lo at seq[L].', 'The interval [L, L] holds only seq[L].', 'lo will shrink as R moves right.', 'Recomputing the minimum of each slice costs an extra factor n.', 'A running minimum over a growing window.'),
      N(6, 'Starts the running maximum hi at seq[L].', 'Same reason: the window starts with one value.', 'hi will grow as R moves right.', 'Recomputing the maximum each time costs an extra factor n.', 'A running maximum over a growing window.'),
      N(7, 'Extends the end R one step at a time.', 'Every end after L gives one candidate interval.', 'R runs from L + 1 to the last index.', 'Starting R at L would test one-value intervals, which can never be framed.', 'Growing a window to the right.'),
      N(8, 'Updates the running minimum with seq[R].', 'The condition below needs the smallest value in [L, R].', 'Math.min of the old minimum and the new value.', 'An if statement does the same.', 'Maintaining a window minimum in O(1).'),
      N(9, 'Updates the running maximum with seq[R].', 'The condition below needs the largest value in [L, R].', 'Math.max of the old maximum and the new value.', 'An if statement does the same.', 'Maintaining a window maximum in O(1).'),
      N(10, 'Checks the three framed rules: first is smallest, last is largest, no value missing.', 'Values are all different, so R - L + 1 values spanning exactly max - min + 1 numbers means none is missing.', 'Three comparisons joined with &&.', 'Sorting the slice and checking it counts up by one works but costs O(n log n) per interval.', 'Testing that a window holds a run of consecutive values.'),
      N(11, 'Records [L, R] as a framed interval.', 'It meets all the rules.', 'push adds the pair to the list.', 'Recording only the shortest one per L would prune early.', 'Collecting candidates.'),
      N(15, 'Starts an empty answer list.', 'Only the framed intervals with nothing framed inside will go here.', 'Entries will be 1-based pairs.', 'Filtering framed in place is harder to read.', 'Building a filtered result.'),
      N(16, 'Takes each framed interval [L, R] in turn.', 'Each one is minimal or not on its own.', 'Destructures the pair from the list, in increasing L.', 'Sorting by length first would let shorter ones be checked first.', 'The outer loop of an all-pairs filter.'),
      N(17, 'Assumes [L, R] is minimal until something inside it is found.', 'Minimal means no other framed interval lies inside.', 'A flag set to true.', 'Using some() on the list is the same test in one line.', 'Assume, then try to disprove.'),
      N(18, 'Takes each framed interval [a, b] to compare against.', 'Any of them might sit inside [L, R].', 'Destructures every pair, including [L, R] itself.', 'Only intervals with a ≥ L could fit inside, but every one is checked here.', 'The inner loop of an all-pairs filter.'),
      N(19, 'Checks whether [a, b] lies inside [L, R] and is shorter.', 'A shorter framed interval inside makes [L, R] not minimal.', 'Containment on both ends plus a strict length test, which also excludes [L, R] itself.', 'Comparing a !== L || b !== R instead of lengths also excludes itself.', 'Testing interval containment.'),
      N(20, 'Marks [L, R] as not minimal.', 'A shorter framed interval sits inside it.', 'The flag drops to false.', 'Breaking out of the loop here would save a few checks.', 'Disproving an assumption.'),
      N(23, 'Checks whether [L, R] stayed minimal.', 'Only minimal ones are reported.', 'Reads the flag set by the inner loop.', 'Nothing simpler.', 'Filtering on a flag.'),
      N(24, 'Adds [L, R] to the answer in 1-based form.', 'The output counts positions from 1.', 'Adds one to both ends.', 'Converting at the end with map works too.', 'Shifting indices for the output format.'),
      N(27, 'Returns the minimal framed intervals, ordered by L.', 'framed was built with L increasing, and filtering keeps that order.', 'result holds 1-based pairs.', 'Sorting at the end would be needed only if the order were lost.', 'Returning a filtered list in its natural order.'),
    ],
    complexity: { time: 'O(n² + k²)', space: 'O(k)', reason: 'All n(n - 1)/2 intervals are tested in O(1) each, then each of the k framed intervals is compared with every other one; the list of framed intervals takes O(k) memory.' },
  },
  optimal: {
    name: 'One scan with monotonic stacks and a key table',
    idea: 'In a framed [L, R], seq[R] - seq[L] = R - L, so seq[L] - L = seq[R] - R: the two ends share a key. Scan R left to right. A decreasing stack gives the nearest bigger value to the left of R (the fence: L must lie right of it). An increasing stack keeps the starts that are still the minimum up to R, grouped by key. The newest such start with R\'s key, if it is right of the fence, gives the shortest framed interval ending at R; it is minimal exactly when its L is right of every L reported before.',
    watch: ['R', 'maxs', 'fence', 'mins', 'gone', 'key', 'same', 'L', 'byKey', 'result', 'lastL'],
    listing: `function solve({ seq }) {
  const n = seq.length;
  const mins = [];
  const maxs = [];
  const byKey = new Map();
  const result = [];
  let lastL = -1;
  for (let R = 0; R < n; R++) {
    while (maxs.length > 0 && seq[maxs[maxs.length - 1]] < seq[R]) {
      maxs.pop();
    }
    const fence = maxs.length > 0 ? maxs[maxs.length - 1] : -1;
    maxs.push(R);
    while (mins.length > 0 && seq[mins[mins.length - 1]] > seq[R]) {
      const gone = mins.pop();
      byKey.get(seq[gone] - gone).pop();
    }
    const key = seq[R] - R;
    const same = byKey.get(key) ?? [];
    const L = same.length > 0 ? same[same.length - 1] : -1;
    if (L > fence && L > lastL) {
      result.push([L + 1, R + 1]);
      lastL = L;
    }
    same.push(R);
    byKey.set(key, same);
    mins.push(R);
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Stores the length of the permutation as n.', 'The scan runs over every index once.', 'Reads seq.length once.', 'Reading seq.length in the loop works too.', 'Naming a size the scan depends on.'),
      N(3, 'Starts the stack of possible starts, mins.', 'A start L is usable only while no smaller value has appeared after it; these indices have increasing values.', 'An array used as a stack of indices.', 'Checking each old start against every later value costs O(n²).', 'A monotonic stack of "still the minimum" positions.'),
      N(4, 'Starts the stack used to find the nearest bigger value to the left, maxs.', 'If a bigger value sits between L and R, seq[R] is not the largest, so L must lie right of it.', 'An array of indices with decreasing values.', 'Scanning left from R each time costs O(n) per R.', 'A monotonic stack for "previous greater element".'),
      N(5, 'Starts a table from key (value minus index) to the live starts with that key.', 'Both ends of a framed interval share the key seq[i] - i.', 'A Map whose values are lists of indices, oldest first.', 'Searching mins for a matching key costs O(n) per R.', 'Grouping positions by an invariant.'),
      N(6, 'Starts the answer list.', 'Minimal intervals are added as they are found.', 'Entries are 1-based pairs.', 'Collecting all framed intervals and filtering later is the brute force.', 'Building the output during the scan.'),
      N(7, 'Starts lastL, the start of the latest reported interval, at -1.', 'A new interval is minimal only if its start is right of every earlier one.', '-1 is left of every index.', 'Checking against the whole result list costs more.', 'Remembering the rightmost reported start.'),
      N(8, 'Treats each position R as a possible end.', 'Every framed interval has exactly one end.', 'R runs from 0 to n - 1.', 'Scanning starts instead needs the mirror-image stacks.', 'A single left-to-right scan.'),
      N(9, 'While the top of maxs holds a smaller value than seq[R], keeps popping.', 'Those positions can never be the nearest bigger value for R or anything after it.', 'Compares the value at the top index with seq[R].', 'Keeping them would make the stack scan slower.', 'Maintaining a decreasing stack.'),
      N(10, 'Pops an index whose value is smaller than seq[R].', 'seq[R] hides it from every later end.', 'pop removes the top index.', 'Nothing simpler.', 'Discarding dominated positions.'),
      N(12, 'Reads the fence: the nearest index left of R with a bigger value, or -1.', 'A framed interval ending at R must start right of it.', 'After popping, the top of maxs is that index.', 'Scanning left from R gives the same index in O(n).', 'Previous-greater-element lookup.'),
      N(13, 'Pushes R onto maxs.', 'R may be the fence for later ends.', 'push adds R on top.', 'Nothing simpler.', 'Maintaining a decreasing stack.'),
      N(14, 'While the top of mins holds a bigger value than seq[R], keeps removing it.', 'Once a smaller value appears, that start is no longer the minimum of any longer interval.', 'Compares the value at the top index with seq[R].', 'Leaving it would allow starts that are not the minimum.', 'Maintaining an increasing stack.'),
      N(15, 'Pops that start off mins as gone.', 'It can never again be the left end of a framed interval.', 'pop returns the removed index.', 'Marking it dead in a flag array works too.', 'Retiring a candidate.'),
      N(16, 'Removes gone from its key list in the table too.', 'The table must only offer starts that are still usable.', 'gone is the newest live start, so it is the last entry of its key list.', 'Filtering the key list would cost more.', 'Keeping two structures in step.'),
      N(18, 'Computes R\'s key, seq[R] - R.', 'A start with the same key is exactly far enough below seq[R] for no value to be missing.', 'One subtraction.', 'Comparing seq[R] - seq[L] with R - L for each start costs O(n).', 'Turning a pair condition into an equal-key lookup.'),
      N(19, 'Fetches the live starts with that key.', 'Only these can pair with R.', 'Map.get, or a fresh empty list if the key is new.', 'A plain object would also work as the table.', 'Looking up a group by key.'),
      N(20, 'Takes the newest of them as L, or -1 if there is none.', 'The newest gives the shortest framed interval ending at R; an older one would contain it.', 'The last entry of the list.', 'Trying every entry is unnecessary: if the newest is blocked by the fence, so are the older ones.', 'Choosing the nearest candidate.'),
      N(21, 'Checks that L is right of the fence and right of every reported start.', 'Right of the fence makes [L, R] framed; right of lastL means no reported interval lies inside it, so it is minimal.', 'Two comparisons; L = -1 fails both.', 'Checking containment against every reported interval costs more.', 'Accepting a candidate only when both rules hold.'),
      N(22, 'Adds [L, R] to the answer in 1-based form.', 'It is framed and holds no other framed interval.', 'Adds one to both ends; starts come out in increasing order.', 'Converting at the end works too.', 'Reporting a result as it is found.'),
      N(23, 'Remembers L as the latest reported start.', 'A later interval starting at or before L would contain this one.', 'A plain assignment.', 'Nothing simpler.', 'Updating the rightmost reported start.'),
      N(25, 'Adds R to the list for its key.', 'R may be the left end of a later framed interval.', 'push on the key list, newest last.', 'Nothing simpler.', 'Registering a new candidate start.'),
      N(26, 'Stores the key list back in the table.', 'A brand-new list must be saved under its key.', 'Map.set with the same list object.', 'Only new lists need saving, but always saving is simpler.', 'Keeping a table entry up to date.'),
      N(27, 'Pushes R onto mins.', 'R is the minimum of [R, R] and may start a framed interval.', 'push adds R on top; values on mins stay increasing.', 'Nothing simpler.', 'Maintaining an increasing stack.'),
      N(29, 'Returns the minimal framed intervals, ordered by L.', 'Each was reported with a start right of the previous one, so the list is already sorted.', 'result holds 1-based pairs.', 'Sorting at the end is unnecessary.', 'Returning a result built in order.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every index is pushed and popped at most once on each stack and once in the key table, with O(1) map work per step; the stacks and table hold at most n indices.' },
  },
  teaching: {
    statement: 'You are given a permutation of 0 to n - 1 that starts with 0, ends with n - 1, and never has a number followed directly by the next number up. A stretch from position L to R is framed when its first value is its smallest, its last value is its largest, and it holds every whole number between them exactly once. A framed stretch is minimal when no shorter framed stretch lies completely inside it. List all minimal framed stretches as 1-based [L, R] pairs in increasing order of L.',
    inputFormat: 'seq: n distinct whole numbers forming a permutation of 0..n - 1, with seq[0] = 0, seq[n - 1] = n - 1 and never seq[i + 1] = seq[i] + 1.',
    outputFormat: 'The minimal framed stretches as 1-based pairs [L, R], ordered by L. There is always at least one, because the whole array is framed.',
    intuition: 'Because the values are distinct, "no value missing" means max - min = R - L. With the minimum at L and the maximum at R, that is seq[R] - seq[L] = R - L, or seq[L] - L = seq[R] - R: both ends share a key. So for each end R, the question is which start with the same key is still the minimum and has no bigger value between it and R. Two monotonic stacks answer both questions as the scan goes.',
    bruteForce: 'Test every interval with a running min and max, collect the framed ones, then keep those with no shorter framed interval inside: O(n² + k²).',
    optimal: 'Scan R once. A decreasing stack gives the fence (nearest bigger value to the left); an increasing stack, grouped by key, keeps the usable starts. The newest same-key start right of the fence is the shortest framed interval ending at R, and it is minimal when it starts right of the last one reported: O(n).',
    edgeCases: ['The smallest input, n = 4, has only one possible permutation shape and one answer: the whole array.', 'Minimal intervals may share an endpoint, like [1, 4] and [4, 7].', 'A framed interval inside another means the outer one is not minimal.', 'With up to 100,000 numbers (original), testing all intervals is too slow; the linear scan is needed.'],
    mistakes: ['Forgetting that the first value must be the minimum and the last the maximum; a stretch of consecutive values alone is not enough.', 'Reporting every framed interval instead of only the minimal ones.', 'Printing 0-based positions when the answer is 1-based.'],
    hints: ['With distinct values, how can you tell from the min and max alone that nothing is missing?', 'Rewrite seq[R] - seq[L] = R - L so each side mentions only one end.', 'For a fixed end R, which start with the right key gives the shortest interval?'],
    interview: 'This is the classic "empodia" task. Start from the O(n²) running min/max check, then derive the key seq[i] - i and explain the two stacks (previous greater for the fence, live minima for the starts). Argue why only the newest same-key start matters and why comparing with the last reported start is enough for minimality.',
  },
  examples: [
    { name: 'Two blocks sharing an end', raw: { seq: '0, 2, 1, 3, 5, 4, 6' }, why: 'Positions 1–4 hold 0 2 1 3 and positions 4–7 hold 3 5 4 6; both are framed and minimal, and they share position 4.' },
    { name: 'A block hidden inside', raw: { seq: '0, 6, 2, 4, 3, 5, 1, 7' }, why: 'Positions 3–6 (2 4 3 5) are framed, so the whole array, which contains them, is not minimal.' },
    { name: 'Smallest size', raw: { seq: '0, 2, 1, 3' }, why: 'n = 4: only the whole array is framed.' },
    { name: 'Many candidates, one answer', raw: { seq: '0, 2, 4, 1, 3, 5' }, why: 'No shorter stretch has its minimum first and its maximum last with nothing missing, so the whole array is the only answer.' },
  ],
  generate(rand) {
    const n = randInt(rand, 4, rand() < 0.3 ? 6 : 10);
    let seq: number[] = [];
    for (let tries = 0; tries < 500; tries++) {
      const mid: number[] = Array.from({ length: n - 2 }, (_, k): number => k + 1);
      for (let k = mid.length - 1; k > 0; k--) {
        const j = randInt(rand, 0, k);
        const t = mid[k] ?? 0;
        mid[k] = mid[j] ?? 0;
        mid[j] = t;
      }
      seq = [0, ...mid, n - 1];
      if (seq.every((x, k) => k === 0 || x !== (seq[k - 1] ?? 0) + 1)) break;
    }
    if (!seq.every((x, k) => k === 0 || x !== (seq[k - 1] ?? 0) + 1)) seq = [0, 2, 1, 3];
    return { seq: seq.join(', ') };
  },
});
