import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 10;
const LO = -2147483648;
const HI = 2147483647;

const header = solveNote(
  'returns the smallest whole number above zero that does not appear in nums',
  'nums (any whole numbers, in any order)',
  'A plain function; the optimal version reuses a copy of the array as its own lookup table.',
  'Handing out the lowest free ticket number, ID or seat when some are already taken.',
);

export const smallestMissingPositiveNumber = problem<In, number>({
  id: 'smallest-missing-positive-number',
  title: 'Smallest Missing Positive Number',
  source: restCredit(1195, 'Smallest Missing Positive Number', [tufPage('smallest-missing-positive-number', 'Smallest Missing Positive Number')]),
  family: 'array',
  catalogueIds: ['t1195'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `1 to ${S(MAX_N)} whole numbers (negative allowed, 32-bit range), separated by commas.` }],
  limits: `1–${S(MAX_N)} numbers, each from ${S(LO)} to ${S(HI)}. (The original allows 100,000 numbers; ten keep every swap visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: LO, hi: HI });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const sorted = [...new Set(nums.filter((x) => x > 0))].sort((x, y) => x - y);
    let want = 1;
    for (const x of sorted) {
      if (x !== want) break;
      want++;
    }
    return want;
  },
  format: (o) => S(o),
  pic(v, input) {
    const vals = Array.isArray(v['a']) ? (v['a'] as number[]) : input.nums;
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < vals.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] >= 0 && v['j'] < vals.length) marks['j'] = v['j'];
    const settled = Array.isArray(v['a']) ? vals.flatMap((x, k): number[] => (x === k + 1 ? [k] : [])) : [];
    return arrayViz(vals, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Try 1, 2, 3, … and search for each',
    idea: 'Check the candidates 1, 2, 3 and so on, scanning the whole array for each. The first one not found is the answer. With n numbers the answer is at most n + 1, so at most n + 1 scans of n numbers are needed.',
    watch: ['c', 'i', 'found'],
    listing: `function solve({ nums }) {
  for (let c = 1; c <= nums.length + 1; c++) {
    let found = false;
    for (let i = 0; i < nums.length; i++) {
      if (nums[i] === c) {
        found = true;
      }
    }
    if (!found) {
      return c;
    }
  }
}`,
    notes: [
      header,
      N(2, 'Tries the candidates c = 1, 2, … up to n + 1.', 'n numbers can fill at most the slots 1..n, so one of 1..n + 1 is always missing.', 'c grows by one each pass; the loop always returns before it ends.', 'Looping forever until a miss also works but hides the bound.', 'Searching the smallest value with a property, in increasing order.'),
      N(3, 'Assumes c has not been seen yet.', 'The scan below sets the flag if c appears anywhere.', 'A boolean reset for every candidate.', 'nums.includes(c) does the same scan in one call.', 'A flag for a linear search.'),
      N(4, 'Scans every number in the array.', 'c could be at any position, since the array is unsorted.', 'i runs over every index.', 'Sorting first would allow a binary search per candidate.', 'A linear search.'),
      N(5, 'Checks whether this number is the candidate c.', 'One match is enough to rule c out.', 'A strict equality test.', 'Breaking out on the first match would save a few steps.', 'Testing one element in a linear search.'),
      N(6, 'Marks c as present.', 'c is in the array, so it is not the answer.', 'found becomes true.', 'Counting matches would also work but is more than needed.', 'Recording a hit in a linear search.'),
      N(9, 'Checks whether c never appeared.', 'The candidates are tried from smallest up, so the first missing one is the answer.', '!found is true when the scan found no match.', 'Checking found === false says the same thing.', 'Stopping at the first candidate that fails.'),
      N(10, 'Returns c, the smallest missing positive number.', 'Every smaller positive number was found in the array.', 'The loop and the function end here.', 'Collecting all missing numbers would answer a broader question.', 'Returning the first candidate that qualifies.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Up to n + 1 candidates, each checked by a full scan of n numbers; only a counter and a flag are stored.' },
  },
  optimal: {
    name: 'Place each value v at index v - 1 by swapping (cyclic placement)',
    idea: 'Only the values 1..n can matter. Swap each such value into its "home" index v - 1 until every slot holds its own value or something useless. Then the first index i whose slot does not hold i + 1 gives the answer i + 1; if all slots are right, the answer is n + 1. Every swap puts one value home for good, so the work is linear and no extra table is needed.',
    watch: ['a', 'n', 'i', 'j'],
    listing: `function solve({ nums }) {
  const a = nums.slice();
  const n = a.length;
  for (let i = 0; i < n; i++) {
    while (a[i] >= 1 && a[i] <= n && a[a[i] - 1] !== a[i]) {
      const j = a[i] - 1;
      [a[i], a[j]] = [a[j], a[i]];
    }
  }
  for (let i = 0; i < n; i++) {
    if (a[i] !== i + 1) {
      return i + 1;
    }
  }
  return n + 1;
}`,
    notes: [
      header,
      N(2, 'Copies the numbers into a.', 'The placement rearranges the array, and the caller\'s data should stay as it was.', 'slice() makes a shallow copy.', 'Working on nums directly is what O(1) extra space means in the original; the copy is for safety here.', 'Rearranging a copy in place.'),
      N(3, 'Stores the length n.', 'Only values 1..n can occupy a home slot, so n bounds every check.', 'A plain read of a.length.', 'Reading a.length each time works the same.', 'Naming a bound used in several places.'),
      N(4, 'Visits each slot i once from left to right.', 'Every slot gets a chance to send its value home.', 'i runs over every index.', 'Placing values while reading the input works only when you own the input array.', 'The outer pass of a cyclic sort.'),
      N(5, 'Keeps swapping while slot i holds a value that belongs elsewhere and is not home yet.', 'A value v in 1..n belongs at index v - 1; stopping when its home already has v avoids an endless swap of duplicates.', 'Three tests: v at least 1, v at most n, and home slot not already v.', 'Testing a[i] !== i + 1 alone loops forever on duplicates.', 'The swap loop of a cyclic sort.'),
      N(6, 'Finds the home index j of the value in slot i.', 'Value v lives at index v - 1 so that index i ends up holding i + 1.', 'j = a[i] - 1, one below the value.', 'Using v as the index directly needs an array of size n + 1.', 'Mapping a value to its own index.'),
      N(7, 'Swaps the value into its home and brings the old resident to slot i.', 'The value is now home for good; the newcomer at slot i is checked on the next pass of the while loop.', 'Destructuring swap of a[i] and a[j]; j was computed before the swap, so both sides use the same slots.', 'A temporary variable does the same in three lines.', 'Swapping in a cyclic sort.'),
      N(10, 'Scans the slots again from the left.', 'After placement, slot i holds i + 1 exactly when i + 1 is in the array.', 'i runs over every index.', 'Marking presence with negative signs is another O(1)-space trick.', 'Reading the result of a cyclic sort.'),
      N(11, 'Checks whether slot i is missing its own value i + 1.', 'The first such slot names the smallest missing positive number.', 'a[i] !== i + 1 compares slot and value.', 'Checking a[i] > 0 instead would be wrong for misplaced values.', 'Finding the first gap.'),
      N(12, 'Returns i + 1, the first value with no home.', 'Every smaller value 1..i sits in its home slot, so it is present.', 'The function ends here.', 'Returning the index i would be off by one.', 'Returning the first gap.'),
      N(15, 'Returns n + 1: the array holds exactly 1..n.', 'All n slots are filled correctly, so the first missing value is the next one.', 'n + 1 is the only value left.', 'Returning n would wrongly say n is missing.', 'Handling the "no gap" case.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each swap puts one value in its home slot for good, so there are at most n swaps in total; the copy is O(n) here only because the input is kept unchanged.' },
  },
  teaching: {
    statement: 'You get a list of whole numbers in no particular order; some may be negative, zero, repeated or huge. Find the smallest whole number greater than zero that is not in the list. The intended solution uses linear time and no extra table.',
    inputFormat: 'nums: a list of whole numbers in the 32-bit signed range.',
    outputFormat: 'One whole number: the smallest positive number missing from nums.',
    intuition: 'With n numbers, the answer is somewhere in 1..n + 1, so only those values matter. Give each value v in 1..n its own slot, index v - 1, by swapping it there. Afterwards the first slot that does not hold its own value is the gap.',
    bruteForce: 'Try 1, 2, 3, … and scan the array for each: O(n²) time, O(1) memory.',
    optimal: 'Cyclic placement: swap each value 1..n to index v - 1, then find the first slot i not holding i + 1 (or return n + 1): O(n) time, O(1) extra memory.',
    edgeCases: ['A single number: [1] → 2, [5] → 1.', 'Only negatives and zero → 1.', 'Repeated values such as 1, 1, 2 must not cause endless swaps.', 'Values near the 32-bit limits are simply ignored, as they are far above n.'],
    mistakes: ['Swapping while a[i] !== i + 1 without checking the home slot, which loops forever on duplicates.', 'Computing the home index after the swap has changed a[i].', 'Sorting first, which is O(n log n) and misses the linear-time requirement.'],
    hints: ['With n numbers, how large can the answer possibly be?', 'If each value v were stored at position v - 1, how would you spot the gap?'],
    interview: 'State that the answer lies in 1..n + 1. Show the hash-set idea (O(n) time, O(n) space) before the in-place cyclic placement; explain why the total number of swaps is at most n.',
  },
  examples: [
    { name: 'Gap in the middle', raw: { nums: '4, -3, 1, 6, 2, 1' }, why: '1 and 2 are present (1 twice), 3 is not, so the answer is 3; the duplicate 1 tests the stop rule of the swap loop.' },
    { name: 'All of 1..n present', raw: { nums: '3, 1, 2' }, why: 'Every slot gets its own value, so the answer is n + 1 = 4.' },
    { name: 'Single huge value', raw: { nums: '2147483647' }, why: 'The smallest input, with a value at the 32-bit limit: 1 is missing.' },
    { name: 'No positives', raw: { nums: '0, -1, -2147483648' }, why: 'Nothing can be placed, so the first slot already fails: 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const nums = Array.from({ length: n }, (): number => {
      const r = rand();
      if (r < 0.06) return HI;
      if (r < 0.1) return LO;
      if (r < 0.75) return randInt(rand, 1, n + 1);
      return randInt(rand, -5, 15);
    });
    return { nums: nums.join(', ') };
  },
});
