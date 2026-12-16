import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const MAX = 8;

const header = solveNote(
  'counts the subarrays whose total equals one of the values inside them',
  'nums',
  'A plain function with nested loops; a small Set is the only extra structure.',
  'Scanning every window of a series for one that "balances" on one of its own entries.',
);

export const numberOfCenteredSubarrays = problem<In, number>({
  id: 'number-of-centered-subarrays',
  title: 'Number of Centered Subarrays',
  source: restCredit(1290, 'Number of Centered Subarrays', [
    tufPage('number-of-centered-subarrays', 'Number of Centered Subarrays'),
  ]),
  family: 'hashing',
  catalogueIds: ['t1290'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from -50 to 50 (negatives allowed), separated by commas. 1 to ${S(MAX)} of them.` }],
  limits: `1–${S(MAX)} numbers, each from -50 to 50. (The original allows 500 numbers from -100,000 to 100,000; eight keeps the triple loop of the brute force readable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: -50, hi: 50 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const prefix = [0];
    for (const x of nums) prefix.push((prefix[prefix.length - 1] ?? 0) + x);
    let total = 0;
    for (let l = 0; l < nums.length; l++) {
      for (let r = l + 1; r <= nums.length; r++) {
        if (nums.slice(l, r).includes((prefix[r] ?? 0) - (prefix[l] ?? 0))) total += 1;
      }
    }
    return total;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    const l = typeof v['l'] === 'number' && v['l'] < input.nums.length ? v['l'] : null;
    const r = typeof v['r'] === 'number' && v['r'] < input.nums.length ? v['r'] : null;
    if (l !== null) marks['l'] = l;
    if (r !== null) marks['r'] = r;
    if (typeof v['k'] === 'number' && v['k'] < input.nums.length) marks['k'] = v['k'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range: l !== null && r !== null && r >= l ? [l, r] : null });
  },
  brute: {
    name: 'Every subarray, re-summed and re-searched',
    idea: 'For every start l and end r, add up nums[l..r] from scratch, then scan the same range for a value equal to that sum. Three nested loops give O(n³) time.',
    watch: ['count', 'l', 'r', 'sum', 'k', 'found'],
    listing: `function solve({ nums }) {
  let count = 0;
  for (let l = 0; l < nums.length; l++) {
    for (let r = l; r < nums.length; r++) {
      let sum = 0;
      for (let k = l; k <= r; k++) {
        sum += nums[k];
      }
      let found = false;
      for (let k = l; k <= r; k++) {
        if (nums[k] === sum) {
          found = true;
        }
      }
      if (found) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the number of centered subarrays at 0.', 'Each qualifying (l, r) pair will add one.', 'A plain counter.', 'Collecting the subarrays in a list would cost memory just to take its length.', 'Counting the windows that pass a test.'),
      N(3, 'Chooses the left end l of a subarray.', 'Every subarray starts somewhere; all starts are tried.', 'l runs from 0 to n - 1.', 'Choosing lengths first and then starts visits the same set.', 'The outer loop of an all-subarrays search.'),
      N(4, 'Chooses the right end r, from l onwards.', 'Single-element subarrays (r = l) count too, and they always qualify.', 'r runs from l to n - 1.', 'Starting r at l + 1 would miss the one-element subarrays.', 'Enumerating every contiguous range.'),
      N(5, 'Resets the subarray total, sum, to 0.', 'This version recomputes each total from nothing.', 'A plain number, fresh for each (l, r).', 'Carrying sum across r would save the inner loop: the optimal version does that.', 'Recomputing an aggregate in a brute force.'),
      N(6, 'Visits each position k inside [l, r] to add it.', 'The total needs every value in the range.', 'k runs from l to r inclusive.', 'A prefix-sum array gives the total in O(1) instead.', 'Summing a range by scanning.'),
      N(7, 'Adds nums[k] to the total.', 'After this loop, sum is the subarray\'s total.', 'A running addition; negatives simply lower it.', 'reduce over a slice does the same with a copy.', 'Accumulating a sum.'),
      N(9, 'Assumes no value in the range equals the total yet.', 'The search below flips this flag on a match.', 'A boolean set to false.', 'includes on a slice would find it in one call but copies the range.', 'The search-flag pattern.'),
      N(10, 'Visits each position k in [l, r] again, this time to search.', 'The matching value must lie inside the same subarray.', 'k runs from l to r inclusive again.', 'Breaking on the first match would save a few steps.', 'A linear search over a range.'),
      N(11, 'Checks whether nums[k] equals the total.', 'One equal value is enough to make the subarray centered.', 'A plain comparison of two numbers.', 'Comparing with absolute values would wrongly accept a negated match.', 'Testing membership by scanning.'),
      N(12, 'Records that a matching value was found.', 'The subarray qualifies; later positions cannot undo it.', 'Sets the flag to true.', 'Counting matches instead would count a subarray twice when two values match.', 'Remembering the result of a search.'),
      N(15, 'Checks whether this subarray qualified.', 'Each qualifying subarray is counted once, however many values match.', 'Reads the flag after the search.', 'Adding inside the search loop could count one subarray more than once.', 'Deciding after a complete search.'),
      N(16, 'Counts this subarray.', 'Its total equals one of its own values.', 'count grows by one.', 'Recording (l, r) as well would let you list them.', 'Tallying successes.'),
      N(20, 'Returns how many centered subarrays there are.', 'Every (l, r) pair has been tested.', 'count is at least n, since every single value qualifies.', 'Returning n early when nothing else matched gives the same number.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'About n²/2 subarrays, each summed and searched with loops of up to n steps; only counters are stored.' },
  },
  optimal: {
    name: 'Grow each subarray to the right with a running sum and a Set',
    idea: 'Fix the start l. As r moves right, add nums[r] to a running sum and to a Set of the values seen in [l, r]. The subarray [l, r] is centered exactly when the Set holds the current sum, which is an O(1) check. That makes O(n²) in total.',
    watch: ['count', 'l', 'seen', 'sum', 'r'],
    listing: `function solve({ nums }) {
  let count = 0;
  for (let l = 0; l < nums.length; l++) {
    const seen = new Set();
    let sum = 0;
    for (let r = l; r < nums.length; r++) {
      sum += nums[r];
      seen.add(nums[r]);
      if (seen.has(sum)) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of centered subarrays at 0.', 'Each qualifying (l, r) pair adds one.', 'A plain counter.', 'Returning an array of ranges would only be needed to list them.', 'Counting windows that pass a test.'),
      N(3, 'Fixes the left end l.', 'For a fixed start, the subarrays grow one value at a time.', 'l runs from 0 to n - 1.', 'Fixing the right end and growing left works equally well.', 'The outer loop of an incremental subarray scan.'),
      N(4, 'Creates an empty Set of values seen in [l, r].', 'Asking "is the total one of the values?" becomes an O(1) lookup.', 'A new Set for each start, because the range restarts.', 'A Map of counts is not needed: only presence matters.', 'Keeping the contents of a growing window searchable.'),
      N(5, 'Starts the running total at 0.', 'Each step adds one value, so the total is never recomputed.', 'A plain number reset per start.', 'Prefix sums give the same totals with an extra array.', 'Incremental aggregates over a growing range.'),
      N(6, 'Extends the subarray to end at r.', 'Each pass handles the subarray [l, r] exactly once.', 'r runs from l to n - 1.', 'Starting r at l + 1 would skip single values, which always count.', 'Growing a window one element at a time.'),
      N(7, 'Adds nums[r] to the total.', 'sum is now the total of [l, r].', 'One addition instead of a full re-sum.', 'Recomputing from l is the O(n³) brute force.', 'Maintaining a running sum.'),
      N(8, 'Adds nums[r] to the Set of values in the range.', 'The new value must be findable before the check, since it may itself equal the total.', 'Set.add ignores repeats, which is fine: presence is all that matters.', 'Adding after the check would miss subarrays centered on their last value.', 'Updating a window\'s lookup table.'),
      N(9, 'Checks whether the total is one of the values in [l, r].', 'That is exactly the definition of a centered subarray.', 'A constant-time Set lookup.', 'Scanning the range here would bring back the third loop.', 'Hash-set membership tests.'),
      N(10, 'Counts [l, r] as centered.', 'Its total matches one of its own values.', 'count grows by one.', 'Storing the pair as well would let you print the subarrays.', 'Tallying successes.'),
      N(14, 'Returns the number of centered subarrays.', 'Every (l, r) pair was checked once.', 'count is at least n, since one-value subarrays always qualify.', 'There is no cheaper way to get the exact count in general without listing the pairs.', 'The end of an O(n²) enumeration.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n(n + 1)/2 subarrays costs O(1) work: one addition, one insert and one lookup; the Set holds at most n values.' },
  },
  teaching: {
    statement: 'Call a contiguous subarray "centered" when the sum of its values is equal to at least one value that lies inside that subarray. Given a list of whole numbers (negatives allowed), count how many of its subarrays are centered. Subarrays at different positions count separately even if they hold the same values.',
    inputFormat: 'nums: a list of whole numbers, possibly negative.',
    outputFormat: 'One number: how many subarrays are centered.',
    intuition: 'Every single value is centered on its own, so the count is at least n. For longer ranges, the total and the set of values inside can both be updated in O(1) when the range grows by one value, so each range costs O(1) to judge.',
    bruteForce: 'Try every start and end, sum the range with a loop and search it with another loop: O(n³) time, O(1) memory.',
    optimal: 'For each start, extend to the right while keeping a running sum and a Set of the values seen; count the ranges whose sum is in the Set. O(n²) time, O(n) memory.',
    edgeCases: ['A single value → 1: a lone value always equals its own sum.', 'Negative values can make a long range\'s total small enough to match one of its values.', 'Zeros: a range like [0, 0] sums to 0 and contains 0, so it counts.', 'Repeated values: identical subarrays at different positions count separately.'],
    mistakes: ['Starting r at l + 1 and forgetting that single values always count.', 'Adding nums[r] to the Set after the check, which misses ranges centered on their last value.', 'Searching for the total in the whole array instead of inside the subarray.'],
    hints: ['When a subarray grows by one value on the right, how does its total change?', 'What structure answers "is this number one of the values I have seen?" in O(1)?', 'Is there a subarray length that always qualifies?'],
    interview: 'Note the n ≤ 500 limit: it invites O(n²). Show the brute force O(n³), then remove the re-summing with a running total and the re-searching with a Set. Mention that every one-value subarray counts, a quick sanity check on any answer.',
  },
  examples: [
    { name: 'A long range balances on its last value', raw: { nums: '3, -3, 4' }, why: 'The three single values count, and [3, -3, 4] sums to 4, which it contains: 4 in total.' },
    { name: 'Zeros', raw: { nums: '0, 0, 0' }, why: 'Every range sums to 0 and contains 0, so all 6 subarrays count.' },
    { name: 'Only single values', raw: { nums: '1, 2, 4' }, why: 'Positive values with no balancing: only the 3 one-value subarrays count.' },
    { name: 'Single value', raw: { nums: '-7' }, why: 'The smallest input: one subarray, and it counts.' },
    { name: 'Mixed signs', raw: { nums: '2, -1, 1, 2, -2' }, why: 'Several longer ranges balance, including some that use negative values.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const hi = rand() < 0.6 ? 3 : 50;
    const nums = Array.from({ length: n }, (): number => randInt(rand, -hi, hi));
    return { nums: nums.join(', ') };
  },
});
