import { textViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, err, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the octal (base 8) form of the binary string s, without leading zeros',
  's',
  'A plain function; the conversion is written out instead of calling parseInt and toString.',
  'Turning file permission bits or raw bit strings into the short octal form people read.',
);

const MAX_LEN = 30;

export const convertBinaryToOctal = problem<In, string>({
  id: 'convert-binary-to-octal',
  title: 'Convert Binary to Octal',
  source: restCredit(737, 'Convert Binary to Octal', [
    page('TakeUForward practice page: "Convert Binary to Octal"', 'https://takeuforward.org/practice/dsa/convert-binary-to-octal'),
  ]),
  family: 'math',
  catalogueIds: ['t0737'],
  fields: [{ name: 's', label: 'Binary string', hint: `1 to ${String(MAX_LEN)} characters, each 0 or 1, for example 1011101.` }],
  limits: `1 to ${String(MAX_LEN)} characters of 0 and 1, leading zeros allowed. Same as the original.`,
  parse(raw): Parsed<In> {
    const s = (raw['s'] ?? '').trim();
    if (s === '') return err('s', 'Enter a binary string such as 1011101.');
    if (s.length > MAX_LEN) return err('s', `${String(s.length)} characters is over the limit of ${String(MAX_LEN)}.`);
    if (!/^[01]+$/.test(s)) return err('s', `"${s}" may contain only the characters 0 and 1.`);
    return { ok: true, input: { s } };
  },
  oracle({ s }) {
    return parseInt(s, 2).toString(8);
  },
  format: (o) => o,
  pic(v, input) {
    const i = typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < input.s.length ? v['i'] : -1;
    const rows = [{ label: 's', text: input.s, hot: i >= 0 ? [i] : [], done: [] as number[] }];
    if (typeof v['value'] === 'number') rows.push({ label: 'value', text: String(v['value']), hot: [], done: [] });
    if (typeof v['group'] === 'number') rows.push({ label: 'group', text: String(v['group']), hot: [], done: [] });
    if (typeof v['out'] === 'string') rows.push({ label: 'out', text: v['out'], hot: [], done: [] });
    return textViz(rows, 'the binary string, the work in progress and the octal answer so far');
  },
  brute: {
    name: 'Go through the decimal value',
    idea: 'First read the binary string into an ordinary number by doubling and adding each bit. Then write that number in base 8 the school way: the remainder modulo 8 is the last octal digit, divide by 8 and repeat until nothing is left.',
    watch: ['i', 'value', 'out'],
    listing: `function solve({ s }) {
  let value = 0;
  let i = 0;
  let out = '';
  for (i = 0; i < s.length; i++) {
    value = value * 2 + (s.charCodeAt(i) - 48);
  }
  if (value === 0) {
    return '0';
  }
  while (value > 0) {
    out = String(value % 8) + out;
    value = Math.floor(value / 8);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the decimal value at zero.', 'The binary string is first turned into a number.', 'Each bit updates it once.', 'parseInt(s, 2) would do this step in one call.', 'The first half of a two-step base change.'),
      N(3, 'Declares i, the index of the bit being read.', 'Declared before the loop so the trace shows it.', 'Runs over the string left to right.', 'A let in the for header works the same.', 'Loop counters in a trace.'),
      N(4, 'Starts the octal answer as an empty string.', 'Digits are put in front of it as they are found.', 'Remainders come out last digit first.', 'Pushing to an array and reversing works too.', 'Building digits from the right.'),
      N(5, 'Reads every bit from left to right.', 'Each bit extends the number by one place.', 'One pass over s.', 'Right to left with a power of two also works.', 'Single pass over the input.'),
      N(6, 'Doubles the value and adds the new bit.', 'Appending bit b to x gives 2x + b in binary.', 'charCodeAt(i) - 48 turns "0"/"1" into 0/1.', 'A shift would overflow past 31 bits; doubling is safe here.', 'Horner’s rule for reading digits.'),
      N(8, 'Checks for the value zero.', 'The loop below would produce an empty string for 0.', 'Compares the number with 0.', 'Returning out || "0" at the end would also handle it.', 'Guarding the empty case of a digit loop.'),
      N(9, 'Returns "0" for an all-zero input.', 'Zero is written with one digit in any base.', 'A literal string.', 'Padding is not wanted: the answer has no leading zeros.', 'Special case of number formatting.'),
      N(11, 'Repeats while some value is left to write.', 'Each pass peels off one octal digit.', 'Stops when the value reaches 0.', 'A for loop over a known digit count would need the count first.', 'Writing a number in a base by repeated division.'),
      N(12, 'Puts the last octal digit in front of the answer.', 'value % 8 is the digit worth 8⁰ of what is left.', 'String(...) + out prepends it.', 'Appending and reversing at the end is the same work.', 'Extracting digits with a remainder.'),
      N(13, 'Drops the digit just written by dividing by 8.', 'The remaining digits are the quotient.', 'Math.floor keeps it a whole number.', 'value >> 3 would be the same for small values.', 'Shifting a number one digit right.'),
      N(15, 'Returns the octal digits.', 'Every digit has been written, most significant first.', 'out has no leading zeros by construction.', 'Returning the number itself would lose the octal form.', 'Finishing a base conversion.'),
    ],
    complexity: { time: 'O(D)', space: 'O(D)', reason: 'D steps read the number and about D / 3 divisions write it; the answer string is about D / 3 long. It relies on the value fitting in a number, which 30 bits do.' },
  },
  optimal: {
    name: 'Group the bits in threes from the right',
    idea: 'Eight is 2³, so every octal digit stands for exactly three bits. Walk from the right end, collect bits into a group worth 1, 2 and 4, and each time three bits (or the start of the string) are reached write the group as one octal digit. Strip the leading zeros at the end. No big number is ever built, so it works for any length.',
    watch: ['i', 'group', 'weight', 'out', 'start'],
    listing: `function solve({ s }) {
  let out = '';
  let group = 0;
  let weight = 1;
  let start = 0;
  let i = s.length - 1;
  while (i >= 0) {
    group += (s.charCodeAt(i) - 48) * weight;
    weight *= 2;
    if (weight === 8 || i === 0) {
      out = String(group) + out;
      group = 0;
      weight = 1;
    }
    i--;
  }
  while (start < out.length - 1 && out[start] === '0') {
    start++;
  }
  return out.slice(start);
}`,
    notes: [
      header,
      N(2, 'Starts the octal answer as an empty string.', 'Groups are finished right to left, so digits are put in front.', 'One digit is prepended per group.', 'An array plus reverse would do the same.', 'Building output from the right.'),
      N(3, 'Starts the value of the current three-bit group at 0.', 'Each group becomes one octal digit 0-7.', 'Bits are added with weights 1, 2 and 4.', 'Slicing three characters and parsing them is slower to read in a trace.', 'Collecting a fixed-size chunk.'),
      N(4, 'Starts the weight of the next bit in the group at 1.', 'The rightmost bit of a group is worth 1, then 2, then 4.', 'Doubled after each bit.', 'Using the index modulo 3 would need a power lookup.', 'Place values inside a chunk.'),
      N(5, 'Declares start, the index of the first digit kept in the answer.', 'Leading zero digits are skipped once all groups are written.', 'It only moves forward, past zeros.', 'Trimming with repeated slice(1) would copy the string many times.', 'Trimming by index instead of by copying.'),
      N(6, 'Starts at the last character of the string.', 'Groups of three must line up with the right end.', 'i counts down to 0.', 'Padding the left with zeros to a multiple of 3 and going left to right also works.', 'Aligning chunks on the least significant end.'),
      N(7, 'Visits every bit from right to left.', 'Each bit belongs to exactly one group.', 'Stops after index 0.', 'A for loop counting down is equivalent.', 'Reverse scan of a string.'),
      N(8, 'Adds this bit, times its weight, to the group.', 'The group value is the octal digit being formed.', 'charCodeAt(i) - 48 is 0 or 1.', 'A conditional add when the bit is 1 is the same.', 'Weighted sum of bits.'),
      N(9, 'Doubles the weight for the next bit to the left.', 'Bits within a group are worth 1, 2, 4.', 'Multiplies weight by 2 in place.', 'A shift weight <<= 1 is the same here.', 'Moving one place left in binary.'),
      N(10, 'Checks whether the group is complete or the string has ended.', 'A full group has three bits; the leftmost group may be shorter.', 'weight reaches 8 after three bits.', 'Counting bits in a separate counter would work too.', 'Flushing a chunk at its boundary or at the end.'),
      N(11, 'Writes the finished group as one octal digit in front.', 'This group is more significant than those already written.', 'String(group) is a single digit 0-7.', 'A lookup string "01234567" would give the same character.', 'Prepending a digit.'),
      N(12, 'Clears the group for the next three bits.', 'Each digit is built from scratch.', 'A plain assignment.', 'Forgetting it would mix two groups.', 'Resetting a chunk accumulator.'),
      N(13, 'Resets the weight to 1 for the next group.', 'The next bit is the lowest bit of a new group.', 'A plain assignment.', 'Using weight % 8 would hide the reset.', 'Resetting place values at a chunk boundary.'),
      N(15, 'Moves one bit to the left.', 'The loop walks right to left.', 'Decrements i by one.', 'Writing i -= 1 is the same.', 'Reverse iteration.'),
      N(17, 'Moves start past each leading zero, keeping at least one digit.', 'Leading zeros in the input create leading zero groups.', 'Stops before the last digit so an all-zero input gives "0".', 'A regular expression replace would do it in one line.', 'Normalising a number’s text form.'),
      N(18, 'Steps start one digit to the right.', 'The digit at start was a leading zero.', 'Increments the index by one.', 'Slicing on every zero would copy the string each time.', 'Finding the first significant digit.'),
      N(20, 'Returns the octal digits from start onward.', 'Everything before start is a leading zero.', 'One slice copies the remaining digits.', 'Keeping the zeros would give a different text for the same number.', 'Finishing a chunk-wise base conversion.'),
    ],
    complexity: { time: 'O(D)', space: 'O(D)', reason: 'Every bit is visited once and the leading zeros are skipped by one index walk; the answer holds about D / 3 digits. No large number is built, so it also works past 53 bits.' },
  },
  teaching: {
    statement: 'A non-negative whole number is given as a string of 0s and 1s (its base-2 form, maybe with leading zeros). Return the same number written in base 8, as a string with no leading zeros; zero is written "0".',
    inputFormat: 's: a string of 1 to 30 characters, each 0 or 1. Leading zeros may appear.',
    outputFormat: 'A string of octal digits 0-7 with no leading zeros, for example "135"; an all-zero input gives "0".',
    intuition: 'Because 8 = 2³, each octal digit corresponds to exactly three bits. Cut the bit string into threes starting from the right, and each piece is one digit.',
    bruteForce: 'Read the bits into a number with Horner’s rule, then repeatedly take value % 8 as the next digit from the right and divide by 8.',
    optimal: 'Walk from the right, summing bits into a group with weights 1, 2, 4; every three bits (or at the left end) prepend the group as a digit. Skip leading zeros at the end. O(D), no large numbers.',
    edgeCases: ['A single character: "0" gives "0" and "1" gives "1".', 'A length that is not a multiple of 3: the leftmost group is short.', 'Leading zeros in the input, such as 000110, must not show up in the answer ("6").', 'An all-zero string gives exactly "0", not an empty string.'],
    mistakes: ['Grouping from the left, which misaligns every group when the length is not a multiple of 3.', 'Returning an empty string for an all-zero input.', 'Keeping leading zero digits that came from leading zero bits.'],
    hints: ['How many bits does one octal digit stand for?', 'Which end of the string must the groups line up with?'],
    interview: 'Mention both routes: through a number (simple, but limited by integer size) and direct grouping (works for any length). Ask how leading zeros and the all-zero input should be shown; this page assumes no leading zeros and "0" for zero.',
  },
  examples: [
    { name: 'Short leftmost group', raw: { s: '1011101' }, why: 'Grouped from the right: 1 | 011 | 101 gives digits 1, 3, 5, so "135" (decimal 93).' },
    { name: 'Leading zeros', raw: { s: '000110' }, why: 'The groups are 000 and 110; the leading 0 digit is dropped, leaving "6".' },
    { name: 'All zeros', raw: { s: '000' }, why: 'The value is zero, written as the single digit "0".' },
    { name: 'Single bit', raw: { s: '1' }, why: 'The smallest length: one short group worth 1.' },
  ],
  generate(rand) {
    const len = rand() < 0.2 ? randInt(rand, 1, 3) : randInt(rand, 1, MAX_LEN);
    const zeros = rand() < 0.25 ? randInt(rand, 1, 4) : 0;
    let s = '';
    for (let j = 0; j < len; j++) s += j < zeros ? '0' : rand() < 0.5 ? '0' : '1';
    return { s };
  },
});
