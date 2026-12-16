import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly nums: number[];
  readonly limit: number;
}

const TITLE = 'Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit';

const header = solveNote(
  'returns the length of the longest stretch whose largest and smallest values differ by at most limit',
  'nums and limit',
  'A plain function is enough; the list and the allowed spread are the whole input.',
  'Finding the longest calm period in a signal, such as the longest run of days whose prices stayed within a band.',
);

/** Independent check: try lengths from longest to shortest and test every window of that length directly. */
function byLength(nums: ReadonlyArray<number>, limit: number): number {
  for (let len = nums.length; len >= 1; len--) {
    for (let s = 0; s + len <= nums.length; s++) {
      const w = nums.slice(s, s + len);
      if (Math.max(...w) - Math.min(...w) <= limit) return len;
    }
  }
  return 0;
}

export const longestContinuousSubarrayWithAbsoluteDiffLessThanOrEqualToLimit = problem<In, number>({
  id: 'longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit',
  title: TITLE,
  source: xCredit('x028', TITLE, [
    page(`TakeUForward article: "${TITLE}"`, 'https://takeuforward.org/blogs/data-structure-and-algorithm/longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit'),
    doocs(1438, TITLE),
    leetcode('longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit', 1438, TITLE),
  ]),
  family: 'two-pointer',
  catalogueIds: ['x028'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 100, separated by commas. 1 to 10 of them.' },
    { name: 'limit', label: 'Limit', hint: 'A whole number from 0 to 100: the largest allowed difference.' },
  ],
  limits: '1–10 numbers, each 1–100; limit 0–100. (The original allows up to 100,000 numbers, each up to 10^9, and a limit up to 10^9; ten keeps every window visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 100 });
    if (!a.ok) return a;
    const l = intValue(raw['limit'], 'limit', 0, 100);
    if (!l.ok) return l;
    return { ok: true, input: { nums: a.input, limit: l.input } };
  },
  oracle({ nums, limit }) {
    return byLength(nums, limit);
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const name of ['i', 'j', 'left', 'right']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < input.nums.length) marks[name] = x;
    }
    const a = marks['i'] ?? marks['left'];
    const b = marks['j'] ?? marks['right'];
    const range: [number, number] | null = a !== undefined && b !== undefined && a <= b ? [a, b] : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Grow a window from every start',
    idea: 'For every start i, extend the window to the right one number at a time while tracking its smallest and largest value. As soon as they differ by more than limit, longer windows from this start are no better, so stop; otherwise the window is a candidate.',
    watch: ['best', 'i', 'low', 'high', 'j'],
    listing: `function solve({ nums, limit }) {
  let best = 0;
  let low = 0;
  let high = 0;
  for (let i = 0; i < nums.length; i++) {
    low = nums[i];
    high = nums[i];
    for (let j = i; j < nums.length; j++) {
      low = Math.min(low, nums[j]);
      high = Math.max(high, nums[j]);
      if (high - low > limit) {
        break;
      }
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best, the longest good window so far, at 0.', 'Any single number is a good window, so the first pass replaces it.', 'A plain number that only grows.', 'Starting at 1 would also be right, since nums is never empty.', 'Seeding a running maximum.'),
      N(3, 'Declares low, the smallest value in the current window.', 'Declaring it outside the loops keeps it visible in every step.', 'Set properly at the start of each window.', 'Recomputing the minimum of the slice each time would cost another loop.', 'Tracking a running minimum.'),
      N(4, 'Declares high, the largest value in the current window.', 'The spread of the window is high - low.', 'Set properly at the start of each window.', 'Recomputing the maximum each time would cost another loop.', 'Tracking a running maximum.'),
      N(5, 'Picks the start i of the window.', 'The best window may start anywhere.', 'i runs over every index.', 'Stopping early when fewer than best numbers remain is a valid speed-up.', 'Outer loop over window starts.'),
      N(6, 'Resets low to nums[i] for a fresh window.', 'The new window so far holds only nums[i].', 'A plain assignment.', 'Keeping the old low would mix in numbers before i.', 'Restarting a running minimum.'),
      N(7, 'Resets high to nums[i] for a fresh window.', 'With one number, the largest and smallest are the same.', 'A plain assignment.', 'Keeping the old high would mix in numbers before i.', 'Restarting a running maximum.'),
      N(8, 'Extends the window to end at j.', 'Each longer window from the same start is a new candidate.', 'j starts at i and moves right.', 'Starting at i + 1 would skip the one-number window.', 'Growing a window one step at a time.'),
      N(9, 'Updates low with nums[j].', 'The new number may be the smallest in the window.', 'Math.min of the old low and nums[j].', 'Sorting the window would be far slower.', 'Maintaining a running minimum.'),
      N(10, 'Updates high with nums[j].', 'The new number may be the largest in the window.', 'Math.max of the old high and nums[j].', 'Sorting the window would be far slower.', 'Maintaining a running maximum.'),
      N(11, 'Checks whether the spread high - low is over limit.', 'Every pair in the window differs by at most high - low, so this one test covers all pairs.', 'One subtraction and comparison.', 'Checking every pair inside the window would cost a loop.', 'Reducing an all-pairs rule to min and max.'),
      N(12, 'Stops growing this window.', 'Adding more numbers can only keep or widen the spread, so no longer window from i is good.', 'break leaves the inner loop.', 'Continuing would be correct but wasted work.', 'Early exit once a condition can never recover.'),
      N(14, 'Records the window length j - i + 1 if it is the longest.', 'This window passed the spread test.', 'Math.max of best and the window length.', 'An if block would do the same in three lines.', 'Updating a running maximum.'),
      N(17, 'Returns the longest good window length.', 'Every start has been grown as far as the spread allows.', 'best holds the maximum over all good windows.', 'Returning the window itself would need i and j saved too.', 'The end of an all-starts search.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(1)', reason: 'Each start may extend over every later number, about n(n + 1)/2 windows; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Sliding window with two monotonic queues',
    idea: 'Grow the window one number at a time on the right. Keep two queues of indices: one whose values fall from front to back (its front is the window maximum) and one whose values rise (its front is the minimum). When the spread is too big, move the left edge forward and drop front indices that fell out. Every index enters and leaves each queue once.',
    watch: ['maxQ', 'minQ', 'maxHead', 'minHead', 'left', 'best', 'right'],
    listing: `function solve({ nums, limit }) {
  const maxQ = [];
  const minQ = [];
  let maxHead = 0;
  let minHead = 0;
  let left = 0;
  let best = 0;
  for (let right = 0; right < nums.length; right++) {
    while (maxQ.length > maxHead && nums[maxQ[maxQ.length - 1]] < nums[right]) {
      maxQ.pop();
    }
    maxQ.push(right);
    while (minQ.length > minHead && nums[minQ[minQ.length - 1]] > nums[right]) {
      minQ.pop();
    }
    minQ.push(right);
    while (nums[maxQ[maxHead]] - nums[minQ[minHead]] > limit) {
      left++;
      if (maxQ[maxHead] < left) {
        maxHead++;
      }
      if (minQ[minHead] < left) {
        minHead++;
      }
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates maxQ, indices whose values fall from front to back.', 'Its front is always the index of the window maximum.', 'A plain array; the front is at maxHead, the back is the end.', 'A sorted structure would also work but costs log n per step.', 'A monotonic queue for a sliding maximum.'),
      N(3, 'Creates minQ, indices whose values rise from front to back.', 'Its front is always the index of the window minimum.', 'A plain array; the front is at minHead.', 'Two heaps with lazy deletion also work but are slower.', 'A monotonic queue for a sliding minimum.'),
      N(4, 'Sets maxHead = 0, the front position of maxQ.', 'Moving a head index is O(1), unlike shift(), which moves every element.', 'Entries before maxHead are treated as removed.', 'Array.shift would make the whole run quadratic in the worst case.', 'A queue built on an array with a moving front.'),
      N(5, 'Sets minHead = 0, the front position of minQ.', 'Same reason as maxHead: dropping from the front must be cheap.', 'Entries before minHead are treated as removed.', 'Array.shift would make the whole run quadratic in the worst case.', 'A queue built on an array with a moving front.'),
      N(6, 'Sets left = 0, the first index of the window.', 'The window starts at the beginning and only moves right.', 'A plain index that only grows.', 'Recomputing the left edge from scratch each time would be quadratic.', 'The trailing pointer of a sliding window.'),
      N(7, 'Starts best at 0.', 'Every window found good may replace it.', 'A plain number that only grows.', 'Starting at 1 also works because nums is never empty.', 'Seeding a running maximum.'),
      N(8, 'Adds nums[right] to the window, right moving left to right.', 'Every number becomes the right end of a window once.', 'right runs over every index.', 'Moving the left edge in the outer loop instead is harder to reason about.', 'The leading pointer of a sliding window.'),
      N(9, 'Keeps popping maxQ while its back value is smaller than nums[right].', 'Those numbers can never be the maximum again while nums[right] is in the window.', 'Compares the value at the back index with the new value.', 'Popping on equal values too is also correct; keeping them is fine as well.', 'Maintaining a decreasing queue.'),
      N(10, 'Removes the back index of maxQ.', 'It is dominated by the newer, larger value.', 'maxQ.pop() removes the last element.', 'Leaving it would break the falling order and the front would be wrong.', 'Discarding dominated candidates.'),
      N(12, 'Appends right to maxQ.', 'The new value may become the maximum after larger ones leave.', 'maxQ.push(right).', 'Pushing the value instead of the index loses track of when it leaves the window.', 'Adding the newest candidate to a monotonic queue.'),
      N(13, 'Keeps popping minQ while its back value is larger than nums[right].', 'Those numbers can never be the minimum again while nums[right] is in the window.', 'Compares the value at the back index with the new value.', 'Popping on equal values too is also correct.', 'Maintaining an increasing queue.'),
      N(14, 'Removes the back index of minQ.', 'It is dominated by the newer, smaller value.', 'minQ.pop() removes the last element.', 'Leaving it would break the rising order and the front would be wrong.', 'Discarding dominated candidates.'),
      N(16, 'Appends right to minQ.', 'The new value may become the minimum after smaller ones leave.', 'minQ.push(right).', 'Pushing the value instead of the index loses track of when it leaves the window.', 'Adding the newest candidate to a monotonic queue.'),
      N(17, 'Keeps shrinking while window max minus window min is over limit.', 'A window with too big a spread is not allowed, and growing it cannot help.', 'The fronts of the two queues give the maximum and minimum.', 'Shrinking only once per step (keeping the window size) is a known trick, but it is harder to explain.', 'Restoring a sliding window\'s rule.'),
      N(18, 'Moves the left edge one step right.', 'Dropping the leftmost number is the only way to shrink the window.', 'left++ moves it by one.', 'Jumping left straight past the old extreme is possible but needs more bookkeeping.', 'Advancing the trailing pointer.'),
      N(19, 'Checks whether the maximum\'s index fell out of the window.', 'An index smaller than left is no longer in the window.', 'Compares the front index of maxQ with left.', 'Checking the value instead of the index fails when values repeat.', 'Expiring the front of a sliding-window queue.'),
      N(20, 'Drops the front of maxQ.', 'The next front is the maximum of what remains.', 'maxHead moves one place forward.', 'Shifting the array would cost time proportional to its length.', 'Removing from the front of an array-backed queue.'),
      N(22, 'Checks whether the minimum\'s index fell out of the window.', 'An index smaller than left is no longer in the window.', 'Compares the front index of minQ with left.', 'Checking the value instead of the index fails when values repeat.', 'Expiring the front of a sliding-window queue.'),
      N(23, 'Drops the front of minQ.', 'The next front is the minimum of what remains.', 'minHead moves one place forward.', 'Shifting the array would cost time proportional to its length.', 'Removing from the front of an array-backed queue.'),
      N(26, 'Records the window length right - left + 1 if it is the longest.', 'The window now meets the spread rule.', 'Math.max of best and the window length.', 'An if block would do the same in three lines.', 'Updating a running maximum.'),
      N(28, 'Returns the longest good window length.', 'Every right end has been tried with the longest good window ending there.', 'best holds the maximum.', 'Returning the window itself would need left and right saved too.', 'The end of a sliding-window scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each index is pushed and removed at most once from each queue and left only moves right; the queues can hold up to n indices.' },
  },
  teaching: {
    statement: 'Given a list of whole numbers nums and a whole number limit, find the longest run of consecutive numbers in which no two numbers differ by more than limit. Return its length.',
    inputFormat: 'nums: a list of positive whole numbers. limit: a whole number, 0 or more.',
    outputFormat: 'One whole number: the length of the longest such run (at least 1).',
    intuition: 'All pairs in a window differ by at most limit exactly when its largest minus smallest is at most limit. So the question becomes keeping the window\'s max and min as the window slides, which two monotonic queues do in O(1) per step.',
    bruteForce: 'From each start, grow the window while tracking min and max and stop when the spread passes limit: O(n^2) time, O(1) space.',
    optimal: 'A sliding window whose max and min come from two monotonic queues of indices; shrink from the left while the spread is too big: O(n) time, O(n) space.',
    edgeCases: ['A single number: the answer is 1.', 'limit = 0: only runs of equal numbers count.', 'A limit at least the full spread: the whole list is the answer.', 'Up to 100,000 numbers in the original: the quadratic scan is too slow there; values up to 10^9 still fit in 32-bit differences.'],
    mistakes: ['Checking only neighbouring numbers instead of the window\'s max and min.', 'Storing values instead of indices in the queues, so you cannot tell when one leaves the window.', 'Using Array.shift to drop the front, which turns the scan quadratic.'],
    hints: ['Which two numbers in a window decide whether every pair is within limit?', 'If a window is too spread out, can making it longer ever fix that?'],
    interview: 'Reduce the pair condition to max - min first. Mention that a sorted multiset (TreeMap) gives O(n log n) and the two monotonic deques give O(n); explain the amortised argument.',
  },
  examples: [
    { name: 'Mixed values', raw: { nums: '5, 9, 6, 1, 3, 4, 10', limit: '3' }, why: '1, 3, 4 is the longest run with spread 3; the window has to shrink when 9 meets 5 and again when 1 arrives.' },
    { name: 'One number', raw: { nums: '42', limit: '0' }, why: 'The smallest input: one number is always a good window.' },
    { name: 'Limit 0', raw: { nums: '7, 7, 3, 3, 3, 7', limit: '0' }, why: 'Only equal neighbours can share a window; the three 3s give 3.' },
    { name: 'Wide limit', raw: { nums: '10, 1, 50, 20', limit: '100' }, why: 'The spread of the whole list is 49, within 100, so the answer is the full length 4.' },
    { name: 'Falling then rising', raw: { nums: '8, 6, 4, 6, 8', limit: '2' }, why: '6, 4, 6 is the longest run within 2. When 4 arrives the leading 8 must leave; when the last 8 arrives the 6 and then the 4 leave from the front, so both queues drop expired fronts.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 12 : 100;
    const a: number[] = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    const limit = rand() < 0.15 ? 0 : randInt(rand, 0, hi < 20 ? 6 : 40);
    return { nums: a.join(', '), limit: S(limit) };
  },
});
