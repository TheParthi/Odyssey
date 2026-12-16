import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the first number plus the last number of the list',
  'nums',
  'A plain function is enough: two values are read and their sum comes back.',
  'Reading both ends of a list, such as opening and closing prices.',
);

export const sumOfFirstLastElementInArray = problem<In, number>({
  id: 'sum-of-first-last-element-in-array',
  title: 'Sum of first last element in array',
  source: restCredit(1040, 'Sum of first last element in array', [tufPage('sum-of-first-last-element-in-array', 'Sum of first last element in array')]),
  family: 'array',
  catalogueIds: ['t1040'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -100 to 100, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each from -100 to 100. (The original allows up to 100 numbers.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -100, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const back = [...nums].reverse();
    return (nums[0] ?? 0) + (back[0] ?? 0);
  },
  format: (o) => S(o),
  pic(_v, input) {
    const n = input.nums.length;
    return arrayViz(input.nums, { marks: { first: 0, last: n - 1 }, highlight: n === 1 ? [0] : [0, n - 1] });
  },
  brute: {
    name: 'Walk to the end to find the last value',
    idea: 'Take the first value, then walk through the whole list, overwriting "last" with each value; when the walk ends, "last" holds the final one. Correct but it reads all n values to find one, O(n) instead of O(1). The gain is small for 100 values.',
    watch: ['first', 'x', 'last'],
    listing: `function solve({ nums }) {
  const first = nums[0];
  let last = nums[0];
  for (const x of nums) {
    last = x;
  }
  return first + last;
}`,
    notes: [
      header,
      N(2, 'Reads the first value into first.', 'The first value is one half of the answer.', 'Index 0 always exists because the list has at least one value.', 'nums.at(0) reads the same value.', 'Reading a fixed position of a list.'),
      N(3, 'Starts last at the first value as well.', 'With a single value, the first and the last are the same value.', 'The walk below overwrites it with every later value.', 'Starting at 0 also works, since the loop runs at least once.', 'Seeding a value that a loop will replace.'),
      N(4, 'Walks through every value x of the list.', 'Without using the length, the end is only known once the walk finishes.', 'A for...of loop visits the values in order.', 'Indexing nums[nums.length - 1] jumps straight there: the optimal idea.', 'Finding the end of a sequence by walking it.'),
      N(5, 'Overwrites last with the current value x.', 'When the walk ends, the most recent value is the final one.', 'A plain assignment on every step.', 'Only the final assignment matters; the others are wasted work.', 'Keeping the latest item of a stream.'),
      N(7, 'Returns first plus last.', 'That sum is exactly what the problem asks for.', 'With one value, it is that value counted twice.', 'Returning them separately is a different question.', 'Combining two read values.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'The walk touches all n values to reach the last one; only two values are kept.' },
  },
  optimal: {
    name: 'Index both ends directly',
    idea: 'An array knows its length, so the last value is at index length - 1. Read index 0 and index length - 1 and add them: constant time, no loop.',
    watch: [],
    listing: `function solve({ nums }) {
  return nums[0] + nums[nums.length - 1];
}`,
    notes: [
      header,
      N(2, 'Adds the value at index 0 and the value at the last index, and returns it.', 'Arrays allow jumping straight to any index, so no walk is needed.', 'The last index is nums.length - 1; with one value both reads hit index 0.', 'nums.at(-1) is a shorter way to read the last value.', 'Reading both ends of an array in O(1).'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Two direct index reads and one addition, whatever the length of the list.' },
  },
  teaching: {
    statement: 'Given a non-empty list of whole numbers, return the first number plus the last number. If the list has a single number, it is both the first and the last, so it is counted twice.',
    inputFormat: 'nums: a list of 1 or more whole numbers from -100 to 100.',
    outputFormat: 'One number: first + last.',
    intuition: 'An array gives direct access by index: the first value is at 0 and the last at length - 1.',
    bruteForce: 'Walk the list to find its last value, then add the first: O(n) time, O(1) memory.',
    optimal: 'Read index 0 and index length - 1 directly: O(1) time, O(1) memory.',
    edgeCases: ['A single value → it is added to itself (7 → 14).', 'Negative values → the sum can be negative.', 'Two values → simply their sum.'],
    mistakes: ['Using nums[nums.length] for the last value, which is one past the end.', 'Counting a single value only once.'],
    hints: ['Which index holds the last value of a list of length n?', 'What happens to your formula when n is 1?'],
    interview: 'A warm-up question: state the O(1) index formula and check it on a single-value list.',
  },
  examples: [
    { name: 'Several values', raw: { nums: '3, 9, -4, 12' }, why: 'First 3 plus last 12 gives 15.' },
    { name: 'Single value', raw: { nums: '7' }, why: 'The only value is both first and last: 7 + 7 = 14.' },
    { name: 'Negative ends', raw: { nums: '-100, 50, -30' }, why: '-100 + -30 = -130: negative values are allowed.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    return { nums: Array.from({ length: n }, () => randInt(rand, -100, 100)).join(', ') };
  },
});
