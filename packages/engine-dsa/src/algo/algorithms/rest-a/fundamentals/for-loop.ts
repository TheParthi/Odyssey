import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, page, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly low: number;
  readonly high: number;
}

const header = solveNote(
  'adds up every whole number from low to high, both ends included, and returns the total',
  'low and high',
  'A plain function is enough: two numbers go in and one total comes out.',
  'Any running total over a range of counters: sums, scores, prices by index.',
);

/** The variables as labelled boxes; an empty box has not been set yet. */
function boxes(v: Vars, names: ReadonlyArray<string>, input: In): Viz {
  const value = (n: string): unknown => (v[n] !== undefined ? v[n] : (input as unknown as Record<string, unknown>)[n]);
  const cells = names.map((n) => [typeof value(n) === 'number' ? S(value(n)) : '']);
  return gridViz(cells, {
    rowLabels: [...names],
    colLabels: ['value'],
    tones: names.map((n) => [typeof v[n] === 'number' ? ('on' as const) : typeof value(n) === 'number' ? ('plain' as const) : ('muted' as const)]),
    depsLabel: 'each box is one variable; an empty box has not been set yet',
  });
}

export const forLoop = problem<In, number>({
  id: 'for-loop',
  title: 'For Loop',
  source: restCredit(1222, 'For Loop', [tufPage('for-loop', 'For Loop'), page('GeeksforGeeks Practice: a loops exercise (listed as a match; title differs)', 'https://www.geeksforgeeks.org/problems/java-loops-set-11726/1', 'related')]),
  family: 'math',
  catalogueIds: ['t1222'],
  fields: [
    { name: 'low', label: 'low', hint: 'First number of the range, 0 to 100.' },
    { name: 'high', label: 'high', hint: 'Last number of the range, low to 100.' },
  ],
  limits: '0 <= low <= high <= 100, the same as the original.',
  parse(raw): Parsed<In> {
    const low = intValue(raw['low'], 'low', 0, 100);
    if (!low.ok) return low;
    const high = intValue(raw['high'], 'high', low.input, 100);
    if (!high.ok) return high;
    return { ok: true, input: { low: low.input, high: high.input } };
  },
  oracle({ low, high }) {
    const upTo = (n: number): number => Array.from({ length: n + 1 }, (_, k): number => k).reduce((a, b) => a + b, 0);
    return upTo(high) - (low === 0 ? 0 : upTo(low - 1));
  },
  format: (o) => S(o),
  pic(v, input) {
    return boxes(v, ['low', 'high', 'i', 'sum'], input);
  },
  brute: {
    name: 'A counting for loop',
    idea: 'Start a total at 0 and let a for loop walk i from low to high, adding each i to the total. It does exactly what the statement says, one addition per number in the range.',
    watch: ['sum', 'i'],
    listing: `function solve({ low, high }) {
  let sum = 0;
  for (let i = low; i <= high; i++) {
    sum += i;
  }
  return sum;
}`,
    notes: [
      header,
      N(2, 'Starts the running total, sum, at 0.', 'Nothing has been added yet, and 0 changes no sum.', 'let, because the loop below keeps changing it.', 'Starting at low and looping from low + 1 works but makes low == high a special case.', 'Setting up an accumulator before a loop.'),
      N(3, 'Walks i from low up to high, both included.', 'Every number in the range must be added exactly once.', 'i <= high (not <) keeps the last number; i++ moves one step each pass.', 'A while loop with a manual i++ does the same in more lines.', 'Counting loops over a known range.'),
      N(4, 'Adds the current number i to sum.', 'The total must include every number of the range.', 'sum += i is short for sum = sum + i.', 'Collecting the numbers in an array and summing later wastes memory.', 'Accumulating inside a loop.'),
      N(6, 'Returns the finished total, sum.', 'The loop has added every number from low to high.', 'The function hands the number back to its caller.', 'Printing inside the function would make it harder to test.', 'Returning a computed result.'),
    ],
    complexity: { time: 'O(high - low + 1)', space: 'O(1)', reason: 'One pass of the loop per number in the range, and only two number variables are kept.' },
  },
  optimal: {
    name: 'The pairing formula',
    idea: 'Pair the first number with the last, the second with the second last, and so on: every pair adds up to low + high. There are (high - low + 1) numbers, so the total is (low + high) × count / 2, found without a loop.',
    watch: ['count', 'sum'],
    listing: `function solve({ low, high }) {
  const count = high - low + 1;
  const sum = (low + high) * count / 2;
  return sum;
}`,
    notes: [
      header,
      N(2, 'Counts the numbers in the range, count.', 'The formula needs how many numbers are added.', 'high - low counts the gaps; + 1 adds back the first number.', 'Forgetting the + 1 is the classic off-by-one error.', 'Counting the members of an inclusive range.'),
      N(3, 'Computes the total from the pairing formula.', 'Each first-and-last pair adds to low + high, and there are count / 2 such pairs.', '(low + high) × count is always even, so the division by 2 is exact.', 'Dividing before multiplying could leave a fraction for an odd count.', 'Sums of arithmetic sequences.'),
      N(4, 'Returns the total, sum.', 'It equals the sum the loop would build, with no loop at all.', 'The function hands the number back to its caller.', 'Printing inside the function would make it harder to test.', 'Returning a computed result.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Three arithmetic steps whatever the range is, and two number variables.' },
  },
  teaching: {
    statement: 'You are given two whole numbers low and high with low not greater than high. Return the sum of every whole number from low to high, counting both ends.',
    inputFormat: 'low: a whole number from 0 to 100. high: a whole number from low to 100.',
    outputFormat: 'One whole number: the total.',
    intuition: 'This is the exercise for a for loop: a counter visits each number in turn and a running total collects it. Once that works, notice that the numbers form an evenly spaced sequence, which has a closed formula.',
    bruteForce: 'A for loop from low to high adding each number to a running total: O(high - low + 1) time.',
    optimal: 'Use (low + high) × (high - low + 1) / 2: O(1) time, no loop.',
    edgeCases: ['low equals high: the answer is that one number.', 'low = high = 0: the answer is 0.', 'The full range 0 to 100: the answer is 5050.'],
    mistakes: ['Writing i < high and missing the last number.', 'Forgetting the + 1 when counting the numbers in the range.', 'Starting the total at low and then adding low again in the loop.'],
    hints: ['Which loop condition keeps high inside the range?', 'What do the first and last numbers add up to? And the second and second last?'],
    interview: 'A warm-up: write the loop correctly (inclusive bound), then mention the formula and that for large ranges the product may need a 64-bit type.',
  },
  examples: [
    { name: 'Short range', raw: { low: '2', high: '6' }, why: '2 + 3 + 4 + 5 + 6 = 20.' },
    { name: 'Both zero', raw: { low: '0', high: '0' }, why: 'The edge case where low and high are both 0: the total is 0.' },
    { name: 'One number', raw: { low: '7', high: '7' }, why: 'low equals high, so the range holds just 7.' },
    { name: 'Full range', raw: { low: '0', high: '100' }, why: 'The widest allowed range: 0 + 1 + … + 100 = 5050.' },
  ],
  generate(rand) {
    const low = rand() < 0.1 ? 0 : randInt(rand, 0, 100);
    const high = rand() < 0.1 ? low : randInt(rand, low, Math.min(100, low + 40));
    return { low: S(low), high: S(high) };
  },
});
