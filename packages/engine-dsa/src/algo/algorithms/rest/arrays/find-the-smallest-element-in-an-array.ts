import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly arr: number[];
}

const header = solveNote(
  'returns the smallest value in the list',
  'arr',
  'A plain function is enough: the list is only read and one value comes back.',
  'Finding the cheapest price, the lowest reading or the earliest time in a list.',
);

export const findTheSmallestElementInAnArray = problem<In, number>({
  id: 'find-the-smallest-element-in-an-array',
  title: 'Find the Smallest Element in an Array',
  source: restCredit(952, 'Find the Smallest Element in an Array', [tufPage('find-the-smallest-element-in-an-array', 'Find the Smallest Element in an Array')]),
  family: 'array',
  catalogueIds: ['t0952'],
  fields: [{ name: 'arr', label: 'Numbers', hint: 'Whole numbers from -1000000000 to 1000000000, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each from -10^9 to 10^9. (The original allows up to 100,000 numbers in the same range.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: 10, lo: -1_000_000_000, hi: 1_000_000_000 });
    if (!a.ok) return a;
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    return Math.min(...arr);
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['a'])) return arrayViz(v['a'] as number[], { highlight: [0], marks: { min: 0 } });
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.arr.length) marks['i'] = v['i'];
    const m = typeof v['min'] === 'number' ? input.arr.indexOf(v['min']) : -1;
    return arrayViz(input.arr, { marks, highlight: Object.values(marks), settled: m >= 0 ? [m] : [] });
  },
  brute: {
    name: 'Sort a copy, take the first',
    idea: 'Sort a copy of the list from small to large; the smallest value ends up first. It is short and obviously right, but sorting puts every value in order when only one is needed, costing O(n log n) instead of O(n).',
    watch: ['a'],
    listing: `function solve({ arr }) {
  const a = arr.slice().sort((x, y) => x - y);
  return a[0];
}`,
    notes: [
      header,
      N(2, 'Makes a copy of the list sorted from smallest to largest, a.', 'After sorting, the smallest value sits at index 0.', 'slice copies the list; sort with x - y compares numbers by value.', 'The default sort orders numbers as text, so -5 and 10 could end up wrong.', 'Using a sort when an ordered list makes the answer obvious.'),
      N(3, 'Returns the first value of the sorted copy.', 'Sorted order puts the smallest value first.', 'a[0] always exists because the list has at least one number.', 'a[a.length - 1] would give the largest instead.', 'Reading an extreme from a sorted list.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting n values costs O(n log n) comparisons, and the sorted copy takes O(n) memory.' },
  },
  optimal: {
    name: 'One pass, keep the smallest so far',
    idea: 'Start with the first value as the smallest seen, then look at each other value once and keep it if it is smaller. Each value is read once: O(n) time and no copy.',
    watch: ['min', 'i'],
    listing: `function solve({ arr }) {
  let min = arr[0];
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] < min) {
      min = arr[i];
    }
  }
  return min;
}`,
    notes: [
      header,
      N(2, 'Takes the first value as the smallest seen so far, min.', 'The list has at least one value, so arr[0] is a real candidate.', 'min starts as arr[0]; the loop below starts at index 1.', 'Starting at Infinity also works and lets the loop start at 0.', 'Seeding a running minimum with a real value.'),
      N(3, 'Visits every remaining index i.', 'Any later value could be smaller than the current min.', 'i runs from 1 to the last index.', 'A for...of loop over arr.slice(1) works but copies the list.', 'A single pass with a running result.'),
      N(4, 'Checks whether arr[i] is smaller than the smallest so far.', 'Only a smaller value can change the answer.', 'A strict < keeps the first of several equal minimums.', 'Writing min = Math.min(min, arr[i]) does the same without an if.', 'Comparing a candidate with the running best.'),
      N(5, 'Records arr[i] as the new smallest value.', 'It beats every value seen so far.', 'A plain assignment over the old min.', 'Storing the index too would answer "where is the smallest?".', 'Updating a running minimum.'),
      N(8, 'Returns the smallest value found.', 'Every value has been compared, so min is the answer.', 'min holds a value from the list, never a placeholder.', 'Returning its index would answer a different question.', 'The end of a single-pass scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each of the n values is compared once with the running minimum; only that one value is kept.' },
  },
  teaching: {
    statement: 'Given a non-empty list of whole numbers, return the smallest value in it. Values may be negative and may repeat.',
    inputFormat: 'arr: a list of 1 or more whole numbers from -10^9 to 10^9.',
    outputFormat: 'One number: the smallest value.',
    intuition: 'You do not need the whole list in order, only the smallest value. Keep one "smallest so far" and let each value challenge it once.',
    bruteForce: 'Sort a copy and take the first value: O(n log n) time, O(n) memory.',
    optimal: 'A single pass with a running minimum: O(n) time, O(1) memory.',
    edgeCases: ['A single value → it is the smallest.', 'Negative values are allowed → the answer can be below 0; and when every value is positive, a minimum started at 0 would wrongly stay 0.', 'The smallest value appears more than once → return it once.', 'Values near ±10^9 → compare them directly; no sums are involved, so nothing overflows.', 'With 100,000 values a pass is instant, while comparing every pair (n²) would be far too slow.'],
    mistakes: ['Starting the minimum at 0, which is wrong when every value is positive.', 'Sorting with the default text order, which puts 10 before 9.', 'Returning the index when the value is asked for.'],
    hints: ['What is the least you need to remember while reading the list from left to right?', 'What should the running minimum start as, so that it is always a real candidate?'],
    interview: 'Mention that sorting works but does more than needed, then give the O(n) running-minimum scan and the right starting value.',
  },
  examples: [
    { name: 'Repeated negative minimum', raw: { arr: '4, -7, 9, -7, 2' }, why: 'The smallest value -7 appears twice; the answer is -7.' },
    { name: 'Single value', raw: { arr: '42' }, why: 'The smallest case: the only value is the answer.' },
    { name: 'Smallest comes first', raw: { arr: '5, 6, 7' }, why: 'The starting value is never beaten.' },
    { name: 'Extreme values', raw: { arr: '1000000000, -1000000000, 0' }, why: 'Values at both ends of the allowed range.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.6 ? 20 : 1_000_000_000;
    return { arr: Array.from({ length: n }, () => randInt(rand, -hi, hi)).join(', ') };
  },
});
