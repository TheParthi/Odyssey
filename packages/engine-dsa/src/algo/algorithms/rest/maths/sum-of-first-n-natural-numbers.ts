import { textViz } from '../../basics/kit.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns 1 + 2 + … + n',
  'n',
  'A plain function: one number in, one number out, nothing needs a class.',
  'Counting pairs, handshakes, triangle numbers and the total work of a nested loop.',
);

const MAX = 1000;

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const rows = [{ label: 'n', text: S(input.n) }];
  for (const name of ['i', 'total']) if (typeof v[name] === 'number') rows.push({ label: name, text: S(v[name]) });
  return textViz(rows, 'n, the number being added and the running total');
}

export const sumOfFirstNNaturalNumbers = problem<In, number>({
  id: 'sum-of-first-n-natural-numbers',
  title: 'Sum of First N Natural Numbers',
  source: restCredit(848, 'Sum of First N Natural Numbers', [
    page('TakeUForward practice page: "Sum of First N Numbers"', 'https://takeuforward.org/practice/dsa/sum-of-first-n-numbers'),
  ]),
  family: 'math',
  catalogueIds: ['t0848'],
  fields: [{ name: 'n', label: 'n', hint: 'One whole number from 1 to 1000, for example 37.' }],
  limits: '1 ≤ n ≤ 1000. Same as the original.',
  parse(raw): Parsed<In> {
    const v = intValue(raw['n'], 'n', 1, MAX);
    if (!v.ok) return v;
    return { ok: true, input: { n: v.input } };
  },
  oracle({ n }) {
    return Array.from({ length: n }, (_, k) => k + 1).reduce((a, b) => a + b, 0);
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Add the numbers one by one',
    idea: 'Start a total at 0 and walk i from 1 up to n, adding each i to the total. It is exactly what the sum means, written as a loop.',
    watch: ['i', 'total'],
    listing: `function solve({ n }) {
  let total = 0;
  for (let i = 1; i <= n; i++) {
    total += i;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the running total at 0.', 'Nothing has been added yet, and 0 changes no sum.', 'A let, because the loop keeps increasing it.', 'Starting at 1 and looping from 2 also works but hides the pattern.', 'Any running sum or counter.'),
      N(3, 'Walks i over 1, 2, …, n.', 'These are exactly the numbers the sum asks for.', 'The loop stops after i = n because of the <= test.', 'Counting down from n gives the same total.', 'Visiting every value in a closed range.'),
      N(4, 'Adds the current i to the total.', 'After this line total holds 1 + 2 + … + i.', 'The += operator adds in place.', 'Building an array and summing later would waste O(n) memory.', 'Accumulating a value over a loop.'),
      N(6, 'Returns the finished total.', 'All numbers 1 to n have been added.', 'The loop has ended, so total is final.', 'Printing inside the loop would show partial sums only.', 'Returning an accumulated result.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'The loop runs n times with one addition each; only i and total are stored.' },
  },
  optimal: {
    name: 'Gauss pairing formula',
    idea: 'Write the sum forwards and backwards and add them: every column is n + 1 and there are n columns, so twice the sum is n · (n + 1). Halve it.',
    watch: ['total'],
    listing: `function solve({ n }) {
  const total = n * (n + 1) / 2;
  return total;
}`,
    notes: [
      header,
      N(2, 'Computes n · (n + 1) / 2 directly.', 'Pairing 1 with n, 2 with n − 1 and so on gives n pairs-worth of n + 1, counted twice.', 'One of n and n + 1 is even, so the division by 2 is always exact.', 'The loop gives the same value in O(n) steps instead of one.', 'Triangle numbers and arithmetic series with step 1.'),
      N(3, 'Returns the total.', 'The formula already gives the whole sum.', 'Returns the number computed on the line above.', 'Returning the expression directly is the same; a name makes the step visible.', 'Closed-form answers.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One multiplication, one addition and one division whatever n is; one number is stored.' },
  },
  teaching: {
    statement: 'Given a positive whole number n, return the sum of all whole numbers from 1 up to and including n.',
    inputFormat: 'n: one whole number, 1 ≤ n ≤ 1000.',
    outputFormat: 'One whole number: the value of 1 + 2 + … + n.',
    intuition: 'Pair the smallest with the largest: 1 + n, 2 + (n − 1), … each pair has the same total n + 1. Counting the pairs gives the answer with no loop.',
    bruteForce: 'Loop i from 1 to n and add each i to a running total. O(n) time.',
    optimal: 'Use n · (n + 1) / 2, which comes from pairing the numbers from both ends. O(1) time.',
    edgeCases: ['n = 1, the smallest case: the sum is just 1.', 'n = 1000, the largest case: the sum is 500500, well inside normal integer range.', 'n = 2 gives 3, a quick check that the formula is not off by one.'],
    mistakes: ['Writing n · (n − 1) / 2, which is the sum of 0 to n − 1, not 1 to n.', 'Dividing by 2 before multiplying with integer division, losing the half when n is odd.', 'Starting the loop at 0 and stopping at i < n, which drops n itself.'],
    hints: ['What do 1 + n and 2 + (n − 1) have in common?', 'How many such pairs are there if you count the list twice, once forwards and once backwards?'],
    interview: 'State the loop, then the formula with the pairing argument. Mention that in languages with fixed-size integers n · (n + 1) can overflow for large n, so multiply in a wider type or divide the even factor first.',
  },
  examples: [
    { name: 'Odd n', raw: { n: '37' }, why: '37 · 38 / 2 = 703; the even factor 38 absorbs the halving.' },
    { name: 'Smallest', raw: { n: '1' }, why: 'The edge case from the limits: the sum is the single number 1.' },
    { name: 'Even n', raw: { n: '12' }, why: '12 · 13 / 2 = 78; here n itself is the even factor.' },
    { name: 'Largest', raw: { n: '1000' }, why: 'The upper limit: 500500, and the loop needs a thousand passes.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.3) return { n: S(randInt(rand, 1, 5)) };
    if (r < 0.8) return { n: S(randInt(rand, 1, 120)) };
    return { n: S(randInt(rand, 1, MAX)) };
  },
});
