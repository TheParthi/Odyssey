import type { Parsed, Viz } from '../../../types.js';
import { N, arrayViz, intList, nums, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly arr: number[];
}

const header = solveNote(
  'reverses arr in place (no second array is handed back) and returns the same array so the change can be shown',
  'arr',
  'In JavaScript an array is passed by reference, so writing into arr changes the caller\'s array, just like a C++ reference parameter.',
  'Functions that must change the caller\'s data instead of returning a new copy.',
);

function picture(v: Vars, input: In): Viz {
  const arr = Array.isArray(v['arr']) ? nums(v['arr']) : [...input.arr];
  const marks: Record<string, number> = {};
  for (const k of ['left', 'right', 'i']) {
    const x = v[k];
    if (typeof x === 'number' && x >= 0 && x < arr.length) marks[k] = x;
  }
  const left = typeof v['left'] === 'number' ? v['left'] : -1;
  const right = typeof v['right'] === 'number' ? v['right'] : arr.length;
  const settled = left < 0 ? [] : arr.map((_, k): number => k).filter((k) => k < left || k > right);
  return arrayViz(arr, { marks, highlight: Object.values(marks), settled });
}

export const passByRef = problem<In, number[]>({
  id: 'pass-by-ref',
  title: 'Pass by Ref',
  source: restCredit(1226, 'Pass by Ref', [tufPage('pass-by-ref', 'Pass by Ref')]),
  family: 'two-pointer',
  catalogueIds: ['t1226'],
  fields: [{ name: 'arr', label: 'arr', hint: '1 to 10 whole numbers from 1 to 100000, separated by spaces or commas.' }],
  limits: '1–10 numbers (the original allows 10^4), each from 1 to 10^5 as in the original.',
  parse(raw): Parsed<In> {
    const arr = intList(raw['arr'], 'arr', { min: 1, max: 10, lo: 1, hi: 100000 });
    if (!arr.ok) return arr;
    return { ok: true, input: { arr: arr.input } };
  },
  oracle({ arr }) {
    const out: number[] = [];
    for (const x of arr) out.unshift(x);
    return out;
  },
  format: (o) => o.join(' '),
  pic: picture,
  brute: {
    name: 'Copy backwards, then write back',
    idea: 'Read arr from its last element to its first into a helper array temp, then copy temp over arr position by position. The caller\'s array ends up reversed, but a whole second array of n numbers was needed.',
    watch: ['arr', 'temp', 'i'],
    listing: `function solve({ arr }) {
  const temp = [];
  for (let i = arr.length - 1; i >= 0; i--) {
    temp.push(arr[i]);
  }
  for (let i = 0; i < arr.length; i++) {
    arr[i] = temp[i];
  }
  return arr;
}`,
    notes: [
      header,
      N(2, 'Creates the empty helper array temp.', 'It will hold the values in reversed order before they are written back.', 'An empty array literal that grows with push.', 'Returning temp itself would break the rule: the caller\'s array must change.', 'Building a reversed copy.'),
      N(3, 'Walks i from the last index down to 0.', 'Reading backwards produces the reversed order.', 'i starts at arr.length - 1 and i-- moves one step left each pass.', 'Reading forwards and using unshift gives the same copy more slowly.', 'Looping over an array backwards.'),
      N(4, 'Appends arr[i] to temp.', 'Values arrive in temp last-first, which is the reversed order.', 'push adds at the end of temp.', 'Writing straight into arr would overwrite values not yet read.', 'Collecting values into a helper array.'),
      N(6, 'Walks i from 0 to the last index.', 'Every position of arr must receive its new value.', 'i runs from 0 while i < arr.length.', 'arr.splice(0, n, ...temp) does the copy in one call but hides it.', 'Copying one array over another.'),
      N(7, 'Writes temp[i] into arr[i].', 'This changes the caller\'s array, which is what "by reference" means.', 'Plain index assignment into the same array object.', 'arr = temp would only rebind the local name; the caller would see no change.', 'Writing results back into a parameter.'),
      N(9, 'Returns arr, now reversed.', 'The original returns nothing; returning arr here only lets the playground show it.', 'The same array object that came in is handed back.', 'Returning temp would hide whether arr itself changed.', 'Showing the effect of an in-place change.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes over the n elements, and the helper temp holds a full copy of n numbers.' },
  },
  optimal: {
    name: 'Two pointers swapping from both ends',
    idea: 'Put left at the first index and right at the last. Swap the two values, then move both pointers one step towards the middle. When they meet, every pair has traded places, using only one held value of extra memory.',
    watch: ['arr', 'left', 'right', 'held'],
    listing: `function solve({ arr }) {
  let left = 0;
  let right = arr.length - 1;
  while (left < right) {
    const held = arr[left];
    arr[left] = arr[right];
    arr[right] = held;
    left++;
    right--;
  }
  return arr;
}`,
    notes: [
      header,
      N(2, 'Puts the left pointer, left, on the first index.', 'The first value must trade places with the last.', 'Index 0 is the first element.', 'One index i with partner n - 1 - i works too but is easier to get wrong.', 'Two pointers starting at both ends.'),
      N(3, 'Puts the right pointer, right, on the last index.', 'The last value must trade places with the first.', 'arr.length - 1 is the last valid index.', 'Using arr.length would point one past the end.', 'Two pointers starting at both ends.'),
      N(4, 'Repeats while left is before right.', 'When they meet or cross, every pair is swapped; the middle of an odd array stays put.', 'The condition is checked before every pass.', 'Using left <= right swaps the middle with itself, harmless but wasted.', 'Two pointers moving towards each other.'),
      N(5, 'Holds the value at left in held.', 'The next line overwrites arr[left], and its old value is still needed.', 'A plain copy of one number.', 'A destructuring swap [a, b] = [b, a] hides this helper.', 'The first move of a swap.'),
      N(6, 'Copies the value at right into position left.', 'After the swap, the left slot holds the old right value.', 'Index assignment changes the caller\'s array directly.', 'Writing into a new array would not change the caller\'s array.', 'Writing in place.'),
      N(7, 'Copies the held old left value into position right.', 'This completes the swap of the pair.', 'held kept the value that line 6 overwrote.', 'Copying arr[left] here would copy the new value back by mistake.', 'Finishing a swap from a saved copy.'),
      N(8, 'Moves left one step towards the middle.', 'Its pair is done; the next pair is one step inside.', 'left++ adds one to the index.', 'Moving only one pointer would pair the wrong elements.', 'Advancing two pointers together.'),
      N(9, 'Moves right one step towards the middle.', 'Its pair is done; the next pair is one step inside.', 'right-- takes one from the index.', 'Moving only one pointer would pair the wrong elements.', 'Advancing two pointers together.'),
      N(11, 'Returns arr, now reversed in place.', 'The original returns nothing; returning arr here only lets the playground show it.', 'The same array object that came in is handed back.', 'Returning a new array would defeat the purpose of the exercise.', 'Showing the effect of an in-place change.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'About n / 2 swaps of three assignments each, and only two indices plus one held value.' },
  },
  teaching: {
    statement: 'A function receives an array of whole numbers by reference and returns nothing. Make it reverse the array in place: when the function ends, the caller\'s own array must hold the same values in the opposite order.',
    inputFormat: 'arr: 1 to 10 whole numbers from 1 to 100000.',
    outputFormat: 'The array after the call, values separated by spaces.',
    intuition: 'Passing by reference means the function works on the caller\'s array, not a copy, so writing into it is visible outside. Reversing is just swapping the first with the last, the second with the second last, and so on until the middle.',
    bruteForce: 'Build a reversed copy in a helper array, then copy it back over the original: O(n) time and O(n) extra space.',
    optimal: 'Two pointers from both ends, swapping and stepping inwards until they meet: O(n) time and O(1) extra space.',
    edgeCases: ['A single element: nothing to swap, the array is unchanged.', 'An even length: every element moves.', 'An odd length: the middle element stays where it is.', 'Repeated values: the order still reverses even if some positions look unchanged.'],
    mistakes: ['Assigning a new array to the parameter (arr = reversed) instead of writing into it; the caller sees no change.', 'Looping the swap over the whole array, which swaps every pair twice and restores the original.', 'Losing a value by overwriting arr[left] before saving it.'],
    hints: ['If the function writes arr[0] = 5, does the caller see it? What if it writes arr = [5]?', 'Which element should the first one trade places with, and when can you stop?'],
    interview: 'Explain the difference between changing the object a reference points to and rebinding the parameter. Then give the two-pointer swap and mention std::reverse (C++) or list.reverse() (Python).',
  },
  examples: [
    { name: 'Even length', raw: { arr: '4 8 15 16 23 42' }, why: 'Three swaps: every element moves, giving 42 23 16 15 8 4.' },
    { name: 'Odd length', raw: { arr: '7 1 9 3 5' }, why: 'The middle 9 stays in place; the outer pairs swap.' },
    { name: 'Single element', raw: { arr: '100000' }, why: 'The smallest case: the loop never runs and the array is unchanged.' },
    { name: 'Repeats', raw: { arr: '2 2 6 2' }, why: 'Equal values still swap; the result is 2 6 2 2.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? 1 : randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 9 : 100000;
    return { arr: Array.from({ length: n }, (): number => randInt(rand, 1, hi)).join(' ') };
  },
});
