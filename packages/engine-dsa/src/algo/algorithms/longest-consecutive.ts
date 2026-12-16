import { intList, randInt } from '../inputs.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { arrayViz } from '../viz.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  const set = new Set(nums);
  let best = 0;
  for (const x of set) {
    if (set.has(x - 1)) continue;
    let len = 1;
    while (set.has(x + len)) len++;
    if (len > best) best = len;
  }
  return best;
}`;

const S = String;

const brute: Approach<In, number> = {
  key: 'brute',
  name: 'Count upwards from every value with a linear search',
  idea: 'From every value x, keep asking "is x + 1 somewhere in the list?" by scanning the whole list, and count how far the run goes. Each question costs a full scan, so it is O(n²) for one value and up to O(n³) overall.',
  listing: `function solve({ nums }) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    let x = nums[i];
    let len = 1;
    while (nums.includes(x + 1)) {
      x++;
      len++;
    }
    best = Math.max(best, len);
  }
  return best;
}`,
  syntaxLines: [9, 11, 13],
  notes: [
    N(1, 'Declares solve, which returns the length of the longest run of consecutive values.', 'The playground and the tests call solve with the parsed list.', 'The list is only read; the answer is a length.', 'Starting with the plainest correct method makes the saving of each later idea visible.', 'A first, obviously correct answer to check faster ones against.'),
    N(2, 'Starts best, the longest run measured so far, at 0.', 'It is raised by the first run measured, which is at least 1.', 'A plain number that is only ever raised, never lowered.', 'Starting at 1 also works for a non-empty list; 0 is safe for any list.', 'A running maximum over many candidates.'),
    N(3, 'Visits every position of the list as a possible run start.', 'Any value might be where the longest run begins.', 'i runs from 0 up to the last index, duplicates included.', 'Skipping values whose x - 1 exists is the saving the optimal approach makes.', 'Trying every candidate in turn.'),
    N(4, 'Copies the value at i into x, the current end of the run.', 'x moves upwards as the run grows, so it needs its own variable.', 'let allows x to be increased on line 7.', 'Changing nums[i] instead would corrupt the list for later searches.', 'A cursor that walks through values rather than positions.'),
    N(5, 'Starts len at 1: the run so far is just x itself.', 'x is in the list, so the run has at least one value.', 'len counts values in the run, not steps taken.', 'Storing the run as a list would cost memory for no benefit.', 'Counting the length of a run.'),
    N(6, 'Asks whether x + 1 appears anywhere in the list.', 'The run grows only while the next value exists.', 'includes scans the list from the start, so each question costs up to n comparisons.', 'A Set answers the same question in constant time, which is the optimal approach.', 'Membership tests on a short, unsorted list.'),
    N(7, 'Moves x up to the next value of the run.', 'x + 1 was found, so it now ends the run.', 'x++ increases x by one.', 'Searching for nums[i] + len instead would avoid x, at the cost of a less obvious condition.', 'Walking upwards through consecutive values.'),
    N(8, 'Adds one to the run length.', 'One more consecutive value has joined the run.', 'len++ increases the count by one.', 'Computing len as x - nums[i] + 1 at the end works too.', 'Counting during a walk.'),
    N(10, 'Keeps the longer of best and this run.', 'The answer is the longest run over every starting value.', 'Math.max compares the two lengths and returns the larger.', 'Remembering the start value as well would let the run itself be shown.', 'A running maximum over many candidates.'),
    N(12, 'Returns the longest run length.', 'A run has been measured upwards from every value in the list.', 'A whole number, at least 1 for a non-empty list.', 'The cost here is all in the repeated scans of line 6.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(1)', reason: 'Each of the n starting values can walk a run of up to n values, and every step of the walk scans the list with includes, which is up to n comparisons.' },
  run({ nums }, t) {
    let best = 0;
    t.emit('best', 2, 'best = 0: no run measured yet.', arrayViz(nums), [['best', best]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('visit', 3, `i = ${S(i)}: measure the run that starts at the value ${S(nums[i])}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['best', best]]);
      let x = nums[i] ?? 0;
      t.emit('x', 4, `x = ${S(x)}: the run currently ends at ${S(x)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['x', x], ['best', best]]);
      let len = 1;
      t.emit('len', 5, `len = 1: the run so far is just ${S(x)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['x', x], ['len', len], ['best', best]]);
      for (;;) {
        const at = nums.indexOf(x + 1);
        t.emit('search', 6, at >= 0 ? `Scan the list for ${S(x + 1)}: found at index ${S(at)}.` : `Scan the list for ${S(x + 1)}: it is not there, so the run stops.`, arrayViz(nums, { marks: { i }, highlight: at >= 0 ? [at] : [] }), [['i', i], ['x', x], ['len', len], ['best', best]]);
        if (at < 0) break;
        x++;
        t.emit('x++', 7, `x = ${S(x)}: the run now reaches ${S(x)}.`, arrayViz(nums, { marks: { i }, highlight: [at] }), [['i', i], ['x', x], ['len', len], ['best', best]]);
        len++;
        t.emit('len++', 8, `len = ${S(len)}: ${S(nums[i])}…${S(x)} are all present.`, arrayViz(nums, { marks: { i }, highlight: [at] }), [['i', i], ['x', x], ['len', len], ['best', best]]);
      }
      const up = len > best;
      best = Math.max(best, len);
      t.emit('best', 10, up ? `The run ${S(nums[i])}…${S(x)} has length ${S(len)}: best = ${S(best)}.` : `Length ${S(len)} does not beat best (${S(best)}).`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['len', len], ['best', best]]);
    }
    t.emit('done', 12, `The longest run of consecutive values has length ${S(best)}.`, arrayViz(nums), [['best', best]]);
    return best;
  },
};

