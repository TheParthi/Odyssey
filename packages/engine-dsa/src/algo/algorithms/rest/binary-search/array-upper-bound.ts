import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly target: number;
}

const header = solveNote(
  'returns the last index at which target appears in the sorted list nums, or -1 when it does not appear',
  'nums and target',
  'A plain function fits: a sorted list and one value go in, one index comes out.',
  'Finding where the last copy of a key sits, e.g. the final log entry with a given timestamp.',
);

export const arrayUpperBound = problem<In, number>({
  id: 'array-upper-bound',
  title: 'Array Upper Bound',
  source: restCredit(699, 'Array Upper Bound', [
    tufPage('array-upper-bound', 'Array Upper Bound'),
    doocs(2774, 'Array Upper Bound'),
    leetcode('array-upper-bound', 2774, 'Array Upper Bound'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0699'],
  fields: [
    { name: 'nums', label: 'Sorted numbers', hint: 'Whole numbers from -10000 to 10000 in non-decreasing order (repeats allowed), separated by commas. 1 to 10 of them.' },
    { name: 'target', label: 'Target', hint: 'A whole number from -10000 to 10000.' },
  ],
  limits: '1–10 numbers in non-decreasing order, each from -10⁴ to 10⁴; target from -10⁴ to 10⁴. (The original allows up to 10⁴ numbers; ten keeps every probe visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -10000, hi: 10000 });
    if (!a.ok) return a;
    for (let i = 1; i < a.input.length; i++) {
      const prev = a.input[i - 1];
      const cur = a.input[i];
      if (prev !== undefined && cur !== undefined && cur < prev) return err('nums', `The numbers must be sorted from smallest to largest; ${S(cur)} comes after ${S(prev)}.`);
    }
    const t = intValue(raw['target'], 'target', -10000, 10000);
    if (!t.ok) return t;
    return { ok: true, input: { nums: a.input, target: t.input } };
  },
  oracle({ nums, target }) {
    return nums.lastIndexOf(target);
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const key of ['i', 'lo', 'mid', 'hi', 'last', 'ans']) {
      const at = v[key];
      if (typeof at === 'number' && at >= 0 && at < input.nums.length) marks[key] = at;
    }
    const lo = v['lo'];
    const hi = v['hi'];
    const range: readonly [number, number] | null = typeof lo === 'number' && typeof hi === 'number' && lo <= hi ? [lo, hi] : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Scan everything, remember the last match',
    idea: 'Read the list from left to right and overwrite a "last seen" index every time the value equals target. After the full pass it holds the last copy, or -1. Simple, but always O(n).',
    watch: ['i', 'last'],
    listing: `function solve({ nums, target }) {
  let last = -1;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === target) {
      last = i;
    }
  }
  return last;
}`,
    notes: [
      header,
      N(2, 'Starts last at -1, the answer when target never appears.', 'If no value matches, -1 must be returned unchanged.', 'Every real index is 0 or more, so the first match replaces it.', 'A boolean found flag plus an index would carry the same facts.', 'A scan that remembers the most recent hit.'),
      N(3, 'Visits every index i from left to right.', 'Any position might hold a copy of target, and the last one is wanted.', 'i runs from 0 to the final index.', 'Scanning from the right and stopping at the first hit would also work and could stop sooner.', 'A full linear pass over a list.'),
      N(4, 'Asks whether the value at i is the target.', 'Only equal values are copies of target.', 'A strict === comparison of two numbers.', 'Using >= would also catch larger values, which are not copies.', 'Testing each element in a linear search.'),
      N(5, 'Records i as the latest copy seen.', 'A later match always replaces an earlier one, so the final value is the last copy.', 'last is overwritten with the current index.', 'Keeping a list of all matches would use more memory for nothing.', 'Tracking the most recent occurrence in a scan.'),
      N(8, 'Returns the last matching index, or -1.', 'Every index has been checked, so last is final.', 'last still holds -1 when nothing matched.', 'Returning the count of matches is a different question.', 'The end of an exhaustive scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each of the n values is compared once, even when the target sits at the very start; only two numbers are stored.' },
  },
  optimal: {
    name: 'Binary search for the last value ≤ target',
    idea: 'In a sorted list the test "nums[i] <= target" is true for a prefix and false after it. Binary search for the end of that prefix; whenever the probe equals target remember it and keep looking right, because a later copy may exist.',
    watch: ['lo', 'hi', 'mid', 'ans'],
    listing: `function solve({ nums, target }) {
  let lo = 0;
  let hi = nums.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (nums[mid] <= target) {
      if (nums[mid] === target) {
        ans = mid;
      }
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Sets lo to the first index of the range still in play.', 'Before any probe the last copy could be anywhere.', 'lo is the left end of the inclusive range [lo, hi].', 'A half-open range [lo, hi) is equally valid with matching updates.', 'Opening an index binary search.'),
      N(3, 'Sets hi to the last index of the range.', 'The whole list is a candidate at the start.', 'nums.length - 1 is the final valid index.', 'Using nums.length would need the loop condition lo < hi instead.', 'Opening an index binary search.'),
      N(4, 'Starts ans at -1, the not-found answer.', 'If no probe ever lands on target, -1 is what the problem asks for.', 'Any real index replaces it.', 'Checking nums[hi] === target after the loop is another way to finish.', 'Binary searches that keep the best candidate.'),
      N(5, 'Keeps probing while the range is not empty.', 'Once lo passes hi every index has been ruled in or out.', 'Each pass drops mid and one side, halving the range.', 'Stopping at the first equal probe could miss later copies.', 'The loop of an inclusive binary search.'),
      N(6, 'Picks mid, the middle of the range.', 'Probing the middle throws away half the range whichever way the test goes.', 'Math.floor keeps mid a whole index.', 'lo + Math.floor((hi - lo) / 2) avoids overflow in fixed-width languages.', 'Every binary search step.'),
      N(7, 'Asks whether the value at mid is at most target.', 'If so, the last copy (if any) is at mid or to its right; if not, it is to the left.', 'One <= comparison splits the list into "still small enough" and "too big".', 'Using < would find the last value below target instead.', 'Locating the edge of a sorted prefix.'),
      N(8, 'Asks whether mid holds the target itself.', 'Only an exact match can be the answer; a smaller value just means "go right".', 'A strict === check inside the <= branch.', 'Skipping this and checking once at the end also works.', 'Recording a hit while the search goes on.'),
      N(9, 'Records mid as the latest copy found.', 'The range only moves right from here, so later records are later copies.', 'ans is overwritten with mid.', 'Math.max(ans, mid) is unnecessary because mid only grows in this branch.', 'Upper-bound style searches that remember a hit.'),
      N(11, 'Moves lo just past mid to look further right.', 'nums[mid] <= target, so a later copy can only be to the right of mid.', 'lo becomes mid + 1; mid is already recorded if it matched.', 'Setting lo = mid would never shrink a two-element range.', 'Searching for the last position where a condition holds.'),
      N(13, 'Moves hi just before mid.', 'nums[mid] is bigger than target, and so is everything right of it.', 'hi becomes mid - 1, discarding the right half.', 'Keeping mid in the range is useless: it is already known to be too big.', 'Discarding the right half in a binary search.'),
      N(16, 'Returns the last index of target, or -1.', 'The range is empty, so the last copy seen is the last copy there is.', 'ans holds the rightmost match, or still -1.', 'Returning hi and then checking nums[hi] === target is an equivalent ending.', 'The end of a last-true binary search.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(1)', reason: 'The range [lo, hi] halves on every pass, so about log₂ n probes are made; only four numbers are kept.' },
  },
  teaching: {
    statement: 'A list of whole numbers is sorted from smallest to largest and may contain repeats. Given a target value, return the position of its last copy in the list (positions start at 0). If the target is not in the list at all, return -1.',
    inputFormat: 'nums: whole numbers in non-decreasing order, separated by commas. target: one whole number.',
    outputFormat: 'One number: the largest index i with nums[i] equal to target, or -1 when target is absent.',
    intuition: 'Sorted order means every value up to some point is <= target and every value after it is bigger. The last copy of target, if it exists, sits right at that boundary. Binary search finds a boundary in log n probes.',
    bruteForce: 'Scan the whole list and remember the latest index whose value equals target: O(n) time, O(1) memory.',
    optimal: 'Binary search for the last index with nums[i] <= target, remembering exact matches on the way: O(log n) time, O(1) memory.',
    edgeCases: ['A list of one value → 0 if it equals target, otherwise -1.', 'Negative values and a negative target work the same way.', 'Every value equal to target → the answer is the last index.', 'Target smaller than all values, or larger than all values → -1.'],
    mistakes: ['Returning the first copy of target instead of the last.', 'Confusing this with the classic upper bound (first index with a value greater than target), which returns n rather than -1 when nothing is bigger.', 'Writing lo = mid in the <= branch, which loops forever on two elements.'],
    hints: ['Which values are <= target in a sorted list, and where do they sit?', 'When the probe equals target, could there be another copy to its right?'],
    interview: 'Clarify the naming first: some libraries call "first index greater than x" the upper bound, while this problem wants "last index equal to target, else -1". Show that both are one binary search on the same <= test.',
  },
  examples: [
    { name: 'Run of copies', raw: { nums: '-4, 1, 3, 3, 3, 8, 11', target: '3' }, why: 'Three copies of 3; the answer is the last one, index 4, so the search must keep going right after a hit.' },
    { name: 'Target missing', raw: { nums: '2, 5, 9, 14', target: '7' }, why: '7 falls between 5 and 9, so the answer is -1.' },
    { name: 'Negative target at the end', raw: { nums: '-9, -6, -6', target: '-6' }, why: 'The last copy is the final index, 2; negative values behave like any others.' },
    { name: 'Single value', raw: { nums: '12', target: '12' }, why: 'The smallest list: its only index, 0, is the answer.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const span = rand() < 0.6 ? 4 : 10000;
    const nums = Array.from({ length: n }, () => randInt(rand, -span, span)).sort((x, y) => x - y);
    const pick = nums[randInt(rand, 0, n - 1)];
    const target = rand() < 0.6 && pick !== undefined ? pick : randInt(rand, -span - 1, span + 1);
    return { nums: nums.join(', '), target: S(Math.max(-10000, Math.min(10000, target))) };
  },
});
