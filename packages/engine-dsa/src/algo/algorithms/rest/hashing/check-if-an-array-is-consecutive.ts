import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns true when nums holds exactly the whole numbers from its minimum up to minimum + n - 1, each once',
  'nums',
  'A plain function is enough; the answer is a single yes or no.',
  'Checking that ticket numbers, seat numbers or page numbers form one unbroken run with no repeats.',
);

export const checkIfAnArrayIsConsecutive = problem<In, boolean>({
  id: 'check-if-an-array-is-consecutive',
  title: 'Check if an Array Is Consecutive',
  source: restCredit(716, 'Check if an Array Is Consecutive', [
    page('TakeUForward practice page: "Check if an Array Is Consecutive"', 'https://takeuforward.org/practice/dsa/check-if-an-array-is-consecutive'),
    doocs(2229, 'Check if an Array Is Consecutive'),
    leetcode('check-if-an-array-is-consecutive', 2229, 'Check if an Array Is Consecutive'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0716'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 100, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each 0–100. (The original allows up to 100,000 numbers, each 0–100,000.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 0, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const lo = Math.min(...nums);
    const wanted = Array.from({ length: nums.length }, (_, k) => lo + k);
    return wanted.every((w) => nums.filter((x) => x === w).length === 1);
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['a'])) {
      const a = v['a'] as number[];
      const i = typeof v['i'] === 'number' && v['i'] < a.length ? v['i'] : null;
      return arrayViz(a, { marks: i === null ? {} : { 'i-1': i - 1, i }, highlight: i === null ? [] : [i - 1, i] });
    }
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Look for every number in the run',
    idea: 'Find the minimum, then for each of the n numbers it, it + 1, …, it + n - 1, scan the whole list to see whether it is there. If all n are present, the n entries are exactly that run (no room for repeats); if any is missing, the answer is false.',
    watch: ['n', 'lo', 'i', 'v', 'found', 'j'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let lo = nums[0];
  for (let i = 1; i < n; i++) {
    if (nums[i] < lo) {
      lo = nums[i];
    }
  }
  for (let v = lo; v < lo + n; v++) {
    let found = false;
    for (let j = 0; j < n; j++) {
      if (nums[j] === v) {
        found = true;
      }
    }
    if (!found) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Stores the length of the list as n.', 'A consecutive run of n entries must be exactly n numbers long.', 'A plain read of nums.length.', 'Reading nums.length each time works too; n reads better.', 'Naming a size used in several places.'),
      N(3, 'Starts the minimum guess at the first entry.', 'The run must start at the smallest value.', 'lo takes nums[0]; the loop below lowers it if needed.', 'Math.min(...nums) does the same in one call.', 'Seeding a running minimum.'),
      N(4, 'Walks the remaining entries with i.', 'Any of them could be smaller than the guess.', 'i runs from 1 to the last index.', 'Starting at 0 would just compare the first entry with itself.', 'The scan of a running minimum.'),
      N(5, 'Checks whether this entry is smaller than the minimum so far.', 'Only a smaller value changes the start of the run.', 'A single comparison.', 'Using <= would also work but rewrites lo for ties.', 'Comparing against a running minimum.'),
      N(6, 'Records the new minimum.', 'This entry is the smallest seen so far.', 'lo takes nums[i].', 'Keeping the index instead of the value is not needed here.', 'Updating a running minimum.'),
      N(9, 'Walks every value the run must contain, from lo to lo + n - 1.', 'A consecutive list of n entries holds exactly these n values.', 'v starts at lo and stops before lo + n.', 'Walking from lo to the maximum would not catch repeats.', 'Checking a required set one member at a time.'),
      N(10, 'Starts found as false for this value.', 'Nothing has been seen yet for v.', 'A fresh flag on every pass.', 'Counting copies instead would also catch repeats directly.', 'A found flag for a search.'),
      N(11, 'Scans the whole list with j for the value v.', 'Without an index, the only way to find v is to look at every entry.', 'j runs from 0 to the last index.', 'A hash set makes this a single lookup; the optimal approach uses one.', 'A linear membership search.'),
      N(12, 'Checks whether entry j equals v.', 'A match proves v is present.', 'Strict equality between two numbers.', 'nums.includes(v) does the same scan internally.', 'Matching inside a linear search.'),
      N(13, 'Marks v as present.', 'At least one entry holds the value.', 'found becomes true; the scan carries on.', 'A break here would save the rest of the scan.', 'Setting a found flag.'),
      N(16, 'Checks whether v was missing.', 'A missing value breaks the run.', 'Reads the flag found.', 'Collecting all missing values first would do extra work.', 'Stopping at the first counter-example.'),
      N(17, 'Returns false: the run has a gap.', 'v should be present but is not; with n entries, a gap also means a repeat or an outsider.', 'Leaves solve straight away.', 'Continuing would not change the answer.', 'Early exit on a failed check.'),
      N(20, 'Returns true: all n required values are present.', 'n entries covering n different values leave no room for repeats.', 'Reached only when no value was missing.', 'An extra duplicate check is not needed, by counting.', 'The "all passed" end of a check.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n required values triggers a scan of all n entries; only a few counters are kept.' },
  },
  better: {
    name: 'Sort, then check neighbours',
    idea: 'Sort a copy. The list is consecutive exactly when every entry is one more than the entry before it; a repeat gives a step of 0 and a gap gives a step of 2 or more.',
    watch: ['a', 'i'],
    listing: `function solve({ nums }) {
  const a = nums.slice().sort((x, y) => x - y);
  for (let i = 1; i < a.length; i++) {
    if (a[i] !== a[i - 1] + 1) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Makes a sorted copy of the numbers, a.', 'In sorted order a consecutive run steps up by exactly 1 each time.', 'slice copies; sort with x - y compares numbers by value, not as text.', 'Sorting nums in place would change the caller\'s data.', 'Sorting to turn a set question into a neighbour check.'),
      N(3, 'Walks each neighbouring pair with i.', 'Every step between neighbours must be exactly 1.', 'i runs from 1 so that a[i - 1] always exists.', 'Starting at 0 would read a[-1], which is undefined.', 'Comparing each element with the one before it.'),
      N(4, 'Checks whether this entry is not one more than the previous one.', 'A step of 0 is a repeat and a step above 1 is a gap; both break the run.', 'Compares a[i] with a[i - 1] + 1.', 'Checking only a[i] - a[i - 1] > 1 would miss repeats.', 'Validating a sorted sequence.'),
      N(5, 'Returns false: the run is broken here.', 'One bad step is enough to answer no.', 'Leaves solve straight away.', 'Counting the bad steps would not change the answer.', 'Early exit on a failed check.'),
      N(8, 'Returns true: every step was exactly 1.', 'The sorted list is min, min + 1, …, min + n - 1.', 'Reached only when no step failed.', 'A single element also reaches here, which is correct.', 'The "all passed" end of a check.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the copy costs O(n log n) and the neighbour pass O(n); the sorted copy takes O(n) memory.' },
  },
  optimal: {
    name: 'Hash set, minimum and maximum in one pass',
    idea: 'Walk the list once, keeping a set of values seen and the minimum and maximum. A repeated value means false at once. With no repeats, n different values fit in the span max - min + 1 exactly when that span equals n.',
    watch: ['seen', 'lo', 'hi', 'x'],
    pic: (v, input) => {
      const seen = v['seen'] instanceof Set ? [...(v['seen'] as Set<number>)] : [];
      const table = seen.map((s) => [S(s), 'seen'] as const);
      const x = typeof v['x'] === 'number' ? v['x'] : null;
      return hashViz(input.nums, table, null, x === null ? null : S(x), x === null ? null : seen.includes(x));
    },
    listing: `function solve({ nums }) {
  const seen = new Set();
  let lo = nums[0];
  let hi = nums[0];
  for (const x of nums) {
    if (seen.has(x)) {
      return false;
    }
    seen.add(x);
    lo = Math.min(lo, x);
    hi = Math.max(hi, x);
  }
  return hi - lo + 1 === nums.length;
}`,
    notes: [
      header,
      N(2, 'Creates an empty hash set, seen.', 'It answers "has this value appeared before?" in about constant time.', 'new Set() starts empty; numbers go in as keys.', 'A boolean array would need to cover the whole value range.', 'Detecting repeats in one pass.'),
      N(3, 'Starts the minimum at the first entry.', 'The run, if any, starts at the smallest value.', 'lo takes nums[0] and only goes down.', 'Infinity as a start works too but reads less plainly.', 'Seeding a running minimum.'),
      N(4, 'Starts the maximum at the first entry.', 'The run, if any, ends at the largest value.', 'hi takes nums[0] and only goes up.', '-Infinity as a start works too but reads less plainly.', 'Seeding a running maximum.'),
      N(5, 'Takes each value x in turn.', 'Every entry must be checked for repeats and for the span.', 'for…of walks nums in order.', 'Two separate passes (one for the set, one for min and max) would also be O(n).', 'One pass that gathers several facts.'),
      N(6, 'Checks whether x has been seen before.', 'A consecutive run never repeats a value.', 'Set.has is an average constant-time lookup.', 'Comparing set size with n at the end also detects repeats, but later.', 'Duplicate detection with a set.'),
      N(7, 'Returns false: x appears twice.', 'One repeat is enough to break the run.', 'Leaves solve straight away.', 'Continuing would not change the answer.', 'Early exit on a repeat.'),
      N(9, 'Adds x to the set of values seen.', 'Later entries are checked against it.', 'Set.add stores the value.', 'Adding before the check would make every value look repeated.', 'Recording what has been seen.'),
      N(10, 'Lowers the minimum if x is smaller.', 'The run must start at the smallest value.', 'Math.min keeps the smaller of the two.', 'An if statement does the same.', 'Updating a running minimum.'),
      N(11, 'Raises the maximum if x is larger.', 'The run must end at the largest value.', 'Math.max keeps the larger of the two.', 'An if statement does the same.', 'Updating a running maximum.'),
      N(13, 'Returns whether the span from lo to hi holds exactly n values.', 'n different values fill lo…hi with no gap only if the span is exactly n wide.', 'hi - lo + 1 counts the whole numbers from lo to hi.', 'Checking every value in the span would cost another pass.', 'The counting (pigeonhole) argument.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass with constant-time set operations per entry; the set can hold all n values.' },
  },
  teaching: {
    statement: 'Given a list of whole numbers of length n, decide whether it is consecutive: when sorted, it would read min, min + 1, min + 2, …, min + n - 1 with nothing missing and nothing repeated. The list itself may be in any order. Return true or false.',
    inputFormat: 'nums: a list of whole numbers from 0 upward, at least one of them, in any order.',
    outputFormat: 'true when the numbers form one unbroken run of distinct values, otherwise false.',
    intuition: 'Two things can go wrong: a value repeats, or there is a gap. If no value repeats, n different numbers lie between the minimum and maximum, and they leave no gap exactly when max - min + 1 = n.',
    bruteForce: 'Find the minimum, then for each of the n values min … min + n - 1 scan the list to confirm it is present: O(n²) time, O(1) memory.',
    optimal: 'One pass with a hash set to catch repeats while tracking min and max, then check max - min + 1 === n: O(n) time, O(n) memory. Sorting and checking neighbours is the O(n log n) middle step.',
    edgeCases: ['A single number is always consecutive.', 'A repeated value means false even when the span looks right.', 'A gap means false even with no repeats.', 'The list may be in any order; only the set of values matters.', 'The original allows 100,000 numbers, so an O(n²) scan is too slow there.'],
    mistakes: ['Checking only max - min + 1 === n and forgetting repeats (for example 1, 3, 3 has span 3 and length 3).', 'Sorting with the default sort, which compares numbers as text.', 'Assuming the run starts at 0 or 1 instead of at the minimum.'],
    hints: ['If no value repeats, how wide must the range from min to max be?', 'What is the cheapest way to notice a value you have already seen?'],
    interview: 'Name both failure modes (gap and repeat) up front. Give the sort-and-check solution, then the O(n) hash-set version using the span argument; mention a boolean array indexed by value - min as a set-free variant once the span is known to be n.',
  },
  examples: [
    { name: 'Shuffled run', raw: { nums: '42, 45, 43, 46, 44' }, why: 'The values 42 to 46 each appear once, in a mixed order: true.' },
    { name: 'Span fits but a value repeats', raw: { nums: '8, 10, 10' }, why: 'max - min + 1 is 3, equal to the length, but 10 repeats and 9 is missing: false.' },
    { name: 'A gap with no repeats', raw: { nums: '15, 12, 13, 17' }, why: 'Four different values, but 14 is missing, so the span is 6: false.' },
    { name: 'A single number', raw: { nums: '0' }, why: 'The smallest input: one value is a run of length one.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const start = randInt(rand, 0, 100 - n);
    const r = rand();
    let nums: number[];
    if (r < 0.5) {
      nums = Array.from({ length: n }, (_, k) => start + k);
      for (let k = nums.length - 1; k > 0; k--) {
        const j = randInt(rand, 0, k);
        const t = nums[k] ?? 0;
        nums[k] = nums[j] ?? 0;
        nums[j] = t;
      }
      if (r < 0.2 && n > 1) nums[randInt(rand, 0, n - 1)] = start + randInt(rand, 0, n);
    } else {
      nums = Array.from({ length: n }, () => randInt(rand, start, Math.min(100, start + n + 1)));
    }
    return { nums: nums.join(', ') };
  },
});
