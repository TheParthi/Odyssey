import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

interface Out {
  readonly sum: number;
  readonly average: number;
}

const header = solveNote(
  'returns the sum of nums and their average (the sum divided by how many there are)',
  'nums',
  'A plain function is enough: the list is only read and two numbers come back.',
  'Summaries of a list: total and mean of marks, sales or readings.',
);

export const sumAndAverageOfAnArray = problem<In, Out>({
  id: 'sum-and-average-of-an-array',
  title: 'Sum and Average of an Array',
  source: restCredit(1403, 'Sum and Average of an Array', [tufPage('sum-and-average-of-an-array', 'Sum and Average of an Array')]),
  family: 'array',
  catalogueIds: ['t1403'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -1000 to 1000, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each -1000 to 1000. (The original allows up to 100 numbers; ten keep the running sum readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -1000, hi: 1000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const sum = nums.reduce((s, x) => s + x, 0);
    return { sum, average: sum / nums.length };
  },
  format: (o) => `sum ${S(o.sum)}, average ${o.average.toFixed(2)}`,
  pic(v, input) {
    const n = input.nums.length;
    const marks: Record<string, number> = {};
    for (const key of ['i', 'j']) {
      const x = v[key];
      if (typeof x === 'number' && x < n) marks[key] = x;
    }
    const at = Object.values(marks)[0];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range: at !== undefined && at > 0 ? [0, at - 1] : null });
  },
  brute: {
    name: 'Two separate passes, one per answer',
    idea: 'Treat the two answers as two unrelated jobs, as two separate functions would: one loop adds everything up for the sum, then a second loop adds everything up again so the average can be divided out. Correct and O(n), but every value is read twice. The saving from sharing the sum is only a factor of two.',
    watch: ['sum', 'i', 'again', 'j', 'average'],
    listing: `function solve({ nums }) {
  let sum = 0;
  for (let i = 0; i < nums.length; i++) {
    sum += nums[i];
  }
  let again = 0;
  for (let j = 0; j < nums.length; j++) {
    again += nums[j];
  }
  const average = again / nums.length;
  return { sum, average };
}`,
    notes: [
      header,
      N(2, 'Starts the sum at 0.', 'An empty total is 0, and each value is added to it.', 'A plain number that grows in the first loop.', 'Starting at nums[0] would need the loop to skip index 0.', 'Accumulating a sum.'),
      N(3, 'Visits each position i for the sum.', 'Every value counts towards the total.', 'i runs from 0 to the last index.', 'A for...of loop reads the values without indices.', 'The pass that computes the first answer.'),
      N(4, 'Adds nums[i] to the sum.', 'The sum is all the values added together, negatives included.', 'sum grows (or shrinks) by the value at i.', 'reduce gives the same total in one line.', 'Accumulating a sum.'),
      N(6, 'Starts a second, separate total for the average.', 'This version computes the average on its own, like a separate function would.', 'again will end equal to sum; nothing is shared between the passes.', 'Reusing sum directly is exactly the improvement in the other version.', 'Independent helper routines that repeat work.'),
      N(7, 'Visits each position j a second time.', 'The average needs the total, and this pass recomputes it.', 'j runs from 0 to the last index again.', 'Skipping this loop and using sum halves the reads.', 'A repeated pass over the same data.'),
      N(8, 'Adds nums[j] to the second total.', 'It rebuilds the same total the first loop already found.', 'again changes exactly as sum did.', 'Nothing about this line is wrong, it is just repeated work.', 'Accumulating a sum.'),
      N(10, 'Divides the second total by the count.', 'The average is the total shared equally over all the values.', 'JavaScript division keeps the fraction, so 11 / 4 is 2.75.', 'In C++ or Java, int / int would drop the fraction; cast to double first.', 'Turning a total into a mean.'),
      N(11, 'Returns the sum and the average together.', 'The problem asks for both numbers.', 'An object with two named fields; the average is shown with two decimals.', 'Returning an array [sum, average] works but names nothing.', 'Returning several results at once.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two passes of n additions each, 2n reads in all; only two totals and two counters are stored.' },
  },
  optimal: {
    name: 'One pass, reuse the sum',
    idea: 'Add the values up once; the average is that same sum divided by the count. Still O(n), but each value is read once instead of twice. The real points to get right are negatives and dividing without integer truncation.',
    watch: ['sum', 'x', 'average'],
    listing: `function solve({ nums }) {
  let sum = 0;
  for (const x of nums) {
    sum += x;
  }
  const average = sum / nums.length;
  return { sum, average };
}`,
    notes: [
      header,
      N(2, 'Starts the sum at 0.', 'An empty total is 0, and each value is added to it.', 'A plain number that grows in the loop.', 'nums.reduce((s, x) => s + x, 0) gives the same total.', 'Accumulating a sum.'),
      N(3, 'Visits each value x once.', 'Every value counts towards the total.', 'A for...of loop reads the values without indices.', 'An index loop works equally well.', 'A single pass over a list.'),
      N(4, 'Adds x to the sum.', 'The total includes negative values, which lower it.', 'sum changes by x.', 'Nothing simpler keeps a running total.', 'Accumulating a sum.'),
      N(6, 'Divides the sum by the count to get the average.', 'The average reuses the total, so no second pass is needed.', 'JavaScript division keeps the fraction, so 11 / 4 is 2.75.', 'In C++ or Java, cast to double first or the fraction is lost.', 'Turning a total into a mean.'),
      N(7, 'Returns the sum and the average together.', 'The problem asks for both numbers.', 'An object with two named fields; the average is shown with two decimals.', 'Two separate functions would mean two passes, as in the brute force.', 'Returning several results at once.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass of n additions and a single division; only the sum and the average are stored.' },
  },
  teaching: {
    statement: 'Given a list of whole numbers (negatives allowed), find two things: the sum of all the values, and their average, which is the sum divided by how many values there are. The average is a real number, not rounded down; show it with exactly two digits after the decimal point.',
    inputFormat: 'nums: a list of whole numbers, at least one.',
    outputFormat: 'The sum and the average, for example "sum 11, average 2.75".',
    intuition: 'The average is built from the sum, so once the sum is known the average costs one division. Computing the sum twice is the only waste to avoid.',
    bruteForce: 'Compute the sum in one pass and recompute it in a second pass for the average: O(n) time, 2n reads.',
    optimal: 'One pass for the sum, then one division: O(n) time, n reads, O(1) memory. Every value must be read, so O(n) is the floor.',
    edgeCases: ['A single number → the sum and the average both equal it.', 'Negative numbers lower the sum; the average can be negative.', 'Values that cancel out give sum 0 and average 0.00.', 'A sum not divisible by the count gives a fractional average, such as 2.75.'],
    mistakes: ['Integer division in C++ or Java (sum / n with two ints) drops the fraction.', 'Dividing by a fixed number instead of the actual count.', 'Printing the average without the two required decimals.'],
    hints: ['Once you have the sum, what single operation gives the average?', 'In a typed language, what type must the division happen in to keep 0.75?'],
    interview: 'A warm-up: one loop, then a division. Mention integer division and, for very long lists of large values, overflow of the sum in fixed-size integers.',
  },
  examples: [
    { name: 'Fractional average', raw: { nums: '10, 4, -6, 3' }, why: 'Sum 11 over 4 values gives 2.75, which integer division would wrongly make 2.' },
    { name: 'Cancelling out', raw: { nums: '-5, 0, -15, 20' }, why: 'Positives and negatives cancel: sum 0, average 0.00.' },
    { name: 'Single value', raw: { nums: '-1000' }, why: 'The smallest input: sum and average are both -1000.' },
    { name: 'Whole average', raw: { nums: '10, 20, 30, 40, 50' }, why: 'Sum 150 over 5 values is exactly 30, shown as 30.00.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 20 : 1000;
    const nums = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { nums: nums.join(', ') };
  },
});
