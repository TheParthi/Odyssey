import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums1: number[];
  readonly nums2: number[];
}

const MAX_N = 10;

const header = solveNote(
  'returns the length of the widest stretch of positions where both bit arrays add up to the same total, or 0',
  'nums1 and nums2, two arrays of 0s and 1s of the same length',
  'A plain function fits: two arrays go in and one number comes out.',
  'Comparing two parallel records over a window: two sensors, two teams\' scores, two days of attendance.',
);

export const widestPairOfIndicesWithEqualRangeSum = problem<In, number>({
  id: 'widest-pair-of-indices-with-equal-range-sum',
  title: 'Widest Pair of Indices With Equal Range Sum',
  source: restCredit(626, 'Widest Pair of Indices With Equal Range Sum', [
    tufPage('widest-pair-of-indices-with-equal-range-sum', 'Widest Pair of Indices With Equal Range Sum'),
    doocs(1983, 'Widest Pair of Indices With Equal Range Sum'),
    leetcode('widest-pair-of-indices-with-equal-range-sum', 1983, 'Widest Pair of Indices With Equal Range Sum'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0626'],
  fields: [
    { name: 'nums1', label: 'nums1', hint: `0s and 1s separated by commas or spaces. 1 to ${S(MAX_N)} of them.` },
    { name: 'nums2', label: 'nums2', hint: '0s and 1s, exactly as many as nums1.' },
  ],
  limits: `1–${S(MAX_N)} positions, every value 0 or 1, both arrays the same length. (The original allows 10⁵ positions.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums1'], 'nums1', { min: 1, max: MAX_N, lo: 0, hi: 1 });
    if (!a.ok) return a;
    const b = intList(raw['nums2'], 'nums2', { min: 1, max: MAX_N, lo: 0, hi: 1 });
    if (!b.ok) return b;
    if (a.input.length !== b.input.length) return err('nums2', `nums2 has ${S(b.input.length)} values but nums1 has ${S(a.input.length)}; they must be the same length.`);
    return { ok: true, input: { nums1: a.input, nums2: b.input } };
  },
  oracle({ nums1, nums2 }) {
    const total = (xs: number[], i: number, j: number): number => xs.slice(i, j + 1).reduce((s, x) => s + x, 0);
    for (let w = nums1.length; w >= 1; w--) {
      for (let i = 0; i + w <= nums1.length; i++) {
        if (total(nums1, i, i + w - 1) === total(nums2, i, i + w - 1)) return w;
      }
    }
    return 0;
  },
  format: (o) => S(o),
  pic(v, input) {
    const diff = input.nums1.map((x, k) => x - (input.nums2[k] ?? 0));
    const marks: Record<string, number> = {};
    const n = input.nums1.length;
    if (typeof v['i'] === 'number' && v['i'] < n) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < n) marks['j'] = v['j'];
    const first = v['first'] instanceof Map ? (v['first'] as Map<number, number>) : null;
    const pre = v['pre'];
    let range: readonly [number, number] | null = null;
    if (typeof v['i'] === 'number' && typeof v['j'] === 'number' && v['j'] < n && v['i'] <= v['j']) range = [v['i'], v['j']];
    if (first !== null && typeof pre === 'number' && typeof v['j'] === 'number' && v['j'] < n && first.has(pre) && (first.get(pre) ?? 0) < v['j']) range = [(first.get(pre) ?? -1) + 1, v['j']];
    return arrayViz(diff, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Try every start with a running difference',
    idea: 'For every start i, extend the end j one step at a time and keep gap = (sum of nums1) - (sum of nums2) over i..j as a running total. Whenever gap is 0 the two ranges are equal, so j - i + 1 is a candidate width. About n²/2 ranges, each checked in O(1).',
    watch: ['i', 'j', 'gap', 'best'],
    listing: `function solve({ nums1, nums2 }) {
  let best = 0;
  for (let i = 0; i < nums1.length; i++) {
    let gap = 0;
    for (let j = i; j < nums1.length; j++) {
      gap += nums1[j] - nums2[j];
      if (gap === 0 && j - i + 1 > best) {
        best = j - i + 1;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 0, the answer when no range matches.', 'The problem asks for 0 when no stretch has equal sums.', 'Any matching range has width at least 1, so it replaces 0.', 'Starting at -1 would need converting back to 0 at the end.', 'A running maximum with a natural "none" value.'),
      N(3, 'Picks the start i of the range.', 'Every position may begin the widest range.', 'i runs over every index.', 'Trying widths from largest down (and stopping at the first hit) is another brute force.', 'The outer loop of an all-subarrays search.'),
      N(4, 'Resets gap, the difference of the two sums, to 0.', 'A new start means an empty range so far.', 'gap will hold sum(nums1[i..j]) - sum(nums2[i..j]).', 'Keeping two separate sums and comparing them is the same idea with one more variable.', 'Restarting a running total per start.'),
      N(5, 'Extends the range to end at j.', 'Each end gives one more range starting at i.', 'j runs from i to the last index.', 'Recomputing each range sum from scratch would cost another factor of n.', 'Growing a subarray one element at a time.'),
      N(6, 'Adds this position\'s difference to gap.', 'Only the difference between the two sums matters, not the sums themselves.', 'nums1[j] - nums2[j] is -1, 0 or 1.', 'Adding nums1[j] and nums2[j] to two sums and comparing them works too.', 'Maintaining a running total while a window grows.'),
      N(7, 'Checks that the sums are equal and this range is wider than the best.', 'Only equal-sum ranges count, and only a wider one improves the answer.', 'gap === 0 means the two sums match; j - i + 1 is the width.', 'Math.max inside an if (gap === 0) does the same.', 'Filtering candidates and keeping the best in one test.'),
      N(8, 'Records this width as the new best.', 'It is the widest equal range found so far.', 'A plain assignment.', 'Storing i and j as well would let the range itself be printed.', 'Updating a running maximum.'),
      N(12, 'Returns the widest width, or 0.', 'Every range has been tried.', 'best is 0 if no range matched.', 'Returning the indices answers a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'There are n(n + 1)/2 ranges and each is checked in O(1) thanks to the running gap; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Prefix differences with first-seen positions',
    idea: 'Let pre be the running sum of nums1[k] - nums2[k]. The range i..j has equal sums exactly when pre after j equals pre before i. So for each value of pre remember the earliest position where it appeared (pre = 0 at position -1, before anything). At each j, the widest range ending at j starts just after that earliest position.',
    watch: ['j', 'pre', 'first', 'best'],
    listing: `function solve({ nums1, nums2 }) {
  const first = new Map();
  first.set(0, -1);
  let pre = 0;
  let best = 0;
  for (let j = 0; j < nums1.length; j++) {
    pre += nums1[j] - nums2[j];
    if (first.has(pre)) {
      best = Math.max(best, j - first.get(pre));
    } else {
      first.set(pre, j);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts first, from a prefix difference to the earliest index where it appeared.', 'The widest range needs the earliest matching start, so only the first time a value appears matters.', 'A Map keyed by the prefix value, which can be negative.', 'An array of size 2n + 1 with an offset of n works too, since pre stays within -n..n.', 'Prefix sum + hash map for "longest subarray with sum 0".'),
      N(3, 'Records prefix 0 at index -1, before the first element.', 'A range starting at index 0 compares with "nothing taken yet", whose prefix is 0.', 'j - (-1) = j + 1 is then the width of the range 0..j.', 'Special-casing pre === 0 inside the loop says the same with more code.', 'The empty-prefix sentinel of every prefix-sum trick.'),
      N(4, 'Starts the running prefix difference pre at 0.', 'Nothing has been added yet.', 'pre will hold the sum of nums1[k] - nums2[k] for k up to j.', 'Two running sums would work but their difference is all that matters.', 'Starting a prefix sum.'),
      N(5, 'Starts best at 0, the answer when no range matches.', 'The problem asks for 0 when no stretch has equal sums.', 'Any match gives a width of at least 1.', 'Starting at -1 would need fixing at the end.', 'A running maximum with a natural "none" value.'),
      N(6, 'Moves the end of the range to j.', 'Each position may end the widest range.', 'j runs once over every index.', 'A second loop over starts is the O(n²) brute force.', 'A single pass with a prefix sum.'),
      N(7, 'Adds this position\'s difference to pre.', 'pre is now the difference of the two sums over 0..j.', 'nums1[j] - nums2[j] is -1, 0 or 1.', 'Building a full prefix array first costs O(n) memory for nothing.', 'Updating a running prefix sum.'),
      N(8, 'Checks whether this prefix value appeared before.', 'If it did at index p, the range p + 1..j has a difference of 0: equal sums.', 'has is an O(1) map lookup.', 'get(pre) !== undefined says the same.', 'Spotting a repeated prefix value.'),
      N(9, 'Keeps the larger of best and the width j - first.get(pre).', 'The earliest p gives the widest range ending at j.', 'first.get(pre) is that earliest index; Math.max keeps the bigger width.', 'An if (width > best) best = width does the same.', 'Updating a running maximum from a prefix match.'),
      N(11, 'Records j as the first index where this prefix value appeared.', 'Later ends will want the earliest start possible.', 'set runs only when the value is new, so an earlier index is never overwritten.', 'Overwriting on every visit would keep the latest index and give narrower ranges.', 'Remembering first occurrences.'),
      N(14, 'Returns the widest width, or 0.', 'Every end has been paired with its earliest matching start.', 'best is 0 if no prefix value ever repeated.', 'Returning the range itself needs its start stored too.', 'The end of a prefix-sum scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass with an O(1) average map lookup per position; the map holds at most one entry per distinct prefix value, at most 2n + 1 of them.' },
  },
  teaching: {
    statement: 'Two arrays nums1 and nums2 of the same length hold only 0s and 1s. Find the widest pair of positions i ≤ j such that nums1[i] + … + nums1[j] equals nums2[i] + … + nums2[j]. Return the width j - i + 1 of that range, or 0 if no range has equal sums.',
    inputFormat: 'nums1 and nums2: lists of 0s and 1s of the same length.',
    outputFormat: 'One number: the width of the widest equal-sum range, or 0 if there is none.',
    intuition: 'Equal sums over i..j means the sum of the differences nums1[k] - nums2[k] over i..j is 0. A range of differences sums to 0 exactly when the prefix sums before and after it are equal, so the task becomes "the farthest-apart pair of equal prefix values".',
    bruteForce: 'Try every start and extend the end with a running difference: O(n²) time, O(1) memory.',
    optimal: 'One pass with a prefix difference and a map of first-seen positions: O(n) time and O(n) memory.',
    edgeCases: ['n = 1: the answer is 1 if the two bits are equal, otherwise 0.', 'Identical arrays: the whole length is the answer.', 'nums1 all 1s and nums2 all 0s: no range matches, the answer is 0.', 'The widest range may start at index 0, which needs the prefix 0 at index -1.'],
    mistakes: ['Forgetting the starting entry 0 → -1, which misses ranges that begin at index 0.', 'Updating the stored index on every repeat, which keeps the latest instead of the earliest.', 'Returning j - first.get(pre) + 1 (one too many): the stored index is just before the range.'],
    hints: ['Replace the two arrays by one array of differences. What does an equal-sum range look like there?', 'When is a range\'s sum 0 in terms of two prefix sums?'],
    interview: 'Recognise it as "longest subarray with sum 0" after taking differences. Explain the -1 sentinel and why only the first occurrence is stored. Mention the array-with-offset alternative, since the prefix stays between -n and n.',
  },
  examples: [
    { name: 'A wide match in the middle', raw: { nums1: '1, 1, 0, 1, 0, 1, 1', nums2: '0, 0, 1, 0, 1, 0, 0' }, why: 'Several equal ranges of width 2 and 4 sit inside the array; neither end belongs to the widest one (width 4).' },
    { name: 'No range matches', raw: { nums1: '1, 1, 1', nums2: '0, 0, 0' }, why: 'Every difference is 1, so no prefix repeats and the answer is 0.' },
    { name: 'Single position, equal bits', raw: { nums1: '0', nums2: '0' }, why: 'The smallest case: one position whose bits match gives width 1.' },
    { name: 'Whole array from index 0', raw: { nums1: '1, 0, 0, 1', nums2: '0, 1, 1, 0' }, why: 'The full range matches; it is found only through the starting prefix 0 at index -1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const bias = rand();
    const a = Array.from({ length: n }, () => (rand() < bias ? 1 : 0));
    const b = Array.from({ length: n }, () => (rand() < 0.5 ? 1 : 0));
    return { nums1: a.join(', '), nums2: b.join(', ') };
  },
});
