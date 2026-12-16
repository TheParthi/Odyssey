import { textViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns true when the square of n ends with the digits of n',
  'n',
  'A plain function: n is at most 10⁶, so n · n is at most 10¹² and is exact in a JavaScript number.',
  'Digit-suffix checks appear in number-property questions such as automorphic, palindromic and Armstrong numbers.',
);

const MAX = 1_000_000;
const KNOWN = [1, 5, 6, 25, 76, 376, 625, 9376, 90625, 109376, 890625];

export const automorphicNumber = problem<In, boolean>({
  id: 'automorphic-number',
  title: 'Automorphic Number',
  source: restCredit(900, 'Automorphic Number', [
    page('TakeUForward practice page: "Automorphic Number"', 'https://takeuforward.org/practice/dsa/automorphic-number'),
    page('GeeksforGeeks practice: "Automorphic Number"', 'https://www.geeksforgeeks.org/problems/automorphic-number4721/1'),
  ]),
  family: 'math',
  catalogueIds: ['t0900'],
  fields: [{ name: 'n', label: 'n', hint: `One whole number from 1 to ${String(MAX)}, for example 376.` }],
  limits: '1 ≤ n ≤ 10⁶, the same as the original.',
  parse(raw): Parsed<In> {
    const v = intValue(raw['n'], 'n', 1, MAX);
    if (!v.ok) return v;
    return { ok: true, input: { n: v.input } };
  },
  oracle({ n }) {
    return String(n * n).endsWith(String(n));
  },
  format: (o) => String(o),
  pic(v, input) {
    const sqText = String(input.n * input.n);
    const nText = String(input.n);
    const k = typeof v['k'] === 'number' ? v['k'] : 0;
    const rows = [
      { label: 'n²', text: sqText, hot: k >= 1 && k <= nText.length ? [sqText.length - k] : [], done: [] as number[] },
      { label: 'n', text: nText.padStart(sqText.length, ' '), hot: k >= 1 && k <= nText.length ? [sqText.length - k] : [], done: [] as number[] },
    ];
    for (const name of ['p', 'rest']) {
      if (typeof v[name] === 'number') rows.push({ label: name, text: String(v[name]), hot: [], done: [] });
    }
    return textViz(rows, 'the square with n lined up under its last digits');
  },
  brute: {
    name: 'Compare the last characters',
    idea: 'Write n and n² as text and compare them character by character from the right end. If every character of n matches the character at the same distance from the end of n², n² ends with n.',
    watch: ['sq', 't', 'k'],
    listing: `function solve({ n }) {
  let sq = String(n * n);
  let t = String(n);
  let k = 0;
  for (k = 1; k <= t.length; k++) {
    if (sq[sq.length - k] !== t[t.length - k]) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Writes the square of n as a string of digits.', 'Comparing endings is easiest when both numbers are text.', 'n * n is exact up to 10¹², then String gives its digits.', 'Multiplying in BigInt would only be needed past about 9 · 10¹⁵.', 'Turning numbers into text to inspect their digits.'),
      N(3, 'Writes n itself as a string of digits.', 'Its characters are the suffix that n² must end with.', 'String(n) gives the decimal digits, no leading zeros.', 'Peeling digits with % 10 would avoid the string but is what the optimal does.', 'Turning numbers into text.'),
      N(4, 'Declares k, the distance from the right end being compared.', 'Declared before the loop so the trace shows it on every step.', 'The loop sets it to 1, 2, … up to the length of n.', 'A let in the for header would behave the same.', 'Loop counters in a trace.'),
      N(5, 'Walks k over every digit position of n, from the right end.', 'Only the last t.length characters of n² matter.', 'k = 1 is the last character, k = t.length the first digit of n.', 'Walking from the left would need an offset into sq.', 'Comparing suffixes from the end.'),
      N(6, 'Checks whether the k-th character from the end differs.', 'One mismatch is enough to prove n² does not end with n.', 'Both strings are indexed by their length minus k.', 'n² has at least as many digits as n for n ≥ 1, so the index is never negative.', 'Early exit on the first mismatch.'),
      N(7, 'Stops with false at the first mismatching character.', 'There is no point comparing the remaining characters.', 'A return inside the loop ends solve at once.', 'Setting a flag and breaking would also work but is longer.', 'Short-circuit failure in a comparison loop.'),
      N(10, 'Returns true after every character of n matched.', 'All the last digits of n² equal the digits of n, so n is automorphic.', 'Reached only when the loop finished without a mismatch.', 'Returning sq.endsWith(t) would hide the comparison being taught.', 'Success after a full comparison.'),
    ],
    complexity: { time: 'O(d)', space: 'O(d)', reason: 'n has d digits and n² about 2d; each is written once and at most d characters are compared. Both strings are stored.' },
  },
  optimal: {
    name: 'Modulo by a power of ten',
    idea: 'The last d digits of any number are its remainder modulo 10^d. Count the digits of n to build p = 10^d, then n is automorphic exactly when n² mod p equals n. No strings at all.',
    watch: ['sq', 'p', 'rest'],
    listing: `function solve({ n }) {
  let sq = n * n;
  let p = 1;
  let rest = n;
  while (rest > 0) {
    p *= 10;
    rest = Math.floor(rest / 10);
  }
  return sq % p === n;
}`,
    notes: [
      header,
      N(2, 'Computes the square of n as a number.', 'The test compares the last digits of this square with n.', 'n ≤ 10⁶, so n * n ≤ 10¹² and stays exact.', 'In C++ or Java this would need a 64-bit type.', 'Squaring before a digit test.'),
      N(3, 'Starts the power of ten at 1.', 'p will become 10^d, where d is the number of digits of n.', 'One multiplication by 10 per digit of n follows.', 'Math.pow(10, String(n).length) would use a string to count.', 'Building a power of ten.'),
      N(4, 'Copies n into rest so its digits can be peeled off.', 'Counting digits destroys the value, and n is still needed at the end.', 'rest loses one digit per loop pass.', 'Counting with Math.log10 risks floating-point edge errors at exact powers of ten.', 'Working on a copy of the input.'),
      N(5, 'Repeats while rest still has digits.', 'One pass per digit of n.', 'rest drops to 0 after d passes.', 'A for loop over String(n).length would also count the digits.', 'Counting digits by repeated division.'),
      N(6, 'Multiplies p by 10 for this digit.', 'After d passes p is exactly 10^d.', 'A compound assignment p *= 10.', 'p stays at most 10⁷ here, far within range.', 'Growing a place value.'),
      N(7, 'Drops the last digit of rest.', 'Each pass removes one digit until none is left.', 'Math.floor(rest / 10) is integer division.', 'rest % 10 is not needed: only the count of digits matters.', 'Peeling digits off the right end.'),
      N(9, 'Returns whether the last d digits of n² equal n.', 'sq % p keeps exactly the last d digits of the square.', 'One remainder and one comparison.', 'Comparing with === works because both sides are whole numbers.', 'Reading the low digits with a modulo.'),
    ],
    complexity: { time: 'O(d)', space: 'O(1)', reason: 'One pass per digit of n to build 10^d, then one remainder; only three numbers are stored.' },
  },
  teaching: {
    statement: 'A positive whole number n is called automorphic when the decimal digits of n · n end with the digits of n itself. Given n, report whether it is automorphic.',
    inputFormat: 'n: one whole number, 1 ≤ n ≤ 10⁶.',
    outputFormat: 'true when n² ends with the digits of n, otherwise false.',
    intuition: 'The last d digits of a number are its remainder modulo 10^d. So the question is simply whether n² and n agree modulo 10^d, where d is the digit count of n.',
    bruteForce: 'Convert n and n² to strings and compare characters from the right end; stop at the first mismatch. O(d) time, O(d) space.',
    optimal: 'Count the digits of n to get p = 10^d, then check n² % p === n. O(d) time, O(1) space.',
    edgeCases: ['n = 1: 1² = 1 ends with 1, so it is automorphic.', 'Multiples of 10 such as 10: n² ends in more zeros than n, so they are never automorphic.', 'n near 10⁶: n² is near 10¹², which overflows a 32-bit integer.'],
    mistakes: ['Squaring into a 32-bit int and overflowing for n above about 46,340.', 'Using p = 10^(d - 1) and comparing one digit too few.', 'Counting digits with log10 and getting it wrong at exact powers of ten.'],
    hints: ['How do you read the last three digits of a number with arithmetic only?', 'How many digits of n² need to be compared?'],
    interview: 'State the modulo view (last d digits = value mod 10^d) and mention the overflow of n² in fixed-size integers. The string method is fine as a first answer but uses extra memory.',
  },
  examples: [
    { name: 'Automorphic', raw: { n: '376' }, why: '376² = 141376, which ends with 376, so the answer is true.' },
    { name: 'First digit fails', raw: { n: '7' }, why: '7² = 49 ends with 9, not 7: false at the very first comparison.' },
    { name: 'Trailing zero', raw: { n: '10' }, why: '10² = 100 ends with 00, not 10, so the answer is false.' },
    { name: 'Smallest', raw: { n: '1' }, why: '1² = 1 ends with 1: true.' },
    { name: 'Four digits', raw: { n: '9376' }, why: '9376² = 87909376 ends with 9376: true.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.35) return { n: String(KNOWN[randInt(rand, 0, KNOWN.length - 1)]) };
    if (r < 0.6) return { n: String(randInt(rand, 1, 100)) };
    return { n: String(randInt(rand, 1, MAX)) };
  },
});
