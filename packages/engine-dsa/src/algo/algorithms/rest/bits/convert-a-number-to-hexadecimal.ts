import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly num: number;
}

const header = solveNote(
  'returns num written in base 16 with lowercase letters, negatives shown as their 32-bit two\'s complement',
  'num',
  'A plain function is enough: one number in, one string out.',
  'Printing memory addresses, colour codes, hashes and register dumps in hexadecimal.',
);

/** num's 32-bit pattern and the part not yet turned into digits. */
function hexPic(v: Vars, input: In): Viz {
  const rows = [{ label: 'num (32-bit pattern)', value: input.num }];
  const left = typeof v['x'] === 'number' ? v['x'] : typeof v['u'] === 'number' ? v['u'] : null;
  if (left !== null) rows.push({ label: 'still to convert', value: left });
  const len = Math.max(1, (input.num >>> 0).toString(2).length);
  return { kind: 'bits', width: Math.min(32, Math.ceil(len / 4) * 4), rows, hot: rows.length > 1 ? 1 : null };
}

export const convertANumberToHexadecimal = problem<In, string>({
  id: 'convert-a-number-to-hexadecimal',
  title: 'Convert a Number to Hexadecimal',
  source: restCredit(335, 'Convert a Number to Hexadecimal', [
    tufPage('convert-a-number-to-hexadecimal', 'Convert a Number to Hexadecimal'),
    doocs(405, 'Convert a Number to Hexadecimal'),
    leetcode('convert-a-number-to-hexadecimal', 405, 'Convert a Number to Hexadecimal'),
  ]),
  family: 'bits',
  catalogueIds: ['t0335'],
  fields: [{ name: 'num', label: 'Number', hint: 'A whole number from -2147483648 to 2147483647 (a 32-bit signed int).' }],
  limits: 'num from -2^31 to 2^31 - 1 — the original limits; at most 8 hex digits keep every trace short.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['num'], 'num', -2147483648, 2147483647);
    if (!n.ok) return n;
    return { ok: true, input: { num: n.input } };
  },
  oracle({ num }) {
    return (num >>> 0).toString(16);
  },
  format: (o) => o,
  pic: hexPic,
  brute: {
    name: 'Subtract powers of 16, biggest first',
    idea: 'Turn a negative num into its unsigned 32-bit value by adding 2^32. Then, for each place value 16^7 down to 16^0, subtract that place value as many times as it fits; the number of subtractions is the digit. Skip zeros until the first non-zero digit.',
    watch: ['u', 'digits', 'out', 'place', 'd'],
    listing: `function solve({ num }) {
  let u = num < 0 ? num + 4294967296 : num;
  const digits = '0123456789abcdef';
  let out = '';
  let place = 268435456;
  let d = 0;
  while (place >= 1) {
    d = 0;
    while (u >= place) {
      u -= place;
      d++;
    }
    if (out !== '' || d > 0 || place === 1) {
      out += digits[d];
    }
    place /= 16;
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Gives u the unsigned 32-bit value of num.', 'Two\'s complement stores a negative num as num + 2^32, and that pattern is what must be printed.', 'Adds 4294967296 (2^32) only when num is negative.', 'num >>> 0 does the same with a bit operator; the plain sum shows why it works.', 'Reading a signed int as unsigned.'),
      N(3, 'Lists the sixteen hex digits in order.', 'A digit value from 0 to 15 picks its character by position.', 'A string read by index: digits[10] is "a".', 'An if chain for 10 to 15 is longer and easy to get wrong.', 'Mapping digit values to characters.'),
      N(4, 'Starts the result as an empty string.', 'Digits are appended from the most significant place down.', 'An empty string to add characters to.', 'Collecting characters in an array and joining also works.', 'Building output left to right.'),
      N(5, 'Starts at place value 16^7 = 268435456.', 'A 32-bit value has at most 8 hex digits, the top one worth 16^7.', 'The literal 268435456 is 16^7.', 'Finding the top place by multiplying up from 1 adds a loop.', 'Converting by place values, biggest first.'),
      N(6, 'Declares d, the digit for the current place.', 'd is watched, so it is declared once before the loop.', 'let d = 0, reset for each place.', 'A const inside the loop would hide it between places.', 'Loop variables that the trace should show.'),
      N(7, 'Visits each place value down to 16^0 = 1.', 'Every one of the 8 places must be given a digit (or skipped as a leading zero).', 'place shrinks by a factor of 16 each pass; below 1 the loop ends.', 'A counter from 7 to 0 with 16 ** p would also work.', 'Walking the places of a number in a base.'),
      N(8, 'Resets the digit count for this place.', 'Each place\'s digit is counted from zero.', 'd = 0 before the subtraction loop.', 'Nothing simpler resets it.', 'Counting afresh for each place.'),
      N(9, 'Keeps subtracting while this place value still fits.', 'The number of times it fits is this place\'s digit, at most 15.', 'Compares what is left with the place value.', 'Math.floor(u / place) finds it in one step; this is the naive way.', 'Division by repeated subtraction.'),
      N(10, 'Takes one place value away.', 'Each subtraction is one unit of this digit.', 'u shrinks by place.', 'u % place keeps the remainder in one step.', 'Division by repeated subtraction.'),
      N(11, 'Counts one more unit of this digit.', 'The count of subtractions is the digit itself.', 'd grows by one, up to 15.', 'Nothing simpler counts them.', 'Division by repeated subtraction.'),
      N(13, 'Checks whether this digit should be written.', 'Leading zeros are dropped, but zeros after the first digit, and a lone 0, are kept.', 'Write when a digit is already out, the digit is non-zero, or this is the last place.', 'Writing every digit then trimming leading zeros also works.', 'Suppressing leading zeros.'),
      N(14, 'Appends the character for digit d.', 'Places are visited from biggest to smallest, so appending keeps the order right.', 'digits[d] picks the character; += adds it at the end.', 'Prepending would need the places in the opposite order.', 'Building output left to right.'),
      N(16, 'Moves to the next smaller place value.', 'Each hex place is worth one sixteenth of the place before it.', 'Divides place by 16; powers of 16 divide exactly down to 1.', 'Math.floor is not needed, and 1 / 16 ends the loop.', 'Walking the places of a number in a base.'),
      N(18, 'Returns the hex string.', 'Every place has been handled.', 'out holds at least one digit because the last place always writes.', 'Returning u would give the leftover, which is 0 now.', 'End of a base conversion.'),
    ],
    complexity: { time: 'O(16 · d)', space: 'O(d)', reason: 'Each of the d = 8 places can take up to 15 subtractions; the output holds at most 8 characters.' },
  },
  optimal: {
    name: 'Read four bits at a time',
    idea: 'One hex digit is exactly four bits. Take the lowest four bits with x & 15, put that digit in front of the result, and drop those bits with an unsigned shift x >>> 4. Unsigned shifting treats a negative num as its 32-bit pattern, so the loop ends after at most 8 digits.',
    watch: ['digits', 'x', 'out'],
    listing: `function solve({ num }) {
  if (num === 0) {
    return '0';
  }
  const digits = '0123456789abcdef';
  let x = num >>> 0;
  let out = '';
  while (x !== 0) {
    out = digits[x & 15] + out;
    x = x >>> 4;
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Checks for zero first.', 'The loop below writes nothing for 0, but the answer must be "0".', 'A single comparison.', 'A do...while loop would write the 0 digit; plain while needs this check.', 'Handling the one value with no non-zero digits.'),
      N(3, 'Returns "0" for zero.', 'Zero is written as a single digit, never as an empty string.', 'Returns the string "0".', 'Returning "" is the classic bug here.', 'Special-casing zero in a base conversion.'),
      N(5, 'Lists the sixteen hex digits in order.', 'A four-bit value from 0 to 15 picks its character by position.', 'A string read by index.', 'String.fromCharCode arithmetic works but hides the mapping.', 'Mapping digit values to characters.'),
      N(6, 'Takes num\'s 32-bit pattern as an unsigned number x.', 'A negative num must print as its two\'s complement, and >>> reads the same bits as unsigned.', 'num >>> 0 shifts by nothing but returns an unsigned 32-bit value.', 'Keeping num signed and using >> would copy the sign bit in forever: an endless loop.', 'Reading a signed int as unsigned in JavaScript.'),
      N(7, 'Starts the result as an empty string.', 'Digits are produced from the lowest place up and put in front.', 'An empty string to prepend to.', 'Pushing into an array and reversing it also works.', 'Building output right to left.'),
      N(8, 'Keeps going while bits remain.', 'When x is 0 every non-zero digit has been written, and no leading zeros appear.', 'Compares x with 0.', 'A fixed 8-pass loop would print leading zeros that then need trimming.', 'Consuming a number digit by digit.'),
      N(9, 'Puts the digit of the lowest four bits in front.', 'x & 15 is the last hex digit of x; earlier digits go to its left.', '15 is 1111 in binary, so the AND keeps the lowest four bits.', 'x % 16 gives the same digit for an unsigned x.', 'Extracting a hex digit with a mask.'),
      N(10, 'Drops the four bits just written.', 'The next digit is in the next four bits.', 'The unsigned shift >>> fills with 0s, so x reaches 0.', 'A signed >> on a negative value never reaches 0.', 'Consuming a number four bits at a time.'),
      N(12, 'Returns the hex string.', 'All non-zero bits have been turned into digits.', 'out holds 1 to 8 characters.', 'Calling toUpperCase would break the lowercase rule.', 'End of a base conversion.'),
    ],
    complexity: { time: 'O(d)', space: 'O(d)', reason: 'One pass per hex digit, d ≤ 8 for a 32-bit value; the output holds d characters.' },
  },
  teaching: {
    statement: 'Write a 32-bit signed integer num in hexadecimal (base 16) using the digits 0–9 and lowercase a–f, with no leading zeros. A negative num is written as its 32-bit two\'s complement bit pattern. Do not use a built-in base conversion.',
    inputFormat: 'num: one whole number from -2147483648 to 2147483647.',
    outputFormat: 'A lowercase hexadecimal string with no leading zeros; "0" when num is 0.',
    intuition: 'Sixteen is 2^4, so each hex digit is exactly four bits of the 32-bit pattern. Reading four bits at a time and shifting them away gives the digits from the last to the first.',
    bruteForce: 'Treat num as unsigned (add 2^32 when negative), then subtract each place value 16^7 … 16^0 as many times as it fits: up to 15 subtractions per place, 8 places.',
    optimal: 'Mask the lowest four bits with & 15, prepend that digit, shift right by 4 with the unsigned shift, and stop when the value is 0: at most 8 rounds.',
    edgeCases: ['num = 0 must give "0", not an empty string.', 'Every negative num gives 8 digits starting with 8 to f.', '-2147483648 is the pattern 1 followed by 31 zeros: "80000000".', '2147483647 gives "7fffffff", the largest positive.', 'Zeros inside the number (such as 4096 → "1000") must be kept.'],
    mistakes: ['Using the signed shift >> on a negative value, which never reaches 0.', 'Returning an empty string for 0.', 'Printing uppercase letters or leading zeros.'],
    hints: ['How many bits make one hex digit?', 'In JavaScript, which shift operator treats the number as unsigned?'],
    interview: 'Say that 16 = 2^4 so a digit is a nibble, explain the mask-and-shift loop, and call out the language detail: an unsigned shift (>>> in Java and JavaScript, or casting to an unsigned 32-bit type in C++) for negatives.',
  },
  examples: [
    { name: 'All letters', raw: { num: '47806' }, why: 'A positive number whose four digits are all letters: "babe".' },
    { name: 'Zero', raw: { num: '0' }, why: 'Edge case: the answer is the single digit "0".' },
    { name: 'Small negative', raw: { num: '-300' }, why: 'Edge case: a negative number prints its two\'s complement pattern, "fffffed4".' },
    { name: 'Most negative int', raw: { num: '-2147483648' }, why: 'The 32-bit limit: only the top bit is set, "80000000".' },
    { name: 'Zeros inside', raw: { num: '4096' }, why: '"1000": the brute force must keep zeros once the first digit is out.' },
  ],
  generate(rand) {
    const r = rand();
    const num = r < 0.1 ? 0 : r < 0.4 ? randInt(rand, -4096, 4096) : r < 0.5 ? (rand() < 0.5 ? -2147483648 : 2147483647) : randInt(rand, -2147483648, 2147483647);
    return { num: S(num) };
  },
});
