import { textViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, err, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly num: string;
}

const header = solveNote(
  'returns "even" or "odd" for the whole-number part of a decimal number given as text',
  'num',
  'A plain function on the text of the number: reading the digits directly avoids floating-point rounding.',
  'Number-format puzzles where the input is text: parity, digit checks, validation of user input.',
);

const SHAPE = /^-?\d{1,10}(\.\d{1,6})?$/;

function parityOracle(num: string): string {
  const whole = num.replace('-', '').split('.')[0] ?? '0';
  return BigInt(whole) % 2n === 0n ? 'even' : 'odd';
}

export const checkWhetherAFloatingPointNumberIsEvenOrOdd = problem<In, string>({
  id: 'check-whether-a-floating-point-number-is-even-or-odd',
  title: 'Check Whether a Floating-Point Number is Even or Odd',
  source: restCredit(915, 'Check Whether a Floating-Point Number is Even or Odd', [
    page('TakeUForward practice page: "Check Whether a Floating-Point Number is Even or Odd"', 'https://takeuforward.org/practice/dsa/check-whether-a-floating-point-number-is-even-or-odd'),
  ]),
  family: 'math',
  catalogueIds: ['t0915'],
  fields: [{ name: 'num', label: 'Number', hint: 'A decimal number such as 37.250 or -15.5: up to 10 digits before the point and up to 6 after it.' }],
  limits: 'Up to 10 digits before the decimal point and up to 6 after it, as in the original. A leading minus sign is accepted; the point and fraction are optional.',
  parse(raw): Parsed<In> {
    const t = (raw['num'] ?? '').trim();
    if (t === '') return err('num', 'Enter a number, for example 37.250.');
    if (!SHAPE.test(t)) return err('num', 'Write num as digits with an optional minus sign and decimal point: at most 10 digits before the point and 6 after.');
    return { ok: true, input: { num: t } };
  },
  oracle: ({ num }) => parityOracle(num),
  format: (o) => o,
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : typeof v['end'] === 'number' ? v['end'] - 1 : -1;
    const dot = input.num.indexOf('.');
    const rows = [{ label: 'num', text: input.num, hot: i >= 0 ? [i] : [], off: dot === -1 ? [] : Array.from({ length: input.num.length - dot }, (_, j) => dot + j) }];
    if (typeof v['value'] === 'number') rows.push({ label: 'value', text: String(v['value']), hot: [], off: [] });
    return textViz(rows, 'the digits of num; the decimal point and everything after it are ignored');
  },
  brute: {
    name: 'Rebuild the whole-number part, then divide by 2',
    idea: 'Read the digits before the decimal point one by one and build their value (value · 10 + digit). Then test that value with % 2. It works, but it builds a full number just to learn one bit of it, and longer inputs would overflow.',
    watch: ['i', 'value'],
    listing: `function solve({ num }) {
  let value = 0;
  let i = num[0] === '-' ? 1 : 0;
  while (i < num.length && num[i] !== '.') {
    value = value * 10 + Number(num[i]);
    i++;
  }
  if (value % 2 === 0) return 'even';
  return 'odd';
}`,
    notes: [
      header,
      N(2, 'Starts the whole-number value at 0.', 'Digits are added one at a time from the left.', 'A plain number, multiplied by 10 before each new digit.', 'parseFloat then Math.trunc would also work but goes through floating point.', 'Turning a digit string into a number (Horner\'s rule).'),
      N(3, 'Starts reading after a minus sign, if there is one.', 'The sign does not change whether the whole part is even.', 'i is 1 when the first character is "-", else 0.', 'Stripping the sign with a string replace makes a copy.', 'Skipping a sign before reading digits.'),
      N(4, 'Keeps reading until the decimal point or the end.', 'Only the digits before the point form the whole-number part.', 'Two conditions: still inside the text, and not at ".".', 'Splitting on "." first would make new strings.', 'Scanning a prefix of a string.'),
      N(5, 'Adds this digit to the value.', 'Shifting the old value one place left and adding the digit builds the number exactly.', 'value · 10 + the digit; Number turns "7" into 7.', 'Building a string and converting at the end does the same in two steps.', 'Parsing digits left to right.'),
      N(6, 'Moves to the next character.', 'The next digit, or the point, comes next.', 'i grows by one character.', 'A for loop with the same condition would also do.', 'Advancing a read index.'),
      N(8, 'Answers "even" when the value divides by 2.', 'That is the definition of even for the whole-number part.', 'value % 2 is 0 for even values.', 'Testing value & 1 works only while the value fits in 32 bits.', 'The final parity test.'),
      N(9, 'Answers "odd" otherwise.', 'A remainder of 1 means the whole part is odd.', 'Reached only when the test above failed.', 'Writing it as an else branch is the same.', 'The default answer of a two-way test.'),
    ],
    complexity: { time: 'O(d)', space: 'O(1)', reason: 'Each of the d digits before the point is read once and folded into one number; with many more digits than here the number would need big-integer arithmetic.' },
  },
  optimal: {
    name: 'Read only the last digit before the point',
    idea: 'A whole number is even exactly when its last digit is 0, 2, 4, 6 or 8, because 10 is even. So find the decimal point and look at the one digit just before it; no number needs to be built at all, however long the input.',
    watch: ['dot', 'end', 'last'],
    listing: `function solve({ num }) {
  const dot = num.indexOf('.');
  const end = dot === -1 ? num.length : dot;
  const last = num[end - 1];
  if ('02468'.includes(last)) return 'even';
  return 'odd';
}`,
    notes: [
      header,
      N(2, 'Finds the position of the decimal point.', 'The whole-number part ends just before it.', 'indexOf gives -1 when there is no point at all.', 'Splitting the text on "." would create new strings.', 'Locating a separator in text.'),
      N(3, 'Sets end to where the whole-number part stops.', 'Without a point, the whole text is the whole-number part.', 'Uses the text length when dot is -1, else dot.', 'Appending ".0" to inputs without a point would also work, with a copy.', 'Handling an optional part of a format.'),
      N(4, 'Takes the last digit of the whole-number part.', 'Only this digit decides parity, since 10 is even.', 'Reads the character at end - 1.', 'Converting the whole part to a number is what the brute force does.', 'Using the last-digit rule for divisibility by 2.'),
      N(5, 'Answers "even" when that digit is 0, 2, 4, 6 or 8.', 'Those are exactly the even final digits.', 'Checks whether the digit appears in the text "02468".', 'Number(last) % 2 === 0 is the same test.', 'The parity test on one digit.'),
      N(6, 'Answers "odd" otherwise.', 'Any other last digit (1, 3, 5, 7, 9) is odd.', 'Reached only when the test above failed.', 'An else branch reads the same.', 'The default answer of a two-way test.'),
    ],
    complexity: { time: 'O(d)', space: 'O(1)', reason: 'Finding the point scans the text once (d characters at most); after that a single digit is read. No number is built, so it never overflows.' },
  },
  teaching: {
    statement: 'You are given a decimal number as text, such as 37.250. Decide whether it is "even" or "odd" by looking only at its whole-number part, the digits before the decimal point. The digits after the point, including any trailing zeros, are ignored.',
    inputFormat: 'num: a decimal number with up to 10 digits before the point and up to 6 after; an optional minus sign; the point may be missing.',
    outputFormat: 'The word "even" or the word "odd", for the whole-number part.',
    intuition: 'Ignore the fraction, then use the school rule: a whole number is even when its last digit is even. So only one digit of the input matters, the one just before the point.',
    bruteForce: 'Rebuild the whole-number part digit by digit, then take it modulo 2: O(d) time, O(1) memory, but it builds a number that could overflow for long inputs.',
    optimal: 'Find the decimal point and test the single digit before it: O(d) to find the point, O(1) work after that, no overflow possible.',
    edgeCases: ['No decimal point (like 8) → the whole text is the whole-number part.', 'A whole part of 0 (like 0.75) → 0 is even.', 'Trailing zeros after the point (37.250) change nothing.', 'A negative number (-15.5) → the sign does not affect parity.'],
    mistakes: ['Looking at the last digit of the whole text, which is in the fraction.', 'Using the last non-zero digit after the point (a different puzzle) instead of the whole-number part.', 'Parsing as a float and rounding instead of cutting off the fraction (7.9 would become 8).'],
    hints: ['Which part of the number does the question care about?', 'Why does the last digit of a whole number decide whether it is even?'],
    interview: 'Clarify which digits count, because "even or odd" for a decimal is not standard. Read the input as text to dodge float rounding, then use the last-digit rule; mention negative numbers and inputs without a point.',
  },
  examples: [
    { name: 'Trailing zero', raw: { num: '37.250' }, why: 'The whole part 37 ends in 7: odd, and the 0 at the end of the fraction plays no part.' },
    { name: 'Even whole part', raw: { num: '1204.9' }, why: 'The whole part 1204 ends in 4: even, though the fraction ends in 9.' },
    { name: 'Negative number', raw: { num: '-15.5' }, why: 'The minus sign is skipped; 15 is odd.' },
    { name: 'No decimal point', raw: { num: '8' }, why: 'Without a point the whole text is the whole part; 8 is even.' },
    { name: 'Zero whole part', raw: { num: '0.75' }, why: 'The whole part is 0, which is even.' },
  ],
  generate(rand) {
    const digits = (len: number): string => Array.from({ length: len }, () => String(randInt(rand, 0, 9))).join('');
    const wholeLen = randInt(rand, 1, 10);
    const whole = wholeLen === 1 ? digits(1) : String(randInt(rand, 1, 9)) + digits(wholeLen - 1);
    const frac = rand() < 0.2 ? '' : '.' + digits(randInt(rand, 1, 6));
    const sign = rand() < 0.2 ? '-' : '';
    return { num: sign + whole + frac };
  },
});
