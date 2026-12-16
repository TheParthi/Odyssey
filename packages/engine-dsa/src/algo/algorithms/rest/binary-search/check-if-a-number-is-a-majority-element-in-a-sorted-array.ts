import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly target: number;
}

const BIG = 1_000_000_000;

const header = solveNote(
  'returns true when target fills more than half of the sorted list, and false otherwise',
  'nums and target',
  'A plain function keeps the idea visible; one search and one look-up are enough.',
  'Checking whether one option won an outright majority in sorted vote or log data.',
);

export const checkMajorityInSortedArray = problem<In, boolean>({
  id: 'check-if-a-number-is-a-majority-element-in-a-sorted-array',
  title: 'Check If a Number Is a Majority Element in a Sorted Array',
  source: restCredit(827, 'Check If a Number Is a Majority Element in a Sorted Array', [
    page('TakeUForward practice page: "Check If a Number Is a Majority Element in a Sorted Array"', 'https://takeuforward.org/practice/dsa/check-if-a-number-is-a-majority-element-in-a-sorted-array'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0827'],
  fields: [
    { name: 'nums', label: 'Sorted numbers', hint: 'Whole numbers from 1 to 1000000000 in non-decreasing order, separated by commas. 1 to 10 of them.' },
    { name: 'target', label: 'Target', hint: 'A whole number from 1 to 1000000000.' },
  ],
  limits: '1–10 numbers, each from 1 to 10^9, sorted; target from 1 to 10^9. (The original allows up to 1,000 numbers; ten keep the search readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: BIG });
    if (!a.ok) return a;
    for (let i = 1; i < a.input.length; i++) {
      const prev = a.input[i - 1];
      const cur = a.input[i];
      if (prev !== undefined && cur !== undefined && cur < prev) return err('nums', `The list must be sorted: ${S(cur)} comes after ${S(prev)}.`);
    }
    const t = intValue(raw['target'], 'target', 1, BIG);
    if (!t.ok) return t;
    return { ok: true, input: { nums: a.input, target: t.input } };
  },
  oracle({ nums, target }) {
    return 2 * nums.filter((x) => x === target).length > nums.length;
  },
  format: (o) => (o ? 'true' : 'false'),
  pic(v, input) {
    const n = input.nums.length;
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < n) marks['i'] = v['i'];
    if (typeof v['lo'] === 'number' && v['lo'] < n) marks['lo'] = v['lo'];
    if (typeof v['hi'] === 'number' && v['hi'] < n) marks['hi'] = v['hi'];
    if (typeof v['mid'] === 'number' && v['mid'] < n) marks['mid'] = v['mid'];
    if (typeof v['last'] === 'number' && v['last'] < n) marks['last'] = v['last'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Count every copy',
    idea: 'Walk the whole list, count how many entries equal target, and compare the count with half the length. It ignores the sorting entirely, so it always costs O(n).',
    watch: ['i', 'count'],
    listing: `function solve({ nums, target }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === target) {
      count++;
    }
  }
  return count > nums.length / 2;
}`,
    notes: [
      header,
      N(2, 'Starts the copy count at 0.', 'No entry has been looked at yet.', 'count grows by one per matching entry.', 'A filter(...).length does the same in one hidden pass.', 'Tallying matches.'),
      N(3, 'Visits entry i, from left to right.', 'Every copy of target must be counted.', 'i runs from the first to the last index.', 'Stopping once the values pass target would use the sorting and save time.', 'A full linear scan.'),
      N(4, 'Checks whether entry i equals target.', 'Only exact copies count towards the majority.', 'A strict equality test.', 'Comparing with == would also accept strings; the input is numbers only.', 'Filtering while scanning.'),
      N(5, 'Counts this copy.', 'It matched target.', 'count grows by one.', 'Recording positions would also show where the run is.', 'Tallying matches.'),
      N(8, 'Returns whether the copies are more than half the list.', 'A majority means strictly more than n / 2; exactly half is not enough.', 'Compares count with nums.length / 2 (a fraction for odd n is fine).', 'Using >= would wrongly accept a tie.', 'Turning a count into a yes/no answer.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over all n entries; only a counter is stored.' },
  },
  optimal: {
    name: 'Find the first copy, then jump half the length',
    idea: 'Binary search for the first position whose value is not below target. If target is a majority, its run starts there and is longer than n / 2, so the entry exactly floor(n / 2) places later must still be target, and that single check is enough.',
    watch: ['lo', 'hi', 'mid', 'half', 'last'],
    listing: `function solve({ nums, target }) {
  let lo = 0;
  let hi = nums.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (nums[mid] < target) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  const half = Math.floor(nums.length / 2);
  const last = lo + half;
  return last < nums.length && nums[last] === target;
}`,
    notes: [
      header,
      N(2, 'Sets lo to the first position.', 'The first copy of target could be anywhere.', 'lo is the left end of the range still in play.', 'Nothing narrower is known yet.', 'The lower bound of a lower-bound search.'),
      N(3, 'Sets hi just past the last position.', 'If every value is below target, the search must be able to end at nums.length.', 'hi is an exclusive end.', 'An inclusive hi needs a separate "not found" check.', 'Half-open search ranges.'),
      N(4, 'Searches while more than one place is in play.', 'When lo meets hi, it is the first value not below target.', 'Each pass halves the range.', 'A linear walk would cost O(n).', 'A lower-bound binary search.'),
      N(5, 'Probes the middle position, mid.', 'The middle value says which half holds the first copy.', 'Floor of the average of lo and hi.', 'Rounding up could probe past the end.', 'Choosing the probe.'),
      N(6, 'Checks whether nums[mid] is smaller than target.', 'Smaller values all come before the first copy.', 'A single comparison on the sorted list.', 'Using <= would skip past the first copy.', 'The test of a lower-bound search.'),
      N(7, 'Moves lo past mid.', 'nums[mid] and everything before it are below target.', 'lo jumps to mid + 1, dropping the left half.', 'lo = mid could loop forever.', 'Shrinking from the left.'),
      N(9, 'Moves hi down to mid.', 'nums[mid] is target or larger, so the first copy is at mid or earlier.', 'hi = mid keeps mid in play.', 'hi = mid - 1 could skip the first copy.', 'Shrinking from the right.'),
      N(12, 'Computes half, the floor of n / 2.', 'A majority run has at least half + 1 entries.', 'Math.floor(nums.length / 2).', 'Using n / 2 unrounded would give a fractional index.', 'The threshold of a strict majority.'),
      N(13, 'Computes last, the position half places after the first copy.', 'A majority run starting at lo must still be going at lo + half.', 'lo + half; both are small indices, so no overflow worry even with values near 10^9.', 'Searching for the last copy too also works, at the cost of a second search.', 'Jumping to the far end a majority would need.'),
      N(14, 'Returns whether position last exists and still holds target.', 'Sorted order means every entry from lo to last is then target: half + 1 copies, more than n / 2.', 'Checks the bound first so nums[last] is never read past the end.', 'Counting the run by walking would cost O(n).', 'Confirming a majority with one look-up.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(1)', reason: 'One binary search of about log n probes, then a single look-up; only a few indices are stored.' },
  },
  teaching: {
    statement: 'You get a list of positive whole numbers sorted from smallest to largest, and a number target. Say whether target is a majority: whether it appears more than half as many times as the list is long. Exactly half does not count.',
    inputFormat: 'nums: positive whole numbers in non-decreasing order. target: a positive whole number.',
    outputFormat: 'true when target appears more than n / 2 times, otherwise false.',
    intuition: 'In a sorted list all copies of target sit in one run. A majority run is longer than half the list, so if it starts at position p, position p + floor(n / 2) must still be inside it. Find p with a binary search and look at one entry.',
    bruteForce: 'Count the copies in one pass and compare with n / 2: O(n) time, O(1) memory.',
    optimal: 'Binary search the first copy at p, then check that nums[p + floor(n / 2)] exists and equals target: O(log n) time, O(1) memory.',
    edgeCases: ['A one-entry list → true exactly when that entry is target.', 'Exactly half the entries are target → false.', 'target is missing, or larger than every value → the jump lands past the end: false.', 'Values near 10^9 → only comparisons and small index sums are used, so nothing overflows.'],
    mistakes: ['Treating exactly n / 2 copies as a majority.', 'Reading nums[p + half] without checking it is inside the list.', 'Searching for any copy instead of the first one, which can make the jump land outside the run.'],
    hints: ['Where are all the copies of target in a sorted list?', 'If target is a majority and its first copy is at p, what must be true at p + floor(n / 2)?'],
    interview: 'Mention the O(n) count first, then the lower-bound search plus one look-up. Point out the strict "more than half" and the bounds check; the two-search version (first and last copy) is also fine to describe.',
  },
  examples: [
    { name: 'Clear majority', raw: { nums: '2, 4, 4, 4, 4, 9', target: '4' }, why: 'Four of six entries are 4; the search moves both ways before finding the first copy.' },
    { name: 'Exactly half is not enough', raw: { nums: '1, 1, 3, 3, 3, 5', target: '3' }, why: 'Three of six is not more than half, so the jump lands on 5: false.' },
    { name: 'Single entry', raw: { nums: '8', target: '8' }, why: 'The smallest list: one copy out of one is a majority.' },
    { name: 'Target past every value', raw: { nums: '5, 6, 7', target: '100' }, why: 'The first copy would sit at the end, so the jump goes past the list: false.' },
    { name: 'Values near the limit', raw: { nums: '999999999, 1000000000, 1000000000', target: '1000000000' }, why: 'Large values only take part in comparisons, so nothing overflows: true.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const big = rand() < 0.2;
    const base = big ? BIG - 5 : 1;
    const nums = Array.from({ length: n }, () => base + randInt(rand, 0, 4)).sort((x, y) => x - y);
    const target = rand() < 0.8 ? base + randInt(rand, 0, 4) : randInt(rand, 1, BIG);
    return { nums: nums.join(', '), target: S(target) };
  },
});
