import type { Parsed } from '../../../types.js';
import { N, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the average (mean) of all the numbers, as a decimal',
  'nums',
  'A plain function is enough: the numbers are only read and one value comes back.',
  'Summaries of any list: the mean score, price or temperature.',
);

export const averageOfAllElementsInAnArray = problem<In, number>({
  id: 'average-of-all-elements-in-an-array',
  title: 'Average of All Elements in an Array',
  source: restCredit(852, 'Average of All Elements in an Array', [tufPage('average-of-all-elements-in-an-array', 'Average of All Elements in an Array')]),
  family: 'array',
  catalogueIds: ['t0852'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 100, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each 1–100. (The original allows up to 100 numbers.) The answer is shown with 5 decimal places.',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    return nums.reduce((s, x) => s + x, 0) / nums.length;
  },
  format: (o) => o.toFixed(5),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    const done = typeof v['i'] === 'number' ? Math.min(v['i'], input.nums.length) : 0;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range: done > 0 ? [0, done - 1] : null });
  },
  brute: {
    name: 'Divide each number, then add the shares',
    idea: 'Each number contributes nums[i] / n to the mean, so add up those shares one by one. It is already a single pass, so the gain from the optimal version is small: it does one division instead of n, and it avoids adding up n rounded fractions.',
    watch: ['n', 'i', 'avg'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let avg = 0;
  for (let i = 0; i < n; i++) {
    avg += nums[i] / n;
  }
  return avg;
}`,
    notes: [
      header,
      N(2, 'Names the count of numbers n.', 'Every share is a number divided by n.', 'A plain read of nums.length.', 'Reading nums.length in the loop works the same.', 'Naming the divisor of a mean.'),
      N(3, 'Starts the running average at 0.', 'No share has been added yet.', 'avg is a decimal that grows by one share per step.', 'Starting from nums[0] / n would need the loop to skip index 0.', 'Accumulating a total from zero.'),
      N(4, 'Visits every index i of the list.', 'Every number contributes its share to the mean.', 'i runs from 0 to n - 1.', 'A for...of loop over values is just as good here.', 'A single pass over a list.'),
      N(5, 'Adds this number\'s share, nums[i] / n.', 'The mean is the sum of the shares nums[i] / n.', 'One division per number; each result may be rounded slightly.', 'Summing first and dividing once does fewer divisions and less rounding.', 'Spreading a division over the terms of a sum.'),
      N(7, 'Returns the average built from the shares.', 'All n shares have been added, so avg is the mean.', 'The caller shows it with 5 decimal places.', 'Rounding here instead would mix display with the calculation.', 'The end of an accumulating pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass with one division and one addition per number; only the running value is kept.' },
  },
  optimal: {
    name: 'Add up the whole numbers, divide once',
    idea: 'Add the whole numbers exactly (no rounding can happen in a sum of small integers), then divide the total by the count once at the end. Same O(n) as the brute force, but one division and an exact total.',
    watch: ['x', 'sum'],
    listing: `function solve({ nums }) {
  let sum = 0;
  for (const x of nums) {
    sum += x;
  }
  return sum / nums.length;
}`,
    notes: [
      header,
      N(2, 'Starts the total at 0.', 'The mean is the total divided by the count.', 'sum stays a whole number, so it is exact.', 'nums.reduce((s, x) => s + x, 0) gives the same total in one line.', 'Accumulating a sum.'),
      N(3, 'Visits every number x once.', 'Every number belongs in the total.', 'A for...of loop reads the values without indices.', 'An index loop works equally well.', 'A single pass over a list.'),
      N(4, 'Adds x to the total.', 'After the loop, sum holds every number added together.', 'Whole-number addition, with no rounding at all.', 'Nothing simpler keeps a running total.', 'Accumulating a sum.'),
      N(6, 'Divides the total by the count and returns the mean.', 'The average is defined as the sum divided by how many numbers there are.', 'One division at the very end; JavaScript numbers keep the decimals.', 'Integer division would drop the fraction, which a mean must keep.', 'Turning a total into a mean.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass adds the n numbers and a single division follows; only the total is kept.' },
  },
  teaching: {
    statement: 'Given a list of whole numbers, return their average: the sum of all the numbers divided by how many there are. The result may have a fractional part, so return it as a decimal.',
    inputFormat: 'nums: a list of 1 or more whole numbers from 1 to 100.',
    outputFormat: 'One decimal number, shown here with 5 digits after the point.',
    intuition: 'The average is total ÷ count. Keep the total as an exact whole number and divide once at the end.',
    bruteForce: 'Divide every number by n and add the shares: O(n) time, O(1) memory, but n divisions and n small rounding errors.',
    optimal: 'Sum exactly, then divide once: O(n) time, O(1) memory. The gain over the brute force is small: fewer divisions and no rounding drift.',
    edgeCases: ['A single number → the average is that number.', 'A total that does not divide evenly (like 10, 20, 25 → 18.33333) needs a decimal result.', 'All numbers equal → the average equals each of them.'],
    mistakes: ['Using integer division (in C++ or Java, int / int), which drops the fraction.', 'Dividing by n - 1 or by the last index instead of by the count.', 'In other languages, summing very long lists in a small integer type that overflows.'],
    hints: ['What two numbers do you need to compute an average?', 'Why is it safer to divide once at the end than once per number?'],
    interview: 'Ask about the return type and precision. State sum ÷ count, mention integer division and overflow pitfalls in typed languages, and check a single-element list.',
  },
  examples: [
    { name: 'One to nine', raw: { nums: '1, 2, 3, 4, 5, 6, 7, 8, 9' }, why: 'The total is 45 over 9 numbers: exactly 5.' },
    { name: 'A fractional mean', raw: { nums: '10, 20, 25' }, why: '55 / 3 = 18.33333…, so the answer keeps its decimals.' },
    { name: 'Single number', raw: { nums: '7' }, why: 'The smallest case: the average of one number is the number itself.' },
    { name: 'Half', raw: { nums: '1, 2' }, why: '3 / 2 = 1.5: integer division would wrongly give 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 10 : 100;
    return { nums: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
});
