import { word } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly N: string;
}

const header = solveNote(
  'returns the decimal value of the octal (base 8) number written in the string N',
  'N, the octal digits as text',
  'A plain function is enough: the digits are read once from the string.',
  'Reading numbers written in another base: Unix file permissions (755), byte dumps, old file formats.',
);

/** The digits with their place values (8 to the power of their distance from the right end). */
function digitsPic(text: string, at: number | null, value: unknown): Viz {
  const digits = text.split('');
  const places = digits.map((_, i) => `8^${S(text.length - 1 - i)}`);
  return gridViz([digits, places], {
    rowLabels: ['digit', 'place'],
    colLabels: digits.map((_, i) => S(i)),
    tones: [0, 1].map(() => digits.map((_, i) => (i === at ? ('on' as const) : at !== null && i < at ? ('done' as const) : ('plain' as const)))),
    current: at === null ? null : [0, at],
    depsLabel: `digits read so far; value = ${typeof value === 'number' ? S(value) : '?'}`,
  });
}

export const convertOctalToDecimal = problem<In, number>({
  id: 'convert-octal-to-decimal',
  title: 'Convert Octal to Decimal',
  source: restCredit(1025, 'Convert Octal to Decimal', [tufPage('convert-octal-to-decimal', 'Convert Octal to Decimal')]),
  family: 'math',
  catalogueIds: ['t1025'],
  fields: [{ name: 'N', label: 'Octal number N', hint: 'Digits 0 to 7 only, 1 to 12 of them (leading zeros are allowed).' }],
  limits: '1–12 octal digits, so every value (at most 8^12 - 1 = 68,719,476,735) is exact in a JavaScript number. (The original allows up to 1,000 digits, which needs big-integer arithmetic.)',
  parse(raw): Parsed<In> {
    const n = word(raw['N'], 'N', { min: 1, max: 12, alphabet: /^[0-7]+$/, describe: 'the octal digits 0 to 7' });
    if (!n.ok) return n;
    return { ok: true, input: { N: n.input } };
  },
  oracle({ N: text }) {
    return Number(BigInt(`0o${text}`));
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = v['i'];
    return digitsPic(input.N, typeof i === 'number' && i < input.N.length ? i : null, v['value']);
  },
  brute: {
    name: 'Add each digit times its own power of 8',
    idea: 'A digit p places from the right end is worth digit × 8^p. For every digit, build 8^p from scratch by multiplying 8 together p times, then add digit × 8^p to the total. Correct, but rebuilding the power for each digit costs about L²/2 multiplications for L digits.',
    watch: ['i', 'digit', 'p', 'k', 'place', 'value'],
    listing: `function solve({ N }) {
  let value = 0;
  for (let i = 0; i < N.length; i++) {
    const digit = Number(N[i]);
    const p = N.length - 1 - i;
    let place = 1;
    for (let k = 0; k < p; k++) {
      place *= 8;
    }
    value += digit * place;
  }
  return value;
}`,
    notes: [
      header,
      N(2, 'Starts the total value at 0.', 'Each digit adds its share to it.', 'A plain number accumulator.', 'Starting from the first digit\'s value would need a special case for it.', 'Summing contributions in a loop.'),
      N(3, 'Visits each digit from left to right, by index i.', 'Every digit contributes to the value.', 'i runs from 0 to the last index of N.', 'Going right to left lets the power grow by one multiplication per digit.', 'Looping over the characters of a number written as text.'),
      N(4, 'Turns the character at i into the number digit.', 'The string holds characters like "7"; arithmetic needs the number 7.', 'Number("7") is 7.', 'N.charCodeAt(i) - 48 does the same without a conversion call.', 'Reading a digit from text.'),
      N(5, 'Works out p, how many places this digit is from the right end.', 'The rightmost digit is worth 8^0, the next 8^1, and so on.', 'p = length - 1 - i.', 'Iterating from the right makes p simply the loop counter.', 'Finding the place value\'s exponent of a digit.'),
      N(6, 'Starts place at 1, which is 8^0.', 'The loop below multiplies it up to 8^p.', 'Every power starts from 1.', 'Math.pow(8, p) or 8 ** p computes it in one call.', 'Building a power by repeated multiplication.'),
      N(7, 'Repeats p times to build 8^p.', 'Each pass multiplies in one more factor of 8.', 'k counts from 0 up to p - 1.', 'Reusing the previous digit\'s power would avoid this inner loop.', 'Repeated multiplication for a power.'),
      N(8, 'Multiplies place by 8.', 'After p passes place equals 8^p.', 'place *= 8 multiplies in place.', 'Shifting left by 3 bits (place << 3) is the same for small values.', 'One factor of a repeated product.'),
      N(10, 'Adds this digit\'s worth, digit × 8^p, to value.', 'An octal number is the sum of its digits times their place values.', 'value += digit * place.', 'Horner\'s rule folds the powers into the running total instead.', 'Summing positional contributions.'),
      N(12, 'Returns the decimal value.', 'Every digit has added its share.', 'value is an ordinary number, printed in decimal.', 'parseInt(N, 8) gives the same for short inputs; the point here is how it works.', 'Handing back an accumulated total.'),
    ],
    complexity: { time: 'O(L²)', space: 'O(1)', reason: 'Digit i rebuilds its power with L - 1 - i multiplications, about L²/2 in total for L digits; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Horner\'s rule: multiply by 8, add the digit',
    idea: 'Read the digits left to right. Before adding the next digit, multiply the running value by 8: every digit already read moves up one place. After the last digit each one has been multiplied by 8 exactly as many times as its place needs.',
    watch: ['i', 'digit', 'value'],
    listing: `function solve({ N }) {
  let value = 0;
  for (let i = 0; i < N.length; i++) {
    const digit = Number(N[i]);
    value = value * 8 + digit;
  }
  return value;
}`,
    notes: [
      header,
      N(2, 'Starts the running value at 0.', 'Before any digit is read, the number read so far is 0.', 'A plain number accumulator.', 'Starting at the first digit works too but needs the loop to begin at 1.', 'The start of Horner\'s rule.'),
      N(3, 'Visits each digit from left to right, by index i.', 'Left to right matches how the number is written: the most significant digit first.', 'i runs from 0 to the last index of N.', 'Right to left would need a separate running power of 8.', 'Looping over the characters of a number written as text.'),
      N(4, 'Turns the character at i into the number digit.', 'Arithmetic needs the number, not the character.', 'Number("5") is 5.', 'N.charCodeAt(i) - 48 avoids the conversion call.', 'Reading a digit from text.'),
      N(5, 'Shifts the value read so far up one octal place and adds the new digit.', 'value always equals the octal number made by the digits up to i.', 'value * 8 moves every earlier digit up a place; + digit fills the new last place.', 'Adding digit × 8^p needs the power for every digit; this needs none.', 'Horner\'s rule for evaluating a number in any base.'),
      N(7, 'Returns the decimal value.', 'After the last digit, value is the whole number.', 'value is an ordinary number, shown in decimal.', 'For 1,000 digits a BigInt would be needed: 8n * value + BigInt(digit).', 'Handing back an accumulated total.'),
    ],
    complexity: { time: 'O(L)', space: 'O(1)', reason: 'One multiplication and one addition per digit for L digits; only the running value is kept (for the original 1,000-digit limit a big integer of O(L) size).' },
  },
  teaching: {
    statement: 'You are given a non-negative number written in octal (base 8) as a string of the digits 0 to 7. Return its value as an ordinary decimal number.',
    inputFormat: 'N: a string of 1 or more digits, each from 0 to 7.',
    outputFormat: 'One whole number: the value of N in decimal.',
    intuition: 'In base 8 each place is worth eight times the place to its right. Reading left to right, every new digit pushes the earlier ones up one place: multiply what you have by 8 and add the new digit.',
    bruteForce: 'Sum digit × 8^p over all digits, building each power 8^p by repeated multiplication: O(L²) multiplications for L digits.',
    optimal: 'Horner\'s rule: value = value × 8 + digit for each digit from the left. O(L) time, O(1) extra space for numbers that fit a machine number.',
    edgeCases: ['A single digit such as "7" → 7; "0" → 0.', 'Leading zeros, such as "0017" → 15; they add nothing.', 'The largest input here, "777777777777" → 68,719,476,735.', 'Very long inputs (the original allows 1,000 digits) overflow a 64-bit integer and need a big-integer type.'],
    mistakes: ['Treating the digits as base 10, so "17" gives 17 instead of 15.', 'Using the digit\'s index from the left as the power instead of its distance from the right.', 'Forgetting to convert the character to a number, so "1" + 0 becomes the string "10".'],
    hints: ['What is the place value of the rightmost digit? Of the one to its left?', 'If you know the value of the first k digits, how do you get the value of the first k + 1?'],
    interview: 'Clarify the size of the input: up to 1,000 octal digits does not fit in a 64-bit integer, so ask whether a big integer or a modulus is expected. Show the place-value sum, then Horner\'s rule, and mention it works for any base.',
  },
  examples: [
    { name: 'Three digits', raw: { N: '345' }, why: '3 × 64 + 4 × 8 + 5 = 229; every digit adds a different place value.' },
    { name: 'A single digit', raw: { N: '7' }, why: 'The smallest length: the value is the digit itself.' },
    { name: 'Leading zeros', raw: { N: '0017' }, why: 'Leading zeros add nothing: 1 × 8 + 7 = 15.' },
    { name: 'Zero', raw: { N: '0' }, why: 'The octal number 0 is 0 in decimal too.' },
    { name: 'Twelve sevens', raw: { N: '777777777777' }, why: 'The largest value allowed here, 8^12 - 1 = 68,719,476,735.' },
  ],
  generate(rand) {
    const len = rand() < 0.2 ? 1 : randInt(rand, 1, 12);
    let text = '';
    for (let k = 0; k < len; k++) text += S(randInt(rand, 0, 7));
    return { N: text };
  },
});
