import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 8;

const header = solveNote(
  'returns the largest total the array can reach after one prefix flip and one suffix flip',
  'nums',
  'A plain function fits: the array is read and one number comes back.',
  'Sign-flipping puzzles that turn into "pick the best middle block" questions.',
);

export const maximumSum = problem<In, number>({
  id: 'maximum-sum',
  title: 'Maximum sum',
  source: restCredit(1045, 'Maximum sum', [
    tufPage('maximum-sum', 'Maximum sum'),
    page('Codeforces 1946B "Maximum Sum" (related: a different operation on the array)', 'https://codeforces.com/problemset/problem/1946/B', 'related'),
  ]),
  family: 'array',
  catalogueIds: ['t1045'],
  fields: [{ name: 'nums', label: 'Numbers', hint: '1 to 8 whole numbers from -20 to 20, separated by commas.' }],
  limits: '1–8 numbers, each from -20 to 20. (The original allows 100,000 numbers from -10⁴ to 10⁴; eight keeps every prefix/suffix choice visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: -20, hi: 20 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const n = nums.length;
    let best = Number.NEGATIVE_INFINITY;
    for (let p = 0; p <= n; p++) {
      for (let s = 0; s <= n; s++) {
        const arr = nums.map((x, idx) => {
          let y = idx < p ? -x : x;
          if (idx >= n - s) y = -y;
          return y;
        });
        best = Math.max(best, arr.reduce((a, b) => a + b, 0));
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['k'] === 'number' && v['k'] < input.nums.length) marks['k'] = v['k'];
    const i = v['i'];
    const j = v['j'];
    const range: [number, number] | null = typeof i === 'number' && typeof j === 'number' && i < j ? [i, j - 1] : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Try every split into flipped prefix, kept middle, flipped suffix',
    idea: 'After both flips the array is a flipped prefix [0, i), an untouched middle [i, j) and a flipped suffix [j, n) — overlapping flips cancel and give the same shape. Try every i ≤ j and add up the signed values each time: O(n³).',
    watch: ['i', 'j', 'k', 'sum', 'best'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let best = -Infinity;
  for (let i = 0; i <= n; i++) {
    for (let j = i; j <= n; j++) {
      let sum = 0;
      for (let k = 0; k < n; k++) {
        if (k < i || k >= j) {
          sum -= nums[k];
        } else {
          sum += nums[k];
        }
      }
      best = Math.max(best, sum);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the array length as n.', 'The split points i and j run from 0 up to n inclusive.', 'nums.length read once into a short name.', 'Writing nums.length in every loop works but reads worse.', 'Naming a size used by several loops.'),
      N(3, 'Starts best below every possible total.', 'Any real split must replace it, even one with a negative total.', '-Infinity loses to every number in Math.max.', 'Starting at 0 also works, since flipping all or nothing already reaches at least |total|; -Infinity needs no such argument.', 'A running maximum with a sentinel value.'),
      N(4, 'Chooses where the untouched middle starts, i.', 'Everything before i is the flipped prefix (it may be empty).', 'i runs from 0 (empty prefix) to n (the whole array flipped).', 'Choosing prefix and suffix lengths separately visits overlapping cases twice.', 'Enumerating the first cut of a three-part split.'),
      N(5, 'Chooses where the untouched middle ends, j.', 'Everything from j on is the flipped suffix (it may be empty).', 'j runs from i to n, so the middle [i, j) may be empty too.', 'Letting j start before i would describe overlapping flips, which cancel to a split already tried.', 'Enumerating the second cut of a three-part split.'),
      N(6, 'Starts this split\'s total at 0.', 'The total is rebuilt from scratch for each split.', 'The inner loop adds every value with its sign.', 'Prefix sums would give the total in O(1); this version recomputes it.', 'Scoring one candidate from scratch.'),
      N(7, 'Walks every index k of the array.', 'Each value contributes to the total with a plus or minus sign.', 'k runs from 0 to n - 1.', 'Three separate loops over the three parts would do the same.', 'A full pass to score one candidate.'),
      N(8, 'Checks whether k lies in a flipped part.', 'Values before i or from j on have been multiplied by -1.', 'k < i is the prefix, k >= j the suffix.', 'Comparing with i <= k < j and swapping the branches is equal.', 'Deciding a sign by position.'),
      N(9, 'Subtracts the flipped value.', 'Multiplying by -1 and adding is the same as subtracting.', 'sum -= nums[k] adds the value with its sign turned around.', 'Building a flipped copy of the array would cost O(n) memory.', 'Adding a value with a sign.'),
      N(11, 'Adds the untouched middle value as it is.', 'Values in [i, j) are flipped by neither operation (or by both).', 'sum += nums[k] adds it with its own sign.', 'Nothing simpler adds a kept value.', 'Adding a value with a sign.'),
      N(14, 'Keeps the larger of best and this split\'s total.', 'The answer is the best total over all splits.', 'Math.max returns the bigger of the two.', 'An if (sum > best) best = sum does the same.', 'Updating a running maximum.'),
      N(17, 'Returns the largest total found.', 'Every split of the array has been tried.', 'best now holds the maximum over all (i, j).', 'Returning the split as well would need i and j saved.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'About n²/2 splits, and each one re-adds all n values; only a few counters are stored.' },
  },
  optimal: {
    name: 'Best middle block (Kadane), doubled, minus the total',
    idea: 'With middle sum M and whole-array total T, the result is M - (T - M) = 2M - T. T is fixed, so maximise M: the best subarray sum, allowing an empty one. Kadane\'s running sum finds it in one pass alongside T.',
    watch: ['k', 'total', 'run', 'bestMid'],
    listing: `function solve({ nums }) {
  let total = 0;
  let run = 0;
  let bestMid = 0;
  for (let k = 0; k < nums.length; k++) {
    total += nums[k];
    run = Math.max(0, run + nums[k]);
    bestMid = Math.max(bestMid, run);
  }
  return 2 * bestMid - total;
}`,
    notes: [
      header,
      N(2, 'Starts the whole-array total at 0.', 'The answer is 2 × (best middle) minus this total.', 'It collects every value in the same pass.', 'A separate reduce before the loop costs a second pass.', 'Computing a total while scanning for something else.'),
      N(3, 'Starts the running middle sum at 0.', 'run is the best sum of a block that ends at the current index.', 'It never drops below 0, because an empty block is allowed.', 'Starting at nums[0] is Kadane for non-empty blocks; here empty is fine.', 'Kadane\'s running sum.'),
      N(4, 'Starts the best middle sum at 0.', 'An empty middle (flip everything) is always possible and scores 0.', 'It only grows when some block beats it.', 'Starting at -Infinity would forbid the empty middle wrongly.', 'A running maximum that allows the empty choice.'),
      N(5, 'Walks every index k once.', 'One left-to-right pass is enough for both the total and the best block.', 'k runs from 0 to the last index.', 'A for...of loop works too but has no index to show.', 'A single linear scan.'),
      N(6, 'Adds this value to the total.', 'The total T is needed for the final formula.', 'total grows by nums[k].', 'Nothing simpler sums a list.', 'Accumulating a sum.'),
      N(7, 'Extends the running block, or restarts it at empty.', 'A block whose sum went negative only hurts what follows, so drop it.', 'Math.max(0, run + value) keeps the better of "extend" and "start over".', 'Tracking the block\'s start index would also allow printing the split.', 'The core step of Kadane\'s algorithm.'),
      N(8, 'Keeps the best block sum seen so far.', 'The best middle can end at any index.', 'Math.max of the old best and the current run.', 'Comparing only at the end would miss blocks that end earlier.', 'Updating a running maximum.'),
      N(10, 'Returns 2 × best middle − total.', 'Middle kept, everything else flipped: M − (T − M) = 2M − T.', 'One multiplication and one subtraction.', 'Recomputing the flipped sum from the split works but needs the indices.', 'Turning a block maximum into the problem\'s answer.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the array keeps three running numbers: the total, the current block and the best block.' },
  },
  teaching: {
    statement: 'You get a list of whole numbers. You must use two operations, once each: multiply every value of some prefix by -1, and multiply every value of some suffix by -1. Either may be empty, and they may overlap (a value in both is flipped twice, so it is unchanged). Return the largest possible sum of the list afterwards.',
    inputFormat: 'nums: a list of whole numbers (they may be negative).',
    outputFormat: 'One number: the largest reachable sum.',
    intuition: 'After the two flips the list always looks like "flipped part, kept part, flipped part". If the kept middle adds up to M and the whole list to T, the new sum is M − (T − M) = 2M − T. T never changes, so the job is to pick the middle block with the largest sum — and an empty block is allowed.',
    bruteForce: 'Try every pair of cut points i ≤ j and add up the signed values: O(n³) time (O(n²) with prefix sums), O(1) memory.',
    optimal: 'Kadane\'s algorithm finds the largest block sum M (empty allowed) while the same pass sums T; answer 2M − T. O(n) time, O(1) memory.',
    edgeCases: ['A single number → its absolute value (flip it if it is negative).', 'All numbers non-negative → flip nothing; the answer is the plain sum.', 'All numbers negative → flip everything (empty middle); the answer is minus the sum.', 'With up to 100,000 numbers, the cubic or quadratic search is too slow.'],
    mistakes: ['Forbidding the empty middle, which loses the "flip everything" case.', 'Thinking overlapping flips give new results; they cancel and repeat a split already counted.', 'Using a 32-bit int carelessly: 2M can reach 2 × 10⁹ in the original limits.'],
    hints: ['Draw the list after both flips: how many parts does it have, and which ones changed sign?', 'If the whole list sums to T and the kept part to M, what is the new sum? Which of these can you choose?'],
    interview: 'Show the three-part shape, derive 2M − T, and say "maximum subarray, empty allowed". That reduction is the whole question; Kadane is the finishing step.',
  },
  examples: [
    { name: 'Flip both ends', raw: { nums: '-1, 2, -3' }, why: 'Keep the middle 2 and flip the rest: 1 + 2 + 3 = 6.' },
    { name: 'Middle with a dip', raw: { nums: '-1, 10, -5, 10, -2' }, why: 'The best middle is 10 - 5 + 10 = 15 and the total is 12, so 2 × 15 − 12 = 18.' },
    { name: 'Single negative number', raw: { nums: '-4' }, why: 'The smallest input: flip it to get 4 (the middle is empty).' },
    { name: 'All positive', raw: { nums: '3, 1, 2' }, why: 'Nothing should be flipped: the answer is the plain sum 6.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const nums = Array.from({ length: n }, () => randInt(rand, -20, 20));
    return { nums: nums.join(', ') };
  },
});
