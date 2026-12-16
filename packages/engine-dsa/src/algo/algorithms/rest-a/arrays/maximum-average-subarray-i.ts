import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const MAXN = 10;
const LIM = 100;

const header = solveNote(
  'returns the largest average of any k consecutive numbers of nums',
  'nums and k',
  'A plain function is enough: the array is only read and one number comes back.',
  'Moving averages: the best k-day stretch of sales, temperatures or response times.',
);

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);

export const maximumAverageSubarrayI = problem<In, number>({
  id: 'maximum-average-subarray-i',
  title: 'Maximum Average Subarray I',
  source: xCredit('x016', 'Maximum Average Subarray I', [
    page('TakeUForward article: "Maximum Average Subarray I"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/maximum-average-subarray-i'),
    doocs(643, 'Maximum Average Subarray I'),
    leetcode('maximum-average-subarray-i', 643, 'Maximum Average Subarray I'),
  ]),
  family: 'array',
  catalogueIds: ['x016'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `1 to ${S(MAXN)} whole numbers from -${S(LIM)} to ${S(LIM)}, separated by commas.` },
    { name: 'k', label: 'Window length k', hint: 'A whole number from 1 to the count of numbers: how many consecutive numbers to average.' },
  ],
  limits: `1 ≤ k ≤ n ≤ ${S(MAXN)}; each number from -${S(LIM)} to ${S(LIM)}. (The original allows n up to 100,000 and values from -10,000 to 10,000; ten keeps every window visible.) The answer is shown rounded to 5 decimal places.`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAXN, lo: -LIM, hi: LIM });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, a.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const prefix: number[] = [0];
    for (const x of nums) prefix.push((prefix[prefix.length - 1] ?? 0) + x);
    let bestSum = -Infinity;
    for (let end = k; end < prefix.length; end++) bestSum = Math.max(bestSum, (prefix[end] ?? 0) - (prefix[end - k] ?? 0));
    return bestSum / k;
  },
  format: (o) => S(Number(o.toFixed(5))),
  pic(v, input) {
    const i = at(v['i']);
    const j = at(v['j']);
    const k = input.k;
    const n = input.nums.length;
    const marks: Record<string, number> = {};
    let range: [number, number] | null = null;
    if (j !== null && i !== null && j < n) {
      marks['i'] = i;
      marks['j'] = j;
      range = [i, Math.min(i + k - 1, n - 1)];
    } else if (i !== null && i < n) {
      marks['i'] = i;
      range = i >= k ? [i - k + 1, i] : [0, i];
    } else if (i !== null && i - k >= 0 && i - k < n) {
      range = [i - k, Math.min(n - 1, i - 1)];
    }
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Add up every window from scratch',
    idea: 'There are n - k + 1 windows of length k. For each start i, add its k numbers in a fresh loop and keep the largest sum; divide by k at the end. Each window costs k additions, so O(n·k) in all.',
    watch: ['best', 'i', 'sum', 'j'],
    pic(v, input) {
      const i = at(v['i']);
      const j = at(v['j']);
      const n = input.nums.length;
      const marks: Record<string, number> = {};
      if (i !== null && i + input.k <= n) marks['i'] = i;
      if (j !== null && j < n) marks['j'] = j;
      const range: [number, number] | null = i !== null && i + input.k <= n ? [i, i + input.k - 1] : null;
      return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
    },
    listing: `function solve({ nums, k }) {
  let best = -Infinity;
  for (let i = 0; i + k <= nums.length; i++) {
    let sum = 0;
    for (let j = i; j < i + k; j++) {
      sum += nums[j];
    }
    if (sum > best) {
      best = sum;
    }
  }
  return best / k;
}`,
    notes: [
      header,
      N(2, 'Starts best at minus infinity.', 'Sums can be negative, so 0 would be a wrong starting best.', 'Any real window sum beats -Infinity.', 'Starting from the first window\'s sum also works but needs that sum first.', 'A running maximum over values that may be negative.'),
      N(3, 'Picks each start i that still has k numbers after it.', 'Every window of length k starts at one such i.', 'i + k <= nums.length keeps the window inside the array.', 'i < nums.length would read past the end.', 'Enumerating fixed-length windows.'),
      N(4, 'Starts sum at 0 for this window.', 'Each window is added up from scratch in this approach.', 'A fresh counter per start i.', 'Carrying the sum over is the sliding-window idea of the optimal.', 'Recomputing a window aggregate.'),
      N(5, 'Visits the k positions of the window starting at i.', 'All k numbers of the window must be added.', 'j runs from i to i + k - 1.', 'nums.slice(i, i + k) would allocate a copy each time.', 'The inner loop of a brute-force window scan.'),
      N(6, 'Adds nums[j] into this window\'s sum.', 'The window sum is the total of its k numbers.', 'sum grows by one number per pass.', 'Averaging as you go would add rounding error.', 'Accumulating a window total.'),
      N(8, 'Checks whether this window beats the best so far.', 'Only a larger sum can give a larger average, since k is fixed.', 'Compares integer sums; no division needed yet.', 'Comparing averages works too but adds floating-point work.', 'Updating a running maximum.'),
      N(9, 'Records this window\'s sum as the new best.', 'It is the largest window total seen so far.', 'A plain assignment.', 'Storing i too would let you report where the window is.', 'Updating a running maximum.'),
      N(12, 'Returns the best sum divided by k.', 'The best average belongs to the window with the best sum.', 'One division at the very end keeps the sums exact.', 'Dividing every window sum would give the same answer with more work.', 'Turning a best total into a best average.'),
    ],
    complexity: { time: 'O(n·k)', space: 'O(1)', reason: 'Each of the n - k + 1 windows is added up from scratch in k steps; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Slide a window of length k',
    idea: 'Add up the first k numbers once. Then slide the window one step right: add the number that enters and subtract the one that leaves. Each slide costs O(1), so all windows are scored in O(n).',
    watch: ['sum', 'i', 'best'],
    listing: `function solve({ nums, k }) {
  let sum = 0;
  for (let i = 0; i < k; i++) {
    sum += nums[i];
  }
  let best = sum;
  for (let i = k; i < nums.length; i++) {
    sum += nums[i] - nums[i - k];
    if (sum > best) {
      best = sum;
    }
  }
  return best / k;
}`,
    notes: [
      header,
      N(2, 'Starts sum at 0 for the first window.', 'The first k numbers must be added once before sliding.', 'sum will always hold the current window\'s total.', 'A prefix-sum array would also give every window, using O(n) memory.', 'Opening a fixed-size sliding window.'),
      N(3, 'Visits the first k positions.', 'They make up the first window, starting at index 0.', 'i runs from 0 to k - 1.', 'nums.slice(0, k).reduce would do the same with a callback.', 'Filling the first window.'),
      N(4, 'Adds nums[i] into the first window\'s sum.', 'The first window\'s total is the starting point.', 'sum grows by one number per pass.', 'Nothing simpler builds the first total.', 'Accumulating a window total.'),
      N(6, 'Takes the first window\'s sum as the best so far.', 'It is a real window, so it is a valid starting best.', 'No sentinel needed because a window always exists (k ≤ n).', '-Infinity would also work as a start.', 'Seeding a running maximum with a real value.'),
      N(7, 'Slides the window so it ends at index i.', 'Each step makes the next window from the previous one.', 'i is the number entering; i - k is the one leaving.', 'Restarting the sum for each window is the O(n·k) brute force.', 'The loop of a fixed-size sliding window.'),
      N(8, 'Adds the entering number and subtracts the leaving one.', 'The new window shares k - 1 numbers with the old one.', 'One addition and one subtraction update the total in O(1).', 'Two separate statements would be equally correct.', 'Updating a window aggregate incrementally.'),
      N(9, 'Checks whether this window beats the best so far.', 'A larger sum means a larger average, as k is fixed.', 'Integer comparison, no division.', 'Comparing averages would add floating-point work for nothing.', 'Updating a running maximum.'),
      N(10, 'Records this window\'s sum as the new best.', 'It is the largest window total so far.', 'A plain assignment.', 'Math.max(best, sum) is the one-line alternative.', 'Updating a running maximum.'),
      N(13, 'Returns the best sum divided by k.', 'The best average comes from the best total.', 'One division at the end keeps every comparison exact.', 'Returning the sum would answer a different question.', 'Turning a best total into a best average.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'The first window costs k additions and each of the other n - k windows costs one O(1) slide; only sum, best and i are kept.' },
  },
  teaching: {
    statement: 'Given a list of whole numbers and a length k, look at every run of exactly k neighbouring numbers. Return the highest average any such run has.',
    inputFormat: 'nums: a list of whole numbers (may be negative). k: a whole number from 1 to the length of nums.',
    outputFormat: 'One number: the largest average of k consecutive numbers (shown to 5 decimal places at most).',
    intuition: 'With k fixed, the largest average is simply the largest sum divided by k. Neighbouring windows share all but two numbers, so each next sum is the previous one plus the number coming in minus the number going out.',
    bruteForce: 'For each of the n - k + 1 starts, add the k numbers from scratch and keep the best sum: O(n·k) time, O(1) memory.',
    optimal: 'Build the first window\'s sum, then slide one step at a time with one addition and one subtraction, keeping the best sum: O(n) time, O(1) memory. A prefix-sum array is a middle step with O(n) memory.',
    edgeCases: ['k = n: there is only one window, the whole array.', 'k = 1: the answer is the largest single number.', 'All numbers negative: starting best at 0 would wrongly return 0.', 'n = 1: the only number is the answer.'],
    mistakes: ['Starting best at 0, which is wrong when every window sum is negative.', 'Integer-dividing the sum (in Java or C++), which drops the fraction of the average.', 'Looping i < n in the brute force and reading past the end of the array.'],
    hints: ['Does a larger sum always mean a larger average when every window has the same length?', 'How does the sum change when the window moves one step right?'],
    interview: 'Say that k is fixed, so you compare sums, not averages, and divide once. Give the O(n·k) baseline, mention prefix sums, then the O(1)-memory sliding window. Ask how the result should be returned (double, rounding).',
  },
  examples: [
    { name: 'Best window in the middle', raw: { nums: '3, -2, 8, 6, -9, 4, 1', k: '3' }, why: 'The best window (-2, 8, 6) is neither the first nor the last; sliding updates the best once.' },
    { name: 'All negative', raw: { nums: '-7, -3, -4, -9', k: '2' }, why: 'Every sum is negative, so the starting best must not be 0; the answer is -3.5.' },
    { name: 'Whole array', raw: { nums: '5, 1, 1', k: '3' }, why: 'k = n: one window only, and the answer 7/3 is not a whole number.' },
    { name: 'Single number', raw: { nums: '-4', k: '1' }, why: 'The smallest input: one number, which is its own average.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAXN);
    const hi = rand() < 0.5 ? 10 : LIM;
    const nums = Array.from({ length: n }, (): number => randInt(rand, -hi, hi));
    const k = randInt(rand, 1, n);
    return { nums: nums.join(', '), k: S(k) };
  },
});
