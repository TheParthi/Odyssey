import type { Parsed, Viz } from '../../../types.js';
import { N, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns "even" when n is divisible by 2 and "odd" otherwise',
  'n',
  'A plain function with one test; no loop is needed.',
  'Parity checks: alternating rows, pairing items, splitting work between two workers.',
);

const MAX = 1_000_000_000;

export const checkWhetherAGivenNumberIsEvenOrOdd = problem<In, string>({
  id: 'check-whether-a-given-number-is-even-or-odd',
  title: 'Check whether a Given Number is Even or Odd',
  source: restCredit(756, 'Check whether a Given Number is Even or Odd', [
    page('TakeUForward practice page: "Check whether a Given Number is Even or Odd"', 'https://takeuforward.org/practice/dsa/check-whether-a-given-number-is-even-or-odd'),
  ]),
  family: 'math',
  catalogueIds: ['t0756'],
  fields: [{ name: 'n', label: 'n', hint: 'One whole number from 0 to 1000000000, for example 4097.' }],
  limits: '0 ≤ n ≤ 10⁹. Same as the original.',
  parse(raw): Parsed<In> {
    const v = intValue(raw['n'], 'n', 0, MAX);
    if (!v.ok) return v;
    return { ok: true, input: { n: v.input } };
  },
  oracle({ n }) {
    return '02468'.includes(String(n).slice(-1)) ? 'even' : 'odd';
  },
  format: (o) => o,
  pic(v, input): Viz {
    const rows = [{ label: 'n', value: input.n }];
    if (typeof v['rest'] === 'number') rows.push({ label: 'n % 2', value: v['rest'] });
    if (typeof v['low'] === 'number') rows.push({ label: 'n & 1', value: v['low'] });
    return { kind: 'bits', width: 30, rows, hot: rows.length > 1 ? rows.length - 1 : null };
  },
  brute: {
    name: 'Remainder after dividing by 2',
    idea: 'A number is even exactly when dividing it by 2 leaves nothing over. The remainder operator n % 2 gives 0 or 1, and the answer follows from that one arithmetic division.',
    watch: ['rest'],
    listing: `function solve({ n }) {
  const rest = n % 2;
  if (rest === 0) {
    return 'even';
  }
  return 'odd';
}`,
    notes: [
      header,
      N(2, 'Computes the remainder of n divided by 2.', 'Evenness is defined by this remainder being 0.', 'The % operator gives 0 or 1 for a non-negative n.', 'Subtracting 2 repeatedly would give the same remainder in O(n) time.', 'Divisibility tests by any number.'),
      N(3, 'Checks whether nothing is left over.', 'No remainder means 2 divides n.', 'Compares rest with 0.', 'Testing rest === 1 instead also works for n ≥ 0 but fails for negatives.', 'Branching on a divisibility test.'),
      N(4, 'Returns the word even.', 'n splits into two equal whole halves.', 'The exact lowercase string the output asks for.', 'Returning a boolean would not match the expected text.', 'Mapping a test to a label.'),
      N(6, 'Returns the word odd.', 'The remainder was 1, so n is not divisible by 2.', 'Reached only when the check above failed.', 'An else block would be equivalent.', 'The fall-through case of a two-way choice.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One division and one comparison, whatever the size of n; a single number is stored.' },
  },
  optimal: {
    name: 'Look at the lowest bit',
    idea: 'In binary every bit except the last is worth an even amount (2, 4, 8, …). So n is odd exactly when its lowest bit is 1. A bitwise AND with 1 reads that bit without any division.',
    watch: ['low'],
    listing: `function solve({ n }) {
  const low = n & 1;
  if (low === 1) {
    return 'odd';
  }
  return 'even';
}`,
    notes: [
      header,
      N(2, 'Reads the lowest bit of n.', 'All higher bits are worth even amounts, so this bit alone decides parity.', 'n & 1 keeps only bit 0; it is safe because n ≤ 10⁹ < 2³¹.', 'n % 2 gives the same value through a division.', 'Bit masks for flags and parity.'),
      N(3, 'Checks whether the lowest bit is set.', 'A set lowest bit adds an odd 1 to an otherwise even sum.', 'Compares low with 1.', 'Testing low === 0 first and swapping the answers is the same.', 'Branching on a single bit.'),
      N(4, 'Returns the word odd.', 'The lowest bit is 1.', 'The exact lowercase string the output asks for.', 'Returning 1 or true would not match the expected text.', 'Mapping a bit to a label.'),
      N(6, 'Returns the word even.', 'The lowest bit is 0, so n is a sum of even place values.', 'Reached only when the check failed.', 'An else block would be equivalent.', 'The fall-through case of a two-way choice.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One bitwise AND and one comparison; no division and only one extra number.' },
  },
  teaching: {
    statement: 'Given a non-negative whole number n, say whether it is even (divisible by 2) or odd. Return the word "even" or the word "odd" in lowercase.',
    inputFormat: 'n: one whole number, 0 ≤ n ≤ 10⁹.',
    outputFormat: 'The lowercase string "even" when n is divisible by 2, otherwise the lowercase string "odd".',
    intuition: 'Only the last piece of the number matters: in decimal its last digit, in binary its last bit. Everything else is a multiple of 2 already.',
    bruteForce: 'Take the remainder n % 2 and compare with 0 (a still slower version would subtract 2 until below 2, O(n)).',
    optimal: 'Read the lowest bit with n & 1: 1 means odd, 0 means even. O(1), no division.',
    edgeCases: ['n = 0 is even: 0 is divisible by 2.', 'n = 1, the smallest odd number.', 'n = 10⁹ is large but still a single check; any loop up to n would be far too slow.'],
    mistakes: ['Calling 0 odd or treating it as a special "neither" case.', 'Returning "Even"/"Odd" with capitals or true/false instead of the lowercase words.', 'Using n & 1 on numbers beyond 32 bits in JavaScript, where bitwise operators truncate.'],
    hints: ['Which single digit of a decimal number tells you if it is even?', 'In binary, which bit is the only one worth an odd amount?'],
    interview: 'Give n % 2 first, then mention n & 1 as the bit-level view. Note that both are constant time and that the bit trick needs care with negative numbers in some languages and with large values in JavaScript.',
  },
  examples: [
    { name: 'Odd', raw: { n: '4097' }, why: '4097 = 4096 + 1: the lowest bit is 1, so it is odd.' },
    { name: 'Even', raw: { n: '3150' }, why: 'Ends in 0 in decimal and in a 0 bit in binary: even.' },
    { name: 'Zero', raw: { n: '0' }, why: 'The smallest input; zero divides by 2 with nothing left over, so it is even.' },
    { name: 'Largest', raw: { n: '1000000000' }, why: 'The upper limit is still one constant-time check: even.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.2) return { n: String(randInt(rand, 0, 3)) };
    if (r < 0.6) return { n: String(randInt(rand, 0, 10_000)) };
    return { n: String(randInt(rand, 0, MAX)) };
  },
});
