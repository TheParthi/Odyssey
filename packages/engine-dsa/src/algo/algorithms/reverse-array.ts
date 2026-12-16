import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { tufCredit } from './sources.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  let left = 0;
  let right = nums.length - 1;
  while (left < right) {
    [nums[left], nums[right]] = [nums[right], nums[left]];
    left++;
    right--;
  }
  return nums;
}`;

const bruteListing = `function solve({ nums }) {
  const copy = [];
  for (let i = nums.length - 1; i >= 0; i--) {
    copy.push(nums[i]);
  }
  for (let i = 0; i < nums.length; i++) {
    nums[i] = copy[i];
  }
  return nums;
}`;

const brute: Approach<In, number[]> = {
  key: 'brute',
  name: 'Copy it backwards, then copy it back',
  idea: 'Read the array from the end into a second array, then write that array back over the original. Simple and correct, but it needs a second array as long as the input.',
  listing: bruteListing,
  syntaxLines: [5, 8, 10],
  notes: [
    { line: 1, what: 'Declares the function; it reverses the array it is given.', why: 'The tests and the playground call solve with the list.', how: 'The same array object is changed and returned.', choice: 'Returning the copy directly would leave the input unchanged.', when: 'Whenever a reversed order is needed.' },
    { line: 2, what: 'Starts an empty helper array.', why: 'The reversed order is built here first.', how: 'An array literal that grows in the first loop.', choice: 'Swapping in place needs no helper (the optimal approach).', when: 'Building a reversed copy.' },
    { line: 3, what: 'Walks the array from the last index down to 0.', why: 'Reading backwards produces the reversed order.', how: 'i starts at length − 1 and counts down.', choice: 'Unshifting onto the front while reading forwards is O(n²).', when: 'Any backwards traversal.' },
    { line: 4, what: 'Appends the element at i to the copy.', why: 'The copy ends up holding the reverse.', how: 'push adds at the end of the copy.', choice: 'Nothing simpler fits here.', when: 'Building a list in order.' },
    { line: 6, what: 'Walks the original positions from the front.', why: 'The input itself must end up reversed.', how: 'A counting loop over every index.', choice: 'Returning the copy instead would not change the input in place.', when: 'Copying one array over another.' },
    { line: 7, what: 'Overwrites position i with the reversed value.', why: 'Copies the reversed order back into the input.', how: 'A plain assignment into the array.', choice: 'Nothing simpler fits here.', when: 'Copying data back into place.' },
    { line: 9, what: 'Returns the reversed array.', why: 'Every position has been overwritten.', how: 'The same object the caller passed in.', choice: 'Returning nothing is the C-style alternative.', when: 'The end of an in-place transform.' },
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes over n elements and a helper array of n elements.' },
  run({ nums: input }, t) {
    const a = [...input];
    const copy: number[] = [];
    t.emit('copy', 2, 'The helper array starts empty.', arrayViz(a), [['copy', []]]);
    for (let i = a.length - 1; i >= 0; i--) {
      t.emit('back', 3, `i = ${String(i)}: read from the back.`, arrayViz(a, { marks: { i }, highlight: [i] }), [['i', i]]);
      copy.push(a[i] ?? 0);
      t.emit('push', 4, `Append ${String(a[i])}: copy is [${copy.join(', ')}].`, arrayViz(a, { marks: { i }, highlight: [i] }), [['copy', [...copy]]]);
    }
    for (let i = 0; i < a.length; i++) {
      t.emit('front', 6, `i = ${String(i)}: write position ${String(i)} back.`, arrayViz(a, { marks: { i }, settled: Array.from({ length: i }, (_, k) => k) }), [['i', i]]);
      a[i] = copy[i] ?? 0;
      t.emit('write', 7, `nums[${String(i)}] = ${String(a[i])}.`, arrayViz(a, { marks: { i }, highlight: [i], settled: Array.from({ length: i + 1 }, (_, k) => k) }), [['nums', [...a]]]);
    }
    t.emit('done', 9, `The array is reversed: [${a.join(', ')}].`, arrayViz(a, { settled: a.map((_, k) => k) }), []);
    return a;
  },
};

const settledOf = (n: number, left: number, right: number): number[] =>
  Array.from({ length: n }, (_, k) => k).filter((k) => k < left || k > right);

export const reverseArray: AlgorithmDef<In, number[]> = {
  id: 'reverse-array',
  title: 'Reverse an array in place',
  source: tufCredit(741, 'Reverse an array', 37),
  family: 'array',
  catalogueIds: ['t0741'],
  optimalName: 'Two pointers swapping inward',
  approaches: [brute],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers, commas between. Up to 16.' }],
  limits: '1–16 numbers, each from -99 to 99.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 16, lo: -99, hi: 99 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  run({ nums: input }, t) {
    const a = [...input];
    let left = 0;
    t.emit('left', 2, 'left starts at the first index.', arrayViz(a, { marks: { left } }), [['left', left]]);
    let right = a.length - 1;
    t.emit('right', 3, `right starts at the last index, ${String(right)}.`, arrayViz(a, { marks: { left, right } }), [['left', left], ['right', right]]);
    for (;;) {
      const go = left < right;
      t.emit('check', 4, go ? `left (${String(left)}) < right (${String(right)}): a pair is still out of place.` : left === right ? `left and right meet at index ${String(left)}: the middle element stays where it is. Done.` : 'left has passed right: every pair has been swapped. Done.', arrayViz(a, { marks: left < a.length && right >= 0 ? { left, right } : {}, range: go ? [left, right] : null, settled: settledOf(a.length, left, right) }), [['left', left], ['right', right]]);
      if (!go) break;
      const x = a[left] ?? 0;
      const y = a[right] ?? 0;
      a[left] = y;
      a[right] = x;
      t.emit('swap', 5, `Swap ${String(x)} and ${String(y)}: each is now where the other belonged.`, arrayViz(a, { marks: { left, right }, highlight: [left, right], settled: settledOf(a.length, left - 1, right + 1).concat([left, right]) }), [['left', left], ['right', right]]);
      left++;
      t.emit('step-left', 6, `left moves inward to ${String(left)}.`, arrayViz(a, { marks: { left, right }, settled: settledOf(a.length, left, right) }), [['left', left], ['right', right]]);
      right--;
      t.emit('step-right', 7, `right moves inward to ${String(right)}.`, arrayViz(a, { marks: { left, right }, settled: settledOf(a.length, left, right) }), [['left', left], ['right', right]]);
    }
    t.emit('done', 9, `The array is reversed: [${a.join(', ')}].`, arrayViz(a, { settled: a.map((_, k) => k) }), []);
    return a;
  },
  oracle({ nums }) {
    const out: number[] = [];
    for (let i = nums.length - 1; i >= 0; i--) out.push(nums[i] ?? 0);
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  listing,
  syntaxLines: [8, 10],
  notes: [
    { line: 1, what: 'Declares the function; it reverses the array it is given.', why: 'In-place reversal is the classic version: no second array.', how: 'The same array object is changed and returned.', choice: 'Returning a new reversed copy (`[...nums].reverse()`) is safer when the caller still needs the original.', when: 'Whenever memory is tight or the data is large.' },
    { line: 2, what: 'Points `left` at the first element.', why: 'The first element must end up last; `left` names the next slot to fix from the front.', how: 'An index, not a value.', choice: 'Two indices moving inward avoid computing `n - 1 - i` on every step; a single `i` up to n/2 is equivalent.', when: 'The two-pointer pattern from both ends.' },
    { line: 3, what: 'Points `right` at the last element.', why: 'Its partner in the first swap.', how: '`nums.length - 1` is the last valid index.', choice: 'Using `length` without `- 1` is the classic off-by-one: it points past the end.', when: 'Any scan from the back.' },
    { line: 4, what: 'Continues while the pointers have not met.', why: 'When they meet (odd length) the middle stays put; when they cross, every pair is done.', how: 'n/2 iterations, rounded down.', choice: '`<` rather than `<=`: swapping the middle with itself is harmless but wasted.', when: 'Every converging two-pointer loop.' },
    { line: 5, what: 'Swaps the two ends of the unreversed middle.', why: 'Each pair (i, n − 1 − i) must exchange places; this does one pair.', how: 'Destructuring builds a two-element array and assigns both slots at once.', choice: 'A temporary variable does the same in three lines and is what C or Java would use.', when: 'Any in-place exchange of two slots.' },
    { line: 6, what: 'Moves `left` one step right.', why: 'The front slot is now final.', how: 'left grows by one each iteration.', choice: 'Updating the pointers separately keeps each line one idea; `left++, right--` on one line is common too.', when: 'Shrinking a window from the left.' },
    { line: 7, what: 'Moves `right` one step left.', why: 'The back slot is now final.', how: 'right shrinks by one each iteration.', choice: 'Both pointers move every iteration because the reversal is symmetric.', when: 'Shrinking a window from the right.' },
    { line: 9, what: 'Returns the reversed array.', why: 'Every pair outside the meeting point has been swapped.', how: 'The same object the caller passed in.', choice: 'Returning it makes the function chainable; returning nothing is the C-style alternative.', when: 'End of an in-place transform.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'n/2 swaps, each constant time; two indices are the only extra memory.' },
  teaching: {
    statement: 'Reverse a list of whole numbers in place: the first becomes the last, the second becomes the second-last, and so on. Return the list.',
    inputFormat: 'A non-empty list of whole numbers.',
    outputFormat: 'The same numbers in reverse order.',
    intuition: 'Swap the outermost pair, then step both ends inward and repeat until they meet.',
    bruteForce: 'Build a new list by reading the old one backwards: O(n) time but O(n) extra memory.',
    optimal: 'Two pointers from both ends, swapping and moving inward: O(n) time, O(1) memory.',
    edgeCases: ['One element → unchanged.', 'Even length → every element moves.', 'Odd length → the middle stays put.'],
    mistakes: ['Looping i over the whole array and swapping with n − 1 − i, which reverses twice and restores the original.', 'Starting `right` at `length` instead of `length - 1`.'],
    hints: ['Where does the first element have to go?', 'After that swap, which part of the array is still unfixed?'],
    interview: 'Mention that a full-length loop undoes itself, and offer both in-place and copy versions with their trade-off.',
  },
  examples: [
    { name: 'Even length', raw: { nums: '1, 2, 3, 4, 5, 6' }, why: 'Every element moves; the pointers cross.' },
    { name: 'Odd length', raw: { nums: '10, 20, 30, 40, 50' }, why: 'The pointers meet on 30, which stays.' },
    { name: 'One element', raw: { nums: '7' }, why: 'The loop never runs.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 14);
    return { nums: Array.from({ length: n }, () => randInt(rand, -50, 50)).join(', ') };
  },
};
