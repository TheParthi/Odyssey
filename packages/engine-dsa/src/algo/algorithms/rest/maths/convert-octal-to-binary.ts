import { textViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, err, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the binary form of the octal string s, three bits for every octal digit',
  's',
  'A plain function; each step of the conversion is written out instead of calling toString(2).',
  'Expanding octal permission masks or compact octal codes into their individual bits.',
);

const MAX_LEN = 12;

export const convertOctalToBinary = problem<In, string>({
  id: 'convert-octal-to-binary',
  title: 'Convert Octal to Binary',
  source: restCredit(748, 'Convert Octal to Binary', [
    page('TakeUForward practice page: "Convert Octal to Binary"', 'https://takeuforward.org/practice/dsa/convert-octal-to-binary'),
  ]),
  family: 'math',
  catalogueIds: ['t0748'],
  fields: [{ name: 's', label: 'Octal string', hint: `1 to ${String(MAX_LEN)} digits, each 0 to 7, for example 517.` }],
  limits: `1 to ${String(MAX_LEN)} octal digits here, so the brute force (which builds the whole number) stays exact; the original allows up to 1,000 digits.`,
  parse(raw): Parsed<In> {
    const s = (raw['s'] ?? '').trim();
    if (s === '') return err('s', 'Enter an octal string such as 517.');
    if (s.length > MAX_LEN) return err('s', `${String(s.length)} digits is over the limit of ${String(MAX_LEN)}.`);
    if (!/^[0-7]+$/.test(s)) return err('s', `"${s}" may contain only the digits 0 to 7.`);
    return { ok: true, input: { s } };
  },
  oracle({ s }) {
    return s
      .split('')
      .map((c) => Number(c).toString(2).padStart(3, '0'))
      .join('');
  },
  format: (o) => o,
  pic(v, input) {
    const i = typeof v['i'] === 'number' && v['i'] < input.s.length ? v['i'] : -1;
    const rows = [{ label: 's', text: input.s, hot: i >= 0 ? [i] : [], done: i > 0 ? Array.from({ length: i }, (_, j) => j) : [] }];
    if (typeof v['value'] === 'number') rows.push({ label: 'value', text: String(v['value']), hot: [], done: [] });
    if (typeof v['out'] === 'string') rows.push({ label: 'out', text: v['out'], hot: [], done: [] });
    return textViz(rows, 'the octal digits and the binary answer so far');
  },
  brute: {
    name: 'Go through the decimal value',
    idea: 'Read the octal digits into an ordinary number (multiply by 8 and add each digit), write that number in base 2 by repeated division by 2, then pad the front with zeros so there are exactly three bits per octal digit.',
    watch: ['i', 'value', 'out'],
    listing: `function solve({ s }) {
  let value = 0;
  let i = 0;
  let out = '';
  for (i = 0; i < s.length; i++) {
    value = value * 8 + (s.charCodeAt(i) - 48);
  }
  while (value > 0) {
    out = String(value % 2) + out;
    value = Math.floor(value / 2);
  }
  while (out.length < 3 * s.length) {
    out = '0' + out;
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the numeric value at zero.', 'The octal text is first turned into a number.', 'Each digit updates it once.', 'parseInt(s, 8) would do this in one call.', 'The first half of a two-step base change.'),
      N(3, 'Declares i, the index of the octal digit being read.', 'Declared before the loop so the trace shows it.', 'Runs left to right over s.', 'A let in the for header works the same.', 'Loop counters in a trace.'),
      N(4, 'Starts the binary answer as an empty string.', 'Bits are put in front as they are found.', 'Remainders come out lowest bit first.', 'An array plus reverse works too.', 'Building digits from the right.'),
      N(5, 'Reads every octal digit from left to right.', 'Each digit extends the number by one octal place.', 'One pass over s.', 'Right to left with powers of 8 also works.', 'Single pass over the input.'),
      N(6, 'Multiplies the value by 8 and adds the new digit.', 'Appending digit d to x in base 8 gives 8x + d.', 'charCodeAt(i) - 48 turns "0"-"7" into 0-7.', 'With 12 digits the value stays below 2³⁶, exact in a JS number.', 'Horner’s rule for reading digits.'),
      N(8, 'Repeats while some value is left to write in binary.', 'Each pass peels off one bit.', 'Stops at 0; for an all-zero input it never runs.', 'A for loop over a known bit count would need the count first.', 'Writing a number in base 2 by division.'),
      N(9, 'Puts the lowest bit in front of the answer.', 'value % 2 is the bit worth 2⁰ of what is left.', 'String(...) + out prepends it.', 'Appending and reversing later is the same work.', 'Extracting bits with a remainder.'),
      N(10, 'Drops the bit just written by halving.', 'The remaining bits are the quotient.', 'Math.floor keeps a whole number.', 'value >> 1 would break above 31 bits.', 'Shifting a number one bit right.'),
      N(12, 'Repeats until there are three bits per octal digit.', 'The expected output keeps every digit’s leading zeros.', 'The target length is 3 * s.length.', 'padStart would do the padding in one call.', 'Restoring fixed-width output.'),
      N(13, 'Adds one zero in front.', 'Leading zeros were lost when the number was built.', 'Prepends the character 0.', 'Computing the count first and repeating once is the same.', 'Left-padding a string.'),
      N(15, 'Returns the bits.', 'The answer now has exactly three bits per octal digit.', 'out is a string of 0s and 1s.', 'Returning the number would lose the zeros.', 'Finishing a base conversion.'),
    ],
    complexity: { time: 'O(D)', space: 'O(D)', reason: 'D steps build the number, about 3D halvings write it and the padding adds at most 3D characters; the answer has 3D bits. It only works while the value fits in a number, about 17 octal digits.' },
  },
  optimal: {
    name: 'Look up three bits per digit',
    idea: 'Eight is 2³, so each octal digit stands for exactly three bits and digits never interact. Keep a table of the eight 3-bit codes and append the code of every digit in order. No number is ever built, so the length can be 1,000 or more.',
    watch: ['i', 'out'],
    listing: `function solve({ s }) {
  const codes = ['000', '001', '010', '011', '100', '101', '110', '111'];
  let out = '';
  let i = 0;
  for (i = 0; i < s.length; i++) {
    out += codes[s.charCodeAt(i) - 48];
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Lists the 3-bit code of each octal digit 0 to 7.', 'Each digit maps to its own fixed block of bits.', 'codes[d] is d in binary padded to three bits.', 'Computing d.toString(2).padStart(3, "0") per digit gives the same result.', 'Table lookup for a small fixed mapping.'),
      N(3, 'Starts the binary answer as an empty string.', 'Codes are appended in the order of the digits.', 'Grows by three characters per digit.', 'Collecting codes in an array and joining is equivalent.', 'Building output left to right.'),
      N(4, 'Declares i, the index of the digit being converted.', 'Declared before the loop so the trace shows it.', 'Runs from 0 to s.length - 1.', 'A let in the for header works the same.', 'Loop counters in a trace.'),
      N(5, 'Visits every octal digit from left to right.', 'Digits convert independently, so order is all that matters.', 'One pass over s.', 'A map over the characters would do the same.', 'Single pass over the input.'),
      N(6, 'Appends the 3-bit code of this digit.', 'The code keeps its leading zeros, as the output requires.', 'charCodeAt(i) - 48 is the digit and indexes the table.', 'Converting the whole string through a number would overflow for long input.', 'Digit-by-digit base change between related bases.'),
      N(8, 'Returns the bits.', 'Every digit has added its three bits.', 'The length is exactly 3 * s.length.', 'Trimming leading zeros here would break the stated format.', 'Finishing a chunk-wise conversion.'),
    ],
    complexity: { time: 'O(D)', space: 'O(D)', reason: 'One table lookup and one append per digit; the answer holds 3D characters and the table has a fixed 8 entries.' },
  },
  teaching: {
    statement: 'A number is written in base 8 as a string of digits 0 to 7. Write it in base 2, using exactly three bits for each octal digit, so every block keeps its leading zeros (an octal 3 becomes 011) and the answer is three times as long as the input.',
    inputFormat: 's: a string of octal digits 0-7, length 1 to 1,000 in the original (1 to 12 in this playground).',
    outputFormat: 'A string of 0s and 1s, exactly 3 × length of s characters, leading zeros included.',
    intuition: 'Because 8 = 2³, one octal digit is exactly three bits and no digit affects its neighbours. The conversion is a lookup per digit.',
    bruteForce: 'Read the digits into a number (× 8 + digit), write it in binary by repeated halving, then pad zeros in front up to 3 × length. Works only while the number fits.',
    optimal: 'Append the fixed 3-bit code of each digit, taken from an 8-entry table. O(D) time and no large numbers.',
    edgeCases: ['A single digit, such as 0, gives three bits, 000.', 'A leading 0 or 1 digit still produces its full three bits, so the answer may start with zeros.', 'Digit 7 gives 111 and digit 0 gives 000: the extremes of the table.'],
    mistakes: ['Converting through a number for 1,000 digits, which overflows any integer type.', 'Dropping the leading zeros of a digit, e.g. writing 2 as 10 instead of 010.', 'Treating the input as decimal and accepting the digits 8 and 9.'],
    hints: ['How many bits does one octal digit need?', 'Does the binary form of one digit depend on the digits around it?'],
    interview: 'Point out that 8 is a power of 2, which makes the conversion local to each digit. Explain why going through an integer fails for the original 1,000-digit limit.',
  },
  examples: [
    { name: 'Three digits', raw: { s: '517' }, why: '5 → 101, 1 → 001, 7 → 111, giving 101001111.' },
    { name: 'Small leading digit', raw: { s: '24' }, why: 'The first digit 2 keeps its leading zero: 010 then 100.' },
    { name: 'Single zero', raw: { s: '0' }, why: 'The smallest input still gives three bits: 000.' },
    { name: 'Zeros inside', raw: { s: '1006' }, why: 'Middle zeros become 000 blocks: 001 000 000 110.' },
  ],
  generate(rand) {
    const len = rand() < 0.2 ? randInt(rand, 1, 2) : randInt(rand, 1, MAX_LEN);
    let s = '';
    for (let j = 0; j < len; j++) s += String(randInt(rand, 0, 7));
    return { s };
  },
});
