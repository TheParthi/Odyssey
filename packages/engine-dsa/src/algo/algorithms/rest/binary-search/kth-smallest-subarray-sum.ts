import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const MAX_N = 8;
const MAX_V = 50;

const header = solveNote(
  'returns the k-th smallest of the sums of all contiguous pieces (subarrays) of nums',
  'nums and k',
  'A plain function keeps the idea visible; nothing here needs a class.',
  'Ranking questions over all ranges of a series: the k-th cheapest stretch of a route, the k-th smallest window total.',
);

function picture(v: Vars, input: In): Viz {
  const n = input.nums.length;
  const marks: Record<string, number> = {};
  for (const name of ['i', 'j', 'left', 'right']) {
    const x = v[name];
    if (typeof x === 'number' && x >= 0 && x < n) marks[name] = x;
  }
  const a = typeof v['left'] === 'number' ? v['left'] : typeof v['i'] === 'number' ? v['i'] : null;
  const b = typeof v['right'] === 'number' ? v['right'] : typeof v['j'] === 'number' ? v['j'] : null;
  const range: [number, number] | null = a !== null && b !== null && a <= b && b < n ? [a, b] : null;
  return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
}

export const kthSmallestSubarraySum = problem<In, number>({
  id: 'kth-smallest-subarray-sum',
  title: 'Kth Smallest Subarray Sum',
  source: restCredit(644, 'Kth Smallest Subarray Sum', [
    page('TakeUForward practice page: "Kth Smallest Subarray Sum"', 'https://takeuforward.org/practice/dsa/kth-smallest-subarray-sum'),
    doocs(1918, 'Kth Smallest Subarray Sum'),
    leetcode('kth-smallest-subarray-sum', 1918, 'Kth Smallest Subarray Sum'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0644'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: '1 to 8 whole numbers from 1 to 50, separated by commas.' },
    { name: 'k', label: 'Rank k', hint: 'A whole number from 1 to n(n + 1)/2, the number of subarrays.' },
  ],
  limits: '1–8 numbers, each 1–50; k from 1 to n(n + 1)/2. (The original allows 20,000 numbers up to 50,000; eight keep all 36 subarrays and every window move visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!a.ok) return a;
    const n = a.input.length;
    const k = intValue(raw['k'], 'k', 1, (n * (n + 1)) / 2);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const pre = [0];
    for (const x of nums) pre.push((pre[pre.length - 1] ?? 0) + x);
    for (let s = 1; ; s++) {
      let c = 0;
      for (let a = 0; a < pre.length; a++) for (let b = a + 1; b < pre.length; b++) if ((pre[b] ?? 0) - (pre[a] ?? 0) <= s) c++;
      if (c >= k) return s;
    }
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'List every subarray sum, sort, pick the k-th',
    idea: 'Every start i and end j give one subarray; extending the end by one adds one number to a running total, so all n(n + 1)/2 sums come out in a double loop. Sort them and read position k - 1.',
    watch: ['i', 'j', 'run', 'sums'],
    listing: `function solve({ nums, k }) {
  const sums = [];
  let i = 0, j = 0, run = 0;
  for (i = 0; i < nums.length; i++) {
    run = 0;
    for (j = i; j < nums.length; j++) {
      run += nums[j];
      sums.push(run);
    }
  }
  sums.sort((a, b) => a - b);
  return sums[k - 1];
}`,
    notes: [
      header,
      N(2, 'Starts an empty list of subarray sums, sums.', 'Every subarray\'s total will be collected here before ranking.', 'One push per subarray, n(n + 1)/2 in all.', 'A heap of size k would save memory but adds code.', 'Collecting every candidate before choosing.'),
      N(3, 'Declares the loop variables and the running total once.', 'Keeping them alive the whole time lets every step show them.', 'One let statement; the loops only reassign them.', 'Declaring them inside the loops works too but hides them between passes.', 'Preparing reusable loop state.'),
      N(4, 'Picks the start of the subarray, i.', 'Every index can start a subarray.', 'i runs from 0 to the last index.', 'Prefix sums would let any (i, j) total be read directly, at O(n) extra memory.', 'The outer loop of an all-subarrays enumeration.'),
      N(5, 'Resets the running total for this start.', 'A new start means an empty subarray so far.', 'run goes back to 0.', 'Forgetting this would carry totals across different starts.', 'Restarting an accumulator.'),
      N(6, 'Extends the end of the subarray, j, from i rightwards.', 'Each end gives one more subarray starting at i.', 'j runs from i to the last index.', 'Starting j at 0 would produce empty or reversed ranges.', 'Growing a range one element at a time.'),
      N(7, 'Adds the new last number to the running total.', 'The sum of i..j is the sum of i..j-1 plus nums[j].', 'One addition instead of re-adding the whole range.', 'Summing i..j from scratch each time costs O(n) more per subarray.', 'Incremental range sums.'),
      N(8, 'Saves this subarray\'s sum.', 'It is one of the values being ranked.', 'push appends it to sums.', 'Counting how many sums are below a guess is what the optimal version does instead.', 'Recording a candidate.'),
      N(11, 'Sorts all the sums from small to large.', 'In sorted order the k-th smallest sits at position k - 1.', 'The comparator a - b sorts numbers by value, not as text.', 'A selection algorithm (quickselect) avoids the full sort.', 'Ranking by sorting.'),
      N(12, 'Returns the k-th smallest sum.', 'Positions count from 0, so rank k is index k - 1.', 'A single index into the sorted list.', 'Returning sums[k] is the classic off-by-one.', 'Reading a rank from a sorted list.'),
    ],
    complexity: { time: 'O(n² log n)', space: 'O(n²)', reason: 'There are n(n + 1)/2 subarray sums; all of them are stored and then sorted.' },
  },
  optimal: {
    name: 'Binary search the answer, count with a sliding window',
    idea: 'Guess a total mid and count how many subarrays have sum at most mid. Because every number is positive, a sliding window counts them in one pass. If at least k subarrays fit, the answer is mid or smaller; otherwise it is larger. Binary search on the guess finds the smallest total with at least k subarrays at or below it.',
    watch: ['lo', 'hi', 'mid', 'left', 'right', 'run', 'count'],
    listing: `function solve({ nums, k }) {
  let lo = Math.min(...nums);
  let hi = nums.reduce((a, b) => a + b, 0);
  let mid = 0, count = 0, left = 0, run = 0, right = 0;
  while (lo < hi) {
    mid = Math.floor((lo + hi) / 2);
    count = 0;
    left = 0;
    run = 0;
    for (right = 0; right < nums.length; right++) {
      run += nums[right];
      while (run > mid) {
        run -= nums[left];
        left++;
      }
      count += right - left + 1;
    }
    if (count >= k) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }
  return lo;
}`,
    notes: [
      header,
      N(2, 'Sets the lowest possible answer, lo, to the smallest number.', 'The smallest subarray sum is a single smallest element, since all numbers are positive.', 'Math.min over the spread array.', 'Starting at 1 also works but adds a few useless rounds.', 'Bounding the answer of a binary search on values.'),
      N(3, 'Sets the highest possible answer, hi, to the total of all numbers.', 'The whole array is the largest subarray sum.', 'reduce adds every number starting from 0.', 'Any bigger bound works but adds rounds.', 'Bounding the answer of a binary search on values.'),
      N(4, 'Declares the guess, the count and the window variables once.', 'Keeping them alive the whole time lets every step show them.', 'One let statement; the loops only reassign them.', 'Declaring them inside the loop works but hides them between rounds.', 'Preparing reusable loop state.'),
      N(5, 'Keeps narrowing while more than one total is possible.', 'When lo meets hi, that value is the answer.', 'Each round halves the range of totals.', 'Trying every total from lo upward costs one count per value.', 'Binary search on the answer.'),
      N(6, 'Guesses the middle total, mid.', 'Counting at mid rules out half of the remaining totals.', 'The floor of the average of lo and hi.', 'Rounding up here would need lo = mid in the other branch.', 'Choosing the probe of a binary search.'),
      N(7, 'Starts the number of subarrays with sum at most mid, count.', 'Each round counts afresh for its own guess.', 'count goes back to 0.', 'Keeping the old count would mix two guesses.', 'Resetting a per-round counter.'),
      N(8, 'Puts the window\'s left end at index 0.', 'The window restarts for every guess.', 'left is the first index inside the window.', 'Reusing the last round\'s window would be wrong for a new mid.', 'Opening a sliding window.'),
      N(9, 'Empties the window total, run.', 'Nothing is inside the window yet.', 'run goes back to 0.', 'Prefix sums could replace run but use O(n) memory.', 'Resetting a window accumulator.'),
      N(10, 'Moves the window\'s right end across the array, right.', 'For each right end the window will hold the longest fitting subarray ending there.', 'right runs from 0 to the last index.', 'Fixing the left end and growing right works too, with mirrored rules.', 'The driver loop of a sliding window.'),
      N(11, 'Adds the new right number to the window total.', 'The window now ends at right.', 'One addition of nums[right] to run.', 'Re-summing the window would cost O(n) per move.', 'Growing a window.'),
      N(12, 'Shrinks while the window total is above the guess.', 'Positive numbers mean removing from the left lowers the total.', 'The test runs before each removal.', 'Using if instead of while could leave the window still too heavy.', 'Restoring a window\'s limit.'),
      N(13, 'Takes the leftmost number out of the window total.', 'That number leaves the window.', 'One subtraction.', 'Recomputing the total is slower.', 'Shrinking a window.'),
      N(14, 'Moves the left end one step right.', 'The window now starts one index later.', 'left grows by exactly one.', 'Jumping left further would need a search; one step at a time is enough.', 'Advancing the left pointer.'),
      N(16, 'Counts every fitting subarray that ends at right.', 'If left..right fits, so does every shorter one ending at right: right - left + 1 of them.', 'An empty window adds 0 because left is then right + 1.', 'Counting them one by one would cost O(n) more per step.', 'Counting subarrays from a window size.'),
      N(18, 'Checks whether at least k subarrays have sum at most mid.', 'If so, the k-th smallest sum is at most mid.', 'One comparison of count with k.', 'count > k would miss guesses that are exactly right.', 'The decision of a binary search on the answer.'),
      N(19, 'Keeps mid as a possible answer: hi = mid.', 'mid works, but a smaller total might too.', 'hi takes the value of mid.', 'hi = mid - 1 could throw the answer away.', 'Shrinking from above while keeping a valid guess.'),
      N(21, 'Rules mid out: lo = mid + 1.', 'Fewer than k subarrays fit under mid, so the answer is larger.', 'lo moves just past mid.', 'lo = mid could loop forever.', 'Shrinking from below.'),
      N(24, 'Returns lo, the smallest total with at least k subarrays at or below it.', 'That total is exactly the k-th smallest subarray sum.', 'lo equals hi here.', 'Returning mid could give a value checked in an earlier round.', 'The end of a binary search on the answer.'),
    ],
    complexity: { time: 'O(n log S)', space: 'O(1)', reason: 'Each of about log2(S) guesses (S = total of nums) is counted with one sliding-window pass of O(n); only a few numbers are kept.' },
  },
  teaching: {
    statement: 'You get a list of positive whole numbers and a rank k. Consider every contiguous piece of the list (a subarray, at least one number long) and its total. Among all these totals, counted with repeats, return the k-th smallest.',
    inputFormat: 'nums: positive whole numbers. k: the rank wanted, from 1 up to the number of subarrays, n(n + 1)/2.',
    outputFormat: 'One number: the k-th smallest subarray total, counting equal totals separately.',
    intuition: 'Asking "what is the k-th smallest?" is hard; asking "how many totals are at most t?" is easy, because with positive numbers a sliding window counts them in one pass. That count only grows as t grows, so binary search on t finds the first t where the count reaches k.',
    bruteForce: 'List all n(n + 1)/2 subarray totals, sort them and pick position k - 1: O(n² log n) time, O(n²) memory.',
    optimal: 'Binary search the total between the smallest number and the sum of all numbers; count subarrays at or below each guess with a sliding window: O(n log S) time, O(1) memory.',
    edgeCases: ['A single number → its own value is the only total.', 'k = 1 → the smallest number; k = n(n + 1)/2 → the total of everything.', 'Equal numbers give repeated totals, and each repeat counts toward k.'],
    mistakes: ['Removing duplicate totals before ranking.', 'Returning sums[k] instead of sums[k - 1].', 'Using the sliding window when numbers could be zero or negative (here they are positive, which is what makes it valid).'],
    hints: ['Given a total t, can you count the subarrays whose sum is at most t without listing them?', 'How does that count change as t grows?'],
    interview: 'State the monotone count first: "subarrays with sum at most t" never decreases in t. Then the pattern is binary search on the answer with a linear check, a shape that recurs in many problems.',
  },
  examples: [
    { name: 'Repeated totals', raw: { nums: '4, 1, 3, 2', k: '5' }, why: 'The sorted totals are 1, 2, 3, 4, 4, 5, 5, 6, 8, 10; the fifth is 4, a total that appears twice.' },
    { name: 'One number', raw: { nums: '7', k: '1' }, why: 'The smallest input: lo already equals hi, so no guess is needed.' },
    { name: 'Largest rank', raw: { nums: '2, 2, 2', k: '6' }, why: 'k is the number of subarrays, so the answer is the total of everything, 6.' },
    { name: 'Uneven numbers', raw: { nums: '5, 1, 9, 2, 6', k: '3' }, why: 'Totals 1, 2, 5, 6, 6, … : the third smallest is 5, a single element, not a longer piece.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const top = rand() < 0.4 ? 5 : MAX_V;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, top));
    const k = randInt(rand, 1, (n * (n + 1)) / 2);
    return { nums: nums.join(', '), k: S(k) };
  },
});
