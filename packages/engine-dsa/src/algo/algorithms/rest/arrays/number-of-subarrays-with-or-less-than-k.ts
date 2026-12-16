import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns how many runs of neighbouring entries have a bitwise OR of at most k',
  'nums and k',
  'A plain function fits: one list and one limit go in, one count comes out.',
  'Counting windows under a limit when the measure only grows, such as permission flags that pile up.',
);

export const numberOfSubarraysWithOrLessThanK = problem<In, number>({
  id: 'number-of-subarrays-with-or-less-than-k',
  title: 'Number of Subarrays with Or less than K',
  source: restCredit(798, 'Number of Subarrays with Or less than K', [tufPage('number-of-subarray-with-or-less-than-k', 'Number of Subarrays with Or less than K')]),
  family: 'bits',
  catalogueIds: ['t0798'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 31, separated by commas. 1 to 10 of them.' },
    { name: 'k', label: 'Limit k', hint: 'A whole number from 0 to 40. A run counts when its OR is at most k.' },
  ],
  limits: '1–10 numbers, each 0–31; k from 0 to 40. (The original allows 10,000 numbers and k up to 10,000; values up to 31 keep every bit readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 0, hi: 31 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 0, 40);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    let found = 0;
    for (let i = 0; i < nums.length; i++) {
      for (let j = i; j < nums.length; j++) {
        if (nums.slice(i, j + 1).reduce((acc, x) => acc | x, 0) <= k) found++;
      }
    }
    return found;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    let range: [number, number] | null = null;
    const n = input.nums.length;
    if (typeof v['i'] === 'number' && v['i'] < n) {
      marks['i'] = v['i'];
      if (typeof v['j'] === 'number' && v['j'] < n && v['j'] >= v['i']) {
        marks['j'] = v['j'];
        range = [v['i'], v['j']];
      }
    }
    if (typeof v['right'] === 'number' && v['right'] < n) {
      marks['right'] = v['right'];
      if (typeof v['left'] === 'number' && v['left'] <= v['right']) range = [v['left'], v['right']];
    }
    if (typeof v['left'] === 'number' && v['left'] < n) marks['left'] = v['left'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Grow a run from every start',
    idea: 'For each start i, extend the end j and OR each new entry into a running value. OR never drops when an entry is added, so once it passes k every longer run from i fails too and the loop can stop. Still about n²/2 runs in the worst case.',
    watch: ['i', 'j', 'cur', 'total'],
    listing: `function solve({ nums, k }) {
  let total = 0;
  for (let i = 0; i < nums.length; i++) {
    let cur = 0;
    for (let j = i; j < nums.length; j++) {
      cur |= nums[j];
      if (cur > k) {
        break;
      }
      total++;
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the count of qualifying runs at 0.', 'No run has been checked yet.', 'It grows by one for each run whose OR stays within k.', 'Collecting the runs and counting them later stores far more.', 'Counting items that pass a test.'),
      N(3, 'Picks every possible start index i of a run.', 'A qualifying run can begin anywhere in the array.', 'i runs over every index from 0 to n - 1.', 'Starting only at 0 would miss runs in the middle.', 'Enumerating subarrays by their first index.'),
      N(4, 'Starts this run\'s OR at 0.', 'Zero has no bits set, so OR-ing into it changes nothing yet.', 'A fresh value for every start position.', 'Starting from nums[i] works but needs the loop to begin at i + 1.', 'The neutral starting value of a running OR.'),
      N(5, 'Extends the run\'s end j one entry at a time.', 'Each new end gives one more run starting at i.', 'j runs from i to the last index.', 'Recomputing the OR of each run from scratch repeats work.', 'Growing a subarray from a fixed start.'),
      N(6, 'ORs the new entry nums[j] into the run\'s value.', 'The OR of a run is every bit set in any of its entries.', 'cur |= nums[j] switches on the new entry\'s bits.', 'Adding instead of OR-ing would count shared bits twice.', 'Keeping a running bitwise OR.'),
      N(7, 'Checks whether the run\'s OR has gone past k.', 'Such a run does not count.', 'A plain number comparison of cur with k.', 'Using >= would wrongly reject runs whose OR equals k.', 'Testing a running value against a limit.'),
      N(8, 'Stops growing runs from this start.', 'OR never loses bits, so every longer run from i is also above k.', 'break leaves the inner loop and moves to the next start.', 'Continuing would be correct but wastes checks that must fail.', 'Cutting a search short once the rest must fail.'),
      N(10, 'Counts this run as qualifying.', 'Its OR is at most k.', 'total grows by one with the increment operator.', 'Nothing simpler keeps a running count of matches.', 'Counting items that pass a test.'),
      N(13, 'Returns the number of qualifying runs.', 'Every start has grown its run until it failed or reached the end.', 'total holds the full count.', 'Returning cur would give only the last run\'s OR.', 'The end of an exhaustive search over subarrays.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'In the worst case every one of the n(n+1)/2 runs is grown one entry at a time; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Sliding window with a count per bit',
    idea: 'Keep a window whose OR is at most k. Adding an entry is an OR, but removing one is not, so count how many window entries have each bit set: a bit leaves the OR only when its count falls to 0. For every right end, all windows ending there and starting at or after left qualify.',
    watch: ['cnt', 'cur', 'left', 'right', 'b', 'total'],
    listing: `function solve({ nums, k }) {
  const cnt = new Array(14).fill(0);
  let cur = 0;
  let left = 0;
  let total = 0;
  for (let right = 0; right < nums.length; right++) {
    cur |= nums[right];
    for (let b = 0; (1 << b) <= nums[right]; b++) {
      if (((nums[right] >> b) & 1) === 1) {
        cnt[b]++;
      }
    }
    while (cur > k) {
      for (let b = 0; (1 << b) <= nums[left]; b++) {
        if (((nums[left] >> b) & 1) === 1) {
          cnt[b]--;
          if (cnt[b] === 0) {
            cur &= ~(1 << b);
          }
        }
      }
      left++;
    }
    total += right - left + 1;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Makes 14 bit counters, all at 0.', 'Values up to 10,000 fit in 14 bits, so 14 counters cover every bit.', 'cnt[b] is how many window entries have bit b switched on.', 'Recomputing the OR of the window after each removal costs O(window).', 'Undoing an OR by counting bits.'),
      N(3, 'Starts the window\'s OR at 0.', 'The window is empty, so no bit is set yet.', 'It always equals the OR of nums[left..right].', 'Rebuilding it from cnt each time is correct but slower.', 'The running value of a sliding window.'),
      N(4, 'Starts the window\'s left end at index 0.', 'The first window begins at the start of the array.', 'left only ever moves right, never back.', 'Restarting left for every right end is the brute force.', 'The trailing pointer of a two-pointer window.'),
      N(5, 'Starts the count of qualifying runs at 0.', 'No right end has been processed yet.', 'Each right end adds the number of good runs ending there.', 'Counting runs one by one would be quadratic.', 'Summing counts per right end.'),
      N(6, 'Moves the right end across the array, one index each pass.', 'Every run ends somewhere, so each right end is handled once.', 'right runs from 0 to n - 1 and adds nums[right] to the window.', 'Fixing the start instead of the end is the brute force.', 'The leading pointer of a two-pointer window.'),
      N(7, 'ORs the new entry into the window\'s value.', 'The window now includes nums[right], so its bits join the OR.', 'cur |= nums[right] switches on the new bits.', 'Adding the value instead would count shared bits twice.', 'Keeping a running bitwise OR.'),
      N(8, 'Visits the bit positions b of the new entry.', 'Each set bit must be counted so it can be undone later.', 'The loop stops once 1 << b is larger than the value; 0 has no bits.', 'Looping over all 14 bits every time works but does more steps.', 'Walking over the bits of a number.'),
      N(9, 'Checks whether bit b of the new entry is set.', 'Only set bits change the counters.', 'Shift right by b, keep the lowest bit, compare with 1.', 'Testing nums[right] & (1 << b) is an equal choice.', 'Reading one bit of a number.'),
      N(10, 'Counts one more window entry with bit b set.', 'The bit now has one more owner inside the window.', 'cnt[b] grows by one with the increment operator.', 'A boolean per bit cannot tell when the last owner leaves.', 'Counting how many items share a property.'),
      N(13, 'Repeats while the window\'s OR is above k.', 'Such a window, and every window containing it, does not count.', 'Each pass removes the leftmost entry; an empty window has OR 0.', 'Removing just one entry might leave the OR still too high.', 'Shrinking a window until its rule holds again.'),
      N(14, 'Visits the bit positions b of the entry leaving, nums[left].', 'Its bits must be taken out of the counters.', 'The same bit walk as when it entered.', 'Looping over all 14 bits works but does more steps.', 'Walking over the bits of a number.'),
      N(15, 'Checks whether bit b of the leaving entry is set.', 'Only its set bits change the counters.', 'Shift right by b, keep the lowest bit, compare with 1.', 'Testing nums[left] & (1 << b) is an equal choice.', 'Reading one bit of a number.'),
      N(16, 'Counts one fewer window entry with bit b set.', 'The leaving entry no longer supplies that bit.', 'cnt[b] shrinks by one with the decrement operator.', 'Clearing the bit at once would be wrong if another entry has it.', 'Undoing a count when an item leaves.'),
      N(17, 'Checks whether no window entry has bit b any more.', 'Only then does the bit really leave the window\'s OR.', 'A count of 0 means nobody left in the window sets it.', 'Skipping this test and clearing anyway would break the OR.', 'Knowing when a shared property disappears.'),
      N(18, 'Switches bit b off in the window\'s OR.', 'No entry in the window has it now.', '~(1 << b) has every bit on except b; & keeps the rest.', 'cur ^= 1 << b is equal here, since the bit is known to be on.', 'Clearing one bit of a number.'),
      N(22, 'Moves the left end one step right.', 'The leftmost entry has been taken out of the window.', 'left grows by one with the increment operator.', 'Jumping further could drop windows that qualify.', 'Advancing the trailing pointer of a window.'),
      N(24, 'Adds every qualifying run that ends at right.', 'Runs from left..right down to right..right all have OR at most k.', 'There are right - left + 1 of them; 0 if the window is empty.', 'Counting them one by one would bring back the quadratic loop.', 'Counting all subarrays ending at a pointer at once.'),
      N(26, 'Returns the number of qualifying runs.', 'Every right end has added its good runs.', 'total holds the full count.', 'Returning the window length would give only the last right end.', 'The end of a sliding-window pass.'),
    ],
    complexity: { time: 'O(n·B)', space: 'O(B)', reason: 'Each entry enters and leaves the window once, touching at most B = 14 bits each time; 14 counters are stored.' },
  },
  teaching: {
    statement: 'You are given a list of non-negative whole numbers nums and a limit k. A run is any stretch of neighbouring entries. Its value is the bitwise OR of its entries. Count the runs whose value is at most k (equal to k is allowed). Runs at different positions count separately, even if they hold the same values.',
    inputFormat: 'nums: the list of non-negative whole numbers. k: the limit.',
    outputFormat: 'One number: how many runs have a bitwise OR of at most k.',
    intuition: 'Adding an entry to a run can only switch bits on, so the OR never goes down. That makes a sliding window work; the one snag is removing an entry, which OR cannot undo, so keep a count per bit instead.',
    bruteForce: 'From each start, grow the run and stop when the OR passes k: O(n²) time, O(1) memory.',
    optimal: 'Sliding window with 14 bit counters; for each right end add right - left + 1: O(n·14) time, O(14) memory.',
    edgeCases: ['One number → the answer is 1 if it is at most k, else 0.', 'k = 0 → only runs made entirely of zeros count.', 'A value above k on its own splits the array: no run through it counts.', 'Two small values can OR to more than k, as 1 | 2 = 3.'],
    mistakes: ['Assuming a run is fine when every entry is at most k; 1 and 2 are each at most 2, but 1 | 2 = 3.', 'Trying to remove an entry with cur ^= nums[left], which breaks when another entry shares a bit.', 'Using < k when the rule says at most k, or the other way round.'],
    hints: ['When you add an entry to a run, can its OR ever get smaller?', 'You cannot "un-OR" a number; what could you count per bit so that you can?'],
    interview: 'Point out the monotone property first, since it justifies the window. Then explain why OR needs per-bit counts to support removal, and the right - left + 1 counting trick.',
  },
  examples: [
    { name: 'Bits leave as the window shrinks', raw: { nums: '1, 2, 4, 1', k: '5' }, why: 'Four single entries, plus 1|2 = 3 and 4|1 = 5 qualify; runs with both 2 and 4 reach 6 or 7: answer 6.' },
    { name: 'A shared bit stays', raw: { nums: '3, 1, 6, 0', k: '3' }, why: 'Removing 3 keeps bit 0 alive because 1 still has it; only 3, 1, 3|1, and 0 qualify: answer 4.' },
    { name: 'k is zero', raw: { nums: '0, 0, 2, 0', k: '0' }, why: 'Only runs of zeros count: the first two zeros give 3 runs, the last zero 1 more: answer 4.' },
    { name: 'One number above k', raw: { nums: '9', k: '4' }, why: 'The smallest case: the only run has OR 9, more than 4, so nothing counts: answer 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const nums = Array.from({ length: n }, () => randInt(rand, 0, rand() < 0.8 ? 15 : 31));
    return { nums: nums.join(', '), k: S(randInt(rand, 0, rand() < 0.8 ? 20 : 40)) };
  },
});
