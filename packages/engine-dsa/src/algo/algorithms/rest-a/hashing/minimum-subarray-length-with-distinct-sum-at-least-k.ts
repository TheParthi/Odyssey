import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the length of the shortest block of neighbours whose different values add up to at least k, or -1 if none does',
  'nums (the values) and k (the target)',
  'A plain function over one array and one number; nothing here needs a class.',
  'Collections where repeats do not count: the shortest run of days that brings in enough different coupons.',
);

export const minimumSubarrayLengthWithDistinctSumAtLeastK = problem<In, number>({
  id: 'minimum-subarray-length-with-distinct-sum-at-least-k',
  title: 'Minimum Subarray Length With Distinct Sum At Least K',
  source: restCredit(1309, 'Minimum Subarray Length With Distinct Sum At Least K', [
    tufPage('minimum-subarray-length-with-distinct-sum-at-least-k', 'Minimum Subarray Length With Distinct Sum At Least K'),
  ]),
  family: 'hashing',
  catalogueIds: ['t1309'],
  fields: [
    { name: 'nums', label: 'Values', hint: 'Whole numbers from 1 to 20, separated by commas. 1 to 10 of them.' },
    { name: 'k', label: 'Target k', hint: 'A whole number from 1 to 150. The different values in the block must add up to at least this.' },
  ],
  limits: '1–10 values, each 1–20; k from 1 to 150. (The original allows 100,000 values up to 100,000 and k up to 10^9; ten small values keep every window readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 20 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, 150);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    for (let len = 1; len <= nums.length; len++) {
      for (let s = 0; s + len <= nums.length; s++) {
        const total = [...new Set(nums.slice(s, s + len))].reduce((acc, v) => acc + v, 0);
        if (total >= k) return len;
      }
    }
    return -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    const n = input.nums.length;
    for (const name of ['i', 'j', 'left', 'right']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < n) marks[name] = x;
    }
    const lo = typeof v['left'] === 'number' ? v['left'] : typeof v['i'] === 'number' ? v['i'] : null;
    const hi = typeof v['right'] === 'number' ? v['right'] : typeof v['j'] === 'number' ? v['j'] : null;
    const range: [number, number] | null = lo !== null && hi !== null && lo <= hi && hi < n ? [lo, hi] : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Grow a block from every start',
    idea: 'For each start i, extend the block one value at a time, adding a value to the sum only the first time it appears. The first time the sum reaches k, that is the shortest block starting at i; keep the shortest over all starts.',
    watch: ['i', 'seen', 'sum', 'j', 'best'],
    listing: `function solve({ nums, k }) {
  let best = -1;
  for (let i = 0; i < nums.length; i++) {
    const seen = new Set();
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      if (!seen.has(nums[j])) {
        seen.add(nums[j]);
        sum += nums[j];
      }
      if (sum >= k) {
        if (best === -1 || j - i + 1 < best) {
          best = j - i + 1;
        }
        break;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at -1, the answer when no block reaches k.', 'The problem asks for -1 when even the whole array falls short, so that is the default.', 'Any real block length is at least 1, so the first success replaces -1.', 'Infinity would also work but needs converting back to -1 at the end.', 'Keeping a running minimum with a "none yet" marker.'),
      N(3, 'Picks the start i of the block.', 'Every index may be where the shortest good block begins.', 'i runs over every index from 0 to the last one.', 'A sliding window avoids restarting from scratch; this version does not.', 'The outer loop of a try-every-start search.'),
      N(4, 'Opens an empty set of values already counted for this start.', 'A value that repeats inside the block must be added only once.', 'new Set() is emptied for each new start because the block starts over.', 'An array with includes works too but each check walks the whole array.', 'Counting each distinct value once while a range grows.'),
      N(5, 'Resets the distinct sum to 0 for the new start.', 'Nothing is in the block yet, so its distinct total is zero.', 'A plain assignment at the top of each start.', 'Keeping sum across starts would mix up two different blocks.', 'Restarting an accumulator for each new candidate.'),
      N(6, 'Extends the block to end at j.', 'Blocks starting at i are tried from shortest to longest.', 'j starts at i (a block of one) and moves right one step at a time.', 'Starting j at i + 1 would skip single-value blocks.', 'Growing a range from a fixed left end.'),
      N(7, 'Checks whether nums[j] is a value not yet counted.', 'Only a new value raises the distinct sum; a repeat changes nothing.', 'Set.has answers in constant time on average.', 'Counting every occurrence would solve the plain-sum problem instead.', 'Deduplicating while scanning.'),
      N(8, 'Marks nums[j] as counted.', 'Later copies of the same value in this block must be skipped.', 'Set.add stores the value once.', 'A boolean array indexed by value works because values are small.', 'Remembering what has been seen.'),
      N(9, 'Adds the new value to the distinct sum.', 'The block now holds one more different value.', 'sum grows by nums[j].', 'Recomputing the sum of the whole set each time costs more.', 'Updating an accumulator by the new item only.'),
      N(11, 'Checks whether the block has reached the target.', 'This is the first (shortest) block from i that is good enough.', 'A single comparison: sum >= k counts "equal" as reaching it.', 'Using > k would wrongly reject a sum exactly equal to k.', 'Stopping a growing range at the first success.'),
      N(12, 'Checks whether this length beats the best so far.', 'Only a shorter block improves the answer.', 'best === -1 means nothing was found yet, so any length wins.', 'Math.min would need -1 replaced by Infinity first.', 'Updating a minimum that starts as "none".'),
      N(13, 'Records this block length as the new best.', 'It is the shortest good block seen so far.', 'The length of nums[i..j] is j - i + 1.', 'Storing i and j as well would let us print the block.', 'Keeping the best candidate.'),
      N(15, 'Stops growing this block.', 'Longer blocks from the same start can only be longer, never better.', 'break leaves the inner loop and moves to the next start.', 'Not breaking still gives the right answer but wastes steps.', 'Cutting a search once the first answer for a start is found.'),
      N(19, 'Returns the shortest length, or -1 if no block reached k.', 'Every start has been tried, so best is final.', 'best is still -1 if no block ever reached k.', 'Returning the block itself would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n starts may extend over up to n values; the set for one start holds at most n values.' },
  },
  optimal: {
    name: 'Sliding window with a count map',
    idea: 'All values are positive, so adding a value to a window never lowers its distinct sum and removing one never raises it. Grow the window on the right; while it reaches k, record its length and shrink it from the left. A count map tells when a value enters or leaves the window for the last time.',
    watch: ['right', 'x', 'count', 'sum', 'left', 'y', 'best'],
    listing: `function solve({ nums, k }) {
  const count = new Map();
  let sum = 0;
  let left = 0;
  let best = -1;
  for (let right = 0; right < nums.length; right++) {
    const x = nums[right];
    count.set(x, (count.get(x) ?? 0) + 1);
    if (count.get(x) === 1) {
      sum += x;
    }
    while (sum >= k) {
      if (best === -1 || right - left + 1 < best) {
        best = right - left + 1;
      }
      const y = nums[left];
      count.set(y, count.get(y) - 1);
      if (count.get(y) === 0) {
        count.delete(y);
        sum -= y;
      }
      left++;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Opens a map from each value in the window to how many times it appears there.', 'A value leaves the distinct sum only when its last copy leaves the window.', 'Map keys are values, map values are counts inside the window.', 'A plain Set cannot tell the first copy leaving from the last one.', 'Windows over data with repeats.'),
      N(3, 'Starts the distinct sum of the window at 0.', 'The window is empty before the first value is added.', 'sum will always equal the sum of the map keys.', 'Recomputing the sum from the map keys each step costs more.', 'Keeping a window total up to date incrementally.'),
      N(4, 'Puts the left edge of the window at index 0.', 'The window is nums[left..right]; it starts at the beginning.', 'left only ever moves right, never back.', 'Restarting left for each right would bring back quadratic work.', 'Opening a two-pointer window.'),
      N(5, 'Starts best at -1, the answer when no window reaches k.', 'If the whole array falls short, -1 is returned unchanged.', 'Any real window length is at least 1 and replaces it.', 'Infinity would need converting back to -1 at the end.', 'A running minimum with a "none yet" marker.'),
      N(6, 'Moves the right edge over each index in turn.', 'Every index gets a turn as the newest value in the window.', 'right runs from 0 to the last index, once.', 'A while loop with a manual right++ is the same thing.', 'Growing a sliding window.'),
      N(7, 'Reads the value entering the window, x.', 'It is used three times below, so naming it keeps lines short.', 'x = nums[right].', 'Writing nums[right] each time works but is harder to read.', 'Naming the incoming item of a window.'),
      N(8, 'Adds one to the count of x in the window.', 'The map must know how many copies of x are inside.', 'count.get(x) ?? 0 treats a missing value as 0 copies.', 'An array indexed by value works because values are small.', 'Counting items as they enter a window.'),
      N(9, 'Checks whether x is the first copy in the window.', 'Only a value new to the window raises the distinct sum.', 'A count of exactly 1 means x was not there before.', 'Checking before incrementing (count 0) works equally well.', 'Detecting a distinct value arriving.'),
      N(10, 'Adds x to the distinct sum.', 'The window now holds one more different value.', 'sum grows by the value x.', 'Adding every copy would compute the plain sum instead.', 'Updating a window total on entry.'),
      N(12, 'Keeps shrinking while the window still reaches k.', 'Every window that reaches k is a candidate; a shorter one may still reach k.', 'Each pass removes one value from the left, so left moves at most n times overall.', 'An if instead of while would miss shorter windows ending at right.', 'The shrink phase of a minimum-length sliding window.'),
      N(13, 'Checks whether this window is shorter than the best so far.', 'Only a shorter window improves the answer.', 'best === -1 means nothing was found yet.', 'Math.min would need Infinity as the start value.', 'Updating a minimum that starts as "none".'),
      N(14, 'Records the window length as the new best.', 'It is the shortest good window seen so far.', 'The window nums[left..right] has right - left + 1 values.', 'Storing left and right would let us print the window.', 'Keeping the best candidate.'),
      N(16, 'Reads the value about to leave the window, y.', 'It is used several times below, so naming it keeps lines short.', 'y = nums[left], the leftmost value in the window.', 'Writing nums[left] each time is harder to read.', 'Naming the outgoing item of a window.'),
      N(17, 'Takes one off the count of y.', 'One copy of y is leaving the window.', 'count.get(y) is at least 1 because y is inside the window.', 'Leaving a zero count in the map would make the picture misleading.', 'Counting items as they leave a window.'),
      N(18, 'Checks whether that was the last copy of y.', 'Only then does y stop counting toward the distinct sum.', 'A count of 0 means no copy of y is left inside.', 'Checking count === 1 before decrementing works equally well.', 'Detecting a distinct value leaving.'),
      N(19, 'Removes y from the map.', 'The map should only list values that are inside the window.', 'Map.delete drops the key.', 'Keeping zero counts still gives the right answer but clutters the map.', 'Tidying a frequency map.'),
      N(20, 'Subtracts y from the distinct sum.', 'y is no longer anywhere in the window.', 'sum shrinks by y.', 'Subtracting on every copy would track the plain sum instead.', 'Updating a window total on exit.'),
      N(22, 'Moves the left edge one step right.', 'The window has dropped its leftmost value.', 'left grows by one.', 'Jumping left further could skip a shorter good window.', 'Shrinking a sliding window.'),
      N(25, 'Returns the shortest length, or -1 if no window reached k.', 'Every right edge has been tried with its best left edge.', 'best stays -1 when no window ever reached k.', 'Returning the window would answer a different question.', 'The end of a sliding-window search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'right and left each move across the array once, and every map operation is constant time on average; the map holds at most n values.' },
  },
  teaching: {
    statement: 'You are given a list of positive whole numbers and a target k. For a block of neighbouring values, its distinct sum adds each different value once, however many times it repeats in the block. Find the length of the shortest block whose distinct sum is at least k. If no block reaches k, return -1.',
    inputFormat: 'nums: a list of positive whole numbers. k: a positive whole number (the target).',
    outputFormat: 'One number: the shortest block length, or -1.',
    intuition: 'Because every value is positive, a longer block never has a smaller distinct sum than a block inside it. So for a fixed right end, the good blocks are exactly those whose left end is far enough left. That monotone shape lets a window grow on the right and shrink on the left without ever moving back.',
    bruteForce: 'From every start, grow the block one value at a time with a set of counted values, stopping at the first block that reaches k: O(n²) time.',
    optimal: 'A sliding window with a value → count map. Add on the right; while the distinct sum reaches k, record the length and drop from the left. A value leaves the sum only when its count drops to 0: O(n) time, O(n) memory.',
    edgeCases: ['A single value that already reaches k → the answer is 1.', 'k = 1 → any one value reaches it, so the answer is 1.', 'Many copies of one value never add more than that value once: [4, 4, 4] with k = 9 gives -1.', 'The whole array may be the only good block.'],
    mistakes: ['Adding every copy of a value, which computes the plain sum instead of the distinct sum.', 'Subtracting a value from the sum when one copy leaves although another copy is still in the window.', 'Using if instead of while for the shrink step, which misses shorter windows.'],
    hints: ['If a block reaches k, does a longer block containing it also reach k?', 'When a value leaves the window from the left, how do you know whether it still counts?'],
    interview: 'Point out that positivity is what makes the window monotone; with zero or negative values the sliding window would break. Start with the O(n²) grow-from-every-start search, then show the count-map window and why each pointer moves at most n times.',
  },
  examples: [
    { name: 'Repeats inside the window', raw: { nums: '3, 1, 3, 2, 4, 1', k: '9' }, why: 'The repeated 3 and 1 must be counted once; the shortest good block is 3, 2, 4 (length 3).' },
    { name: 'Copies never add up', raw: { nums: '4, 4, 4', k: '9' }, why: 'Every block has distinct sum 4, so the answer is -1 even though the plain sum is 12.' },
    { name: 'One value, k = 1', raw: { nums: '6', k: '1' }, why: 'The smallest input: a single value already reaches the target.' },
    { name: 'Whole array needed', raw: { nums: '7, 2, 2, 5', k: '14' }, why: 'Only the full array has distinct sum 14 (7 + 2 + 5); the shorter blocks miss either 7 or 5, so the answer is 4.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 6 : 20;
    const nums = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    const k = randInt(rand, 1, rand() < 0.3 ? 150 : 40);
    return { nums: nums.join(', '), k: S(k) };
  },
});
