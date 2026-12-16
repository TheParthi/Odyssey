import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly secret: number[];
  readonly target: number;
}

const MAX_LEN = 12;
const LIM = 10000;

const header = solveNote(
  'finds the index of target in a hidden sorted array that can only be read through reader.get, or returns -1',
  'secret (the hidden array, used only to build the reader) and target',
  'A plain function drives the reader; the ArrayReader class stands in for the API the platform would give you.',
  'Searching data whose length is unknown or expensive to ask for: a paged API, a log file, a stream with an end marker.',
);

/** Notes for the ArrayReader class, the same in both listings; `c` is the line of `class ArrayReader {`. */
function readerNotes(c: number): LineNote[] {
  return [
    N(c, 'Declares ArrayReader, the stand-in for the hidden array API.', 'The real problem never shows the array or its length; only get may read it.', 'The class is defined when the listing loads, before solve is called.', 'A closure holding the array would hide it just as well.', 'Simulating an API whose internals the caller must not see.'),
    N(c + 1, 'Builds a reader over the hidden array.', 'get needs the array to answer from, and solve must not touch it directly.', 'The constructor runs once, when solve says new ArrayReader(secret).', 'Passing the array to every get call would leak it to the caller.', 'Setting up an object that wraps hidden data.'),
    N(c + 2, 'Stores the hidden array inside the reader.', 'get reads from it; solve itself never reads this field.', 'A plain field assignment on the new object.', 'Copying the array first is not needed because nothing changes it.', 'Keeping the hidden data of a simulated API.'),
    N(c + 4, 'Declares get(k), the only way to read the array.', 'Every value solve sees comes through this method.', 'It takes an index and returns the value there, or a huge sentinel past the end.', 'Throwing an error past the end would force solve to catch it.', 'A read API with an out-of-range sentinel.'),
    N(c + 5, 'Checks whether k is past the end of the hidden array.', 'Past the end the API promises the largest 32-bit integer instead of a value.', 'k is compared with the stored array\'s length.', 'Returning undefined would break the < comparisons in solve.', 'Guarding an index before reading.'),
    N(c + 6, 'Returns 2147483647, the "past the end" sentinel.', 'It is larger than any allowed value, so the search treats it like a wall on the right.', 'This is 2^31 - 1, the largest 32-bit signed integer.', 'Infinity would work in JavaScript but the original API uses this number.', 'A sentinel that keeps comparisons valid.'),
    N(c + 8, 'Returns the value stored at index k.', 'k is inside the array, so the real value is handed out.', 'A plain index into the stored array.', 'Nothing simpler reads one cell.', 'The normal path of a read API.'),
  ];
}

const READER = `class ArrayReader {
  constructor(secret) {
    this.secret = secret;
  }
  get(k) {
    if (k >= this.secret.length) {
      return 2147483647;
    }
    return this.secret[k];
  }
}`;

function picture(v: Vars, input: In): Viz {
  const n = input.secret.length;
  const marks: Record<string, number> = {};
  for (const name of ['i', 'lo', 'hi', 'mid', 'k']) {
    const x = v[name];
    if (typeof x === 'number' && x >= 0 && x < n) marks[name] = x;
  }
  const lo = typeof v['lo'] === 'number' ? v['lo'] : null;
  const hi = typeof v['hi'] === 'number' ? Math.min(v['hi'], n - 1) : null;
  const range: [number, number] | null = lo !== null && hi !== null && lo <= hi && lo < n ? [lo, hi] : null;
  return arrayViz(input.secret, { marks, highlight: Object.values(marks), range });
}

