import type { Parsed, Viz } from '../../../types.js';
import { N, S, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly N: number;
}

const header = solveNote(
  'returns "Even" when the lowest bit of N is 0 and "Odd" when it is 1',
  'N, a whole number that may be negative',
  'A plain function is enough: one number goes in and one word comes out.',
  'Parity checks inside tight loops, where a single AND is the cheapest test the machine has.',
);

/** The low 8 bits of a value in two's complement, so negative numbers show their real pattern. */
const low8 = (x: number): number => x & 0xff;

function picture(v: Vars, input: In): Viz {
  const rows: Array<{ readonly label: string; readonly value: number }> = [{ label: `N = ${S(input.N)}`, value: low8(input.N) }];
  if (typeof v['x'] === 'number') rows.push({ label: `x = ${S(v['x'])} (left to split)`, value: low8(v['x']) });
  if (typeof v['low'] === 'number') {
    rows.push({ label: 'mask 1', value: 1 });
    rows.push({ label: `N & 1 = ${S(v['low'])}`, value: v['low'] });
  }
  return { kind: 'bits', width: 8, rows, hot: rows.length - 1 };
}

export const evenOddBitwiseOperations = problem<In, string>({
  id: 'even-odd-bitwise-operations',
  title: 'Even Odd (Bitwise Operations)',
  source: restCredit(1206, 'Even Odd (Bitwise Operations)', [tufPage('branching-2', 'Even Odd (Bitwise Operations)')]),
  family: 'bits',
  catalogueIds: ['t1206'],
  fields: [{ name: 'N', label: 'Number N', hint: 'A whole number from -100 to 100.' }],
  limits: 'N from -100 to 100, the same as the original limit. The picture shows the lowest 8 bits in two\'s complement.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['N'], 'N', -100, 100);
    if (!n.ok) return n;
    return { ok: true, input: { N: n.input } };
  },
  oracle({ N: value }) {
    return Number.isInteger(value / 2) ? 'Even' : 'Odd';
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'Write out the binary digits, read the last one',
    idea: 'Build the binary form of |N| by repeatedly dividing by 2 and keeping each remainder, then look at the last digit. It shows where the parity lives (the lowest bit), but it builds every digit just to read one of them.',
    watch: ['x', 'bits'],
    listing: `function solve({ N }) {
  let x = Math.abs(N);
  let bits = '';
  while (x > 0) {
    bits = (x % 2) + bits;
    x = Math.floor(x / 2);
  }
  if (bits.endsWith('1')) {
    return 'Odd';
  }
  return 'Even';
}`,
    notes: [
      header,
      N(2, 'Starts x at the size of N, dropping its sign.', 'A number and its negative have the same parity, and the digit loop below needs a positive value to stop.', 'Math.abs turns -13 into 13 and leaves 13 alone.', 'Working on the signed value would need two\'s complement rules for the digits.', 'Turning a signed question into an unsigned one first.'),
      N(3, 'Starts the binary text empty.', 'Digits are added to the front one at a time as the loop finds them.', 'An empty string; for N = 0 it stays empty, which reads as zero.', 'An array of digits joined at the end would work the same way.', 'Building a number\'s representation digit by digit.'),
      N(4, 'Keeps going while there is still something left to split.', 'Each pass peels off one binary digit; at 0 every digit has been found.', 'The test runs before each pass, so N = 0 never enters the loop.', 'x >= 1 is the same test written differently.', 'The standard loop for converting a number to another base.'),
      N(5, 'Puts the remainder of x divided by 2 in front of the text.', 'That remainder is the lowest binary digit of what is left, and later digits are higher.', 'x % 2 is 0 or 1; adding it to a string turns it into the character 0 or 1.', 'Appending at the end and reversing later avoids repeated string building.', 'Reading off base-2 digits from the low end.'),
      N(6, 'Halves x, dropping the digit just recorded.', 'The next pass must see the remaining higher digits only.', 'Math.floor(x / 2) is a whole-number division for positive x.', 'x >> 1 does the same shift in one bitwise operation.', 'Moving to the next digit of a base conversion.'),
      N(8, 'Checks whether the last binary digit is 1.', 'The last digit is the ones place; it is 1 exactly for odd numbers.', 'endsWith looks at the final character of the text; an empty text (N = 0) gives false.', 'Reading the first remainder the loop produced would avoid the whole string.', 'Reading parity from a binary representation.'),
      N(9, 'Returns "Odd" when the ones place is 1.', 'One unit is left over after pairing, which is what odd means.', 'The exact word, capital O, with nothing around it.', 'Returning a boolean would leave the wording to the caller.', 'Answering as soon as the deciding digit is known.'),
      N(11, 'Returns "Even" when the last digit is 0 or there are no digits.', 'A ones digit of 0, or the number 0 itself, means no unit is left over.', 'Reached only when the check above was false.', 'Wrapping it in an else block says the same with one more bracket.', 'The fall-through answer after a single test.'),
    ],
    complexity: { time: 'O(log |N|)', space: 'O(log |N|)', reason: 'The loop runs once per binary digit of |N| and keeps every digit in the text.' },
  },
  optimal: {
    name: 'AND with 1',
    idea: 'N & 1 keeps only the lowest bit of N and clears all others. That bit is 0 for even numbers and 1 for odd ones, also for negative numbers in two\'s complement, so one AND and one comparison decide it.',
    watch: ['low'],
    listing: `function solve({ N }) {
  const low = N & 1;
  if (low === 0) {
    return 'Even';
  }
  return 'Odd';
}`,
    notes: [
      header,
      N(2, 'Keeps only the lowest bit of N in low.', 'The ones place of the binary form alone decides parity; every higher bit stands for an even amount.', 'AND with the mask 1 clears every bit except bit 0, giving 0 or 1.', 'N % 2 gives the same verdict but returns -1 for negative odd numbers in JavaScript.', 'Testing or extracting a single bit with a mask.'),
      N(3, 'Checks whether that lowest bit is 0.', 'A clear ones bit means the number splits into pairs exactly.', 'One comparison of a value that can only be 0 or 1.', 'Testing low === 1 first works too with the answers swapped.', 'Branching on a single extracted bit.'),
      N(4, 'Returns "Even" when the lowest bit is clear.', 'The number is divisible by 2.', 'The exact word the task asks for, with nothing around it.', 'Printing here instead of returning would mix output with logic.', 'Returning as soon as the answer is known.'),
      N(6, 'Returns "Odd" when the lowest bit is set.', 'The only other value low can have is 1, which means odd.', 'Reached only when the comparison above was false.', 'A ternary expression would fold both returns into one line.', 'The default branch after a single test.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One AND and one comparison, whatever the size of N; nothing is stored beyond one bit.' },
  },
  teaching: {
    statement: 'You are given one whole number N, which may be negative or zero. Decide whether it is even or odd by looking at its bits, and answer with the word Even or the word Odd.',
    inputFormat: 'N: a whole number from -100 to 100.',
    outputFormat: 'The word Even or the word Odd, exactly as written, with nothing else.',
    intuition: 'In binary every place except the ones place stands for a multiple of 2. So whether a number is odd depends only on its lowest bit, and N & 1 reads that bit directly.',
    bruteForce: 'Convert |N| to binary digit by digit and check whether the last digit is 1: O(log |N|) time and memory.',
    optimal: 'Compute N & 1 once; 0 means Even, 1 means Odd: O(1) time and memory.',
    edgeCases: ['N = 0 is even: its lowest bit is 0 (and its binary text is empty in the brute force).', 'Negative odd numbers such as -7 still have lowest bit 1 in two\'s complement.', 'The range ends, -100 and 100, are both even.'],
    mistakes: ['Writing N & 1 === 0 without brackets: === binds tighter than &, so it computes N & false.', 'Using N % 2 === 1, which calls negative odd numbers even in JavaScript.', 'Printing the word in a different case or with extra spaces.'],
    hints: ['Which binary place is the only one that is not a multiple of 2?', 'Which mask keeps just that place and clears the rest?'],
    interview: 'State that parity is the lowest bit, write N & 1, and mention operator precedence (bracket the AND) and that two\'s complement keeps the rule true for negative numbers.',
  },
  examples: [
    { name: 'A positive odd number', raw: { N: '13' }, why: '13 is 1101 in binary; the last bit is 1, so the answer is Odd.' },
    { name: 'Zero', raw: { N: '0' }, why: 'Zero has no binary digits to build; the brute force falls through to Even.' },
    { name: 'A negative odd number', raw: { N: '-7' }, why: 'In two\'s complement -7 still ends in a 1 bit, so N & 1 is 1: Odd.' },
    { name: 'A positive even number', raw: { N: '44' }, why: '44 is 101100 in binary; the last bit is 0, so the answer is Even.' },
  ],
  generate(rand) {
    return { N: S(randInt(rand, -100, 100)) };
  },
});
