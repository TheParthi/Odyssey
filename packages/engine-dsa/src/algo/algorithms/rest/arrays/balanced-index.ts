import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 10;

const header = solveNote(
  'returns the first index whose left-hand sum equals the product of everything to its right, or -1',
  'nums',
  'A plain function fits: the list is read and one index comes back.',
  'Split-point searches where the two sides are scored differently, such as cost so far against growth still to come.',
);

export const balancedIndex = problem<In, number>({
  id: 'balanced-index',
  title: 'Balanced Index',
  source: restCredit(1292, 'Balanced Index', [tufPage('balanced-index', 'Balanced Index')]),
  family: 'array',
  catalogueIds: ['t1292'],
  fields: [{ name: 'nums', label: 'Numbers', hint: '1 to 10 whole numbers from 1 to 50, separated by commas.' }],
  limits: '1–10 numbers, each 1–50. (The original allows 100,000 numbers up to 10^9, where the right-hand product overflows any integer type; the small range keeps every product exact here.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: 50 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const hit = nums.findIndex((_, i) => nums.slice(0, i).reduce((s, x) => s + x, 0) === nums.slice(i + 1).reduce((p, x) => p * x, 1));
    return hit;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['right']) && typeof v['left'] !== 'number') {
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] >= 0) marks['i'] = v['i'];
      return arrayViz(v['right'] as number[], { marks, highlight: Object.values(marks) });
    }
    const marks: Record<string, number> = {};
    const n = input.nums.length;
    if (typeof v['i'] === 'number' && v['i'] < n) marks['i'] = v['i'];
    if (typeof v['a'] === 'number' && v['a'] < n) marks['a'] = v['a'];
    if (typeof v['b'] === 'number' && v['b'] < n) marks['b'] = v['b'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Recompute both sides at every index',
    idea: 'For each index, add up everything to its left and multiply everything to its right from scratch, then compare. The first index where they match is the answer. Each index costs O(n), so the whole search is O(n²).',
    watch: ['i', 'a', 'left', 'b', 'prod'],
    listing: `function solve({ nums }) {
  for (let i = 0; i < nums.length; i++) {
    let left = 0;
    for (let a = 0; a < i; a++) {
      left += nums[a];
    }
    let prod = 1;
    for (let b = i + 1; b < nums.length; b++) {
      prod *= nums[b];
    }
    if (left === prod) {
      return i;
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Tries each index i in turn, from the left.', 'The smallest balanced index is wanted, so the first match can be returned.', 'i runs from 0 to the last index.', 'Scanning from the right would find the largest match instead.', 'A linear search for the first index that passes a test.'),
      N(3, 'Starts the left-hand sum at zero.', 'The sum of no numbers is 0, which is what index 0 has on its left.', 'It is rebuilt from scratch for every i.', 'Keeping it from the previous i is the better idea used later.', 'Recomputing an aggregate for each candidate.'),
      N(4, 'Visits every position a strictly left of i.', 'The index itself belongs to neither side.', 'a runs from 0 up to i - 1.', 'Running a up to i would wrongly include the index itself.', 'Summing a prefix of a list.'),
      N(5, 'Adds the number at a to the left-hand sum.', 'The left side is scored as a plain sum.', 'left grows by nums[a].', 'Calling reduce on a slice would do the same with a copy.', 'Accumulating a running sum.'),
      N(7, 'Starts the right-hand product at one.', 'The product of no numbers is 1, which is what the last index has on its right.', 'One is the neutral value for multiplication, as zero is for addition.', 'Starting at 0 would make every product 0.', 'Initialising a running product.'),
      N(8, 'Visits every position b strictly right of i.', 'The index itself belongs to neither side.', 'b runs from i + 1 to the last index.', 'Starting at i would multiply the index itself in.', 'Multiplying a suffix of a list.'),
      N(9, 'Multiplies the number at b into the product.', 'The right side is scored as a product.', 'prod is multiplied by nums[b].', 'With huge inputs the product overflows; the small limits keep it exact here.', 'Accumulating a running product.'),
      N(11, 'Checks whether the two sides balance at i.', 'Index i is balanced when its left sum equals its right product.', 'A strict equality on two whole numbers.', 'Comparing with a tolerance is only needed for fractions, not here.', 'Testing a candidate split point.'),
      N(12, 'Returns i, the first balanced index.', 'Indices are tried from the left, so no smaller one balanced.', 'The search stops at the first match.', 'Collecting all matches would answer a different question.', 'Early exit from a linear search.'),
      N(15, 'Returns -1 because no index balanced.', 'Every index was tried and none matched.', 'The loop finished without returning.', 'Returning null would need the caller to check a different value.', 'The "not found" result of a search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n indices rebuilds a sum and a product over the other n - 1 numbers; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Capped suffix products, running prefix sum',
    idea: 'Build the product of everything to the right of each index from right to left, capping it just above the total of the list: a bigger product can never equal any left sum, and the cap stops overflow. Then walk left to right with a running sum and stop at the first index where the two match.',
    watch: ['cap', 'i', 'right', 'left'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let cap = 1;
  for (const x of nums) {
    cap += x;
  }
  const right = new Array(n).fill(1);
  for (let i = n - 2; i >= 0; i--) {
    right[i] = Math.min(cap, right[i + 1] * nums[i + 1]);
  }
  let left = 0;
  for (let i = 0; i < n; i++) {
    if (left === right[i]) {
      return i;
    }
    left += nums[i];
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Reads the length of the list, n.', 'Both passes and the suffix array are sized by it.', 'nums.length is read once and reused.', 'Reading nums.length each time is fine too, just noisier.', 'Sizing helper arrays.'),
      N(3, 'Starts the cap at one.', 'The cap will be the total of the list plus one, beyond any left sum.', 'The loop below adds every number to it.', 'A fixed huge cap like 10^18 also works in a 64-bit language.', 'Setting a ceiling that a value can never usefully pass.'),
      N(4, 'Visits every number x to total the list.', 'Any left sum is at most the total, so the total bounds them all.', 'for...of reads each value once.', 'reduce would total it in one expression.', 'Totalling a list before a main pass.'),
      N(5, 'Adds x to the cap.', 'After the loop cap is the total plus one, larger than every left sum.', 'cap grows by the value of x.', 'Using the exact total would also work since left is always smaller.', 'Accumulating a running sum.'),
      N(7, 'Makes the suffix product array, every slot set to one.', 'right[i] will be the product of everything after i; the last slot\'s empty product is 1.', 'fill(1) gives the last slot its right value at once.', 'A running product from the right needs the same values in reverse order of use.', 'Suffix products for split-point questions.'),
      N(8, 'Walks from the second-last index down to 0.', 'Each product builds on the one just to its right.', 'i starts at n - 2 because right[n - 1] is already 1.', 'Starting at n - 1 would read right[n], which does not exist.', 'Building a suffix aggregate right to left.'),
      N(9, 'Sets right[i] to the next product times nums[i + 1], capped.', 'Once a product passes every possible left sum, its exact size no longer matters.', 'Math.min keeps it at cap; cap times a positive number stays at least cap.', 'In a fixed-width language, test right[i + 1] > cap / nums[i + 1] before multiplying.', 'Saturating arithmetic to avoid overflow.'),
      N(11, 'Starts the running left-hand sum at zero.', 'Index 0 has nothing on its left.', 'It grows by one number after each index is checked.', 'A prefix-sum array would store n values instead of one.', 'A running prefix sum.'),
      N(12, 'Tries each index i from the left.', 'The first balanced index is wanted.', 'i runs from 0 to the last index.', 'Scanning from the right would find the last match instead.', 'A linear search for the first index that passes a test.'),
      N(13, 'Checks whether the left sum equals the right product at i.', 'That equality is the definition of a balanced index.', 'right[i] is exact unless capped, and a capped value can never equal left.', 'Comparing before adding nums[i] keeps the index out of its own left side.', 'Testing a candidate split point.'),
      N(14, 'Returns i, the first balanced index.', 'No smaller index balanced, since they were tried first.', 'The search ends at the first match.', 'Collecting all matches would answer a different question.', 'Early exit from a linear search.'),
      N(16, 'Adds nums[i] to the left sum for the next index.', 'Index i is on the left of every later index.', 'left grows by nums[i] after the comparison.', 'Adding it before the check would include the index in its own sum.', 'Updating a prefix sum after using it.'),
      N(18, 'Returns -1 because no index balanced.', 'Every index was tried and none matched.', 'The loop finished without returning.', 'Returning null would make callers test for another value.', 'The "not found" result of a search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass totals the list, one builds the capped suffix products and one scans with a running sum; the suffix array holds n numbers.' },
  },
  teaching: {
    statement: 'Given a list nums of positive whole numbers, call index i balanced when the sum of the numbers before i equals the product of the numbers after i. The number at i itself is on neither side; an empty left side sums to 0 and an empty right side multiplies to 1. Return the smallest balanced index, or -1 if there is none.',
    inputFormat: 'nums: a list of positive whole numbers.',
    outputFormat: 'One number: the smallest balanced index, or -1.',
    intuition: 'Sums grow slowly and products grow fast, so the product to the right is usually far bigger than any left sum. Once a product exceeds the total of the whole list it can never match, so it can be capped there: that keeps the numbers small and makes one right-to-left pass safe.',
    bruteForce: 'For every index rebuild the left sum and the right product: O(n²) time, O(1) memory.',
    optimal: 'Capped suffix products from the right, then a running prefix sum from the left, stopping at the first match: O(n) time, O(n) memory.',
    edgeCases: ['A single number: left sum 0, right product 1, so the answer is -1.', 'The last index has right product 1 and can balance when everything before it adds to 1.', 'Values up to 10^9: the right product overflows 64 bits unless it is capped.', 'Several balanced indices: return the smallest.'],
    mistakes: ['Including nums[i] in its own left sum or right product.', 'Starting the product at 0 instead of 1.', 'Multiplying without a cap and overflowing, which can create a false match.'],
    hints: ['What is the largest value any left sum can ever reach?', 'If a right-hand product is bigger than that, does its exact value matter?'],
    interview: 'Define the empty sum (0) and empty product (1) first. Then explain the overflow problem and the cap at total + 1, and that comparing before adding keeps the index out of its own side.',
  },
  examples: [
    { name: 'Last index balances', raw: { nums: '1, 9' }, why: 'Index 0 has 0 against 9; index 1 has 1 against the empty product 1, so the answer is 1.' },
    { name: 'Middle index balances', raw: { nums: '3, 5, 7, 2, 4' }, why: 'At index 2 the left sum 3 + 5 = 8 equals the right product 2 × 4 = 8.' },
    { name: 'Single number', raw: { nums: '7' }, why: 'The smallest list: 0 on the left, 1 on the right, so the answer is -1.' },
    { name: 'Capped products, no match', raw: { nums: '1, 2, 50, 50, 50' }, why: 'The products after indices 0 to 2 pass the cap of 154 and are capped; no index balances: -1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.6 ? 3 : 50;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums: nums.join(', ') };
  },
});
