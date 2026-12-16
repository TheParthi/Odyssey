import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, intList, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 10;

const header = solveNote(
  'returns how many contiguous subarrays of nums contain no value twice',
  'nums',
  'A plain function is enough; the only state is a count and a lookup table.',
  'Streams and logs: counting windows of events in which nothing repeats.',
);

export const distinctValuesSubarrays = problem<In, number>({
  id: 'distinct-values-subarrays',
  title: 'Distinct Values Subarrays',
  source: restCredit(1133, 'Distinct Values Subarrays', [
    tufPage('distinct-values-subarrays', 'Distinct Values Subarrays'),
    page('CSES Problem Set: a related counting task', 'https://cses.fi/problemset/task/3420', 'related'),
  ]),
  family: 'hashing',
  catalogueIds: ['t1133'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from 1 to 1000000000, separated by commas. 1 to ${String(MAX_N)} of them.` }],
  limits: `1–${String(MAX_N)} numbers, each 1 to 10^9. (The original allows 200,000 numbers, so the count needs a 64-bit integer; ten keep every window visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: 1_000_000_000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const n = nums.length;
    let total = 0;
    for (let i = 0; i < n; i++) {
      let end = n - 1;
      for (let p = i; p < n; p++) for (let q = p + 1; q < n; q++) if (nums[p] === nums[q]) end = Math.min(end, q - 1);
      total += end - i + 1;
    }
    return total;
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = typeof v['right'] === 'number' ? v['right'] : typeof v['j'] === 'number' ? v['j'] : null;
    const x = typeof v['x'] === 'number' ? S(v['x']) : i !== null && input.nums[i] !== undefined ? S(input.nums[i]) : null;
    if (v['last'] instanceof Map) return hashViz(input.nums, v['last'] as Map<number, number>, i, x);
    const seen = v['seen'] instanceof Set ? [...(v['seen'] as Set<number>)].map((k) => [S(k), 'in window'] as const) : [];
    return hashViz(input.nums, seen, i, x);
  },
  brute: {
    name: 'Grow a window from every start',
    idea: 'For every start index i, extend the subarray one element at a time, remembering its values in a set. The first repeat ends every longer subarray from i too, so stop there; each element added before it is one more valid subarray.',
    watch: ['count', 'i', 'seen', 'j'],
    listing: `function solve({ nums }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    const seen = new Set();
    for (let j = i; j < nums.length; j++) {
      if (seen.has(nums[j])) {
        break;
      }
      seen.add(nums[j]);
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of valid subarrays at 0.', 'Each valid subarray found later adds one to it.', 'A plain number, raised by count++ inside the loops.', 'Collecting the subarrays themselves would waste memory; only their number is asked.', 'Counting the objects that pass a test.'),
      N(3, 'Picks i, the first index of the subarrays being counted.', 'Every subarray starts somewhere, so every start is tried.', 'i runs over each index from 0 to the last.', 'Fixing the end instead and walking left works just as well.', 'The outer loop of a subarray enumeration.'),
      N(4, 'Creates an empty set, seen, for this start.', 'It holds the values already inside the growing subarray.', 'A new Set per start, so old values do not leak in.', 'A sorted list would need a search for every lookup.', 'Fast "have I seen this value?" checks.'),
      N(5, 'Extends the subarray to end at j.', 'Subarrays from i are checked from shortest to longest.', 'j starts at i and moves right one index at a time.', 'Testing each (i, j) pair from scratch repeats the same work.', 'Growing a window from a fixed left edge.'),
      N(6, 'Checks whether nums[j] is already in the subarray.', 'A repeat makes this subarray, and every longer one from i, invalid.', 'Set.has answers in constant time on average.', 'Scanning nums[i..j-1] would cost O(n) per check.', 'Detecting the first duplicate in a growing range.'),
      N(7, 'Stops extending from this start.', 'Every longer subarray from i also contains the repeat.', 'break leaves the inner loop only; the next start follows.', 'Continuing would only count invalid subarrays as zero, wasting time.', 'Cutting a scan short once the answer cannot change.'),
      N(9, 'Adds nums[j] to the set of values in the subarray.', 'Later elements must be compared against it too.', 'Set.add stores the value once.', 'A Map with counts also works but is not needed here.', 'Recording what a window contains.'),
      N(10, 'Counts nums[i..j] as one valid subarray.', 'Its values are all different, since no repeat was found.', 'count grows by one.', 'Adding j - i + 1 here would count other subarrays twice.', 'Tallying each subarray that passes.'),
      N(13, 'Returns the number of valid subarrays.', 'Every start has been extended as far as it can go.', 'count holds the total over all starts.', 'The original needs a 64-bit integer here; JavaScript numbers are exact far beyond this size.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each start can extend across the rest of the array, about n²/2 steps in all; the set holds at most n values.' },
  },
  optimal: {
    name: 'Sliding window with last positions',
    idea: 'Walk the right end of a window across the array. Remember where each value was seen last; when the new value was last seen inside the window, move the left edge just past that spot. Then every subarray ending at right and starting between left and right is valid: right - left + 1 of them.',
    watch: ['last', 'left', 'count', 'right', 'x'],
    listing: `function solve({ nums }) {
  const last = new Map();
  let left = 0;
  let count = 0;
  for (let right = 0; right < nums.length; right++) {
    const x = nums[right];
    if (last.has(x) && last.get(x) >= left) {
      left = last.get(x) + 1;
    }
    last.set(x, right);
    count += right - left + 1;
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates last, mapping each value to the index where it was seen last.', 'It tells at once whether the new value already sits inside the window.', 'A Map from value to index, filled as right moves.', 'An array indexed by value fails here: values go up to 10^9.', 'Remembering positions for a sliding window.'),
      N(3, 'Puts the left edge of the window at index 0.', 'The window nums[left..right] is the longest repeat-free subarray ending at right.', 'left only ever moves right.', 'Recomputing left from scratch at each right would be quadratic.', 'Opening a sliding window.'),
      N(4, 'Starts the count at 0.', 'Each right end adds the valid subarrays that end there.', 'A plain number, raised once per index.', 'The original asks for a 64-bit result; JavaScript numbers hold it exactly.', 'Accumulating a total over all right ends.'),
      N(5, 'Moves the right end of the window to index right.', 'Every subarray is counted at its last index, exactly once.', 'right runs from 0 to the last index.', 'Counting by start index instead needs the furthest valid end for each start.', 'The main loop of a sliding window.'),
      N(6, 'Reads the new value as x.', 'It is the value that might repeat something in the window.', 'nums[right] stored in a short name.', 'Writing nums[right] each time reads worse.', 'Naming the element that enters the window.'),
      N(7, 'Checks whether x was seen before at or after the left edge.', 'Only an earlier copy inside the window causes a repeat.', 'has guards get; the copy counts only if its index is at least left.', 'Deleting values as left moves avoids the index test but costs more code.', 'Detecting a duplicate inside a moving window.'),
      N(8, 'Moves left just past the earlier copy of x.', 'Any window that still holds that copy would contain x twice.', 'left becomes that index plus one; it never moves backwards.', 'Moving left one step at a time also works, at the same total cost.', 'Shrinking a window to restore its rule.'),
      N(10, 'Records right as the latest index of x.', 'Future repeats of x must compare with this newest copy.', 'Map.set overwrites any older index.', 'Keeping every index of x is unnecessary; only the newest matters.', 'Updating a last-seen table.'),
      N(11, 'Adds right - left + 1 to the count.', 'Each start from left to right gives a repeat-free subarray ending at right.', 'The window length is exactly how many such starts there are.', 'Adding 1 instead would count only the longest window.', 'Counting subarrays by their right end.'),
      N(13, 'Returns the total count.', 'Every right end has contributed its subarrays.', 'count is the sum of all window lengths.', 'Nothing else needs to be returned.', 'The end of a sliding-window count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'right visits each index once and left only moves forward; the map holds at most one entry per distinct value.' },
  },
  teaching: {
    statement: 'You are given a list of positive whole numbers. A subarray is a run of consecutive entries. Count how many subarrays have all their values different from each other (no value appears twice inside them).',
    inputFormat: 'nums: a list of whole numbers from 1 to 10^9.',
    outputFormat: 'One number: how many subarrays contain no repeated value. In the original this can exceed 32 bits.',
    intuition: 'Count each subarray at its last index. For a fixed right end, the valid starts form one unbroken range: once a start is too far left to avoid a repeat, every start further left fails too. So the answer for that end is the length of the longest repeat-free window ending there, and that window only ever slides right.',
    bruteForce: 'From every start, extend right with a set of seen values until the first repeat, counting each step: O(n²) time, O(n) memory.',
    optimal: 'A sliding window with a map from value to last index: move left past any earlier copy of the new value, then add the window length. O(n) time, O(n) memory.',
    edgeCases: ['A single number → exactly one subarray, and it is valid.', 'All values equal → only the n one-element subarrays count.', 'All values different → every one of the n(n + 1)/2 subarrays counts; with 200,000 numbers that is about 2 × 10^10, more than 32 bits hold.', 'A value repeated far back (before left) must not move the window.'],
    mistakes: ['Moving left to last[x] + 1 even when that copy is already outside the window, which can move left backwards.', 'Storing the count in a 32-bit integer in the original constraints.', 'Using an array indexed by value when values reach 10^9.'],
    hints: ['If nums[i..j] has a repeat, can nums[i - 1..j] be repeat-free?', 'For each right end, how many valid starts are there, and how does that range change when right moves by one?'],
    interview: 'State the monotone property first: for a fixed end, valid starts are a suffix. That justifies the window. Mention the overflow risk of the count and why a hash map is needed for large values.',
  },
  examples: [
    { name: 'One repeat in the middle', raw: { nums: '4, 7, 4, 9, 2' }, why: 'The second 4 forces the window to jump past the first one; the count is 12.' },
    { name: 'All the same', raw: { nums: '6, 6, 6, 6' }, why: 'Every pair repeats, so only the four single entries count.' },
    { name: 'A single number', raw: { nums: '1000000000' }, why: 'The smallest input, at the largest value allowed: one subarray.' },
    { name: 'Old copy outside the window', raw: { nums: '1, 3, 3, 5, 1, 8' }, why: 'The second 1 was last seen at index 0, already left of the window, so left must not move back.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.6 ? randInt(rand, 1, 5) : 1_000_000_000;
    return { nums: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
});
