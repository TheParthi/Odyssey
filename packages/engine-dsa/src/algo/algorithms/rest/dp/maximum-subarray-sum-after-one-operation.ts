import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 10;

const header = solveNote(
  'returns the largest subarray sum possible after squaring exactly one entry',
  'nums',
  'A plain function is enough: the numbers are only read and one sum comes back.',
  'Kadane-style questions with one allowed "power-up" applied somewhere in the run.',
);

export const maximumSubarraySumAfterOneOperation = problem<In, number>({
  id: 'maximum-subarray-sum-after-one-operation',
  title: 'Maximum Subarray Sum After One Operation',
  source: restCredit(486, 'Maximum Subarray Sum After One Operation', [
    tufPage('maximum-subarray-sum-after-one-operation', 'Maximum Subarray Sum After One Operation'),
    doocs(1746, 'Maximum Subarray Sum After One Operation'),
    leetcode('maximum-subarray-sum-after-one-operation', 1746, 'Maximum Subarray Sum After One Operation'),
  ]),
  family: 'dp',
  catalogueIds: ['t0486'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from -20 to 20, separated by commas. 1 to ${S(MAX_N)} of them.` }],
  limits: `1–${S(MAX_N)} numbers, each from -20 to 20. (The original allows 100,000 numbers from -10,000 to 10,000; ten keeps the triple loop of the plain version readable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: -20, hi: 20 });
    return a.ok ? { ok: true, input: { nums: a.input } } : a;
  },
  oracle({ nums }) {
    let top = -Infinity;
    nums.forEach((_, s) => {
      const changed = nums.map((x, t) => (t === s ? x * x : x));
      for (let a = 0; a <= s; a++) {
        for (let b = s; b < nums.length; b++) top = Math.max(top, changed.slice(a, b + 1).reduce((p, q) => p + q, 0));
      }
    });
    return top;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const key of ['sq', 'i', 'j']) {
      const x = v[key];
      if (typeof x === 'number' && x >= 0 && x < input.nums.length) marks[key] = x;
    }
    const i = marks['i'];
    const j = marks['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range: i !== undefined && j !== undefined && i <= j ? [i, j] : null });
  },
  brute: {
    name: 'Try every square position and every subarray around it',
    idea: 'Pick the entry to square, sq. Then try every subarray that contains sq: start i at or before sq, extend j one step at a time, and keep a running sum with nums[sq] replaced by its square. Three nested loops, O(n³).',
    watch: ['sq', 'i', 'j', 'sum', 'best'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let best = -Infinity;
  let sum = 0;
  for (let sq = 0; sq < n; sq++) {
    for (let i = 0; i <= sq; i++) {
      sum = 0;
      for (let j = i; j < n; j++) {
        sum += j === sq ? nums[j] * nums[j] : nums[j];
        if (j >= sq) best = Math.max(best, sum);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads how many numbers there are, n.', 'All three loops run up to n.', 'Reads nums.length once.', 'Reading nums.length in every loop header works too.', 'Naming a size used by several loops.'),
      N(3, 'Starts best at -Infinity.', 'The first scored subarray must replace it, whatever its value.', 'Any real sum beats -Infinity.', 'Starting at 0 happens to work here since a square is never negative, but needs that argument.', 'A running maximum with a neutral start.'),
      N(4, 'Declares sum, the running total of the current subarray.', 'It is reset for each start i and grows as j extends.', 'Declared before the loops so the panel can always show it.', 'Recomputing each subarray from scratch would add a fourth loop.', 'A running sum reused across a scan.'),
      N(5, 'Picks the entry to square, sq.', 'Exactly one entry must be squared; every choice is tried.', 'sq runs over every index.', 'Squaring inside the subarray loop for each position is the same count of work.', 'Enumerating the one allowed change.'),
      N(6, 'Picks a start i at or before sq.', 'The squared entry only helps a subarray that contains it.', 'i runs from 0 to sq.', 'Allowing i > sq would score subarrays without the operation.', 'Enumerating subarray starts.'),
      N(7, 'Resets the running sum for the new start.', 'Each start begins an empty subarray.', 'sum = 0 before extending.', 'Carrying the sum over would mix two different subarrays.', 'Starting a fresh running sum.'),
      N(8, 'Extends the subarray end j to the right.', 'Each j gives one more subarray starting at i.', 'j runs from i to n - 1.', 'Stopping at sq would miss subarrays that continue past it.', 'Growing a window one cell at a time.'),
      N(9, 'Adds the next entry, squared if it is the chosen one.', 'The chosen entry counts as its square; the rest count as themselves.', 'A ternary picks nums[j]² when j === sq, else nums[j].', 'Copying the array with the square applied works but costs O(n) each time.', 'Applying a one-off change during a scan.'),
      N(10, 'Scores the subarray once it contains the squared entry.', 'Only subarrays that reach sq used the operation.', 'j >= sq means sq is inside [i, j]; Math.max keeps the best.', 'Scoring every subarray would include ones without the square.', 'Updating a running maximum under a condition.'),
      N(14, 'Returns the best sum found.', 'Every square position and every subarray around it was tried.', 'best is the maximum.', 'Returning the window would answer "which subarray".', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'n choices of sq, up to n starts, up to n ends; each step adds one number. Only a few counters are kept.' },
  },
  better: {
    name: 'Best stretch on each side of the squared entry',
    idea: 'If entry i is the squared one, the best subarray is: the best (possibly empty) run ending just before i, plus nums[i]², plus the best (possibly empty) run starting just after i. Two Kadane-style passes fill left[i] and right[i]; a third pass tries every i. O(n) time with two extra arrays.',
    watch: ['i', 'left', 'right', 'best'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const left = new Array(n).fill(0);
  const right = new Array(n).fill(0);
  for (let i = 1; i < n; i++) {
    left[i] = Math.max(0, left[i - 1] + nums[i - 1]);
  }
  for (let i = n - 2; i >= 0; i--) {
    right[i] = Math.max(0, right[i + 1] + nums[i + 1]);
  }
  let best = -Infinity;
  for (let i = 0; i < n; i++) {
    best = Math.max(best, left[i] + nums[i] * nums[i] + right[i]);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads how many numbers there are, n.', 'All three passes run over the indices.', 'Reads nums.length once.', 'Repeating nums.length in each header is the same.', 'Naming a size used by several loops.'),
      N(3, 'Makes left: left[i] will be the best run ending just before i.', 'A squared entry can be joined by a profitable stretch on its left.', 'n zeros; left[0] stays 0 because nothing lies before index 0.', 'Computing it on the fly for each i would repeat work.', 'Prefix dynamic programming stored in an array.'),
      N(4, 'Makes right: right[i] will be the best run starting just after i.', 'The squared entry can be joined by a profitable stretch on its right too.', 'n zeros; right[n - 1] stays 0.', 'A second Kadane from the right is the mirror of left.', 'Suffix dynamic programming stored in an array.'),
      N(5, 'Fills left from the second index onward.', 'left[i] builds on left[i - 1], so it must go left to right.', 'i runs from 1 to n - 1.', 'Starting at 0 would read left[-1].', 'A forward Kadane pass.'),
      N(6, 'Extends the run ending at i - 1, or drops it if it went negative.', 'A negative stretch would only lower the total, so taking nothing (0) is better.', 'Math.max(0, previous + nums[i - 1]).', 'Not clamping at 0 would force a bad stretch onto the square.', 'Kadane\'s step, allowing the empty run.'),
      N(8, 'Fills right from the second-last index down to 0.', 'right[i] builds on right[i + 1], so it must go right to left.', 'i runs from n - 2 down to 0.', 'Going left to right would read values not yet computed.', 'A backward Kadane pass.'),
      N(9, 'Extends the run starting at i + 1, or drops it if negative.', 'The same "take it or leave it" choice on the right side.', 'Math.max(0, right[i + 1] + nums[i + 1]).', 'Not clamping would drag the total down.', 'Kadane\'s step from the right.'),
      N(11, 'Starts best at -Infinity.', 'The first candidate must replace it.', 'Any real total beats -Infinity.', 'Starting at 0 works only because squares are never negative.', 'A running maximum with a neutral start.'),
      N(12, 'Tries every index as the squared one.', 'Exactly one entry is squared; each choice gets its own total.', 'i runs over every index.', 'Choosing the largest |nums[i]| greedily can lose to a better neighbourhood.', 'Enumerating the one allowed change.'),
      N(13, 'Scores left stretch + square + right stretch.', 'That is the best subarray in which entry i is the squared one.', 'Adds left[i], nums[i]² and right[i]; Math.max keeps the best.', 'Re-running Kadane for each i would cost O(n²).', 'Combining prefix and suffix answers around a pivot.'),
      N(15, 'Returns the best total.', 'Every pivot was scored with its best surroundings.', 'best holds the maximum.', 'Returning the pivot too would say which entry to square.', 'The end of a pivot scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Three passes over the numbers with constant work per step; left and right hold n values each.' },
  },
  optimal: {
    name: 'Kadane with two states: square used or not yet',
    idea: 'Carry two running sums for subarrays ending at the current index: noOp (no square used yet) and withOp (the square used somewhere in it). withOp either extends the old withOp with the plain number, or uses the square now on top of the best non-negative noOp. Track the best withOp.',
    watch: ['i', 'noOp', 'withOp', 'best'],
    listing: `function solve({ nums }) {
  let noOp = nums[0];
  let withOp = nums[0] * nums[0];
  let best = withOp;
  for (let i = 1; i < nums.length; i++) {
    withOp = Math.max(withOp + nums[i], Math.max(noOp, 0) + nums[i] * nums[i]);
    noOp = Math.max(noOp, 0) + nums[i];
    best = Math.max(best, withOp);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Sets noOp: the best sum ending at index 0 with no square used.', 'It is just the first number on its own.', 'Reads the first number, nums[0].', 'Allowing an empty run here is handled by the clamp at 0 later.', 'Seeding Kadane\'s running sum.'),
      N(3, 'Sets withOp: the best sum ending at index 0 with the square used.', 'The only option is squaring the first number.', 'nums[0] times itself.', 'Leaving it at -Infinity would need a special case in the loop.', 'Seeding the second state of a two-state Kadane.'),
      N(4, 'Starts best at withOp.', 'A one-element array has exactly this answer.', 'The square of the first number.', 'Starting at -Infinity and updating at index 0 is the same.', 'A running maximum seeded with the first candidate.'),
      N(5, 'Moves through the remaining indices.', 'Both states for index i only need the states for i - 1.', 'i runs from 1 to the last index.', 'Recursion from the end would reach the same values.', 'One pass of a state-machine dynamic program.'),
      N(6, 'Updates withOp: extend the old squared run, or square nums[i] after the best plain run.', 'The square is either already behind us or used right here, never both.', 'Uses the old noOp, clamped at 0 so a bad prefix can be dropped; computed before noOp changes.', 'Updating noOp first would let withOp read the new value and be wrong.', 'A transition between "not used" and "used" states.'),
      N(7, 'Updates noOp: extend the plain run or restart at nums[i].', 'Plain Kadane: a negative running sum is dropped.', 'Math.max(noOp, 0) + nums[i].', 'Writing Math.max(noOp + x, x) is the same rule.', 'Kadane\'s step on the plain run.'),
      N(8, 'Keeps the best withOp seen so far.', 'The answer must use the square, and can end anywhere.', 'Math.max of best and withOp.', 'Also tracking noOp would allow answers without the square, which the problem forbids.', 'Updating a running maximum.'),
      N(10, 'Returns the best sum that used exactly one square.', 'Every end position has been scored.', 'best after the last index.', 'Returning withOp alone would force the run to end at the last index.', 'Reading the answer after a Kadane pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass with constant work per number; only three running values are kept.' },
  },
  teaching: {
    statement: 'You have a list of whole numbers, some possibly negative. You must replace exactly one entry with its square. After that, choose a non-empty contiguous stretch with the largest sum. What is the largest sum you can get?',
    inputFormat: 'nums: a list of whole numbers, which may be negative.',
    outputFormat: 'One whole number: the largest subarray sum after squaring exactly one entry.',
    intuition: 'Squaring makes an entry non-negative and often big, so it should sit inside the chosen stretch. Kadane\'s idea still works if each position remembers two things: the best sum ending here before the square was used, and after.',
    bruteForce: 'Try each entry as the squared one and every subarray containing it with a running sum: O(n³) time, O(1) memory.',
    optimal: 'Two-state Kadane: noOp and withOp for subarrays ending at each index, updated in one pass: O(n) time, O(1) memory.',
    edgeCases: ['A single number → its square.', 'All negative numbers → the best is usually one squared negative alone, e.g. [-3, -1] gives 9.', 'Zeros → squaring a zero changes nothing, but it may still be the forced operation.'],
    mistakes: ['Updating noOp before withOp, so withOp reads the wrong value.', 'Allowing an answer with no square used at all.', 'Starting best at 0 in a version where totals can be negative (here a square is never negative, but the habit bites elsewhere).'],
    hints: ['If you knew which entry gets squared, how would you find the best stretch around it?', 'Could Kadane carry one extra flag: "have I used the square yet"?'],
    interview: 'Clarify that exactly one operation is mandatory and that the subarray is non-empty. Show the prefix/suffix version as the middle step, then the two-state Kadane in O(1) memory.',
  },
  examples: [
    { name: 'The largest square wins', raw: { nums: '3, -4, 2, -1, 5, -6' }, why: 'Squaring -4 gives 3 + 16 + 2 - 1 + 5 = 25, but squaring -6 gives 2 - 1 + 5 + 36 = 42, the answer.' },
    { name: 'All negative', raw: { nums: '-2, -7, -1' }, why: 'Every plain sum is negative; the best is the square of -7 alone, 49.' },
    { name: 'Single number', raw: { nums: '-5' }, why: 'The smallest input: the only option is 25.' },
    { name: 'A zero must take the operation or not', raw: { nums: '0, 2, -1, 3' }, why: 'Squaring 3 gives 0 + 2 - 1 + 9 = 10, better than any other choice.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const span = rand() < 0.5 ? 5 : 20;
    return { nums: Array.from({ length: n }, () => randInt(rand, -span, span)).join(', ') };
  },
});