const better: Approach<In, number> = {
  key: 'better',
  name: 'Sort, then count runs of neighbours',
  idea: 'Sort a copy so consecutive values sit next to each other, then walk it once: a value one more than its neighbour extends the run, an equal value is skipped, anything else starts a new run. The sort makes it O(n log n).',
  listing: `function solve({ nums }) {
  const a = [...nums].sort((p, q) => p - q);
  let best = 1;
  let len = 1;
  for (let i = 1; i < a.length; i++) {
    if (a[i] === a[i - 1]) continue;
    if (a[i] === a[i - 1] + 1) {
      len++;
    } else {
      len = 1;
    }
    best = Math.max(best, len);
  }
  return best;
}`,
  syntaxLines: [9, 11, 13, 15],
  notes: [
    N(1, 'Declares solve, which returns the length of the longest run of consecutive values.', 'The playground and the tests call solve with the parsed list.', "The caller's list is copied before sorting, so it is not changed.", 'Sorting brings each run together, which the brute force had to search for.', 'Run and gap questions over unordered data.'),
    N(2, 'Makes a sorted copy of the list, smallest first.', 'After sorting, the values of a run sit next to each other.', 'The comparator p - q sorts numbers by value, not as text.', 'Sorting the input in place saves the copy but changes the caller\'s list.', 'Sorting to make related items adjacent.'),
    N(3, 'Starts best at 1.', 'The list is non-empty, so a run of one value always exists.', 'It is raised whenever the current run grows past it.', 'Starting at 0 would answer 0 for a one-value list, which is wrong.', 'A maximum over a non-empty set.'),
    N(4, 'Starts len, the run ending at the current value, at 1.', 'The first value on its own is a run of length 1.', 'It grows, resets to 1, or stays the same at each step.', 'Remembering the run start instead and subtracting works too.', 'Counting the length of the current streak.'),
    N(5, 'Walks the sorted copy from its second value to the end.', 'Each value is compared with the one just before it.', 'i starts at 1 so that a[i - 1] always exists.', 'Starting at 0 would need a special case for the missing neighbour.', 'Scanning neighbours in a sorted list.'),
    N(6, 'Skips a value equal to its neighbour.', 'A repeated value neither extends nor breaks a run.', 'continue jumps straight to the next i, leaving len unchanged.', 'Removing duplicates first with a Set gives the same effect.', 'Ignoring duplicates in a sorted scan.'),
    N(7, 'Checks whether this value is exactly one more than its neighbour.', 'Then it continues the run that ends at the neighbour.', 'Strict equality with a[i - 1] + 1.', 'A gap of two or more means the run is broken.', 'Detecting consecutive values.'),
    N(8, 'Adds one to the current run length.', 'The value continues the run.', 'len++ increases the count by one.', 'Keeping len instead of re-counting the run each time is what makes this linear after the sort.', 'Extending a streak.'),
    N(10, 'Starts a new run of length 1.', 'There is a gap before this value, so the old run is over.', 'len is set back to 1, counting this value alone.', 'Updating best only here would miss a run that ends at the last value.', 'Resetting a streak.'),
    N(12, 'Keeps the longer of best and the current run.', 'The longest run can end at any position.', 'Math.max compares the two lengths and returns the larger.', 'Checking after every step makes sure the final run is counted too.', 'A running maximum.'),
    N(14, 'Returns the longest run length.', 'Every run in the sorted copy has been measured.', 'A whole number, at least 1.', 'The set-based optimal approach avoids the O(n log n) sort.', 'The end of a sorted scan.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the copy costs O(n log n) and the walk afterwards is O(n); the sorted copy takes n slots.' },
  run({ nums }, t) {
    const a = [...nums].sort((p, q) => p - q);
    t.emit('sort', 2, `Sorted copy: [${a.join(', ')}]. Runs are now side by side.`, arrayViz(a), [['a', [...a]]]);
    let best = 1;
    t.emit('best', 3, 'best = 1: a single value is always a run.', arrayViz(a, { best: [0, 0] }), [['best', best]]);
    let len = 1;
    let start = 0;
    t.emit('len', 4, `len = 1: the run ending at ${S(a[0])} is just that value.`, arrayViz(a, { range: [0, 0] }), [['len', len], ['best', best]]);
    for (let i = 1; i < a.length; i++) {
      t.emit('visit', 5, `i = ${S(i)}: compare ${S(a[i])} with its neighbour ${S(a[i - 1])}.`, arrayViz(a, { marks: { i }, highlight: [i - 1, i], range: [start, i - 1] }), [['i', i], ['len', len], ['best', best]]);
      const dup = a[i] === a[i - 1];
      t.emit('dup?', 6, dup ? `${S(a[i])} repeats its neighbour: skip it, the run length stays ${S(len)}.` : `${S(a[i])} differs from its neighbour.`, arrayViz(a, { marks: { i }, highlight: [i - 1, i], range: [start, i - 1] }), [['i', i], ['len', len], ['best', best]]);
      if (dup) continue;
      const next = a[i] === (a[i - 1] ?? 0) + 1;
      t.emit('next?', 7, next ? `${S(a[i])} = ${S(a[i - 1])} + 1: it continues the run.` : `${S(a[i])} is more than ${S(a[i - 1])} + 1: there is a gap.`, arrayViz(a, { marks: { i }, highlight: [i - 1, i], range: [start, i - 1] }), [['i', i], ['len', len], ['best', best]]);
      if (next) {
        len++;
        t.emit('len++', 8, `len = ${S(len)}: the run now reaches ${S(a[i])}.`, arrayViz(a, { marks: { i }, highlight: [i], range: [start, i] }), [['i', i], ['len', len], ['best', best]]);
      } else {
        len = 1;
        start = i;
        t.emit('reset', 10, `len = 1: a new run starts at ${S(a[i])}.`, arrayViz(a, { marks: { i }, highlight: [i], range: [i, i] }), [['i', i], ['len', len], ['best', best]]);
      }
      const up = len > best;
      best = Math.max(best, len);
      t.emit('best', 12, up ? `best = ${S(best)}: the longest run so far.` : `len ${S(len)} does not beat best (${S(best)}).`, arrayViz(a, { marks: { i }, range: [start, i] }), [['i', i], ['len', len], ['best', best]]);
    }
    t.emit('done', 14, `The longest run of consecutive values has length ${S(best)}.`, arrayViz(a), [['best', best]]);
    return best;
  },
};

export const longestConsecutive: AlgorithmDef<In, number> = {
  id: 'longest-consecutive',
  title: 'Longest consecutive sequence',
  source: tufCredit(97, 'Longest Consecutive Sequence in an Array', 124, [tufPage('longest-consecutive-sequence-in-an-array', 'Longest Consecutive Sequence in an Array'), leetcode('longest-consecutive-sequence', 128, 'Longest Consecutive Sequence')]),
  family: 'hashing',
  catalogueIds: ['t0097'],
  optimalName: 'Hash set, counting only from run starts',
  approaches: [brute, better],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers in any order, repeats allowed. Up to 16.' }],
  limits: '1–16 numbers, each from -99 to 99.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 16, lo: -99, hi: 99 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  run({ nums }, t) {
    const set = new Set(nums);
    let best = 0;
    const pic = (x: number | null, hot: number | null, found: boolean | null): Viz => ({
      kind: 'hash',
      values: nums,
      marks: {},
      highlight: x === null ? [] : nums.map((v, k) => (v === x ? k : -1)).filter((k) => k >= 0),
      table: [...set].map((v) => ({ key: String(v), value: 'in set' })),
      hot: hot === null ? null : String(hot),
      found,
    });
    t.emit('set', 2, `Put every value in a set: ${String(set.size)} distinct value(s), each checkable in O(1).`, pic(null, null, null), [['size', set.size]]);
    t.emit('best', 3, 'best = 0: no run measured yet.', pic(null, null, null), [['best', best]]);
    for (const x of set) {
      t.emit('visit', 4, `x = ${String(x)}.`.concat(' Could a run start here?'), pic(x, null, null), [['x', x], ['best', best]]);
      const hasPrev = set.has(x - 1);
      t.emit('start?', 5, hasPrev ? `${String(x - 1)} is in the set, so ${String(x)} is in the middle of a run; skip it — the run is measured from its start.` : `${String(x - 1)} is not in the set: ${String(x)} starts a run.`, pic(x, x - 1, hasPrev), [['x', x], ['best', best]]);
      if (hasPrev) continue;
      let len = 1;
      t.emit('len', 6, `len = 1: the run so far is just ${String(x)}.`, pic(x, x, true), [['x', x], ['len', len], ['best', best]]);
      for (;;) {
        const has = set.has(x + len);
        t.emit('extend?', 7, has ? `${String(x + len)} is in the set: the run grows to ${String(len + 1)}.` : `${String(x + len)} is not in the set: the run ${String(x)}…${String(x + len - 1)} ends with length ${String(len)}.`, pic(x, x + len, has), [['x', x], ['len', len], ['best', best]]);
        if (!has) break;
        len++;
      }
      if (len > best) best = len;
      t.emit('best?', 8, best === len ? `best = ${String(best)}.`.concat(' This run is the longest so far.') : `${String(len)} does not beat best (${String(best)}).`, pic(x, null, null), [['x', x], ['len', len], ['best', best]]);
    }
    t.emit('done', 10, `The longest run of consecutive values has length ${String(best)}.`, pic(null, null, null), [['best', best]]);
    return best;
  },
  oracle({ nums }) {
    // Independent: sort distinct values and count runs.
    const s = [...new Set(nums)].sort((a, b) => a - b);
    let best = 0;
    let run = 0;
    s.forEach((v, i) => {
      run = i > 0 && v === (s[i - 1] ?? 0) + 1 ? run + 1 : 1;
      best = Math.max(best, run);
    });
    return best;
  },
  format: (o) => String(o),
  listing,
  syntaxLines: [9, 11],
  notes: [
    { line: 1, what: 'Declares the function; values come in any order.', why: 'The run is about values, not positions: 1, 2, 3 may be scattered anywhere.', how: 'The array is only read.', choice: 'Sorting first makes runs adjacent (O(n log n), the oracle); a set gets O(n).', when: 'Gap and run questions over unordered data.' },
    { line: 2, what: 'Builds a set of the values.', why: '"Is v present?" must be O(1) for the whole method to be linear.', how: 'Duplicates collapse to one entry.', choice: 'A sorted array with binary search would make each check O(log n).', when: 'Membership tests in a loop.' },
    { line: 3, what: 'Starts the best length at 0.', why: 'Raised by the first run measured.', how: 'It only ever increases.', choice: 'Any non-empty input has an answer of at least 1.', when: 'Running maximum.' },
    { line: 4, what: 'Visits each distinct value once.', why: 'Each might start a run.', how: 'Set iteration follows insertion order, so the trace is deterministic.', choice: 'Iterating the set, not the array, avoids re-measuring duplicates.', when: 'Processing distinct values.' },
    { line: 5, what: 'Skips values that are not the start of a run.', why: 'If x − 1 exists, the run is measured from its start instead.', how: 'One set lookup for x − 1.', choice: 'This check is what makes the total work O(n): each run is walked exactly once.', when: 'Starting work only at a sequence\'s beginning.' },
    { line: 6, what: 'Starts measuring a run at x.', why: 'x itself is in the run.', how: 'len = 1 counts x itself.', choice: 'Measuring length rather than storing the run saves memory.', when: 'Counting the length of a run.' },
    { line: 7, what: 'Walks up while x + len is present.', why: 'Each present successor extends the run.', how: 'One lookup per step; stops at the first gap.', choice: 'The inner loop looks quadratic, but line 5 means every value is walked over at most once overall.', when: 'Amortised analysis: nested loops that are still linear.' },
    { line: 8, what: 'Keeps the longest run.', why: 'The answer is the maximum over all runs.', how: 'Comparison and assignment.', choice: 'Track the starting value too if the run itself is needed.', when: 'Running maximum.' },
    { line: 10, what: 'Returns the longest run length.', why: 'Every run has been measured once from its start.', how: 'A whole number, at least 1.', choice: 'O(n) average versus O(n log n) for sorting.', when: 'End of a set-based scan.' },
  ],
  complexity: { time: 'O(n) on average', space: 'O(n)', reason: 'Building the set is O(n); each value is examined by line 5 once and walked over by line 7 at most once, because only run starts are walked.' },
  teaching: {
    statement: 'Given an unsorted list of whole numbers, return the length of the longest set of values that form a run of consecutive integers (like 4, 5, 6, 7), wherever they appear in the list.',
    inputFormat: 'A non-empty list of whole numbers; any order, repeats allowed.',
    outputFormat: 'One number: the length of the longest run.',
    intuition: 'Put everything in a set. Only start counting at a value whose predecessor is missing — that is a run\'s beginning — and count upwards.',
    bruteForce: 'For each value, count upwards by scanning the list for the next value each time: up to O(n³). Sorting first and counting neighbours: O(n log n).',
    optimal: 'Hash set plus "start only at run beginnings": O(n) average time, O(n) memory.',
    edgeCases: ['Duplicates do not lengthen a run.', 'Negative numbers.', 'All values isolated → 1.'],
    mistakes: ['Counting from every value, which is O(n²).', 'Counting duplicates as extra length.', 'Assuming positions matter.'],
    hints: ['How do you know that x is the first value of its run?', 'How many times is each value walked over in total?'],
    interview: 'Show the sort-based O(n log n) answer first, then the set trick and the amortised argument for O(n).',
  },
  examples: [
    { name: 'Scattered run', raw: { nums: '50, 4, 90, 1, 3, 2' }, why: '1, 2, 3, 4 are scattered but form a run of 4.' },
    { name: 'Duplicates', raw: { nums: '1, 2, 2, 3' }, why: 'The duplicate 2 does not add length: 3.' },
    { name: 'Two runs', raw: { nums: '9, -1, 10, 0, 11, 12, -2' }, why: '9…12 (length 4) beats -2…0 (length 3).' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 14);
    return { nums: Array.from({ length: n }, () => randInt(rand, -8, 8)).join(', ') };
  },
};
