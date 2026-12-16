import { textViz } from '../../basics/kit.js';
import { word } from '../../../inputs.js';
import type { Parsed } from '../../../types.js';
import { N, err, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns true when the number written in the digit string s is a multiple of 9',
  's, the digits as text',
  'The number can be far too long for any built-in integer type, so it stays a string and is read digit by digit.',
  'Huge numbers given as text appear in divisibility, big-number and modular arithmetic questions.',
);

const MAX_LEN = 40;

export const checkIfALargeNumberIsDivisibleBy9 = problem<In, boolean>({
  id: 'check-if-a-large-number-is-divisible-by-9',
  title: 'Check if a Large Number is Divisible by 9',
  source: restCredit(889, 'Check if a Large Number is Divisible by 9', [
    page('TakeUForward practice page: "Check if a Large Number is Divisible by 9"', 'https://takeuforward.org/practice/dsa/check-if-a-large-number-is-divisible-by-9'),
  ]),
  family: 'math',
  catalogueIds: ['t0889'],
  fields: [{ name: 's', label: 's', hint: `The number as a string of up to ${String(MAX_LEN)} digits, no leading zeros, for example 8172.` }],
  limits: `1 ≤ length of s ≤ ${String(MAX_LEN)} here so every digit is visible; the original allows up to 10⁶ digits.`,
  parse(raw): Parsed<In> {
    const w = word(raw['s'], 's', { min: 1, max: MAX_LEN, alphabet: /^[0-9]+$/, describe: 'the digits 0 to 9' });
    if (!w.ok) return w;
    if (w.input.length > 1 && w.input[0] === '0') return err('s', 'The number must not start with 0 (only "0" itself may).');
    return { ok: true, input: { s: w.input } };
  },
  oracle({ s }) {
    return BigInt(s) % 9n === 0n;
  },
  format: (o) => String(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    const done = Array.from({ length: Math.max(0, Math.min(i, input.s.length)) }, (_, k) => k);
    const rows = [{ label: 's', text: input.s, hot: i >= 0 && i < input.s.length ? [i] : [], done }];
    if (typeof v['quotient'] === 'string') rows.push({ label: 'quotient', text: v['quotient'], hot: [], done: [] });
    for (const name of ['cur', 'rem', 'sum']) {
      if (typeof v[name] === 'number') rows.push({ label: name, text: String(v[name]), hot: [], done: [] });
    }
    return textViz(rows, 'the digits, the one being read, and what has been worked out so far');
  },
  brute: {
    name: 'Long division by 9',
    idea: 'Divide the number by 9 the way it is done on paper: carry the remainder, bring down the next digit, write one quotient digit. The full quotient is built, and the number is a multiple of 9 when the final remainder is 0.',
    watch: ['i', 'cur', 'quotient', 'rem'],
    listing: `function solve({ s }) {
  let quotient = '';
  let rem = 0;
  let i = 0;
  let cur = 0;
  for (i = 0; i < s.length; i++) {
    cur = rem * 10 + Number(s[i]);
    quotient += String(Math.floor(cur / 9));
    rem = cur % 9;
  }
  return rem === 0;
}`,
    notes: [
      header,
      N(2, 'Starts the quotient as an empty string.', 'Paper division writes one quotient digit per digit of the number.', 'Each pass appends one character to it.', 'The quotient is not needed for the yes/no answer; that is why this is the brute force.', 'Schoolbook division of a big number by a small one.'),
      N(3, 'Starts the carried remainder at zero.', 'Before the first digit nothing has been carried over.', 'Each pass replaces it with cur % 9, a value from 0 to 8.', 'Using BigInt on the whole string would hide the method and fail for a million digits.', 'Carrying a remainder through long division.'),
      N(4, 'Declares i, the position of the digit being brought down.', 'Declared outside the loop so the trace shows it on every step.', 'The loop sets it to 0, 1, … s.length - 1.', 'A let in the for header would behave the same.', 'Loop counters in a trace.'),
      N(5, 'Declares cur, the small number being divided at each step.', 'It is the carried remainder with the next digit written after it.', 'Set fresh on every pass of the loop.', 'Computing it inline twice would hide the value from the trace.', 'Naming an intermediate value.'),
      N(6, 'Brings down the digits one at a time from left to right.', 'Long division works from the most significant digit.', 'i runs over every index of the string once.', 'Going right to left would not work for division.', 'Scanning a number written as text.'),
      N(7, 'Forms the current dividend: remainder times ten plus the new digit.', 'Bringing down a digit shifts the remainder one place left.', 'Number(s[i]) turns the character into its digit value.', 'cur is at most 8 · 10 + 9 = 89, so it always fits easily.', 'Processing a long number one digit at a time.'),
      N(8, 'Appends the next quotient digit, how many 9s fit in cur.', 'This is the digit written above the line on paper.', 'Math.floor(cur / 9) is between 0 and 9; String turns it into text.', 'Leading zeros in the quotient are kept; they do not matter here.', 'Building a result digit by digit.'),
      N(9, 'Keeps what is left over after taking out the 9s.', 'The leftover is carried into the next digit.', 'cur % 9 gives a value from 0 to 8.', 'Subtracting 9 repeatedly would give the same value more slowly.', 'Carrying a remainder.'),
      N(11, 'Returns whether the final remainder is zero.', 'A zero remainder after the last digit means 9 divides the number.', 'A single comparison gives true or false.', 'Checking the quotient instead would be pointless; the remainder is the answer.', 'Turning a remainder into a divisibility answer.'),
    ],
    complexity: { time: 'O(N)', space: 'O(N)', reason: 'One division step per digit, N digits; the quotient string grows to N characters.' },
  },
  optimal: {
    name: 'Digit sum rule',
    idea: '10 leaves remainder 1 when divided by 9, so every power of 10 does too. A number therefore has the same remainder mod 9 as the sum of its digits: add the digits and test that small sum.',
    watch: ['i', 'sum'],
    listing: `function solve({ s }) {
  let sum = 0;
  let i = 0;
  for (i = 0; i < s.length; i++) {
    sum += s.charCodeAt(i) - 48;
  }
  return sum % 9 === 0;
}`,
    notes: [
      header,
      N(2, 'Starts the digit sum at zero.', 'The rule only needs the sum of all digits.', 'Each pass adds one digit to it.', 'For a million digits the sum is at most 9 · 10⁶, which fits easily.', 'Accumulating a digit sum.'),
      N(3, 'Declares i, the index of the digit being added.', 'Declared outside the loop so the trace shows it on every step.', 'The loop sets it to every index of s.', 'A let in the for header would behave the same.', 'Loop counters in a trace.'),
      N(4, 'Visits every character of the string once.', 'Every digit contributes to the sum, in any order.', 'i runs from 0 to s.length - 1.', 'A for…of loop over the string would also work.', 'Linear scan over text.'),
      N(5, 'Adds the value of the current digit to the sum.', 'Character code minus 48 (the code of "0") is the digit value.', 'charCodeAt avoids creating a new string per digit.', 'Number(s[i]) is clearer but slightly slower.', 'Turning digit characters into values.'),
      N(7, 'Returns whether the digit sum is a multiple of 9.', 'The number and its digit sum leave the same remainder when divided by 9.', 'sum % 9 === 0 gives true or false.', 'Reducing sum modulo 9 inside the loop would also keep it small.', 'The divisibility-by-9 rule.'),
    ],
    complexity: { time: 'O(N)', space: 'O(1)', reason: 'Each of the N digits is read once; only the running sum and the index are stored.' },
  },
  teaching: {
    statement: 'A non-negative whole number is given as a string s of decimal digits, possibly far too long for any integer type. Decide whether the number is exactly divisible by 9.',
    inputFormat: 's: a string of digits 0–9 with no leading zero unless s is "0"; 1 ≤ length ≤ 10⁶ in the original (up to 40 here).',
    outputFormat: 'true when the number is a multiple of 9, otherwise false.',
    intuition: 'Since 10 = 9 + 1, every power of ten leaves remainder 1 when divided by 9. So each digit contributes just its own value to the remainder, and the digit sum decides everything.',
    bruteForce: 'Do long division by 9 digit by digit, building the quotient, and check that the last remainder is 0. O(N) time and O(N) space for the quotient.',
    optimal: 'Add the digits and check that the sum is a multiple of 9. O(N) time, O(1) space.',
    edgeCases: ['s = "0": zero is a multiple of every number, so the answer is true.', 'A single digit: only 0 and 9 are multiples of 9.', 'A very long string: it must never be converted to a normal integer.'],
    mistakes: ['Parsing the whole string into a 64-bit integer, which overflows long before 10⁶ digits.', 'Adding character codes instead of digit values (forgetting to subtract 48).', 'Using the digit-sum rule for 7 or 11, where it does not hold.'],
    hints: ['What remainder does 10 leave when divided by 9? And 100?', 'Can the remainder of a big number be built from its digits alone?'],
    interview: 'Explain why the rule works (10 ≡ 1 mod 9), not just that it does. Mention that the same idea with a running remainder handles any divisor, which is the general tool for huge numbers given as strings.',
  },
  examples: [
    { name: 'Multiple of 9', raw: { s: '8172' }, why: '8 + 1 + 7 + 2 = 18, a multiple of 9, so the answer is true (8172 = 9 · 908).' },
    { name: 'Not a multiple', raw: { s: '40007' }, why: 'The digit sum is 11, which leaves remainder 2, so the answer is false.' },
    { name: 'Zero', raw: { s: '0' }, why: 'The only number allowed to start with 0; zero is divisible by 9, so true.' },
    { name: 'Too long for an integer', raw: { s: '918273645546372819918273645' }, why: 'A 27-digit number whose digits add to 135, a multiple of 9: true without ever forming the integer.' },
  ],
  generate(rand) {
    const len = rand() < 0.2 ? 1 : randInt(rand, 2, MAX_LEN);
    let s = String(randInt(rand, len === 1 ? 0 : 1, 9));
    for (let k = 1; k < len; k++) s += String(randInt(rand, 0, 9));
    if (len > 1 && rand() < 0.4) {
      let sum = 0;
      for (const c of s.slice(0, -1)) sum += Number(c);
      s = s.slice(0, -1) + String((9 - (sum % 9)) % 9);
    }
    return { s };
  },
});
