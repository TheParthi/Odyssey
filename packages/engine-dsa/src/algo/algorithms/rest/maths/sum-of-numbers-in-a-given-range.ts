import { textViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, err, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly l: number;
  readonly r: number;
}

const header = solveNote(
  'returns the total of every whole number from l to r, both ends included',
  'l and r',
  'A plain function: two numbers in, one number out, no data structure needed.',
  'Range totals show up in prefix-sum questions, pagination maths and series warm-ups.',
);

const MAX = 1000;

export const sumOfNumbersInAGivenRange = problem<In, number>({
  id: 'sum-of-numbers-in-a-given-range',
  title: 'Sum of Numbers in a Given Range',
  source: restCredit(867, 'Sum of Numbers in a Given Range', [
    page('TakeUForward practice page: "Sum of Numbers in a Given Range"', 'https://takeuforward.org/practice/dsa/sum-of-numbers-in-a-given-range'),
  ]),
  family: 'math',
  catalogueIds: ['t0867'],
  fields: [
    { name: 'l', label: 'l', hint: `Lower end, a whole number from 1 to ${String(MAX)}, for example 4.` },
    { name: 'r', label: 'r', hint: `Upper end, from l to ${String(MAX)}, for example 11.` },
  ],
  limits: `1 ≤ l ≤ r ≤ ${String(MAX)} here so the loop stays readable; the original allows 1 ≤ l ≤ r ≤ 10⁶ with a 64-bit answer.`,
  parse(raw): Parsed<In> {
    const a = intValue(raw['l'], 'l', 1, MAX);
    if (!a.ok) return a;
    const b = intValue(raw['r'], 'r', 1, MAX);
    if (!b.ok) return b;
    if (b.input < a.input) return err('r', `r (${String(b.input)}) must be at least l (${String(a.input)}).`);
    return { ok: true, input: { l: a.input, r: b.input } };
  },
  oracle({ l, r }) {
    let total = 0;
    let k = r;
    while (k >= l) {
      total += k;
      k -= 1;
    }
    return total;
  },
  format: (o) => String(o),
  pic(v, input) {
    const rows = [
      { label: 'l', text: String(input.l), hot: [] as number[], done: [] as number[] },
      { label: 'r', text: String(input.r), hot: [] as number[], done: [] as number[] },
    ];
    for (const name of ['i', 'sum', 'count', 'pairSum', 'total']) {
      if (typeof v[name] === 'number') rows.push({ label: name, text: String(v[name]), hot: [], done: [] });
    }
    return textViz(rows, 'the two ends of the range and the values computed so far');
  },
  brute: {
    name: 'Add the numbers one by one',
    idea: 'Walk i from l to r and add each value to a running total. It is exactly what the statement says, one addition per number in the range.',
    watch: ['i', 'sum'],
    listing: `function solve({ l, r }) {
  let sum = 0;
  let i = l;
  for (i = l; i <= r; i++) {
    sum += i;
  }
  return sum;
}`,
    notes: [
      header,
      N(2, 'Starts the running total at zero before any number is added.', 'Zero is the neutral value for addition, so the first add gives l itself.', 'A let because the loop changes it on every pass.', 'Starting at l and looping from l + 1 works too but splits the logic.', 'Accumulating a total over a range.'),
      N(3, 'Declares i, the number currently being added, before the loop.', 'Declared outside the loop so the trace can show it on every step.', 'The loop header below sets it to l, l + 1, … r.', 'A let inside the for header would behave the same.', 'Loop counters shown in a step-by-step trace.'),
      N(4, 'Visits every whole number from l up to r, both included.', 'The range is inclusive, so the test is i <= r, not i < r.', 'i grows by one each pass; r - l + 1 passes in all.', 'Looping from r down to l gives the same total.', 'Exhaustive walk over a contiguous range.'),
      N(5, 'Adds the current number i to the running total.', 'Every number of the range must be counted exactly once.', 'The compound assignment sum += i.', 'Collecting the numbers in an array first would cost memory for nothing.', 'Summing items one at a time.'),
      N(7, 'Returns the total once every number has been added.', 'After the loop the sum holds l + (l + 1) + … + r.', 'A plain return of the accumulator.', 'Printing instead of returning would break the caller.', 'Returning an accumulated result.'),
    ],
    complexity: { time: 'O(r − l)', space: 'O(1)', reason: 'One addition per number in the range, r - l + 1 of them; only i and sum are stored.' },
  },
  optimal: {
    name: 'Gauss pairing formula',
    idea: 'Pair the first number with the last, the second with the second-last and so on: every pair adds to l + r. With count = r - l + 1 numbers there are count / 2 pairs, so the total is count · (l + r) / 2.',
    watch: ['count', 'pairSum', 'total'],
    listing: `function solve({ l, r }) {
  let count = r - l + 1;
  let pairSum = l + r;
  let total = count * pairSum / 2;
  return total;
}`,
    notes: [
      header,
      N(2, 'Counts how many whole numbers lie in the range.', 'The formula needs the number of terms, and both ends are included.', 'r - l gives the gaps; adding 1 turns gaps into terms.', 'Forgetting the + 1 is the classic off-by-one here.', 'Counting the terms of an arithmetic series.'),
      N(3, 'Adds the two ends, the value every first-and-last pair shares.', 'l + r equals (l + 1) + (r - 1) and so on, so every pair has this sum.', 'One addition of the two ends.', 'The average (l + r) / 2 could be used instead but may be fractional.', 'Pairing terms of an arithmetic series.'),
      N(4, 'Multiplies the count by the pair sum and halves it.', 'count · (l + r) counts every pair twice over, so it is halved.', 'Multiply first, then divide: count · (l + r) is always even, so the result is whole.', 'Dividing first could leave a fraction like 3.5 before the multiply.', 'Closed-form arithmetic series sums.'),
      N(5, 'Returns the total computed by the formula.', 'No loop is needed: the answer is ready in constant time.', 'A plain return of the computed value.', 'In a typed language this would be a 64-bit integer to avoid overflow.', 'Returning a closed-form result.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Three arithmetic operations whatever the size of the range; three numbers are stored.' },
  },
  teaching: {
    statement: 'You are given two whole numbers l and r with l ≤ r. Return the sum of every whole number from l to r, with both l and r themselves included.',
    inputFormat: 'l and r: whole numbers, 1 ≤ l ≤ r ≤ 10⁶ in the original (1 to 1000 in this playground).',
    outputFormat: 'One whole number: l + (l + 1) + … + r. In the original it needs a 64-bit integer.',
    intuition: 'The numbers form an arithmetic series. Writing it forwards and backwards and adding column by column gives the same pair sum l + r in every column.',
    bruteForce: 'Loop i from l to r and add each i to a total. O(r − l) time, O(1) space.',
    optimal: 'Use count = r - l + 1 and total = count · (l + r) / 2. O(1) time and space.',
    edgeCases: ['l = r: the range holds one number and the answer is that number.', 'l = 1: the answer is the familiar r(r + 1) / 2.', 'At the original upper limit the answer is about 5 · 10¹¹, too big for a 32-bit integer.'],
    mistakes: ['Using r - l instead of r - l + 1 as the number of terms.', 'Dividing by 2 before multiplying and losing the half in integer division.', 'Storing the answer in a 32-bit int, which overflows for large ranges.'],
    hints: ['Write the series forwards, then backwards under it. What does each column add up to?', 'How many numbers are there from l to r, counting both ends?'],
    interview: 'Mention the loop first, then derive the pairing formula and stress the + 1 in the count and the 64-bit result type. Multiply before dividing so no half is lost.',
  },
  examples: [
    { name: 'Short range', raw: { l: '4', r: '11' }, why: '8 numbers, each first/last pair adds to 15, so the total is 8 · 15 / 2 = 60.' },
    { name: 'Single number', raw: { l: '37', r: '37' }, why: 'l = r: one term, so the answer is 37 itself.' },
    { name: 'Odd count', raw: { l: '6', r: '12' }, why: '7 numbers with pair sum 18: 7 · 18 / 2 = 63; the product is even even though the count is odd.' },
    { name: 'From one', raw: { l: '1', r: '250' }, why: 'Starting at 1 gives 250 · 251 / 2 = 31375.' },
  ],
  generate(rand) {
    const x = rand();
    if (x < 0.15) {
      const v = randInt(rand, 1, MAX);
      return { l: String(v), r: String(v) };
    }
    const a = randInt(rand, 1, x < 0.6 ? 60 : MAX);
    const b = randInt(rand, a, Math.min(MAX, a + (x < 0.85 ? 40 : MAX)));
    return { l: String(a), r: String(b) };
  },
});