export const searchInASortedArrayOfUnknownSize = problem<In, number>({
  id: 'search-in-a-sorted-array-of-unknown-size',
  title: 'Search in a Sorted Array of Unknown Size',
  source: restCredit(621, 'Search in a Sorted Array of Unknown Size', [
    page('TakeUForward practice page: "Search in a Sorted Array of Unknown Size"', 'https://takeuforward.org/practice/dsa/search-in-a-sorted-array-of-unknown-size'),
    doocs(702, 'Search in a Sorted Array of Unknown Size'),
    leetcode('search-in-a-sorted-array-of-unknown-size', 702, 'Search in a Sorted Array of Unknown Size'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0621'],
  fields: [
    { name: 'secret', label: 'Hidden sorted array', hint: '1 to 12 whole numbers from -10000 to 10000, strictly increasing, separated by commas. Your code may only read it through reader.get.' },
    { name: 'target', label: 'Target', hint: 'A whole number from -10000 to 10000.' },
  ],
  limits: '1–12 strictly increasing numbers, each -10000 to 10000; target in the same range. (The original allows up to 10,000 numbers; twelve keep every probe visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['secret'], 'secret', { min: 1, max: MAX_LEN, lo: -LIM, hi: LIM });
    if (!a.ok) return a;
    for (let k = 1; k < a.input.length; k++) {
      const prev = a.input[k - 1] ?? 0;
      const cur = a.input[k] ?? 0;
      if (cur <= prev) return err('secret', `The array must be strictly increasing, but ${S(cur)} comes after ${S(prev)}.`);
    }
    const t = intValue(raw['target'], 'target', -LIM, LIM);
    if (!t.ok) return t;
    return { ok: true, input: { secret: a.input, target: t.input } };
  },
  oracle({ secret, target }) {
    return secret.indexOf(target);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Walk right until the value reaches the target',
    idea: 'Read index 0, 1, 2, … one at a time while the value is still below the target. Because the array is sorted, the first value that is not below the target is either the target or proof that it is absent. Past the end the reader returns a huge sentinel, which also stops the walk.',
    watch: ['i', 'v', 'k'],
    listing: `function solve({ secret, target }) {
  const reader = new ArrayReader(secret);
  let i = 0;
  let v = reader.get(0);
  while (v < target) {
    i++;
    v = reader.get(i);
  }
  if (v === target) {
    return i;
  }
  return -1;
}
${READER}`,
    notes: [
      header,
      N(2, 'Creates the reader over the hidden array.', 'In the real problem the platform supplies the reader; here this object plays that part.', 'new runs the ArrayReader constructor with the hidden array.', 'Reading secret directly would break the rules of the problem.', 'Setting up a simulated API before using it.'),
      N(3, 'Starts at index 0, i.', 'The walk checks indices from the left, one by one.', 'i is the index whose value is held in v.', 'Starting anywhere else could skip the target.', 'The cursor of a linear scan.'),
      N(4, 'Reads the first value, v.', 'The loop condition needs the value at the current index.', 'reader.get(0) returns the first value, or the sentinel if the array were empty.', 'Calling get inside the loop condition would hide the read.', 'Priming a loop with its first value.'),
      N(5, 'Keeps walking while the value is still below the target.', 'In a sorted array the target can only be further right.', 'The sentinel past the end is larger than any target, so the walk always stops.', 'Checking v === target inside the loop works but needs a second exit.', 'A linear scan that stops at the first value not below a key.'),
      N(6, 'Moves one index to the right.', 'The current value was too small to be the target.', 'i grows by exactly one.', 'Jumping further is what the optimal version does.', 'Advancing a scan cursor.'),
      N(7, 'Reads the value at the new index.', 'The loop condition must see the new value.', 'reader.get(i); past the end it returns the sentinel.', 'Reading ahead of i would need extra bookkeeping.', 'Fetching the next element through an API.'),
      N(9, 'Checks whether the walk stopped exactly on the target.', 'The first value not below the target is the only place it could be.', 'A single equality test.', 'Testing v > target would need the opposite branches.', 'Deciding found or not found after a scan.'),
      N(10, 'Returns the index of the target.', 'The value at i equals the target.', 'i is the answer.', 'Returning the value would not say where it is.', 'Reporting a successful search.'),
      N(12, 'Returns -1: the target is not in the array.', 'The walk passed the place where the target would have to be.', 'The problem asks for -1 when the target is absent.', 'Throwing an error would make the caller handle a normal case as a failure.', 'Reporting an unsuccessful search.'),
      ...readerNotes(14),
    ],
    complexity: { time: 'O(p)', space: 'O(1)', reason: 'The walk reads every index up to p, the target\'s position (or where it would be); only two numbers are kept.' },
  },
  optimal: {
    name: 'Double the right edge, then binary search',
    idea: 'The length is unknown, so first find a window that must contain the target: keep doubling hi until reader.get(hi) is at least the target (the sentinel past the end counts). The previous hi becomes lo. Then run an ordinary binary search between lo and hi.',
    watch: ['lo', 'hi', 'mid', 'v', 'k'],
    listing: `function solve({ secret, target }) {
  const reader = new ArrayReader(secret);
  let lo = 0;
  let hi = 1;
  let mid = 0;
  let v = reader.get(hi);
  while (v < target) {
    lo = hi;
    hi = hi * 2;
    v = reader.get(hi);
  }
  while (lo <= hi) {
    mid = lo + Math.floor((hi - lo) / 2);
    v = reader.get(mid);
    if (v === target) {
      return mid;
    }
    if (v < target) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return -1;
}
${READER}`,
    notes: [
      header,
      N(2, 'Creates the reader over the hidden array.', 'In the real problem the platform supplies the reader; here this object plays that part.', 'new runs the ArrayReader constructor with the hidden array.', 'Reading secret directly would break the rules of the problem.', 'Setting up a simulated API before using it.'),
      N(3, 'Starts the window\'s left edge at index 0, lo.', 'Nothing has been ruled out yet.', 'lo is the leftmost index the target could still be at.', 'Starting lo at 1 would skip the first element.', 'Opening a search window.'),
      N(4, 'Starts the window\'s right edge at index 1, hi.', 'Doubling needs a positive start; 0 doubled stays 0.', 'hi is the index probed to see whether the window is wide enough.', 'Starting at a larger guess also works but may overshoot a tiny array by more.', 'The first probe of an exponential search.'),
      N(5, 'Declares the binary search probe, mid.', 'Declaring it before the loops lets every step show it.', 'It gets its first real value inside the second loop.', 'Declaring it inside the loop works too but hides it between steps.', 'Preparing loop state ahead of time.'),
      N(6, 'Reads the value at the right edge, v.', 'The loop must know whether hi is already at or past the target.', 'reader.get(hi); past the end it returns the sentinel.', 'Calling get inside the loop condition would hide the read.', 'Priming a loop with its first value.'),
      N(7, 'Keeps widening while the right edge is still below the target.', 'If the value at hi is smaller, the target lies further right.', 'The sentinel past the end always stops this loop.', 'Growing hi by one each time is the slow brute-force walk.', 'The growth phase of an exponential (galloping) search.'),
      N(8, 'Moves the left edge up to the old right edge.', 'Everything up to hi is below the target, so the window can start at hi.', 'lo takes the value of hi.', 'lo = hi + 1 is also correct, since the value at hi is below the target.', 'Shrinking the window from the left while it grows.'),
      N(9, 'Doubles the right edge.', 'Doubling reaches any position p in about log2(p) steps.', 'hi becomes hi * 2.', 'Adding a fixed amount would take p / step probes.', 'Exponential growth of a search bound.'),
      N(10, 'Reads the value at the new right edge.', 'The loop condition must see it.', 'reader.get(hi); past the end it returns the sentinel.', 'Reading every index between old and new hi would waste calls.', 'Probing the new bound.'),
      N(12, 'Searches while the window [lo, hi] is not empty.', 'The target, if present, lies between lo and hi.', 'Both edges are inclusive; the loop ends when they cross.', 'A half-open window needs different update rules.', 'A classic binary search loop.'),
      N(13, 'Picks the middle of the window, mid.', 'Testing the middle halves the window either way.', 'lo plus half the gap, rounded down.', '(lo + hi) / 2 gives the same here; the gap form avoids overflow in fixed-size integers.', 'Choosing the probe of a binary search.'),
      N(14, 'Reads the value at mid.', 'The decision needs the value there.', 'reader.get(mid); positions past the end read as the sentinel.', 'Nothing else may read the array.', 'Fetching the probe value through an API.'),
      N(15, 'Checks whether mid holds the target.', 'If so, the search is over.', 'A single equality test.', 'Testing it last would still work but may cost an extra comparison.', 'The hit test of a binary search.'),
      N(16, 'Returns mid, the target\'s index.', 'The value at mid equals the target.', 'mid is the answer.', 'Returning the value would not say where it is.', 'Reporting a successful search.'),
      N(18, 'Checks whether the value at mid is below the target.', 'That decides which half can still hold the target.', 'One comparison of v with target.', 'Comparing target with v the other way round needs swapped branches.', 'The direction test of a binary search.'),
      N(19, 'Moves lo just past mid.', 'mid and everything left of it are below the target.', 'lo becomes mid + 1.', 'lo = mid could loop forever on a two-entry window.', 'Discarding the left half.'),
      N(21, 'Moves hi just before mid.', 'mid and everything right of it are above the target (or past the end).', 'hi becomes mid - 1.', 'hi = mid could loop forever on a two-entry window.', 'Discarding the right half.'),
      N(24, 'Returns -1: the target is not in the array.', 'The window became empty without a hit.', 'The problem asks for -1 when the target is absent.', 'Throwing an error would make the caller handle a normal case as a failure.', 'Reporting an unsuccessful search.'),
      ...readerNotes(26),
    ],
    complexity: { time: 'O(log p)', space: 'O(1)', reason: 'Doubling reaches past position p in about log2(p) probes, and the binary search over a window of that size costs another log2(p).' },
  },
  teaching: {
    statement: 'A strictly increasing list of whole numbers is hidden from you, and you are not told how long it is. The only way to look inside is reader.get(i), which returns the value at index i, or 2147483647 if i is past the end. Return the index where target sits, or -1 if it is not in the list. Aim for a number of get calls that grows with the logarithm of the target\'s position.',
    inputFormat: 'secret: the hidden increasing list (used only to build the reader). target: the whole number to look for.',
    outputFormat: 'One number: the index of target in the hidden list, or -1 when it is absent.',
    intuition: 'Binary search needs a right edge, and the length is unknown. Doubling an index (1, 2, 4, 8, …) finds a point at or beyond the target in a few probes; the huge out-of-range value conveniently counts as "beyond". That doubling also hands you a left edge, the last probe that was too small.',
    bruteForce: 'Read indices 0, 1, 2, … until the value is no longer below the target, then compare: O(p) get calls where p is the target\'s position.',
    optimal: 'Grow hi by doubling until get(hi) is at least the target, then binary search between the last two probes: O(log p) get calls, O(1) memory.',
    edgeCases: ['A list of one number.', 'Target smaller than the first value → -1 at once.', 'Target larger than every value → the probes run past the end and meet the sentinel.', 'Negative numbers in the list and as the target.'],
    mistakes: ['Starting hi at 0, so doubling never moves it.', 'Treating the sentinel as a real value that could equal the target.', 'Setting lo = mid or hi = mid in the inclusive binary search, which can loop forever.'],
    hints: ['You need a right boundary for binary search. How can you find one quickly without knowing the length?', 'What does get return past the end, and how does that compare with any target?'],
    interview: 'Point out that the sentinel makes "past the end" behave like a very large value, so no length is needed. Name the technique (exponential or galloping search) and count probes: about 2·log2(p).',
  },
  examples: [
    { name: 'Found after a few doublings', raw: { secret: '-40, -12, 0, 7, 19, 33, 58, 71, 90', target: '58' }, why: 'hi doubles 1 → 2 → 4 → 8, then one binary search probe lands on index 6.' },
    { name: 'Absent, between two values', raw: { secret: '3, 8, 15, 22, 41', target: '20' }, why: 'The window [2, 4] is searched from both sides and closes without a hit: -1.' },
    { name: 'Larger than everything', raw: { secret: '-7, -3', target: '9' }, why: 'Probes run past the end, where the reader returns the sentinel 2147483647: -1.' },
    { name: 'One number, found', raw: { secret: '5', target: '5' }, why: 'The smallest list: index 1 is already past the end, and index 0 holds the target.' },
    { name: 'Smaller than everything', raw: { secret: '4, 6', target: '-2' }, why: 'The first value is already above the target, so the answer is -1 straight away.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, MAX_LEN);
    const span = rand() < 0.5 ? 30 : LIM;
    const set = new Set<number>();
    while (set.size < len) set.add(randInt(rand, -span, span));
    const secret = [...set].sort((a, b) => a - b);
    const target = rand() < 0.5 ? (secret[randInt(rand, 0, len - 1)] ?? 0) : randInt(rand, -span, span);
    return { secret: secret.join(', '), target: S(target) };
  },
});
