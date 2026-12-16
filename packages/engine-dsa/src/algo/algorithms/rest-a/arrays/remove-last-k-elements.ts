import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage, nums as asNums, type Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const TITLE = 'Remove Last K Elements';
const MAX = 10;

function at(v: Vars, name: string): number | null {
  const x = v[name];
  return typeof x === 'number' ? x : null;
}

export const removeLastKElements = problem<In, number[]>({
  id: 'remove-last-k-elements',
  title: TITLE,
  source: restCredit(1441, TITLE, [tufPage('remove-last-k-elements', TITLE)]),
  family: 'array',
  catalogueIds: ['t1441'],
  fields: [
    { name: 'nums', label: 'nums', hint: `1 to ${S(MAX)} whole numbers from -50 to 50, separated by commas or spaces.` },
    { name: 'k', label: 'k', hint: 'How many values to remove from the end: 0 up to the length of nums.' },
  ],
  limits: `1 to ${S(MAX)} numbers, each from -50 to 50, and 0 ≤ k ≤ length. (The original allows up to 100,000 numbers from -100,000 to 100,000; the small limits keep every step readable.)`,
  parse(raw): Parsed<In> {
    const list = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: -50, hi: 50 });
    if (!list.ok) return list;
    const k = intValue(raw['k'], 'k', 0, list.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { nums: list.input.map((x): number => (x === 0 ? 0 : x)), k: k.input } };
  },
  oracle({ nums, k }) {
    return nums.slice(0, nums.length - k);
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: (v) => arrayViz(asNums(v['nums']), {}),
  brute: {
    name: 'Copy the first n − k values into a new list',
    idea: 'The values that survive are exactly the first n − k. Make an empty list and copy them across one by one, then return the new list. Simple and safe, but it touches every kept value and needs a second list as large as the answer.',
    watch: ['out', 'keep', 'i'],
    pic: (v, input) => {
      const i = at(v, 'i');
      const keep = at(v, 'keep') ?? input.nums.length;
      const marks: Record<string, number> = {};
      if (i !== null) marks['i'] = i;
      const range: [number, number] | null = keep > 0 ? [0, keep - 1] : null;
      return arrayViz(input.nums, { marks, highlight: i !== null && i < input.nums.length ? [i] : [], settled: asNums(v['out']).map((_, j): number => j), range });
    },
    listing: `function solve({ nums, k }) {
  const out = [];
  const keep = nums.length - k;
  for (let i = 0; i < keep; i++) {
    out.push(nums[i]);
  }
  return out;
}`,
    notes: [
      solveNote(
        'returns nums without its last k values, in a brand-new list',
        'nums, the list, and k, how many values to drop from its end',
        'A plain function: the answer is a prefix of the list, so one copy pass builds it.',
        'Trimming a history, log or undo stack down to its oldest entries.',
      ),
      N(2, 'Starts an empty list that will hold the answer.', 'This approach builds a new list instead of changing the old one.', 'An empty array literal; push will grow it.', 'new Array(keep) would reserve the size up front, but empty slots read badly.', 'Building a filtered or shortened copy of a list.'),
      N(3, 'Works out how many values survive: n − k.', 'Removing k values from the end leaves exactly the first n − k.', 'Subtracts k from the length of nums once, before the loop.', 'Recomputing nums.length - k in the loop test works too, only less clearly.', 'Turning "drop from the end" into "keep a prefix".'),
      N(4, 'Visits each index i of the part that survives.', 'Every kept value has to be copied, and only those.', 'i runs from 0 up to keep − 1; when k = n the loop never runs.', 'slice(0, keep) does this copy in one library call.', 'Copying a prefix of a list.'),
      N(5, 'Copies the value at i to the end of the answer.', 'Kept values must stay in their original order.', 'push appends nums[i], so out grows left to right.', 'Writing out[i] = nums[i] gives the same list.', 'Appending in order while building a result.'),
      N(7, 'Returns the new list of the first n − k values.', 'All kept values have been copied, in order.', 'The array built by the loop is returned; nums itself is unchanged.', 'Returning nums after cutting it is the in-place idea of the optimal approach.', 'Ending a copy-based transformation.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each of the n − k kept values is copied once into a second list that can be almost as long as the input.' },
  },
  optimal: {
    name: 'Pop k values off the end, in place',
    idea: 'Removing from the end of an array is cheap: nothing has to shift. So drop the last value k times on the list itself and return it. Only the k removed values are touched, and no second list is made.',
    watch: ['nums', 'r'],
    pic: (v) => {
      const arr = asNums(v['nums']);
      const r = at(v, 'r');
      const range: [number, number] | null = arr.length > 0 ? [0, arr.length - 1] : null;
      return arrayViz(arr, { marks: r === null || arr.length === 0 ? {} : { end: arr.length - 1 }, highlight: arr.length > 0 && r !== null ? [arr.length - 1] : [], range });
    },
    listing: `function solve({ nums, k }) {
  for (let r = 0; r < k; r++) {
    nums.pop();
  }
  return nums;
}`,
    notes: [
      N(1, 'Declares solve, which removes the last k values of nums in place and returns it.', 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured into nums and k; solve gets its own copy of nums and edits that list directly.', 'Working in place, as the original signature with a list passed by reference suggests, avoids a second list.', 'Shrinking a list that the caller handed over for editing.'),
      N(2, 'Repeats the removal k times, counting with r.', 'Exactly k values have to leave the end of the list.', 'r goes from 0 to k − 1; when k = 0 the loop body never runs.', 'Setting nums.length = nums.length - k (resize in C++) does all k removals in one statement.', 'Repeating an action a known number of times.'),
      N(3, 'Removes the current last value of the list.', 'Removing from the end moves no other value, so each removal is constant time.', 'pop() deletes the last element and shortens the array by one.', 'splice at the front would shift every value, which is why the end is the cheap side.', 'Stack-like removal from the back of an array.'),
      N(5, 'Returns the same list, now k values shorter.', 'The task asks for the modified list; what is left is the first n − k values in order.', 'Returns the array that was edited in place.', 'Returning a fresh copy would give the same values but waste memory.', 'Ending an in-place edit.'),
    ],
    complexity: { time: 'O(k)', space: 'O(1)', reason: 'Each of the k pops is constant time because nothing shifts, and no extra list is created.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers nums of length n and a whole number k between 0 and n. Remove the last k values from the list and return what is left, keeping the remaining values in their original order.',
    inputFormat: 'nums: a list of whole numbers (may be negative). k: a whole number from 0 to the length of nums.',
    outputFormat: 'The shortened list, written as [a, b, …]; [] when every value was removed.',
    intuition: 'Dropping k values from the end leaves the first n − k values untouched. And the end of an array is the cheap place to remove from, because no value after it has to move.',
    bruteForce: 'Build a new list and copy the first n − k values into it. O(n) time and O(n) extra space.',
    optimal: 'Pop the last value k times on the list itself (or set its length to n − k in one step). O(k) time, O(1) extra space.',
    edgeCases: ['k = 0: nothing is removed and the list comes back as it was.', 'k = n: every value is removed and the answer is the empty list [].', 'n = 1, the smallest list, with k either 0 or 1.', 'Negative values are kept or removed by position only; their sign does not matter.'],
    mistakes: ['Removing from the front instead of the back, which keeps the wrong values.', 'An off-by-one in the copy loop (i <= n − k) that keeps one value too many.', 'Assuming k is at least 1 and failing when k = 0, or reading past the start when k = n.'],
    hints: ['Which values survive when the last k are removed?', 'Which end of an array can lose a value without moving the others?'],
    interview: 'A warm-up. Ask whether to change the list in place or return a new one. In C++ nums.resize(n - k) or k calls to pop_back() is the expected answer; mention that removing from the back costs nothing per value while removing from the front shifts the rest.',
  },
  examples: [
    { name: 'Drop the last two', raw: { nums: '4, -7, 9, 2, 5', k: '2' }, why: 'A typical case with a negative value: the first three values survive.' },
    { name: 'Remove nothing', raw: { nums: '3, 8, -1', k: '0' }, why: 'k = 0: the optimal pops nothing, and the brute copies every value.' },
    { name: 'Remove everything', raw: { nums: '6, 1, 6', k: '3' }, why: 'k = n: the brute copies nothing and the answer is the empty list.' },
    { name: 'Smallest list', raw: { nums: '-5', k: '1' }, why: 'n = 1 with its only value removed.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : MAX);
    const list = Array.from({ length: n }, (): number => randInt(rand, -50, 50));
    return { nums: list.join(', '), k: String(randInt(rand, 0, n)) };
  },
});
