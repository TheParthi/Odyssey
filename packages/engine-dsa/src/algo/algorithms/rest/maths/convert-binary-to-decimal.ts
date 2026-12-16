import { textViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, err, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the value of the binary string s as an ordinary whole number',
  's',
  'A plain function reading the string once; no built-in parser is used so the arithmetic is visible.',
  'Reading bit fields, flags or any base-2 text into a number.',
);

const MAX_LEN = 30;

export const convertBinaryToDecimal = problem<In, number>({
  id: 'convert-binary-to-decimal',
  title: 'Convert Binary to Decimal',
  source: restCredit(734, 'Convert Binary to Decimal', [
    page('TakeUForward practice page: "Convert Binary to Decimal"', 'https://takeuforward.org/practice/dsa/convert-binary-to-decimal'),
  ]),
  family: 'math',
  catalogueIds: ['t0734'],
  fields: [{ name: 's', label: 'Binary string', hint: `1 to ${String(MAX_LEN)} characters, each 0 or 1, for example 10110.` }],
  limits: `1 to ${String(MAX_LEN)} characters of 0 and 1; leading zeros are allowed. Same as the original.`,
  parse(raw): Parsed<In> {
    const s = (raw['s'] ?? '').trim();
    if (s === '') return err('s', 'Enter a binary string such as 10110.');
    if (s.length > MAX_LEN) return err('s', `${String(s.length)} characters is over the limit of ${String(MAX_LEN)}.`);
    if (!/^[01]+$/.test(s)) return err('s', `"${s}" may contain only the characters 0 and 1.`);
    return { ok: true, input: { s } };
  },
  oracle({ s }) {
    return parseInt(s, 2);
  },
  format: (o) => String(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' && v['i'] < input.s.length ? v['i'] : -1;
    const rows = [{ label: 's', text: input.s, hot: i >= 0 ? [i] : [], done: i > 0 ? Array.from({ length: i }, (_, j) => j) : [] }];
    if (typeof v['power'] === 'number') rows.push({ label: 'power', text: String(v['power']), hot: [], done: [] });
    if (typeof v['value'] === 'number') rows.push({ label: 'value', text: String(v['value']), hot: [], done: [] });
    return textViz(rows, 'the binary string (current bit highlighted) and the value so far');
  },
  brute: {
    name: 'Add the place value of every 1 bit',
    idea: 'The bit at index i, counted from the left, is worth 2 to the power (length - 1 - i). For every 1 bit, build that power by doubling 1 the right number of times and add it to the total.',
    watch: ['i', 'k', 'power', 'value'],
    listing: `function solve({ s }) {
  let value = 0;
  let power = 1;
  let i = 0;
  let k = 0;
  for (i = 0; i < s.length; i++) {
    if (s[i] === '1') {
      power = 1;
      for (k = 0; k < s.length - 1 - i; k++) {
        power *= 2;
      }
      value += power;
    }
  }
  return value;
}`,
    notes: [
      header,
      N(2, 'Starts the decimal total at zero.', 'An all-zero string must give 0.', 'Each 1 bit adds its place value to it.', 'Starting from the first bit would need a special case for one-character strings.', 'Accumulating a positional sum.'),
      N(3, 'Declares power, the place value of the current bit.', 'It is rebuilt for each 1 bit, so it is kept in a named variable.', 'Reset to 1 and doubled as needed.', 'Math.pow(2, e) would hide the repeated doubling that this approach is about.', 'Computing a power by repeated multiplication.'),
      N(4, 'Declares i, the index of the bit being read.', 'Declared before the loop so the trace shows it in each step.', 'Runs from 0 (leftmost bit) to the end.', 'A let inside the for header works the same.', 'Loop counters in a trace.'),
      N(5, 'Declares k, the counter of the inner doubling loop.', 'Shown in the trace while a power is being built.', 'Runs from 0 to the exponent of the current bit.', 'Declaring it inside the inner for would make it vanish between bits.', 'Nested loop counters.'),
      N(6, 'Visits every bit from left to right.', 'Each 1 bit contributes its own place value.', 'i goes from 0 to s.length - 1.', 'Reading from the right would let the power grow by one doubling per step; that is a different method.', 'Scanning a string once.'),
      N(7, 'Checks whether the current bit is 1.', 'A 0 bit adds nothing, so it is skipped.', 'Compares the character with the text "1".', 'Number(s[i]) * power would multiply by zero instead of skipping.', 'Filtering positions that matter.'),
      N(8, 'Resets the place value to 1 before building it.', 'Each bit needs its own power, not the previous one.', 'A plain assignment.', 'Reusing the last power would need the bits in a fixed order.', 'Restarting a computation per item.'),
      N(9, 'Doubles once for every position to the right of the bit.', 'The bit is worth 2 to the power of how many bits follow it.', 'The exponent is s.length - 1 - i.', 'A shift 1 << e is faster but breaks past 31 bits.', 'Building a power of two step by step.'),
      N(10, 'Doubles the place value.', 'Each position to the left is worth twice as much.', 'Multiplies power by 2 in place.', 'Adding power to itself is the same.', 'Repeated doubling.'),
      N(12, 'Adds the finished place value to the total.', 'The number is the sum of the place values of its 1 bits.', 'Adds power to value in place.', 'Collecting the powers in a list first would waste memory.', 'Positional notation in any base.'),
      N(15, 'Returns the decimal value.', 'Every 1 bit has added its place value.', 'value is an ordinary number, below 2³⁰ here.', 'Returning a string would not match the integer output.', 'Finishing a base conversion.'),
    ],
    complexity: { time: 'O(D²)', space: 'O(1)', reason: 'For each of the D bits the power is rebuilt with up to D - 1 doublings; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Double and add (Horner’s rule)',
    idea: 'Read the bits from left to right keeping the value of the prefix read so far. Appending one more bit doubles the old value and adds the bit, so a single multiply and add per character gives the answer.',
    watch: ['i', 'value'],
    listing: `function solve({ s }) {
  let value = 0;
  let i = 0;
  for (i = 0; i < s.length; i++) {
    value = value * 2 + (s.charCodeAt(i) - 48);
  }
  return value;
}`,
    notes: [
      header,
      N(2, 'Starts the value of the empty prefix at zero.', 'Before any bit is read, the number is 0.', 'Each bit updates it once.', 'Starting with the first bit would need a guard for short input.', 'Folding a sequence into one number.'),
      N(3, 'Declares i, the index of the next bit.', 'Declared before the loop so the trace shows it.', 'Runs from 0 to s.length - 1.', 'A let inside the for header works the same.', 'Loop counters in a trace.'),
      N(4, 'Reads the bits from left to right.', 'The prefix value can be extended one bit at a time.', 'One pass over the string.', 'Right to left also works but needs a separate power variable.', 'Single pass over the input.'),
      N(5, 'Shifts the old value one place left and adds the new bit.', 'Appending bit b to a binary number x gives 2x + b.', 'charCodeAt(i) - 48 turns "0"/"1" into 0/1.', 'value << 1 | bit is the same for up to 31 bits.', 'Horner’s rule for evaluating digits in any base.'),
      N(7, 'Returns the value of the whole string.', 'The prefix is now the entire input.', 'An ordinary number below 2³⁰.', 'parseInt(s, 2) gives the same result in one call.', 'Finishing a base conversion.'),
    ],
    complexity: { time: 'O(D)', space: 'O(1)', reason: 'One multiply and one add for each of the D characters; only the running value is stored.' },
  },
  teaching: {
    statement: 'You are given a string of 0s and 1s that writes a non-negative whole number in base 2, possibly with leading zeros. Return the same number written as an ordinary base-10 integer.',
    inputFormat: 's: a string of 1 to 30 characters, each 0 or 1. Leading zeros may appear.',
    outputFormat: 'One whole number: the value of s in decimal, between 0 and 2³⁰ - 1.',
    intuition: 'In base 2 each position is worth twice the position to its right. Either add up the place values of the 1 bits, or grow the number bit by bit: reading one more bit doubles what you had and adds the new bit.',
    bruteForce: 'For each 1 bit, compute 2 to the power of the number of bits after it by repeated doubling, and add it up. O(D²) multiplications.',
    optimal: 'Keep value = 0 and for each character do value = 2 · value + bit. O(D) time, O(1) space.',
    edgeCases: ['Leading zeros such as 000111 do not change the value (7).', 'A string of only zeros gives 0.', 'A single character, 0 or 1, gives 0 or 1.', 'Thirty 1s give 2³⁰ - 1, the largest allowed value.'],
    mistakes: ['Giving the leftmost bit weight 2⁰ instead of the rightmost one.', 'Using a 32-bit shift on longer strings and overflowing.', 'Adding the character "1" instead of the number 1.'],
    hints: ['What is the value of a binary number after you write one more bit on its right?', 'How much is the bit in the last position worth? The one before it?'],
    interview: 'State the positional formula first, then present Horner’s rule as the one-pass version. Mention that the same loop converts from any base by replacing 2 with the base.',
  },
  examples: [
    { name: 'Mixed bits', raw: { s: '10110' }, why: '16 + 4 + 2 = 22.' },
    { name: 'Leading zeros', raw: { s: '000111' }, why: 'The zeros in front add nothing: the value is 4 + 2 + 1 = 7.' },
    { name: 'Single zero', raw: { s: '0' }, why: 'The smallest input: no 1 bits, so the value is 0.' },
    { name: 'Single one', raw: { s: '1' }, why: 'The last bit alone is worth 1.' },
  ],
  generate(rand) {
    const len = rand() < 0.2 ? randInt(rand, 1, 3) : randInt(rand, 1, MAX_LEN);
    let s = '';
    for (let j = 0; j < len; j++) s += rand() < 0.5 ? '0' : '1';
    return { s };
  },
});
