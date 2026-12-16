import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'counts the subarrays whose (largest - smallest) × length is at most k',
  'nums and k',
  'A plain function is enough; only a count comes back.',
  'Counting windows of readings whose spread, weighted by duration, stays within a budget.',
);

export const countSubarraysWithCostLessThanOrEqualToK = problem<In, number>({
  id: 'count-subarrays-with-cost-less-than-or-equal-to-k',
  title: 'Count Subarrays With Cost Less Than or Equal to K',
  source: restCredit(1302, 'Count Subarrays With Cost Less Than or Equal to K', [
    page('TakeUForward practice page: "Count Subarrays With Cost Less Than or Equal to K"', 'https://takeuforward.org/practice/dsa/count-subarrays-with-cost-less-than-or-equal-to-k'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t1302'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 1000000000, separated by commas. 1 to 8 of them.' },
    { name: 'k', label: 'Budget k', hint: 'A whole number from 0 to 1000000000000000.' },
  ],
  limits: '1–8 numbers, each 1 to 10^9; k from 0 to 10^15. (The original allows up to 100,000 numbers; eight keeps every window visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 1, hi: 1e9 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 0, 1e15);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    let total = 0;
    for (let a = 0; a < nums.length; a++) {
      for (let b = a + 1; b <= nums.length; b++) {
        const part = nums.slice(a, b);
        if ((Math.max(...part) - Math.min(...part)) * part.length <= k) total++;
      }
    }
    return total;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    const lo = typeof v['l'] === 'number' ? v['l'] : typeof v['left'] === 'number' ? v['left'] : null;
    const hi = typeof v['r'] === 'number' ? v['r'] : typeof v['right'] === 'number' ? v['right'] : null;
    const n = input.nums.length;
    if (lo !== null && lo < n) marks['left'] = lo;
    if (hi !== null && hi < n) marks['right'] = hi;
    const mq = v['maxQ'];
    const mh = v['maxHead'];
    if (Array.isArray(mq) && typeof mh === 'number' && typeof mq[mh] === 'number') marks['max'] = mq[mh] as number;
    const nq = v['minQ'];
    const nh = v['minHead'];
    if (Array.isArray(nq) && typeof nh === 'number' && typeof nq[nh] === 'number') marks['min'] = nq[nh] as number;
    const range: readonly [number, number] | null = lo !== null && hi !== null && lo <= hi && hi < n ? [lo, hi] : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Grow every window from each start',
    idea: 'Fix a start l and stretch the end r one step at a time, keeping the largest and smallest values seen so far. Each window\'s cost is then one multiplication; count the ones within k. About n²/2 windows in total.',
    watch: ['count', 'l', 'hi', 'lo', 'r'],
    listing: `function solve({ nums, k }) {
  let count = 0;
  for (let l = 0; l < nums.length; l++) {
    let hi = nums[l];
    let lo = nums[l];
    for (let r = l; r < nums.length; r++) {
      hi = Math.max(hi, nums[r]);
      lo = Math.min(lo, nums[r]);
      if ((hi - lo) * (r - l + 1) <= k) count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the number of cheap windows at 0.', 'Each window within budget adds one.', 'A plain counter.', 'Collecting the windows in a list would also allow printing them.', 'Counting items that pass a test.'),
      N(3, 'Picks the start l of the window.', 'Every subarray has exactly one start.', 'l runs over every index.', 'Fixing the end and walking the start backwards also covers all windows.', 'Outer loop of an all-subarrays scan.'),
      N(4, 'Starts the window\'s largest value at nums[l].', 'A one-element window has that element as its largest.', 'hi is updated as the window grows.', 'Recomputing the maximum of every window from scratch costs another loop.', 'Running maximum over a growing window.'),
      N(5, 'Starts the window\'s smallest value at nums[l].', 'A one-element window has that element as its smallest.', 'lo is updated as the window grows.', 'Recomputing the minimum each time costs another loop.', 'Running minimum over a growing window.'),
      N(6, 'Stretches the window\'s end r one step at a time.', 'Each r gives one new window nums[l..r].', 'r runs from l to the last index.', 'Stopping once the cost exceeds k is valid (cost never drops as r grows) and saves work.', 'Inner loop of an all-subarrays scan.'),
      N(7, 'Updates the largest value with the new element.', 'The window now includes nums[r].', 'Math.max keeps the bigger of the two.', 'An if (nums[r] > hi) does the same.', 'Maintaining a running maximum.'),
      N(8, 'Updates the smallest value with the new element.', 'The window now includes nums[r].', 'Math.min keeps the smaller of the two.', 'An if (nums[r] < lo) does the same.', 'Maintaining a running minimum.'),
      N(9, 'Counts the window when its cost is within k.', 'Cost = (largest - smallest) × length, and only windows at most k count.', 'r - l + 1 is the length; the product stays below 2^53, so it is exact.', 'In Java or C++ this product needs a 64-bit type to avoid overflow.', 'Scoring and filtering a window.'),
      N(12, 'Returns the number of windows within budget.', 'Every subarray has been scored once.', 'count holds the total.', 'Returning the windows themselves would answer a different question.', 'The end of a counting scan.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'About n²/2 windows, each updated and scored in constant time from the previous one.' },
  },
  optimal: {
    name: 'Sliding window with two monotonic queues',
    idea: 'Growing a window never lowers its cost, so for each right end the valid starts form a suffix: every start from some left up to right. Move right forward, shrink from the left while the cost is over k, and add right - left + 1. Two monotonic queues give the window\'s largest and smallest values in O(1).',
    watch: ['maxQ', 'minQ', 'maxHead', 'minHead', 'left', 'count', 'right'],
    listing: `function solve({ nums, k }) {
  const maxQ = [];
  const minQ = [];
  let maxHead = 0;
  let minHead = 0;
  let left = 0;
  let count = 0;
  for (let right = 0; right < nums.length; right++) {
    while (maxQ.length > maxHead && nums[maxQ[maxQ.length - 1]] <= nums[right]) {
      maxQ.pop();
    }
    maxQ.push(right);
    while (minQ.length > minHead && nums[minQ[minQ.length - 1]] >= nums[right]) {
      minQ.pop();
    }
    minQ.push(right);
    while ((nums[maxQ[maxHead]] - nums[minQ[minHead]]) * (right - left + 1) > k) {
      left++;
      if (maxQ[maxHead] < left) maxHead++;
      if (minQ[minHead] < left) minHead++;
    }
    count += right - left + 1;
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates the queue of candidate maximum positions.', 'Its front is always the position of the window\'s largest value.', 'Holds indices whose values decrease from front to back.', 'A max-heap with lazy deletion also works, at O(log n) per step.', 'Sliding-window maximum.'),
      N(3, 'Creates the queue of candidate minimum positions.', 'Its front is always the position of the window\'s smallest value.', 'Holds indices whose values increase from front to back.', 'A sorted multiset would also give min and max, at O(log n).', 'Sliding-window minimum.'),
      N(4, 'Points maxHead at the front of the max queue.', 'Advancing an index removes the front without shifting the array.', 'Items before maxHead count as removed.', 'Array.shift is simpler but costs O(length) each time.', 'An index-based double-ended queue.'),
      N(5, 'Points minHead at the front of the min queue.', 'Same trick as maxHead, for the minimum.', 'Items before minHead count as removed.', 'Array.shift is simpler but slower in the worst case.', 'An index-based double-ended queue.'),
      N(6, 'Starts the window\'s left edge at 0.', 'The window nums[left..right] is the longest one ending at right that fits the budget.', 'left only ever moves right.', 'Binary searching the left edge per right end is an O(n log n) alternative.', 'Two-pointer sliding windows.'),
      N(7, 'Starts the count of cheap subarrays at 0.', 'Each right end adds how many valid starts it has.', 'A plain accumulator.', 'A 32-bit counter can overflow for long arrays in other languages.', 'Counting windows by right end.'),
      N(8, 'Moves the right edge across the array.', 'Every subarray is counted at its right end.', 'right runs over every index once.', 'Fixing the left end instead needs the window to shrink from the right, which is awkward.', 'The outer loop of a sliding window.'),
      N(9, 'Checks whether the back of the max queue is no bigger than the new value.', 'Such an index can never be the maximum again while nums[right] stays in the window.', 'Compares the value at the queue\'s last index with nums[right].', 'Using < instead of <= keeps equal values; both are correct.', 'Keeping a monotonic queue decreasing.'),
      N(10, 'Drops that index from the back of the max queue.', 'It is dominated by the newer, larger-or-equal value.', 'pop removes the last item.', 'Leaving it would make the front stale after later removals.', 'Pruning a monotonic queue.'),
      N(12, 'Adds right to the back of the max queue.', 'It may become the maximum once larger values leave the window.', 'push appends the index.', 'Pushing the value instead of the index loses the position needed for expiry.', 'Extending a monotonic queue.'),
      N(13, 'Checks whether the back of the min queue is no smaller than the new value.', 'Such an index can never be the minimum again while nums[right] stays in the window.', 'Compares the value at the queue\'s last index with nums[right].', 'Using > instead of >= keeps equal values; both are correct.', 'Keeping a monotonic queue increasing.'),
      N(14, 'Drops that index from the back of the min queue.', 'It is dominated by the newer, smaller-or-equal value.', 'pop removes the last item.', 'Leaving it would keep a useless candidate.', 'Pruning a monotonic queue.'),
      N(16, 'Adds right to the back of the min queue.', 'It may become the minimum once smaller values leave the window.', 'push appends the index.', 'Pushing the value loses the position needed for expiry.', 'Extending a monotonic queue.'),
      N(17, 'Shrinks while the window nums[left..right] costs more than k.', 'Dropping elements never raises the spread and shortens the window, so the cost only falls.', 'Fronts of both queues give largest and smallest; the loop stops at the latest when left = right (cost 0).', 'Checking with if instead of while would leave windows that are still too expensive.', 'Shrinking a sliding window to restore a condition.'),
      N(18, 'Moves the left edge one step right.', 'The window was over budget, so its leftmost start is not valid for this or any later right end.', 'left++ drops the leftmost element.', 'Jumping left several steps at once needs extra bookkeeping.', 'Advancing the trailing pointer.'),
      N(19, 'Expires the maximum when its index fell out of the window.', 'The front of the max queue must lie inside nums[left..right].', 'Compares the front index with left and advances maxHead.', 'Checking with while is not needed: left moves one step at a time.', 'Expiring the front of a sliding-window queue.'),
      N(20, 'Expires the minimum when its index fell out of the window.', 'The front of the min queue must lie inside nums[left..right].', 'Compares the front index with left and advances minHead.', 'Same single-step reasoning as for the max queue.', 'Expiring the front of a sliding-window queue.'),
      N(22, 'Adds the number of valid starts for this right end.', 'Every start from left to right gives a window within budget, since shorter windows inside cost no more.', 'right - left + 1 starts in total.', 'Adding 1 per valid window would need another loop.', 'Counting subarrays by their right end.'),
      N(24, 'Returns the total count.', 'Each subarray was counted exactly once, at its right end.', 'count holds the sum of all the suffix sizes.', 'Returning a list of windows would cost O(n²) output.', 'The end of a sliding-window count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each index enters and leaves each queue at most once, and left only moves forward; the queues hold up to n indices.' },
  },
  teaching: {
    statement: 'The cost of a subarray is (its largest value - its smallest value) multiplied by its length. Given an array of positive numbers and a budget k, count the subarrays whose cost is at most k.',
    inputFormat: 'nums: positive whole numbers. k: a whole number of 0 or more.',
    outputFormat: 'One number: how many subarrays cost at most k.',
    intuition: 'Making a window longer can only widen its spread and increases its length, so its cost never goes down. That means for each right end the valid windows are exactly those starting at or after some point left, and left never moves backwards as right grows: a classic sliding window.',
    bruteForce: 'Fix each start, grow the end while tracking the running max and min, and count windows within budget: O(n²) time, O(1) memory.',
    optimal: 'Sliding window with a decreasing queue (for the max) and an increasing queue (for the min). Shrink from the left while over budget and add right - left + 1 per right end: O(n) time, O(n) memory.',
    edgeCases: ['One number → its only subarray costs 0, so the count is 1 for any k.', 'k = 0 → only windows of equal values count.', 'Values near 10^9 with long windows → products reach about 10^14, beyond 32-bit integers.', 'Huge k → every one of the n(n + 1)/2 subarrays counts.'],
    mistakes: ['Using a 32-bit integer for the cost or the count in Java or C++.', 'Forgetting that single-element windows always count (cost 0).', 'Shrinking with an if instead of a while, leaving an over-budget window.'],
    hints: ['If a window is too expensive, can a longer window containing it be cheap?', 'How do you know the largest and smallest values of a sliding window without rescanning it?'],
    interview: 'Point out the monotonicity first: it is what makes two pointers valid. Then explain the two monotonic queues for the max and min, and mention the 64-bit overflow concern for the product.',
  },
  examples: [
    { name: 'Mixed values', raw: { nums: '5, 1, 4, 4, 2', k: '6' }, why: 'The window has to shrink several times; both queues lose their front as left moves.' },
    { name: 'One number, k = 0', raw: { nums: '7', k: '0' }, why: 'The smallest input: a single window of cost 0.' },
    { name: 'k = 0 needs equal values', raw: { nums: '3, 3, 3, 8', k: '0' }, why: 'Only runs of equal values cost 0: the three 3s give 6 windows, plus the single 8.' },
    { name: 'Huge values, huge budget', raw: { nums: '1000000000, 1, 1000000000', k: '1000000000000000' }, why: 'Costs reach about 3 × 10^9, too big for 32-bit integers, yet all 6 windows fit.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const top = rand() < 0.7 ? 9 : 1e9;
    const nums = Array.from({ length: n }, (): number => randInt(rand, 1, top));
    const k = rand() < 0.15 ? 0 : top === 9 ? randInt(rand, 0, 40) : randInt(rand, 0, 4e9);
    return { nums: nums.join(', '), k: S(k) };
  },
});
