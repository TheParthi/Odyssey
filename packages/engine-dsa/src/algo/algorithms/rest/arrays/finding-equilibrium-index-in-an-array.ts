import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the leftmost index whose left-side sum equals its right-side sum, or -1',
  'nums',
  'A plain function is enough: the numbers are only read and one index comes back.',
  'Balance points: where to split a list of weights or a budget so both halves weigh the same.',
);

export const findingEquilibriumIndexInAnArray = problem<In, number>({
  id: 'finding-equilibrium-index-in-an-array',
  title: 'Finding Equilibrium Index in an Array',
  source: restCredit(283, 'Finding Equilibrium Index in an Array', [
    tufPage('finding-equilibrium-index-in-an-array', 'Finding Equilibrium Index in an Array'),
    page('TakeUForward article: "Equilibrium Index"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/equilibrium-index'),
  ]),
  family: 'array',
  catalogueIds: ['t0283'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -100 to 100, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each -100 to 100. (The original allows up to 100,000 numbers from -100,000 to 100,000; ten keep both sums readable at every step.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -100, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const sum = (xs: number[]): number => xs.reduce((s, x) => s + x, 0);
    return nums.findIndex((_, i) => sum(nums.slice(0, i)) === sum(nums.slice(i + 1)));
  },
  format: (o) => S(o),
  pic(v, input) {
    const n = input.nums.length;
    const i = typeof v['i'] === 'number' && v['i'] < n ? v['i'] : null;
    const marks: Record<string, number> = {};
    if (i !== null) marks['i'] = i;
    if (typeof v['a'] === 'number' && v['a'] < n) marks['a'] = v['a'];
    if (typeof v['b'] === 'number' && v['b'] < n) marks['b'] = v['b'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range: i !== null && i > 0 ? [0, i - 1] : null, best: i !== null && i < n - 1 ? [i + 1, n - 1] : null });
  },
  brute: {
    name: 'Add up both sides for every index',
    idea: 'For each index, add up everything to its left and everything to its right from scratch, and stop at the first index where the two totals match. Each index re-reads the whole array, so the work grows with the square of the length.',
    watch: ['i', 'a', 'left', 'b', 'right'],
    listing: `function solve({ nums }) {
  for (let i = 0; i < nums.length; i++) {
    let left = 0;
    for (let a = 0; a < i; a++) {
      left += nums[a];
    }
    let right = 0;
    for (let b = i + 1; b < nums.length; b++) {
      right += nums[b];
    }
    if (left === right) {
      return i;
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Tries each index i as the balance point, from the left.', 'The leftmost match is wanted, so indices are tried in increasing order.', 'i runs from 0 to the last index.', 'Trying from the right would find the rightmost match first.', 'The outer loop of a check-every-candidate search.'),
      N(3, 'Starts the left-side total at 0.', 'An empty left side (when i is 0) sums to 0.', 'A fresh total for every candidate index.', 'Carrying the total over from the last i is exactly the faster idea.', 'Resetting per-candidate state.'),
      N(4, 'Visits every index a to the left of i.', 'Those are the numbers on the left side.', 'a runs from 0 up to i - 1, so nums[i] itself is left out.', 'Using a <= i would wrongly include the balance point.', 'Summing a prefix by hand.'),
      N(5, 'Adds nums[a] to the left total.', 'Each number left of i belongs to the left side.', 'left grows by the value at a, which may be negative.', 'A reduce over a slice does the same and copies the slice.', 'Accumulating a sum.'),
      N(7, 'Starts the right-side total at 0.', 'An empty right side (when i is last) sums to 0.', 'A fresh total for every candidate index.', 'Total minus left minus nums[i] would give it without a loop.', 'Resetting per-candidate state.'),
      N(8, 'Visits every index b to the right of i.', 'Those are the numbers on the right side.', 'b starts at i + 1, so nums[i] is left out here too.', 'Starting b at i would count the balance point on the right.', 'Summing a suffix by hand.'),
      N(9, 'Adds nums[b] to the right total.', 'Each number right of i belongs to the right side.', 'right grows by the value at b, which may be negative.', 'A reduce over a slice does the same and copies it.', 'Accumulating a sum.'),
      N(11, 'Checks whether the two sides balance at i.', 'That is the definition of an equilibrium index.', 'A plain equality of two whole numbers.', 'Comparing left - right with 0 is the same test.', 'Testing a candidate against the rule.'),
      N(12, 'Returns i, the first balance point found.', 'Indices are tried from the left, so this is the leftmost one.', 'return stops the search at once.', 'Collecting all balance points would answer a different question.', 'Early exit from a left-to-right search.'),
      N(15, 'Returns -1 because no index balanced.', 'Every index was tried and none had equal sides.', 'Reached only when the outer loop finishes.', 'Returning null would need the caller to check for a different type.', 'The "not found" answer of a search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n candidates re-adds the other n - 1 numbers; only a few totals are kept.' },
  },
  better: {
    name: 'Prefix sums in an array',
    idea: 'Build pre, where pre[k] is the sum of the first k numbers. Then the left side of i is pre[i], and the right side is pre[n] - pre[i + 1]. Each index is checked in constant time, at the cost of an extra array of n + 1 sums.',
    watch: ['n', 'pre', 'i'],
    pic(v, input) {
      const pre = Array.isArray(v['pre']) ? (v['pre'] as number[]) : [];
      if (pre.length === 0) return arrayViz(input.nums);
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] <= input.nums.length) {
        marks['i'] = v['i'];
        if (v['i'] + 1 <= input.nums.length) marks['i+1'] = v['i'] + 1;
      }
      marks['n'] = input.nums.length;
      return arrayViz(pre, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ nums }) {
  const n = nums.length;
  const pre = new Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) {
    pre[i + 1] = pre[i] + nums[i];
  }
  for (let i = 0; i < n; i++) {
    if (pre[i] === pre[n] - pre[i + 1]) {
      return i;
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Names the array length n.', 'It is used for the prefix array size and as the index of the grand total.', 'A plain read of nums.length.', 'Writing nums.length each time works but reads worse.', 'Naming a value used in several places.'),
      N(3, 'Makes the prefix array pre of n + 1 zeros.', 'pre[k] will be the sum of the first k numbers; pre[0] = 0 is the empty sum.', 'One extra slot so that pre[n] holds the total of everything.', 'Using n slots would need special cases for empty sides.', 'Setting up prefix sums.'),
      N(4, 'Visits each index i to fill the prefix array.', 'Each prefix extends the previous one by one number.', 'i runs from 0 to n - 1.', 'A reduce that pushes running sums does the same.', 'Building prefix sums left to right.'),
      N(5, 'Stores the sum of the first i + 1 numbers.', 'It is the previous prefix plus nums[i].', 'pre[i + 1] = pre[i] + nums[i].', 'Recomputing each prefix from scratch is the brute force again.', 'The prefix-sum recurrence.'),
      N(7, 'Tries each index i as the balance point, from the left.', 'The leftmost match is wanted.', 'i runs from 0 to n - 1 again, now with sums ready.', 'Scanning from the right would return the rightmost match.', 'Answering one query per index.'),
      N(8, 'Checks whether the left sum equals the right sum at i.', 'Left of i is pre[i]; right of i is the total minus everything up to and including i.', 'pre[n] - pre[i + 1] skips nums[i] itself.', 'Using pre[n] - pre[i] would wrongly include nums[i] on the right.', 'Range sums from a prefix array.'),
      N(9, 'Returns i, the leftmost balance point.', 'Indices are tried in increasing order.', 'return stops the scan at once.', 'Carrying on would only find later matches.', 'Early exit from a left-to-right search.'),
      N(12, 'Returns -1 because no index balanced.', 'Every index was checked with its exact side sums.', 'Reached only when the loop finishes.', 'A sentinel like -1 is what the problem asks for.', 'The "not found" answer of a search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass builds the n + 1 prefix sums and one pass checks every index in constant time; the prefix array takes O(n) memory.' },
  },
  optimal: {
    name: 'Total once, then a running left sum',
    idea: 'Add up everything once. Then walk left to right keeping only the sum of the numbers already passed: the right side of i is the total minus that left sum minus nums[i]. No extra array is needed.',
    watch: ['x', 'total', 'i', 'right', 'left'],
    listing: `function solve({ nums }) {
  let total = 0;
  for (const x of nums) {
    total += x;
  }
  let left = 0;
  for (let i = 0; i < nums.length; i++) {
    const right = total - left - nums[i];
    if (left === right) {
      return i;
    }
    left += nums[i];
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Starts the grand total at 0.', 'The total of all numbers lets each right side be found by subtraction.', 'It grows in the loop below.', 'A reduce call gives the same total in one line.', 'Accumulating a sum.'),
      N(3, 'Visits every number x once.', 'Every number belongs in the grand total.', 'A for...of loop reads the values without indices.', 'An index loop works equally well here.', 'A pass that totals a list.'),
      N(4, 'Adds x to the grand total.', 'After the loop, total is the sum of the whole array.', 'total grows by x, which may be negative.', 'Nothing simpler keeps a running sum.', 'Accumulating a sum.'),
      N(6, 'Starts the left-side sum at 0.', 'Before index 0 nothing lies on the left, and an empty side sums to 0.', 'It will hold the sum of nums[0] to nums[i - 1].', 'A full prefix array would also hold it, at O(n) memory.', 'A running prefix sum.'),
      N(7, 'Tries each index i as the balance point, from the left.', 'The leftmost match is wanted.', 'i runs from 0 to the last index.', 'Scanning from the right would find the rightmost match first.', 'A single scan with a running sum.'),
      N(8, 'Works out the right-side sum of i.', 'Everything is either left of i, at i, or right of i.', 'right = total - left - nums[i], no loop needed.', 'Keeping a second running sum that shrinks from the total works too.', 'Getting a suffix sum by subtraction.'),
      N(9, 'Checks whether the two sides balance at i.', 'That is the definition of an equilibrium index.', 'A plain equality of the two sums.', 'Checking 2 * left + nums[i] === total is an equivalent test.', 'Testing a candidate against the rule.'),
      N(10, 'Returns i, the leftmost balance point.', 'Indices are tried in increasing order.', 'return stops the scan at once.', 'Recording i and continuing would return a later match by mistake.', 'Early exit from a left-to-right search.'),
      N(12, 'Moves nums[i] onto the left side.', 'For the next index, nums[i] is to its left.', 'left grows by nums[i] after the check, never before.', 'Adding before the check would count nums[i] on the left of itself.', 'Updating a running sum after using it.'),
      N(14, 'Returns -1 because no index balanced.', 'Every index was checked with its exact side sums.', 'Reached only when the loop finishes.', 'Throwing an error would be wrong: no balance point is a normal answer.', 'The "not found" answer of a search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass totals the array and a second pass checks every index in constant time; only three sums are kept.' },
  },
  teaching: {
    statement: 'Given an array of whole numbers, find an index where the sum of the numbers before it equals the sum of the numbers after it. The number at that index belongs to neither side, and an empty side sums to 0. If several indices qualify, return the leftmost; if none does, return -1.',
    inputFormat: 'nums: a list of whole numbers (may be negative), at least one.',
    outputFormat: 'One number: the leftmost equilibrium index, or -1.',
    intuition: 'Left side + the number at i + right side = the total of the array. So once the total is known, the right side follows from the left side, and the left side grows by one number per step as you move right.',
    bruteForce: 'For each index, add up both sides from scratch: O(n²) time, O(1) memory.',
    optimal: 'Compute the total once, then walk with a running left sum, deriving the right sum by subtraction: O(n) time, O(1) memory. A prefix-sum array is the O(n) memory middle step.',
    edgeCases: ['A single number → both sides are empty (0 = 0), so the answer is 0.', 'Index 0 can be the answer when the rest of the array sums to 0.', 'The last index can be the answer when everything before it sums to 0.', 'Negative numbers mean sums can go up and down, so there is no early stopping.', 'With 100,000 numbers the O(n²) version is too slow.'],
    mistakes: ['Including nums[i] in one of the two sides.', 'Adding nums[i] to the left sum before the comparison instead of after.', 'Returning the last match instead of the first.'],
    hints: ['If you know the sum of the whole array and the sum to the left of i, what is the sum to the right of i?', 'How does the left sum change when you move from i to i + 1?'],
    interview: 'Clarify that the element at the index is excluded and what to return for several or no matches. Present brute force, then prefix sums, then the O(1)-memory running sum, and test a single-element array and an answer at index 0.',
  },
  examples: [
    { name: 'Balance in the middle', raw: { nums: '2, 4, -3, 5, 1, 2' }, why: 'At index 3: left 2 + 4 - 3 = 3, right 1 + 2 = 3.' },
    { name: 'Two answers, leftmost wins', raw: { nums: '0, 5, -5, 0' }, why: 'Index 0 (left 0, right 0) and index 3 (left 0, right 0) both balance; the answer is 0.' },
    { name: 'Balance at the last index', raw: { nums: '4, -4, 7' }, why: 'Everything before index 2 sums to 0, and its right side is empty: answer 2.' },
    { name: 'No balance point', raw: { nums: '1, 2, 3' }, why: 'No index has equal sides, so the answer is -1.' },
    { name: 'Single number', raw: { nums: '9' }, why: 'Both sides of index 0 are empty, so they are equal: answer 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.6 ? 5 : 100;
    const nums = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { nums: nums.join(', ') };
  },
});
