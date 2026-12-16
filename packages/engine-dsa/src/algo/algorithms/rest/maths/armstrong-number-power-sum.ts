import { textViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, S, doocs, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly n: number;
}

const MAX = 100_000_000;

const header = solveNote(
  'returns true when n equals the sum of its digits, each raised to the number of digits of n',
  'n',
  'A plain function: one pass over the digits is all the problem needs.',
  'Digit-by-digit number puzzles and warm-ups on taking a number apart.',
);

const KNOWN = [1, 5, 9, 153, 370, 371, 407, 1634, 8208, 9474, 54748, 92727, 93084, 548834, 1741725, 4210818, 9800817, 9926315, 24678050, 24678051, 88593477];

export const armstrongNumberPowerSum = problem<In, boolean>({
  id: 'armstrong-number-power-sum',
  title: 'Armstrong Number',
  source: restCredit(495, 'Armstrong Number', [
    tufPage('armstrong-number', 'Armstrong Number'),
    doocs(1134, 'Armstrong Number'),
    leetcode('armstrong-number', 1134, 'Armstrong Number'),
  ]),
  family: 'math',
  catalogueIds: ['t0495'],
  fields: [{ name: 'n', label: 'n', hint: 'One whole number from 1 to 100,000,000, for example 8208.' }],
  limits: '1 ≤ n ≤ 10⁸, the same as the original: n has at most 9 digits, so every step stays visible.',
  parse(raw): Parsed<In> {
    const v = intValue(raw['n'], 'n', 1, MAX);
    if (!v.ok) return v;
    return { ok: true, input: { n: v.input } };
  },
  oracle({ n }) {
    const digits = String(n).split('').map(Number);
    return digits.reduce((total, x) => total + x ** digits.length, 0) === n;
  },
  format: (o) => S(o),
  pic(v, input) {
    const rows = [{ label: 'n', text: S(input.n), hot: [] as number[], done: [] as number[] }];
    if (typeof v['i'] === 'number' && v['i'] < S(input.n).length) rows[0] = { label: 'n', text: S(input.n), hot: [v['i']], done: [] };
    for (const name of ['k', 'm', 'digit', 'base', 'e', 'p', 'sum']) {
      if (typeof v[name] === 'number') rows.push({ label: name, text: S(v[name]), hot: [], done: [] });
    }
    return textViz(rows, 'n, the digit count k, the current power p and the running sum');
  },
  brute: {
    name: 'Read the digits as text, multiply out each power',
    idea: 'Write n as text: its length is the digit count k and its characters are the digits. For each digit, build digit^k by multiplying the digit in k times, add it to a running sum, and finally compare the sum with n. Each power costs k multiplications, so k digits cost k² of them.',
    watch: ['text', 'k', 'i', 't', 'p', 'sum'],
    listing: `function solve({ n }) {
  const text = String(n);
  const k = text.length;
  let sum = 0;
  let i = 0;
  let t = 0;
  let p = 1;
  for (i = 0; i < k; i++) {
    p = 1;
    for (t = 0; t < k; t++) {
      p = p * Number(text[i]);
    }
    sum = sum + p;
  }
  return sum === n;
}`,
    notes: [
      header,
      N(2, 'Writes n as decimal text.', 'The text hands over both the digit count and each digit without any arithmetic.', 'String(n) gives the decimal digits, most significant first.', 'Peeling digits with % 10 avoids making a copy of the number.', 'Quick digit work when a little extra memory is fine.'),
      N(3, 'Takes the digit count k from the length of the text.', 'Every digit is raised to this power, so it is needed before any power is built.', 'text.length counts the characters, one per digit.', 'Counting with repeated division by 10 gives the same number.', 'Finding how many digits a number has.'),
      N(4, 'Starts the sum of powers at 0.', 'Nothing has been added yet.', 'A let that grows by one power per digit.', 'reduce over the characters would hide the steps.', 'Accumulating a total.'),
      N(5, 'Declares i, the position of the digit being used.', 'Declared before the loop so each step can show it.', 'The loop below runs it from 0 to k - 1.', 'A let inside the for header works the same.', 'Loop counters shown in a step-by-step trace.'),
      N(6, 'Declares t, the count of multiplications done for this power.', 'Declared before the loops so each step can show it.', 'The inner loop runs it from 0 to k - 1.', 'Math.pow or ** would do the power in one call and hide the cost.', 'Loop counters shown in a step-by-step trace.'),
      N(7, 'Declares p, the power being built.', 'Declared before the loops so each step can show it.', 'Each digit resets it to 1 before multiplying.', 'Declaring it inside the loop would hide it from the trace.', 'Holding a product while it is built.'),
      N(8, 'Visits each digit of n in turn.', 'Every digit contributes one power to the sum.', 'i runs over the positions 0 … k - 1 of the text.', 'The order does not matter for a sum; left to right reads naturally.', 'Scanning every character of a string.'),
      N(9, 'Resets the power p to 1 for this digit.', '1 is the empty product, so k multiplications give digit^k.', 'A plain assignment.', 'Starting at the digit itself would need k - 1 multiplications and a special case for k = 1.', 'Starting a fresh product.'),
      N(10, 'Repeats the multiplication k times.', 'digit^k is the digit multiplied by itself k times.', 't counts from 0 up to k - 1.', 'Squaring repeatedly needs only about log k multiplications.', 'Computing a power by repeated multiplication.'),
      N(11, 'Multiplies p by the current digit.', 'After t + 1 rounds p holds the digit to the power t + 1.', 'Number(text[i]) turns the character into its digit value.', 'Converting the character once outside the inner loop would save repeated work.', 'One factor of a power.'),
      N(13, 'Adds this digit\'s power to the sum.', 'The Armstrong test compares the total of all the powers with n.', 'A plain addition.', 'Stopping early when the sum passes n is a small speed-up the problem does not need.', 'Accumulating a total.'),
      N(15, 'Answers whether the sum of powers equals n.', 'That equality is the definition of an Armstrong number.', 'A strict comparison of two numbers.', 'Comparing text would also work but adds a conversion.', 'Checking a definition at the end of a computation.'),
    ],
    complexity: { time: 'O(d²)', space: 'O(d)', reason: 'Each of the d digits builds its power with d multiplications; the text copy of n takes d characters.' },
  },
  optimal: {
    name: 'Peel digits with arithmetic, power by squaring',
    idea: 'Count the digits by dividing by 10 until nothing is left. Then peel the digits off again with % 10 and raise each one to the power k by repeated squaring: walk the bits of k, squaring the base each round and multiplying it in when the bit is 1. Each power costs about log k multiplications instead of k, and no text copy is made.',
    watch: ['k', 'm', 'sum', 'digit', 'base', 'e', 'p'],
    listing: `function solve({ n }) {
  let k = 0;
  let m = n;
  while (m > 0) {
    k++;
    m = Math.floor(m / 10);
  }
  let sum = 0;
  let digit = 0;
  let base = 0;
  let e = 0;
  let p = 1;
  m = n;
  while (m > 0) {
    digit = m % 10;
    base = digit;
    e = k;
    p = 1;
    while (e > 0) {
      if (e % 2 === 1) {
        p = p * base;
      }
      base = base * base;
      e = Math.floor(e / 2);
    }
    sum = sum + p;
    m = Math.floor(m / 10);
  }
  return sum === n;
}`,
    notes: [
      header,
      N(2, 'Starts the digit count k at 0.', 'The count is built up one digit at a time below.', 'A let that grows by one per digit.', 'String(n).length gives it in one call, at the cost of a text copy.', 'Counting digits with arithmetic.'),
      N(3, 'Copies n into m, the part not yet counted.', 'The counting loop destroys its copy, and n is still needed.', 'A plain copy into a let.', 'Reusing n itself would lose the value to compare at the end.', 'Working on a copy of the input.'),
      N(4, 'Repeats while some digits are left in m.', 'Each pass removes one digit, so the passes count the digits.', 'The loop ends when m reaches 0.', 'A logarithm (Math.log10) can be off by one through rounding.', 'Counting digits by repeated division.'),
      N(5, 'Counts one more digit.', 'This pass is about to remove one digit from m.', 'k grows by one with the ++ operator.', 'Nothing simpler counts the passes.', 'Counting loop passes.'),
      N(6, 'Drops the last digit of m.', 'Dividing by 10 and rounding down removes the units digit.', 'Math.floor(m / 10) is whole-number division.', 'Subtracting the digit first gives the same result with more work.', 'Removing a number\'s last decimal digit.'),
      N(8, 'Starts the sum of powers at 0.', 'Nothing has been added yet.', 'A let that grows by one power per digit.', 'reduce over a digit array would need the array built first.', 'Accumulating a total.'),
      N(9, 'Declares digit, the digit being used.', 'Declared before the loop so every step can show it.', 'It is overwritten in each pass.', 'A const inside the loop would hide it between passes.', 'Holding the current item of a scan.'),
      N(10, 'Declares base, the repeatedly squared value.', 'Declared before the loop so every step can show it.', 'Each digit sets it to the digit itself.', 'A separate power function would hide its steps.', 'Setting up exponentiation by squaring.'),
      N(11, 'Declares e, the part of the exponent still to apply.', 'Declared before the loop so every step can show it.', 'Each digit sets it to k.', 'Shifting bits (e >> 1) works the same for small exponents.', 'Setting up exponentiation by squaring.'),
      N(12, 'Declares p, the power being built.', 'Declared before the loop so every step can show it.', 'Each digit resets it to 1.', 'Math.pow would do it in one call and hide the method.', 'Holding a product while it is built.'),
      N(13, 'Copies n into m again for the second pass.', 'The first pass used m up; the digits are needed once more.', 'A plain assignment.', 'Storing the digits in an array in the first pass would avoid a second pass but use O(d) memory.', 'Walking a number\'s digits twice.'),
      N(14, 'Repeats while digits are left in m.', 'Each pass handles the last digit and then removes it.', 'The loop ends when m reaches 0.', 'Going from the most significant digit needs a power of 10 first.', 'Walking a number\'s digits from the right.'),
      N(15, 'Takes the last digit of m.', 'The remainder after division by 10 is the units digit.', 'm % 10 gives the units digit.', 'Reading a character of a text copy works too.', 'Extracting a decimal digit.'),
      N(16, 'Starts base at the digit.', 'Squaring base walks through digit, digit², digit⁴, …', 'A plain copy of the digit into base.', 'Using digit directly would lose it after the first squaring.', 'Exponentiation by squaring.'),
      N(17, 'Starts e at the digit count k.', 'The bits of k say which squares go into the power.', 'A plain copy of k.', 'Using k itself would destroy it for the next digit.', 'Exponentiation by squaring.'),
      N(18, 'Resets the power p to 1.', '1 is the empty product, the starting point for multiplying squares in.', 'A plain assignment.', 'Starting at the digit would need the lowest bit handled separately.', 'Starting a fresh product.'),
      N(19, 'Repeats while bits of the exponent remain.', 'Each pass handles one bit of e, so there are about log₂ k passes.', 'The loop ends when e reaches 0.', 'Multiplying k times would take k passes instead.', 'The loop of exponentiation by squaring.'),
      N(20, 'Checks whether the lowest bit of e is 1.', 'A 1 bit means the current square is part of digit^k.', 'e % 2 is the lowest bit.', 'e & 1 tests the same bit.', 'Reading an exponent in binary.'),
      N(21, 'Multiplies the current square into p.', 'This bit of k contributes base (a square of the digit) to the power.', 'A plain multiplication.', 'Skipping it for 1 bits would give the wrong power.', 'Exponentiation by squaring.'),
      N(23, 'Squares base for the next bit.', 'The next bit of k stands for twice the exponent.', 'base * base doubles the exponent it stands for.', 'Recomputing powers from scratch each time loses the saving.', 'Exponentiation by squaring.'),
      N(24, 'Drops the lowest bit of e.', 'That bit has been handled.', 'Whole-number division by 2.', 'e >> 1 does the same for small numbers.', 'Walking an exponent\'s bits.'),
      N(26, 'Adds digit^k to the sum.', 'The test compares the total of all the powers with n.', 'A plain addition.', 'Stopping as soon as the sum passes n is an optional speed-up.', 'Accumulating a total.'),
      N(27, 'Drops the digit just used.', 'The next pass should see the next digit to the left.', 'Whole-number division by 10.', 'Nothing simpler removes the last digit.', 'Walking a number\'s digits from the right.'),
      N(29, 'Answers whether the sum of powers equals n.', 'That equality is the definition of an Armstrong number.', 'A strict comparison of two numbers.', 'Nothing else is needed.', 'Checking a definition.'),
    ],
    complexity: { time: 'O(d log d)', space: 'O(1)', reason: 'Counting takes d divisions; each of the d digits builds its power in about log₂ d squaring rounds; only a handful of numbers are stored.' },
  },
  teaching: {
    statement: 'Given a positive whole number n with k decimal digits, decide whether n is an Armstrong number: raising every digit of n to the power k and adding the results gives back exactly n.',
    inputFormat: 'n: one positive whole number (here 1 to 100,000,000).',
    outputFormat: 'true when the digit-power sum equals n, otherwise false.',
    intuition: 'The check is just the definition: find k, then add up digit^k over all digits. The only choices are how to get the digits (text or % 10) and how to raise them to the power k (repeated multiplication or squaring).',
    bruteForce: 'Read the digits from a text copy and build each power with k multiplications: O(d²) time.',
    optimal: 'Peel digits with % 10 and raise them by repeated squaring: O(d log d) time and O(1) memory.',
    edgeCases: ['n = 1: one digit, and 1¹ = 1, so it is an Armstrong number.', 'Every one-digit number is an Armstrong number.', 'A number with zeros, like 8208, where 0^k adds nothing.', 'n = 100,000,000 has 9 digits, so k is 9, not 8.'],
    mistakes: ['Using a fixed power 3 for every number instead of the digit count k.', 'Counting digits after the digit loop has already reduced n to 0.', 'Destroying n while peeling digits and then comparing the sum with the changed value.'],
    hints: ['What is k for n = 54748, and what powers do you need?', 'How do you get the last digit of a number, and how do you remove it?'],
    interview: 'Restate the definition with k = digit count, and ask about the range so you know the sum fits in an integer (9 × 9⁹ is under 4·10⁹). The plain digit loop is expected; mention fast exponentiation or a 0–9 power table as an improvement.',
  },
  examples: [
    { name: 'Four digits with a zero', raw: { n: '8208' }, why: '8⁴ + 2⁴ + 0⁴ + 8⁴ = 4096 + 16 + 0 + 4096 = 8208: true. k = 4 also exercises the even-bit branch of the squaring.' },
    { name: 'Smallest n', raw: { n: '1' }, why: 'One digit, so 1¹ = 1: true.' },
    { name: 'Five digits, true', raw: { n: '54748' }, why: '5⁵ + 4⁵ + 7⁵ + 4⁵ + 8⁵ = 3125 + 1024 + 16807 + 1024 + 32768 = 54748: true.' },
    { name: 'Not Armstrong', raw: { n: '250' }, why: '2³ + 5³ + 0³ = 133, not 250: false.' },
    { name: 'Largest n', raw: { n: '100000000' }, why: 'Nine digits: the sum is 1, far from n, so false; this is the longest run.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.35) return { n: S(KNOWN[randInt(rand, 0, KNOWN.length - 1)] ?? 1) };
    if (r < 0.55) return { n: S(randInt(rand, 1, 999)) };
    return { n: S(randInt(rand, 1, MAX)) };
  },
});
