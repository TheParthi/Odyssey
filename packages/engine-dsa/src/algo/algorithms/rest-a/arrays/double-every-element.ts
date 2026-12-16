import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const TITLE = 'Double Every Element';
const MAX = 10;

const header = solveNote(
  'multiplies every entry of nums by 2 in place and hands the same array back so it can be printed',
  'nums',
  'A plain function is enough: the work is one change per entry and no state outlives the call.',
  'Scaling every value of a list, such as converting units or applying the same factor to all prices.',
);

export const doubleEveryElement = problem<In, number[]>({
  id: 'double-every-element',
  title: TITLE,
  source: restCredit(1409, TITLE, [tufPage('double-every-element', TITLE)]),
  family: 'array',
  catalogueIds: ['t1409'],
  fields: [{ name: 'nums', label: 'nums', hint: `Whole numbers from -1000 to 1000, separated by commas. 1 to ${S(MAX)} of them.` }],
  limits: `1–${S(MAX)} numbers, each from -1000 to 1000. (The original allows up to 100 numbers; ten keeps every change visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: -1000, hi: 1000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input.map((x): number => (x === 0 ? 0 : x)) } };
  },
  oracle({ nums }) {
    return nums.map((x): number => x + x);
  },
  format: (o) => o.map(S).join(' '),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    if (Array.isArray(v['doubled']) && i === null) {
      const d = v['doubled'] as number[];
      return arrayViz(d, { highlight: d.length > 0 ? [d.length - 1] : [] });
    }
    const nums = Array.isArray(v['nums']) ? (v['nums'] as number[]) : input.nums;
    const settled = i === null ? [] : nums.flatMap((_, k) => (k < i ? [k] : []));
    return arrayViz(nums, { marks: i === null || i >= nums.length ? {} : { i }, highlight: i === null || i >= nums.length ? [] : [i], settled });
  },
  brute: {
    name: 'Build a doubled copy, then copy it back',
    idea: 'First make a second list holding twice each value, then write those values back over the original, position by position. It is correct and easy to check, but it spends a whole extra list of memory that the in-place version does not need.',
    watch: ['doubled', 'x', 'i', 'nums'],
    listing: `function solve({ nums }) {
  const doubled = [];
  for (const x of nums) {
    doubled.push(x * 2);
  }
  for (let i = 0; i < nums.length; i++) {
    nums[i] = doubled[i];
  }
  return nums;
}`,
    notes: [
      header,
      N(2, 'Creates an empty list, doubled, for the new values.', 'The doubled values are collected here before the original list is touched.', 'An array literal with nothing in it yet; push adds to its end.', 'Writing straight into nums, as the optimal approach does, makes this list unnecessary.', 'Building a result in a separate buffer.'),
      N(3, 'Takes each value x of nums in order.', 'Every value needs its doubled version computed.', 'for...of walks the values from first to last without an index.', 'A classic index loop works too; here the index is not needed yet.', 'Reading every element of a list once.'),
      N(4, 'Appends twice x to the doubled list.', 'Position k of doubled must hold twice the value at position k of nums.', 'x * 2 is computed and push places it at the end, keeping the order.', 'x + x gives the same number without a multiplication.', 'Mapping each value to a new one.'),
      N(6, 'Visits every index i of nums.', 'Each original entry must be replaced by its doubled value.', 'i runs from 0 to the last index.', 'Returning doubled directly would skip this, but the task asks for nums itself to change.', 'Copying one array into another, slot by slot.'),
      N(7, 'Overwrites nums at i with the doubled value.', 'The caller sees the change because nums is the same array object.', 'An assignment to the indexed slot replaces the old value.', 'nums.splice(0, nums.length, ...doubled) does the copy in one call.', 'Writing results back into the caller\'s array.'),
      N(9, 'Returns nums, now holding the doubled values.', 'Returning it lets the result be printed and checked.', 'It is the very array that came in, changed in place.', 'In the original setting the function returns nothing and the caller prints nums.', 'Finishing an in-place update.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes over n entries; the doubled list holds n extra numbers.' },
  },
  optimal: {
    name: 'Double each slot where it stands',
    idea: 'Walk through the list once and replace each entry by twice itself. The new value of a slot depends only on that slot\'s old value, so nothing has to be saved before it is overwritten and no second list is needed.',
    watch: ['i', 'nums'],
    listing: `function solve({ nums }) {
  for (let i = 0; i < nums.length; i++) {
    nums[i] = nums[i] * 2;
  }
  return nums;
}`,
    notes: [
      header,
      N(2, 'Visits every index i of nums once.', 'Every entry must be doubled, and each needs to be visited exactly once.', 'i runs from 0 up to the last index.', 'forEach with an index callback does the same with a function per entry.', 'An in-place pass over an array.'),
      N(3, 'Replaces the entry at i by twice its value.', 'The new value depends only on the old value in the same slot, so overwriting it is safe.', 'The right side is read first, then the result is stored back into nums[i].', 'nums[i] *= 2 is the shorter spelling of the same step.', 'Transforming each element in place.'),
      N(5, 'Returns nums with every entry doubled.', 'The loop has changed every slot, so the list is finished.', 'The same array object that came in, now changed.', 'Printing the values with spaces between them is left to the caller.', 'Handing back an array updated in place.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the n entries; only the index is stored besides the input itself.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers. Change the list itself so that every entry becomes twice its old value; do not build a separate answer list. The changed list is then printed with one space between values.',
    inputFormat: 'nums: a list of whole numbers, possibly negative.',
    outputFormat: 'The changed list, its values separated by single spaces.',
    intuition: 'Each slot\'s new value is computed from that slot alone, so you can overwrite slots one by one without losing anything you still need.',
    bruteForce: 'Build a separate list of doubled values, then copy it back over the original: O(n) time but O(n) extra memory.',
    optimal: 'One pass that sets nums[i] to nums[i] * 2: O(n) time and O(1) extra memory.',
    edgeCases: ['A single entry → just that value doubled.', 'Negative values stay negative: -7 becomes -14.', 'Zero stays zero.', 'The extremes ±1000 become ±2000, still small.'],
    mistakes: ['Returning a new list and leaving the original unchanged when the task asks for an in-place change.', 'Using for...of and assigning to the loop variable, which changes a copy and not the list.', 'Printing a trailing space or each value on a separate line.'],
    hints: ['Does the new value of one slot depend on any other slot?', 'If not, is there any reason to keep the old value around after reading it?'],
    interview: 'A warm-up about in-place updates. Point out that assigning to the loop variable of for...of does not change the array, and that the in-place loop needs no extra memory.',
  },
  examples: [
    { name: 'Mixed signs', raw: { nums: '3, -8, 0, 15, -1' }, why: 'Positive, negative and zero values are each doubled where they stand.' },
    { name: 'One entry', raw: { nums: '-1000' }, why: 'The smallest list, holding the lowest allowed value, which becomes -2000.' },
    { name: 'All the same', raw: { nums: '25, 25, 25, 25' }, why: 'Repeated values are separate slots and each is doubled once, not more.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const hi = rand() < 0.7 ? 20 : 1000;
    return { nums: Array.from({ length: n }, (): number => randInt(rand, -hi, hi)).join(', ') };
  },
});
