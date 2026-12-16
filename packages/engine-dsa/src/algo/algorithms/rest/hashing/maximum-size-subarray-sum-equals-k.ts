import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const MAX_LEN = 10;
const LO = -20;
const HI = 20;

const header = solveNote(
  'returns the length of the longest run of neighbouring entries that adds up to exactly k, or 0 if no run does',
  'nums and k',
  'A plain function fits: one list and one target go in, one length comes out.',
  'Finding the longest stretch of a ledger, a signal or a score sheet whose net change is a given amount.',
);

export const maximumSizeSubarraySumEqualsK = problem<In, number>({
  id: 'maximum-size-subarray-sum-equals-k',
  title: 'Maximum Size Subarray Sum Equals k',
  source: restCredit(348, 'Maximum Size Subarray Sum Equals k', [
    tufPage('maximum-size-subarray-sum-equals-k', 'Maximum Size Subarray Sum Equals k'),
    doocs(325, 'Maximum Size Subarray Sum Equals k'),
    leetcode('maximum-size-subarray-sum-equals-k', 325, 'Maximum Size Subarray Sum Equals k'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0348'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `Whole numbers from ${S(LO)} to ${S(HI)}, negatives allowed, separated by commas. 1 to ${S(MAX_LEN)} of them.` },
    { name: 'k', label: 'Target k', hint: 'A whole number from -200 to 200. The run must add up to exactly this.' },
  ],
  limits: `1–${S(MAX_LEN)} numbers, each ${S(LO)} to ${S(HI)}; k from -200 to 200. (The original allows 200,000 numbers from -10,000 to 10,000 and k up to ±1,000,000,000; small inputs keep every step readable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_LEN, lo: LO, hi: HI });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', -200, 200);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    let best = 0;
    nums.forEach((_, start) => {
      nums.forEach((__, end) => {
        if (end >= start && nums.slice(start, end + 1).reduce((a, b) => a + b, 0) === k) best = Math.max(best, end - start + 1);
      });
    });
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const first = v['first'] instanceof Map ? (v['first'] as Map<number, number>) : new Map<number, number>();
    const i = typeof v['i'] === 'number' && v['i'] < input.nums.length ? v['i'] : null;
    const sum = typeof v['sum'] === 'number' ? v['sum'] : null;
    const hot = sum === null ? null : S(sum - input.k);
    const found = sum === null ? null : first.has(sum - input.k);
    return hashViz(input.nums, first, i, hot, found);
  },
  brute: {
    name: 'Add up every run',
    idea: 'Fix where a run starts, then stretch its end one step at a time while keeping a running total. Each time the total equals k, compare the run\'s length with the best so far. All n(n + 1)/2 runs are tried, so the work grows with the square of n.',
    watch: ['i', 'j', 'sum', 'best'],
    listing: `function solve({ nums, k }) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      sum += nums[j];
      if (sum === k && j - i + 1 > best) {
        best = j - i + 1;
      }
    }
  }
  return best;
}`,
    pic(v, input) {
      const i = typeof v['i'] === 'number' && v['i'] < input.nums.length ? v['i'] : null;
      const j = typeof v['j'] === 'number' && v['j'] < input.nums.length ? v['j'] : null;
      const marks: Record<string, number> = {};
      if (i !== null) marks['i'] = i;
      if (j !== null) marks['j'] = j;
      return arrayViz(input.nums, { marks, highlight: Object.values(marks), range: i !== null && j !== null && j >= i ? [i, j] : null });
    },
    notes: [
      header,
      N(2, 'Starts best at 0, the answer when no run adds up to k.', 'The problem asks for 0 when nothing matches, so that is the starting answer.', 'Any matching run has length at least 1, so the first match replaces the 0.', 'Starting at -1 would need a fix-up at the end to turn "none" into 0.', 'Keeping a running maximum that starts at the "nothing found" value.'),
      N(3, 'Picks the start index i of the run.', 'Every position may be where the longest matching run begins.', 'i walks every index from 0 to the last one.', 'Walking starts from the right instead changes nothing about the cost.', 'The outer loop of an all-subarrays search.'),
      N(4, 'Resets the running total for the new start.', 'A run starting at i has added nothing yet.', 'sum becomes 0 before the end index starts moving.', 'Recomputing each run from scratch would cost an extra factor of n.', 'Starting a fresh running total for each start point.'),
      N(5, 'Moves the end index j of the run one step right.', 'Each step makes the run i..j one entry longer.', 'j runs from i up to the last index.', 'Starting j at i + 1 would skip one-entry runs, which can match k too.', 'Growing a window from a fixed left edge.'),
      N(6, 'Adds the new last entry to the running total.', 'sum must always equal the total of nums[i..j].', 'One addition reuses the total of the shorter run i..j-1.', 'Slicing and summing the run again would repeat all the earlier additions.', 'Extending a running sum by one element.'),
      N(7, 'Checks that the run adds up to k and is longer than the best so far.', 'Only exact matches count, and only a longer one improves the answer.', 'The run length is j - i + 1; && stops at the first false part.', 'Math.max inside an if (sum === k) gives the same result in two steps.', 'Filtering candidates and keeping the best in one test.'),
      N(8, 'Records this run\'s length as the new best.', 'It is the longest run adding up to k found so far.', 'A plain assignment of j - i + 1 over the old best.', 'Storing i and j as well would let the run itself be printed.', 'Updating a running maximum.'),
      N(12, 'Returns the longest matching length, or 0.', 'Every run has been tried, so best is final.', 'best still holds 0 when no run added up to k.', 'Returning the run\'s positions would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'The two nested loops try n(n + 1)/2 runs, each in O(1) thanks to the running total; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Prefix sums with the first place each one was seen',
    idea: 'Keep the running total of the prefix that ends at i. A run j+1..i adds up to k exactly when the prefix total at j was (total - k). Remember only the first index where each prefix total appeared, because the earliest start gives the longest run; one pass with a hash map does it.',
    watch: ['i', 'sum', 'first', 'best'],
    listing: `function solve({ nums, k }) {
  const first = new Map();
  first.set(0, -1);
  let sum = 0;
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    sum += nums[i];
    if (first.has(sum - k)) {
      best = Math.max(best, i - first.get(sum - k));
    }
    if (!first.has(sum)) {
      first.set(sum, i);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates the map from a prefix total to the first index where it appeared.', 'Looking up "was this total seen before, and where first" must take O(1).', 'A Map keyed by the total; the value is the index of the prefix\'s last entry.', 'An array cannot be used: totals can be negative and spread widely.', 'Prefix-sum questions that ask about the longest or shortest run.'),
      N(3, 'Records the empty prefix: total 0, ending before index 0.', 'A run that starts at index 0 needs a "prefix before the start" with total 0.', 'Index -1 means "before the first entry", so i - (-1) is the run length i + 1.', 'Without it, runs starting at index 0 would need a separate check.', 'Seeding a prefix-sum map so whole-prefix runs are counted.'),
      N(4, 'Starts the running prefix total at 0.', 'Nothing has been added before the first entry.', 'sum will hold nums[0] + … + nums[i] after each pass.', 'Building a full prefix array first would use the same memory in two passes.', 'Starting a running prefix sum.'),
      N(5, 'Starts best at 0, the answer when no run matches.', 'If no run ever adds up to k, 0 is returned unchanged.', 'Any matching run has length at least 1, so it replaces the 0.', 'A separate "found" flag would only add code.', 'A running maximum with a "nothing found" start.'),
      N(6, 'Moves to the next entry, i, the end of every run tested in this pass.', 'Each index is the right end of some candidate runs.', 'i walks the list once from left to right.', 'A second inner loop over starts would bring back the O(n²) cost.', 'The single pass of a prefix-sum scan.'),
      N(7, 'Adds nums[i] to the prefix total.', 'sum must be the total of nums[0..i] for the lookup that follows.', 'One addition extends the previous prefix total.', 'Reading a precomputed prefix array would need O(n) more set-up.', 'Extending a running prefix sum.'),
      N(8, 'Checks whether some earlier prefix had total sum - k.', 'If prefix j had total sum - k, the run j+1..i adds up to exactly k.', 'has asks the map in O(1) on average.', 'Searching back through all earlier totals would cost O(n) per step.', 'The "complement lookup" at the heart of prefix-sum hashing.'),
      N(9, 'Keeps the longer of best and the run that ends here.', 'The stored index is the earliest such prefix, so this is the longest matching run ending at i.', 'The run is i - first.get(sum - k) entries long; Math.max keeps the larger.', 'An if (len > best) best = len does the same in two lines.', 'Updating a running maximum from a lookup.'),
      N(11, 'Checks whether this prefix total is new.', 'Only the first index of each total is worth keeping: an earlier start makes a longer run.', 'has tells whether the total is already stored.', 'Overwriting with the latest index would give the shortest run instead.', 'Keeping the first occurrence in a hash map.'),
      N(12, 'Stores the index where this prefix total first appeared.', 'Later ends that need this total will measure their runs from here.', 'set writes the key sum with the value i.', 'Storing a list of all indices would waste memory: only the first one is used.', 'Recording a first occurrence.'),
      N(15, 'Returns the longest matching length, or 0.', 'Every possible end has been checked against its best start.', 'best still holds 0 when nothing matched.', 'Returning the run itself would need the start index stored as well.', 'The end of a one-pass prefix-sum scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass over the list with O(1) average map work per entry; the map may hold up to n + 1 different prefix totals.' },
  },
  teaching: {
    statement: 'You get a list of whole numbers, which may be negative, and a target k. Among all runs of neighbouring entries (subarrays) whose entries add up to exactly k, find the longest one and return its length. If no run adds up to k, return 0.',
    inputFormat: 'nums: a non-empty list of whole numbers (negatives allowed). k: one whole number, the target total.',
    outputFormat: 'One whole number: the length of the longest run adding up to k, or 0 if there is none.',
    intuition: 'The total of a run from j+1 to i is prefix(i) - prefix(j). So at each end i the question becomes "has the total prefix(i) - k been seen before, and how early?". The earliest index gives the longest run, so the map keeps only first occurrences.',
    bruteForce: 'Try every start and stretch the end with a running total; record the longest run whose total is k. O(n²) time, O(1) memory.',
    optimal: 'One pass with a running prefix total and a map from each total to the first index it appeared at, seeded with total 0 at index -1. O(n) time, O(n) memory.',
    edgeCases: ['A single number: the answer is 1 if it equals k, otherwise 0.', 'Negative numbers mean a sliding window does not work: growing a run can lower its total.', 'k = 0 with runs that cancel out, such as 2, -2.', 'The whole list may be the answer; the seed (0 → -1) makes that come out as length n.'],
    mistakes: ['Forgetting the seed 0 → -1, so runs starting at index 0 are missed.', 'Overwriting a prefix total with a later index, which finds the shortest run instead of the longest.', 'Using a two-pointer sliding window, which only works when every number is positive.'],
    hints: ['Write the total of nums[j+1..i] using two prefix totals.', 'For a fixed end i, which earlier prefix gives the longest run: the first or the last with the right total?'],
    interview: 'Say up front that negatives rule out the sliding window. Then give the O(n²) running-total baseline and the prefix-sum map, explaining the 0 → -1 seed and why only first occurrences are kept.',
  },
  examples: [
    { name: 'Long run with a cancelling pair', raw: { nums: '1, -1, 5, -2, 3', k: '3' }, why: '1, -1, 5, -2 adds up to 3 and is 4 long; the prefix total 0 repeats, so the map keeps its first index.' },
    { name: 'Negative entries', raw: { nums: '-2, -1, 2, 1', k: '1' }, why: 'Only -1, 2 adds up to 1 among the longer runs, so the answer is 2.' },
    { name: 'No run matches', raw: { nums: '5', k: '3' }, why: 'The smallest input: one number that is not k, so the answer is 0.' },
    { name: 'Target zero', raw: { nums: '2, -2, 2, 7', k: '0' }, why: 'Runs that cancel out add up to 0; the longest, 2, -2 or -2, 2, has length 2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const span = rand() < 0.6 ? 3 : HI;
    const nums = Array.from({ length: n }, () => randInt(rand, -span, span));
    let k: number;
    if (rand() < 0.7) {
      const a = randInt(rand, 0, n - 1);
      const b = randInt(rand, a, n - 1);
      k = nums.slice(a, b + 1).reduce((x, y) => x + y, 0);
    } else {
      k = randInt(rand, -10, 10);
    }
    return { nums: nums.join(', '), k: S(k) };
  },
});
