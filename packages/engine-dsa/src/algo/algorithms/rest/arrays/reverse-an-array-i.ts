import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

export const reverseAnArrayI = problem<In, number[]>({
  id: 'reverse-an-array-i',
  title: 'Reverse an Array - I',
  source: restCredit(1364, 'Reverse an Array - I', [tufPage('reverse-an-array-beginner', 'Reverse an Array - I')]),
  family: 'array',
  catalogueIds: ['t1364'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -1000 to 1000, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each -1000 to 1000. (The original allows up to 100 numbers; ten keep every swap visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -1000, hi: 1000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    return nums.map((_, k) => nums[nums.length - 1 - k] ?? 0);
  },
  format: (o) => o.map(S).join(' '),
  pic(v, input) {
    const values = Array.isArray(v['nums']) ? (v['nums'] as number[]) : input.nums;
    const marks: Record<string, number> = {};
    const lo = v['lo'];
    const hi = v['hi'];
    if (typeof lo === 'number' && lo < values.length) marks['lo'] = lo;
    if (typeof hi === 'number' && hi >= 0) marks['hi'] = hi;
    const settled: number[] = [];
    if (typeof lo === 'number' && typeof hi === 'number') {
      for (let k = 0; k < values.length; k++) if (k < lo || k > hi) settled.push(k);
    }
    return arrayViz(values, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Copy from the back into a new list',
    idea: 'Read the list from its last entry to its first and append each value to a new list. One pass, O(n) time, but it needs a second list of n values. The in-place version has the same O(n) time; its only gain is memory.',
    watch: ['out', 'i'],
    pic(v, input) {
      const out = Array.isArray(v['out']) ? (v['out'] as number[]) : [];
      const i = v['i'];
      const marks: Record<string, number> = {};
      if (typeof i === 'number' && i >= 0) marks['i'] = i;
      return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled: input.nums.map((_, k) => k).filter((k) => k >= input.nums.length - out.length) });
    },
    listing: `function solve({ nums }) {
  const out = [];
  for (let i = nums.length - 1; i >= 0; i--) {
    out.push(nums[i]);
  }
  return out;
}`,
    notes: [
      solveNote('returns a new list holding the values of nums in reverse order', 'nums', 'A plain function is enough; this version builds a fresh list and leaves nums alone.', 'Showing a history newest-first, or reading digits from the back.'),
      N(2, 'Starts an empty output list out.', 'The reversed values are collected here, leaving nums unchanged.', 'It will grow to exactly n entries.', 'new Array(n) filled by index would avoid growing, at the same O(n) memory.', 'Building a result list alongside the input.'),
      N(3, 'Walks i from the last index down to 0.', 'Reading backwards produces the values in reversed order.', 'i starts at n - 1, decreases by one, and stops after 0.', 'Walking forwards and inserting at the front would cost O(n) per insert.', 'A backward pass over a list.'),
      N(4, 'Appends nums[i] to the end of out.', 'The last original value goes first, the first goes last.', 'push adds at the end in O(1) on average.', 'out[n - 1 - i] = nums[i] fills the same slots by index.', 'Copying values in a new order.'),
      N(6, 'Returns the reversed copy.', 'Every value has been copied in reversed order.', 'out has the same length as nums.', 'Returning nums would give back the unreversed input.', 'The end of a copy-and-reorder pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each of the n values is read once and copied once; the new list holds all n values.' },
  },
  optimal: {
    name: 'Swap from both ends, in place',
    idea: 'Put lo on the first index and hi on the last. Swap the two values, move both pointers one step inward, and repeat until they meet. About n/2 swaps, O(n) time like the copy, but no second list: O(1) extra memory.',
    watch: ['lo', 'hi', 'tmp', 'nums'],
    listing: `function solve({ nums }) {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo < hi) {
    const tmp = nums[lo];
    nums[lo] = nums[hi];
    nums[hi] = tmp;
    lo++;
    hi--;
  }
  return nums;
}`,
    notes: [
      N(1, 'Declares solve, which reverses nums in place and returns it.', 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured into nums, and this version rearranges nums itself (the playground passes it a copy).', 'Working in place saves a second list; copy first if the caller needs the original order.', 'Reversing a buffer when memory is tight, or as a step of rotating an array.'),
      N(2, 'Puts lo on the first index.', 'The first value must end up where the last one is.', 'lo starts at 0 and only moves right.', 'One index i with partner n - 1 - i is an equal way to write it.', 'Opening a squeeze from both ends.'),
      N(3, 'Puts hi on the last index.', 'The last value must end up where the first one is.', 'hi starts at n - 1 and only moves left.', 'Computing the partner each time works, with more arithmetic.', 'Opening a squeeze from both ends.'),
      N(4, 'Keeps swapping while lo is still left of hi.', 'When the pointers meet or cross, every pair has been swapped.', 'With an odd length, the middle value is never touched; it already sits in place.', 'Using lo <= hi would swap the middle value with itself, which is harmless but useless.', 'The loop of a two-pointer squeeze.'),
      N(5, 'Saves the left value in tmp.', 'The next line overwrites nums[lo], so its value must be kept.', 'A temporary variable holds one number.', 'Destructuring [a, b] = [b, a] swaps without a named temporary.', 'The first step of a three-step swap.'),
      N(6, 'Copies the right value into the left slot.', 'The left slot should now hold its mirror-image value.', 'nums[lo] takes the value of nums[hi].', 'Doing this before saving tmp would lose the left value.', 'The middle step of a three-step swap.'),
      N(7, 'Puts the saved left value into the right slot.', 'The right slot should now hold the old left value.', 'nums[hi] takes the value kept in tmp.', 'Reading nums[lo] here would copy the new value, not the old one.', 'The last step of a three-step swap.'),
      N(8, 'Moves lo one step right.', 'Its slot is finished; the next pair is one step inward.', 'lo grows by one.', 'Moving only one pointer would pair the wrong slots.', 'Advancing the left pointer of a squeeze.'),
      N(9, 'Moves hi one step left.', 'Its slot is finished; the next pair is one step inward.', 'hi shrinks by one.', 'Moving only one pointer would pair the wrong slots.', 'Advancing the right pointer of a squeeze.'),
      N(11, 'Returns the reversed list.', 'All mirror pairs have been swapped, so nums is reversed.', 'It is the same list object that came in, now reordered.', 'Returning nothing is also common for in-place routines; here the result is shown.', 'The end of an in-place reversal.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'About n/2 swaps of three assignments each; only two pointers and one temporary value are stored.' },
  },
  teaching: {
    statement: 'Given a list of whole numbers, reverse their order so that the last value comes first and the first comes last. The values themselves do not change, only their positions. Return the reversed list.',
    inputFormat: 'nums: a list of whole numbers (negative values allowed), at least one.',
    outputFormat: 'The reversed values, separated by single spaces.',
    intuition: 'Position k and position n - 1 - k swap their values. Swapping each such pair once, from the outside in, reverses the whole list; the middle of an odd-length list stays where it is.',
    bruteForce: 'Copy the values from the back into a new list: O(n) time, O(n) extra memory.',
    optimal: 'Two pointers from both ends swapping inward: O(n) time, O(1) extra memory. The time is the same as the copy; the saving is memory.',
    edgeCases: ['A single number → it is already reversed; the swap loop never runs.', 'Negative values move like any others.', 'Odd length → the middle value stays put.', 'Even length → every value moves.'],
    mistakes: ['Looping lo all the way to n - 1, which swaps every pair twice and restores the original order.', 'Overwriting nums[lo] before saving it, which loses a value.', 'Using the built-in reverse and being unable to explain the swap when asked.'],
    hints: ['Which position does the first value end up in? And the second?', 'If you swap the first and last values, what smaller problem is left?'],
    interview: 'Ask whether the input may be changed. Give the copy-from-the-back version, then the in-place two-pointer swap, and stop the loop when the pointers meet.',
  },
  examples: [
    { name: 'Odd length', raw: { nums: '3, 8, -1, 6, 2' }, why: 'Two swaps; the middle value -1 stays in place.' },
    { name: 'Even length', raw: { nums: '10, 20, 30, 40' }, why: 'Two swaps move every value.' },
    { name: 'Single number', raw: { nums: '-1000' }, why: 'The smallest input: the swap loop never runs and the list comes back unchanged.' },
    { name: 'Two numbers', raw: { nums: '7, -7' }, why: 'One swap, then the pointers cross.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 20 : 1000;
    const nums = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { nums: nums.join(', ') };
  },
});
