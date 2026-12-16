import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the largest sum score: at each index, the bigger of the sum up to it and the sum from it to the end',
  'nums',
  'A plain function is enough; a few running sums hold the whole state.',
  'Choosing the best split point of a sequence when either side may be kept: best cut-off, best start.',
);

export const maximumSumScoreOfArray = problem<In, number>({
  id: 'maximum-sum-score-of-array',
  title: 'Maximum Sum Score of Array',
  source: restCredit(569, 'Maximum Sum Score of Array', [
    tufPage('maximum-sum-score-of-array', 'Maximum Sum Score of Array'),
    doocs(2219, 'Maximum Sum Score of Array'),
    leetcode('maximum-sum-score-of-array', 2219, 'Maximum Sum Score of Array'),
  ]),
  family: 'array',
  catalogueIds: ['t0569'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -100000 to 100000, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each from -100000 to 100000. (The original allows up to 100,000 numbers; ten keeps every split visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -100000, hi: 100000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const add = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);
    return Math.max(...nums.map((_, i) => Math.max(add(nums.slice(0, i + 1)), add(nums.slice(i)))));
  },
  format: (o) => S(o),
  pic(v, input) {
    const n = input.nums.length;
    const i = typeof v['i'] === 'number' && v['i'] < n ? v['i'] : null;
    const marks: Record<string, number> = {};
    if (i !== null) marks['i'] = i;
    if (typeof v['j'] === 'number' && v['j'] < n) marks['j'] = v['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range: i === null ? null : [0, i] });
  },
  brute: {
    name: 'Add both sides again at every index',
    idea: 'For every index i, add up the numbers from the start to i and, separately, from i to the end; the larger of the two is the score at i. Keep the largest score. Each index re-adds the whole list, so the work grows with n².',
    watch: ['i', 'j', 'front', 'back', 'best'],
    listing: `function solve({ nums }) {
  let best = -Infinity;
  for (let i = 0; i < nums.length; i++) {
    let front = 0;
    for (let j = 0; j <= i; j++) {
      front += nums[j];
    }
    let back = 0;
    for (let j = i; j < nums.length; j++) {
      back += nums[j];
    }
    best = Math.max(best, front, back);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best score at -Infinity.', 'Scores can be negative, so 0 would be a wrong starting answer.', '-Infinity is smaller than every real sum, so the first score replaces it.', 'Starting with the score at index 0 works too but needs that score worked out first.', 'A running maximum over values that may be negative.'),
      N(3, 'Picks the index i whose score is worked out next.', 'The score is defined at every index, and any of them may be the largest.', 'i runs over every index from 0 to the last.', 'Only the two ends could win if all numbers were positive, but negatives make every index matter.', 'Trying every split point of a list.'),
      N(4, 'Resets the front sum for this index.', 'The sum up to i is built from scratch for each i in this method.', 'A fresh counter declared inside the outer loop.', 'Carrying the front sum over from i - 1 is the faster method\'s trick.', 'Per-candidate state in a nested search.'),
      N(5, 'Walks from the first number up to index i, j.', 'The front part is nums[0] through nums[i], both included.', 'j runs from 0 while j <= i.', 'nums.slice(0, i + 1) with a reduce hides the same loop.', 'Summing a prefix element by element.'),
      N(6, 'Adds nums[j] to the front sum.', 'Every number of the front part counts towards it.', 'front grows by nums[j], which may be negative.', 'A prefix-sum array would give this sum in one lookup.', 'Accumulating a sum inside a loop.'),
      N(8, 'Resets the back sum for this index.', 'The sum from i to the end is also built from scratch here.', 'A fresh counter, separate from front.', 'total - front + nums[i] would give it without a loop.', 'Per-candidate state in a nested search.'),
      N(9, 'Walks from index i to the last number, j.', 'The back part is nums[i] through the last number, both included.', 'j starts at i and runs to the end; this j is a new variable.', 'nums.slice(i) with a reduce hides the same loop.', 'Summing a suffix element by element.'),
      N(10, 'Adds nums[j] to the back sum.', 'Every number of the back part counts towards it.', 'back grows by nums[j], which may be negative.', 'A suffix-sum array would give this sum in one lookup.', 'Accumulating a sum inside a loop.'),
      N(12, 'Keeps the largest of best, the front sum and the back sum.', 'The score at i is the larger side, and the answer is the largest score anywhere.', 'Math.max takes all three numbers at once.', 'Working out the score first, then comparing it with best, takes one line more.', 'Folding a candidate into a running maximum.'),
      N(14, 'Returns the largest score.', 'Every index has been scored.', 'best holds the biggest front or back sum seen.', 'Returning the index as well would say where the best split is.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n indices adds up about n numbers across its two loops; only a few sums are stored.' },
  },
  optimal: {
    name: 'One total, then a running prefix',
    idea: 'Add up the whole list once. Then walk it with a running front sum; the back sum at i is the total minus the front sum plus nums[i], because nums[i] belongs to both sides. Each score costs O(1).',
    watch: ['x', 'total', 'i', 'prefix', 'suffix', 'best'],
    listing: `function solve({ nums }) {
  let total = 0;
  for (const x of nums) {
    total += x;
  }
  let prefix = 0;
  let best = -Infinity;
  for (let i = 0; i < nums.length; i++) {
    prefix += nums[i];
    const suffix = total - prefix + nums[i];
    best = Math.max(best, prefix, suffix);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the total of the whole list at 0.', 'The back sum at every index is worked out from this total.', 'A plain number that will hold the sum of all values.', 'A suffix-sum array would hold every back sum but needs O(n) memory.', 'Collecting one global fact before the main pass.'),
      N(3, 'Visits every number x once.', 'The total needs every value.', 'for…of reads the values without an index.', 'nums.reduce((a, b) => a + b, 0) does the same in one expression.', 'A first pass that gathers a total.'),
      N(4, 'Adds x to the total.', 'After the loop, total is the sum of the entire list.', 'total grows by x, which may be negative.', 'Nothing simpler builds the sum.', 'Accumulating a sum inside a loop.'),
      N(6, 'Starts the running front sum at 0.', 'Before index 0 nothing has been added to the front part.', 'prefix will always hold nums[0] + … + nums[i].', 'Building a full prefix array would cost O(n) memory for no gain.', 'Opening a running prefix sum.'),
      N(7, 'Starts the best score at -Infinity.', 'Scores can be negative, so 0 would be a wrong starting answer.', '-Infinity is smaller than every real sum.', 'Starting at nums[0] also works, since index 0\'s front sum is nums[0].', 'A running maximum over values that may be negative.'),
      N(8, 'Moves to the next index i.', 'Every index is a possible place for the best score.', 'i walks from 0 to the last index, once.', 'Walking from the right with a running suffix sum is the mirror image.', 'The main pass of a prefix-sum scan.'),
      N(9, 'Adds nums[i] to the front sum.', 'Now prefix is exactly the sum from the start up to and including i.', 'prefix grows by nums[i].', 'Recomputing it from scratch is the brute force.', 'Extending a running prefix by one element.'),
      N(10, 'Works out the back sum at i from the total.', 'Everything not before i is the back part, and nums[i] belongs to both parts.', 'total - prefix removes nums[0..i]; adding nums[i] back puts index i into the back part.', 'total - (prefix - nums[i]) is the same formula written differently.', 'Getting a suffix sum from a prefix sum and the total.'),
      N(11, 'Keeps the largest of best, the front sum and the back sum.', 'The score at i is the larger side, and the answer is the largest score anywhere.', 'Math.max takes all three numbers at once.', 'An if for each side does the same in more lines.', 'Folding a candidate into a running maximum.'),
      N(13, 'Returns the largest score.', 'Every index has been scored once.', 'best holds the biggest front or back sum seen.', 'Returning the index as well would say where the best split is.', 'The end of a prefix-sum scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass builds the total and a second pass scores each index in O(1); only a few numbers are stored.' },
  },
  teaching: {
    statement: 'You get a list of whole numbers, some possibly negative. The sum score at index i is the larger of two sums: the numbers from the start up to i, and the numbers from i to the end (index i is in both). Return the largest sum score over all indices.',
    inputFormat: 'nums: a non-empty list of whole numbers, which may be negative.',
    outputFormat: 'One whole number: the largest sum score.',
    intuition: 'The front sum at i is a running prefix sum. The back sum at i is everything else plus nums[i], which is the total minus the front sum plus nums[i]. With the total known, each index costs one subtraction.',
    bruteForce: 'For each index, add up both sides from scratch: O(n²) time, O(1) memory.',
    optimal: 'Compute the total once, then walk with a running prefix and get each back sum as total - prefix + nums[i]: O(n) time, O(1) memory.',
    edgeCases: ['A single number: both sides are that number, so it is the answer.', 'All numbers negative: the answer is negative, so best must not start at 0.', 'With 100,000 numbers the n² re-adding is far too slow.', 'Sums can reach 10^10 in the original, more than a 32-bit int holds; JavaScript numbers are fine.'],
    mistakes: ['Starting best at 0, which is wrong when every score is negative.', 'Leaving nums[i] out of the back sum: index i belongs to both sides.', 'Using a 32-bit int for the sums in Java or C++, which overflows.'],
    hints: ['If you know the sum of the whole list and the front sum at i, what is the back sum at i?', 'Does index i belong to the front part, the back part, or both?'],
    interview: 'Point out that index i is counted on both sides, and that the answer can be negative. Show the O(n²) version, then prefix sums with the total. Mention the 64-bit sum in typed languages.',
  },
  examples: [
    { name: 'Front wins at the end', raw: { nums: '4, 3, -2, 5' }, why: 'The back sum at 0 and the front sum at 3 are both the full total 10; middle indices score less.' },
    { name: 'All negative', raw: { nums: '-3, -5' }, why: 'Every score is negative; the best is -3 (the front sum at index 0), so best must start below 0.' },
    { name: 'Single number', raw: { nums: '7' }, why: 'The smallest input: both sides are 7.' },
    { name: 'Best is a short side', raw: { nums: '-4, 6, -1, -8, 9' }, why: 'The best score is 9, the back sum at the last index; the total is only 2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.6 ? 10 : 100000;
    const nums = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { nums: nums.join(', ') };
  },
});
