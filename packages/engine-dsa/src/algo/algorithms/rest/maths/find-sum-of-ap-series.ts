import { textViz } from '../../basics/kit.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
  readonly a: number;
  readonly d: number;
}

const header = solveNote(
  'returns the sum of the first n terms of the arithmetic series that starts at a and grows by d',
  'n, a and d',
  'A plain function: three numbers in, one number out, nothing needs a class.',
  'Totals of evenly spaced amounts: instalments that rise by a fixed step, seats per row, staircase heights.',
);

const MAX_N = 600;
const LIM = 10_000;
const CAP = 1_000_000_000;

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const rows = [{ label: 'n a d', text: `${S(input.n)} ${S(input.a)} ${S(input.d)}` }];
  for (const name of ['k', 'term', 'last', 'sum']) if (typeof v[name] === 'number') rows.push({ label: name, text: S(v[name]) });
  return textViz(rows, 'the inputs, the current term and the running sum');
}

export const findSumOfApSeries = problem<In, number>({
  id: 'find-sum-of-ap-series',
  title: 'Find Sum of AP Series',
  source: restCredit(814, 'Find Sum of AP Series', [
    page('TakeUForward practice page: "Find Sum of AP Series"', 'https://takeuforward.org/practice/dsa/find-sum-of-ap-series'),
    page('GeeksforGeeks practice: "Sum of AP series" (a similar version)', 'https://www.geeksforgeeks.org/problems/sum-of-ap-series4512/1', 'related'),
  ]),
  family: 'math',
  catalogueIds: ['t0814'],
  fields: [
    { name: 'n', label: 'Number of terms n', hint: 'A whole number from 1 to 600, for example 9.' },
    { name: 'a', label: 'First term a', hint: 'A whole number from -10000 to 10000.' },
    { name: 'd', label: 'Common difference d', hint: 'A whole number from -10000 to 10000; it is added to get each next term.' },
  ],
  limits: '1 ≤ n ≤ 600, −10⁴ ≤ a, d ≤ 10⁴, |sum| ≤ 10⁹. (The original allows n up to 10⁴; 600 keeps the term-by-term loop readable.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const a = intValue(raw['a'], 'a', -LIM, LIM);
    if (!a.ok) return a;
    const d = intValue(raw['d'], 'd', -LIM, LIM);
    if (!d.ok) return d;
    const total = (n.input * (2 * a.input + (n.input - 1) * d.input)) / 2;
    if (Math.abs(total) > CAP) return err('d', `The sum would be ${S(total)}, beyond the stated limit of 10⁹ in size; use a smaller d or n.`);
    return { ok: true, input: { n: n.input, a: a.input, d: d.input } };
  },
  oracle({ n, a, d }) {
    const terms = Array.from({ length: n }, (_, k) => a + k * d);
    return terms.reduce((x, y) => x + y, 0);
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Generate every term and add it',
    idea: 'Keep the current term, starting at a. Add it to a running sum, then step it forward by d, and do this n times. This follows the definition of the series literally.',
    watch: ['k', 'term', 'sum'],
    listing: `function solve({ n, a, d }) {
  let sum = 0;
  let term = a;
  for (let k = 1; k <= n; k++) {
    sum += term;
    term += d;
  }
  return sum;
}`,
    notes: [
      header,
      N(2, 'Starts the running sum at 0.', 'No term has been added yet.', 'A let, because every pass adds to it.', 'Starting at a and looping n − 1 times also works but needs care.', 'Any running total.'),
      N(3, 'Sets the current term to the first term a.', 'The series begins at a.', 'A let, because the loop moves it forward by d.', 'Computing a + (k − 1) · d every pass also works, with a multiplication each time.', 'Walking a sequence by its step instead of its formula.'),
      N(4, 'Repeats once for each of the n terms.', 'Exactly n terms are summed, no more.', 'k counts 1 to n; it only counts, the term is kept separately.', 'A while loop on a counter is the same.', 'Doing something a fixed number of times.'),
      N(5, 'Adds the current term to the sum.', 'This term belongs to the first n terms.', 'The += operator adds in place; a negative term lowers the sum.', 'Collecting terms in an array first would cost O(n) memory.', 'Accumulating a value over a loop.'),
      N(6, 'Moves the term forward by d.', 'Each term is the previous one plus the common difference.', 'A negative d makes the terms fall.', 'Recomputing from a each time gives the same term.', 'Stepping through an arithmetic sequence.'),
      N(8, 'Returns the sum of the n terms.', 'The loop has added every required term.', 'The value is returned as it is, a whole number.', 'Returning term by mistake would give the (n + 1)-th term.', 'Returning an accumulated result.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'The loop runs n times with two additions each; only sum, term and k are stored.' },
  },
  optimal: {
    name: 'Average of first and last term',
    idea: 'In an arithmetic series the terms are evenly spaced, so their average is the average of the first and last term. The sum is that average times n: n · (a + last) / 2, with last = a + (n − 1) · d.',
    watch: ['last', 'sum'],
    listing: `function solve({ n, a, d }) {
  const last = a + (n - 1) * d;
  const sum = n * (a + last) / 2;
  return sum;
}`,
    notes: [
      header,
      N(2, 'Computes the n-th term directly.', 'The last term is a plus n − 1 steps of size d.', 'One multiplication and one addition.', 'Walking term by term would take n − 1 steps to reach it.', 'Jumping to any position of an arithmetic sequence.'),
      N(3, 'Multiplies the count by the average of the first and last term.', 'Pairing the first term with the last, the second with the one before last, and so on, gives equal pair sums.', 'n · (a + last) is always even, so the division is exact.', 'n · (2a + (n − 1)d) / 2 is the same formula written without last.', 'Closed-form sums of evenly spaced values.'),
      N(4, 'Returns the sum.', 'The formula already gives the whole series total.', 'Returns the number computed above.', 'Returning the expression directly is equivalent.', 'Closed-form answers.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'A fixed handful of multiplications and additions whatever n is; two numbers are stored.' },
  },
  teaching: {
    statement: 'An arithmetic series starts at a and each next term is the previous one plus d. Given n, a and d, return the sum of the first n terms.',
    inputFormat: 'n: number of terms (1 to 600); a: first term; d: common difference (both −10⁴ to 10⁴). The sum stays within 10⁹ in size.',
    outputFormat: 'One whole number: a + (a + d) + (a + 2d) + … up to n terms.',
    intuition: 'Evenly spaced numbers balance around their middle, so the first and last term average out to the mean of all of them. Count times mean is the sum.',
    bruteForce: 'Keep a current term, add it to a total and step it by d, n times. O(n) time.',
    optimal: 'Compute the last term a + (n − 1)d and return n · (a + last) / 2. O(1) time.',
    edgeCases: ['n = 1: the sum is just a.', 'd = 0: every term equals a, so the sum is n · a.', 'Negative d or negative a: terms can cross zero and partly cancel.'],
    mistakes: ['Using a + n · d as the last term (one step too far).', 'Dividing n by 2 first with integer division, which loses the half when n is odd.', 'Assuming the sum grows with n even though a negative d makes it fall.'],
    hints: ['What is the 1st term plus the n-th term? And the 2nd plus the (n − 1)-th?', 'How many such pairs are there if you count every term twice?'],
    interview: 'Give the loop, then the formula n · (2a + (n − 1)d) / 2 with the pairing argument. Mention overflow: in fixed-width integers compute in a 64-bit type before dividing.',
  },
  examples: [
    { name: 'Rising by 3', raw: { n: '9', a: '4', d: '3' }, why: 'Terms 4, 7, …, 28: nine terms averaging 16, so the sum is 144.' },
    { name: 'Falling past zero', raw: { n: '7', a: '15', d: '-6' }, why: 'Terms 15, 9, 3, −3, −9, −15, −21: negative d makes later terms cancel earlier ones, sum −21.' },
    { name: 'Single term', raw: { n: '1', a: '-250', d: '40' }, why: 'With n = 1 the sum is just a, and d is never used.' },
    { name: 'Flat series', raw: { n: '6', a: '11', d: '0' }, why: 'd = 0 makes every term 11, so the sum is 6 · 11 = 66.' },
  ],
  generate(rand) {
    const r = rand();
    const n = r < 0.3 ? randInt(rand, 1, 5) : r < 0.85 ? randInt(rand, 1, 60) : randInt(rand, 1, MAX_N);
    const a = randInt(rand, -LIM, LIM);
    const d = randInt(rand, -200, 200);
    return { n: S(n), a: S(a), d: S(d) };
  },
});
