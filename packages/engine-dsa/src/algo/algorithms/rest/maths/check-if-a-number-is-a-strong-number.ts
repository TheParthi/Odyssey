import { textViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns "Yes" when the factorials of the digits of n add up to n, otherwise "No"',
  'n',
  'A plain function with arithmetic only: the rules ask for factorials computed by hand, not by a library.',
  'Digit-wise sums appear in strong, Armstrong and Harshad number checks.',
);

const MAX = 100_000;
const STRONG = [1, 2, 145, 40585];

export const checkIfANumberIsAStrongNumber = problem<In, string>({
  id: 'check-if-a-number-is-a-strong-number',
  title: 'Check if a Number is a Strong Number',
  source: restCredit(911, 'Check if a Number is a Strong Number', [
    page('TakeUForward practice page: "Check if a Number is a Strong Number"', 'https://takeuforward.org/practice/dsa/check-if-a-number-is-a-strong-number'),
  ]),
  family: 'math',
  catalogueIds: ['t0911'],
  fields: [{ name: 'n', label: 'n', hint: `One whole number from 1 to ${String(MAX)}, for example 40585.` }],
  limits: '1 ≤ n ≤ 10⁵, the same as the original; factorials must be computed by hand.',
  parse(raw): Parsed<In> {
    const v = intValue(raw['n'], 'n', 1, MAX);
    if (!v.ok) return v;
    return { ok: true, input: { n: v.input } };
  },
  oracle({ n }) {
    const f = (k: number): number => (k <= 1 ? 1 : k * f(k - 1));
    let total = 0;
    for (const c of String(n)) total += f(Number(c));
    return total === n ? 'Yes' : 'No';
  },
  format: (o) => o,
  pic(v, input) {
    const rows = [{ label: 'n', text: String(input.n), hot: [] as number[], done: [] as number[] }];
    if (Array.isArray(v['table'])) rows.push({ label: 'table', text: v['table'].join(' '), hot: [], done: [] });
    for (const name of ['rest', 'digit', 'm', 'fact', 'sum']) {
      if (typeof v[name] === 'number') rows.push({ label: name, text: String(v[name]), hot: [], done: [] });
    }
    return textViz(rows, 'n, the digit being handled and the running sum of factorials');
  },
  brute: {
    name: 'Recompute each factorial',
    idea: 'Peel the digits of n off the right end. For every digit, compute its factorial from scratch with a small multiplying loop and add it to a running sum. At the end compare the sum with n.',
    watch: ['rest', 'digit', 'm', 'fact', 'sum'],
    listing: `function solve({ n }) {
  let sum = 0;
  let rest = n;
  let digit = 0;
  let fact = 1;
  let m = 1;
  while (rest > 0) {
    digit = rest % 10;
    fact = 1;
    for (m = 2; m <= digit; m++) {
      fact *= m;
    }
    sum += fact;
    rest = Math.floor(rest / 10);
  }
  return sum === n ? 'Yes' : 'No';
}`,
    notes: [
      header,
      N(2, 'Starts the sum of digit factorials at zero.', 'Each digit adds its factorial to it.', 'A let because it grows in the loop.', 'For n ≤ 10⁵ the sum is at most 6 · 9! = 2,177,280, which fits easily.', 'Accumulating a total.'),
      N(3, 'Copies n into rest so its digits can be peeled off.', 'n itself is needed for the final comparison.', 'rest loses its last digit each pass.', 'Peeling n directly would leave 0 to compare with.', 'Working on a copy of the input.'),
      N(4, 'Declares digit, the digit being handled on this pass.', 'Naming it lets the trace show each digit.', 'Set from rest % 10 on every pass.', 'Using rest % 10 inline twice would hide the value.', 'Naming an intermediate value.'),
      N(5, 'Declares fact, the factorial of the current digit.', 'It is rebuilt for every digit, which is what makes this the brute force.', 'Reset to 1 before each multiplying loop.', 'A precomputed table removes this repeated work.', 'Computing a factorial with a loop.'),
      N(6, 'Declares m, the multiplier of the factorial loop.', 'Declared up front so the trace can show it.', 'The inner loop runs it from 2 to the digit.', 'A let in the for header would behave the same.', 'Loop counters in a trace.'),
      N(7, 'Repeats while rest still has digits.', 'Every digit of n contributes one factorial.', 'rest reaches 0 after one pass per digit.', 'Converting n to a string and looping over characters also works.', 'Digit-by-digit processing.'),
      N(8, 'Takes the last digit of rest.', 'The remainder by 10 is the units digit in base ten.', 'rest % 10 gives a value from 0 to 9.', 'Reading digits left to right would need the digit count first.', 'Reading the units digit.'),
      N(9, 'Resets the factorial to 1 for the new digit.', '0! and 1! are both 1, so 1 is the right start for every digit.', 'A plain assignment before the multiplying loop.', 'Forgetting the reset would carry the last digit’s factorial over.', 'Starting a product at its neutral value.'),
      N(10, 'Multiplies in every whole number from 2 up to the digit.', 'digit! = 1 · 2 · … · digit.', 'For digits 0 and 1 the loop does not run and fact stays 1.', 'Starting m at 1 would add a useless multiplication.', 'Computing a factorial iteratively.'),
      N(11, 'Multiplies the factorial by m.', 'Each pass adds one more factor of the product.', 'A compound assignment fact *= m.', 'At most 9! = 362,880, so there is no overflow.', 'Building a product.'),
      N(13, 'Adds the digit’s factorial to the sum.', 'The answer is the sum of all digit factorials.', 'A compound assignment sum += fact.', 'Stopping early once sum passes n is a possible extra speed-up.', 'Accumulating a total.'),
      N(14, 'Drops the last digit of rest.', 'The next pass then sees the next digit in its units place.', 'Math.floor(rest / 10) is integer division.', 'In C++ or Java plain rest / 10 already truncates.', 'Peeling digits off the right end.'),
      N(16, 'Returns "Yes" when the sum equals n, otherwise "No".', 'That is the definition of a strong number, and the answer is a word.', 'A conditional expression picks one of the two strings.', 'Returning a boolean would not match the required output.', 'Turning a comparison into the expected answer text.'),
    ],
    complexity: { time: 'O(D · 9)', space: 'O(1)', reason: 'Each of the D digits costs up to 8 multiplications for its factorial, a constant factor of at most 9 per digit; only counters are stored.' },
  },
  optimal: {
    name: 'Factorial table for the ten digits',
    idea: 'There are only ten possible digits, so build 0! … 9! once, each from the one before. Then every digit costs a single table lookup while peeling n with % 10.',
    watch: ['table', 'm', 'rest', 'sum'],
    listing: `function solve({ n }) {
  let table = [1];
  let sum = 0;
  let rest = n;
  let m = 1;
  for (m = 1; m <= 9; m++) {
    table.push(table[m - 1] * m);
  }
  while (rest > 0) {
    sum += table[rest % 10];
    rest = Math.floor(rest / 10);
  }
  return sum === n ? 'Yes' : 'No';
}`,
    notes: [
      header,
      N(2, 'Starts the factorial table with 0! = 1.', 'Index k of the table will hold k!, and 0! is 1 by definition.', 'An array literal with one entry.', 'Hard-coding all ten values would work but hides how they are made.', 'Precomputing a small lookup table.'),
      N(3, 'Starts the sum of digit factorials at zero.', 'Each digit adds its factorial to it.', 'A let because it grows in the loop.', 'For n ≤ 10⁵ the sum stays below 2.2 million.', 'Accumulating a total.'),
      N(4, 'Copies n into rest so its digits can be peeled off.', 'n itself is needed for the final comparison.', 'rest loses its last digit each pass.', 'Peeling n directly would leave 0 to compare with.', 'Working on a copy of the input.'),
      N(5, 'Declares m, the number whose factorial is added next.', 'Declared up front so the trace can show it.', 'The for loop sets it to 1, 2, … 9.', 'A let in the for header would behave the same.', 'Loop counters in a trace.'),
      N(6, 'Builds the factorials of 1 to 9.', 'Ten entries cover every possible digit.', 'Each pass extends the table by one entry.', 'Building only up to the largest digit of n would save nothing real.', 'Filling a table in order.'),
      N(7, 'Appends m! as (m - 1)! times m.', 'Each factorial reuses the one before, one multiplication each.', 'table[m - 1] is already there when m! is computed.', 'Recomputing each factorial from 1 is the brute force’s cost.', 'Dynamic programming on a tiny scale.'),
      N(9, 'Repeats while rest still has digits.', 'Every digit of n contributes one factorial.', 'rest reaches 0 after one pass per digit.', 'Looping over String(n) would also visit every digit.', 'Digit-by-digit processing.'),
      N(10, 'Adds the factorial of the last digit with one lookup.', 'The table already holds every digit factorial.', 'rest % 10 is the digit and indexes the table directly.', 'This is the step the brute force spent a loop on.', 'Table lookup instead of recomputation.'),
      N(11, 'Drops the last digit of rest.', 'The next pass then sees the next digit in its units place.', 'Math.floor(rest / 10) is integer division.', 'In C++ or Java plain rest / 10 already truncates.', 'Peeling digits off the right end.'),
      N(13, 'Returns "Yes" when the sum equals n, otherwise "No".', 'That is the definition of a strong number, and the answer is a word.', 'A conditional expression picks one of the two strings.', 'Returning a boolean would not match the required output.', 'Turning a comparison into the expected answer text.'),
    ],
    complexity: { time: 'O(D)', space: 'O(1)', reason: 'Nine multiplications build the table once, then one lookup per digit of n; the table has a fixed 10 entries.' },
  },
  teaching: {
    statement: 'A positive whole number is called strong when adding up the factorials of its decimal digits gives back the number itself. Given n, answer "Yes" if it is strong and "No" otherwise. Compute the factorials yourself.',
    inputFormat: 'n: one whole number, 1 ≤ n ≤ 10⁵.',
    outputFormat: 'The word "Yes" when n is a strong number, otherwise the word "No".',
    intuition: 'Only the ten digits 0–9 ever need a factorial, so the work per digit can be made a single lookup. Peel digits with % 10, look up, add, compare.',
    bruteForce: 'For each digit, compute its factorial with a fresh loop and add it. O(D · 9) time, O(1) space.',
    optimal: 'Build a ten-entry table of 0! … 9! once (each from the previous), then add one lookup per digit. O(D) time, O(1) space.',
    edgeCases: ['n = 1 and n = 2 are strong, since 1! = 1 and 2! = 2.', 'A 0 digit contributes 0! = 1, not 0.', '40585 is the largest strong number within the limits.'],
    mistakes: ['Treating 0! as 0, which breaks numbers containing a zero digit.', 'Not resetting the factorial between digits in the brute force.', 'Returning true/false instead of the words "Yes"/"No".'],
    hints: ['How many different factorials can ever be needed for one digit?', 'What is 0!, and why does it matter for a number like 104?'],
    interview: 'Point out that only ten factorials exist for digits, precompute them, and call out 0! = 1. Mention that there are only four strong numbers in decimal (1, 2, 145, 40585), but the interviewer wants the computation.',
  },
  examples: [
    { name: 'Strong', raw: { n: '40585' }, why: '4! + 0! + 5! + 8! + 5! = 24 + 1 + 120 + 40320 + 120 = 40585, so the answer is Yes.' },
    { name: 'Zero digit counts 1', raw: { n: '104' }, why: '1! + 0! + 4! = 1 + 1 + 24 = 26, not 104: No.' },
    { name: 'One digit', raw: { n: '2' }, why: '2! = 2 equals n: Yes.' },
    { name: 'Smallest', raw: { n: '1' }, why: '1! = 1: Yes, and no factorial loop runs.' },
    { name: 'Too big a sum', raw: { n: '99' }, why: '9! + 9! = 725,760, far more than 99: No.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.3) return { n: String(STRONG[randInt(rand, 0, STRONG.length - 1)]) };
    if (r < 0.6) return { n: String(randInt(rand, 1, 200)) };
    return { n: String(randInt(rand, 1, MAX)) };
  },
});
