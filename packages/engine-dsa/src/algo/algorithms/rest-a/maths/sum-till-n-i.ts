import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly N: number;
}

const TITLE = 'Sum Till N - I';
const MAX = 10_000;

const header = solveNote(
  'returns the sum of every whole number from 1 up to N',
  'N, a whole number from 1 upwards',
  'A plain function: one number in, one number out, nothing to keep between calls.',
  'Totals of a counting sequence: seats in a triangle of rows, handshakes, loop-cost estimates.',
);

/** One row: N, the running total (or the product before halving) and the answer once known. */
function picture(v: Vars, input: In): Viz {
  const total = typeof v['total'] === 'number' ? S(v['total']) : '';
  const pairs = typeof v['pairs'] === 'number' ? S(v['pairs']) : '';
  return gridViz([[S(input.N), pairs, total]], {
    rowLabels: ['now'],
    colLabels: ['N', 'N · (N + 1)', 'sum so far'],
    tones: [['plain', pairs === '' ? 'muted' : 'on', total === '' ? 'muted' : 'done']],
    depsLabel: 'the input and the values the listing has computed from it',
  });
}

export const sumTillNI = problem<In, number>({
  id: 'sum-till-n-i',
  title: TITLE,
  source: restCredit(1392, TITLE, [tufPage('sum-till-n-i', TITLE)]),
  family: 'math',
  catalogueIds: ['t1392'],
  fields: [{ name: 'N', label: 'Number N', hint: `One whole number from 1 to ${S(MAX)}, for example 100.` }],
  limits: '1 ≤ N ≤ 10,000, the same limits as the original. The largest answer, 50,005,000, fits easily in a 32-bit integer.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['N'], 'N', 1, MAX);
    if (!n.ok) return n;
    return { ok: true, input: { N: n.input } };
  },
  oracle({ N: n }) {
    let sum = 0;
    let k = n;
    while (k > 0) {
      sum += k;
      k -= 1;
    }
    return sum;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Add the numbers one by one',
    idea: 'Start a total at 0 and add 1, then 2, then 3, and so on up to N. It is the direct reading of the task and needs N additions. The loop is written on a single line, so the whole run of up to 10,000 additions is shown as one recorded step: drawing every pass would need two steps per number, far more than the 4,000 steps a trace may hold.',
    watch: ['total'],
    listing: `function solve({ N }) {
  let total = 0;
  for (let i = 1; i <= N; i++) total += i;
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the running total at 0.', 'Nothing has been added yet, and 0 changes no sum.', 'total is the only value that changes while the loop runs.', 'Starting at 1 and looping from 2 also works but hides the pattern.', 'The empty-sum starting value of any accumulation.'),
      N(3, 'Adds every number from 1 to N to total, in one loop written on one line.', 'The task is literally "1 + 2 + … + N", so adding each term in turn is the plain answer.', 'i takes the values 1, 2, …, N and each pass does total += i; the step is recorded after the last pass.', 'Writing the body on its own line would show every pass, but 10,000 passes overflow the trace budget.', 'The textbook accumulation loop, O(N) additions.'),
      N(4, 'Returns the finished total.', 'After the loop every number from 1 to N has been added exactly once.', 'The value is a whole number no larger than 50,005,000.', 'Printing it instead is what a console version would do.', 'Handing back the result of an accumulation.'),
    ],
    complexity: { time: 'O(N)', space: 'O(1)', reason: 'One addition per number from 1 to N, with a single running total kept in memory.' },
  },
  optimal: {
    name: 'Gauss pairing: N · (N + 1) / 2',
    idea: 'Write the numbers forwards and backwards and add the two rows column by column: every column gives N + 1, and there are N columns. That double-counts the sum, so the sum is N · (N + 1) / 2. One multiplication and one halving, whatever N is.',
    watch: ['pairs', 'total'],
    listing: `function solve({ N }) {
  const pairs = N * (N + 1);
  const total = pairs / 2;
  return total;
}`,
    notes: [
      header,
      N(2, 'Multiplies N by N + 1 and keeps the product as pairs.', 'Listing 1..N above N..1 makes N columns that each add to N + 1; this product is twice the sum.', 'For N = 10,000 the product is 100,010,000, well inside safe integer range.', 'In a language with 32-bit integers and larger N, halve the even factor first to avoid overflow.', 'The pairing trick behind every arithmetic-series formula.'),
      N(3, 'Halves the product to get the sum.', 'The product counted every number twice, once in each row.', 'One of N and N + 1 is always even, so the result is a whole number.', 'Math.floor is not needed here, because the division is always exact.', 'Undoing a deliberate double count.'),
      N(4, 'Returns the sum.', 'pairs / 2 is exactly 1 + 2 + … + N.', 'Constant work no matter how large N is.', 'Returning N * (N + 1) / 2 in one line is the same calculation.', 'A closed-form answer instead of a loop.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One multiplication and one division, independent of N; no extra memory beyond two numbers.' },
  },
  teaching: {
    statement: 'You are given one whole number N. Return the total of all whole numbers from 1 to N, that is 1 + 2 + 3 + … + N.',
    inputFormat: 'N: one whole number from 1 to 10,000.',
    outputFormat: 'One number: the sum 1 + 2 + … + N.',
    intuition: 'Pair the smallest number with the largest: 1 with N, 2 with N − 1, and so on. Every pair adds to N + 1, and counting both rows gives N such sums, which is twice the answer.',
    bruteForce: 'Loop from 1 to N and add each number to a running total: N additions, O(N) time.',
    optimal: 'Use the formula N · (N + 1) / 2: O(1) time and memory.',
    edgeCases: ['N = 1: the sum is just 1.', 'N = 10,000: the largest answer, 50,005,000.', 'Odd N such as 7: N + 1 is the even factor, so the halving is still exact (7 · 8 / 2 = 28).'],
    mistakes: ['Looping from 0 to N − 1 and missing N itself.', 'Writing N * N + 1 / 2 without brackets, which follows operator precedence and gives the wrong value.', 'Halving N first when N is odd, which makes a fraction in integer arithmetic.'],
    hints: ['What do the first and last numbers add up to? The second and second-to-last?', 'How many such pairs are there if you write the list twice, once backwards?'],
    interview: 'Give the loop first, then the formula with the pairing argument. Mention that the product can overflow 32-bit integers for large N and that dividing the even factor first avoids it.',
  },
  examples: [
    { name: 'Five', raw: { N: '5' }, why: '1 + 2 + 3 + 4 + 5 = 15, and 5 · 6 / 2 = 15.' },
    { name: 'Smallest N', raw: { N: '1' }, why: 'The lower limit: the sum of a single number is that number.' },
    { name: 'One hundred', raw: { N: '100' }, why: 'The classic case: fifty pairs of 101 make 5050.' },
    { name: 'Largest N', raw: { N: '10000' }, why: 'The upper limit: 10,000 · 10,001 / 2 = 50,005,000.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.1) return { N: S(MAX) };
    if (r < 0.2) return { N: '1' };
    if (r < 0.7) return { N: S(randInt(rand, 1, 100)) };
    return { N: S(randInt(rand, 1, MAX)) };
  },
});
