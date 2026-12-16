import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly N: number;
}

const LIMIT = 1_000_000_000;

const header = solveNote(
  'returns "Both", "Three", "Five" or "None" depending on which of 3 and 5 divide N exactly',
  'N, one whole number that may be negative or zero',
  'A plain function is enough: a few divisibility tests in a fixed order decide the answer.',
  'FizzBuzz-style rules, schedules that repeat every 3 or 5 units, checksum digit rules.',
);

/** N, the facts the code has gathered about it, and the verdict once known. */
function picture(v: Vars, input: In, verdict: string): Viz {
  const names = ['digits', 'sum', 'byThree', 'last', 'byFive'];
  const shown = names.map((name) => (v[name] === undefined ? '—' : S(v[name])));
  return gridViz([[S(input.N), ...shown, verdict]], {
    rowLabels: ['value'],
    colLabels: ['N', ...names, 'verdict'],
    tones: [['plain', ...names.map((name) => (v[name] === undefined ? ('muted' as const) : ('on' as const))), verdict === '?' ? 'plain' : 'done']],
    depsLabel: 'the number and what the code has worked out about it',
  });
}

export const divisibleBy3And5 = problem<In, string>({
  id: 'divisible-by-3-and-5',
  title: 'Divisible by 3 and 5',
  source: restCredit(1387, 'Divisible by 3 and 5', [tufPage('divisible-by-3-and-5', 'Divisible by 3 and 5')]),
  family: 'math',
  catalogueIds: ['t1387'],
  fields: [{ name: 'N', label: 'Number N', hint: 'A whole number from -1000000000 to 1000000000.' }],
  limits: 'N from -1000000000 to 1000000000, the same as the original limit.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['N'], 'N', -LIMIT, LIMIT);
    if (!n.ok) return n;
    return { ok: true, input: { N: n.input } };
  },
  oracle({ N: value }) {
    const three = Number.isInteger(value / 3);
    const five = Number.isInteger(value / 5);
    const table: Record<string, string> = { tt: 'Both', tf: 'Three', ft: 'Five', ff: 'None' };
    return table[(three ? 't' : 'f') + (five ? 't' : 'f')] ?? 'None';
  },
  format: (o) => o,
  pic: (v, input) => picture(v, input, '?'),
  brute: {
    name: 'School divisibility rules on the digits',
    idea: 'Use the rules taught in school instead of dividing the big number: N is divisible by 3 when the sum of its digits is, and by 5 when its last digit is 0 or 5. Work both facts out from the written digits, then check "both" first, then each one alone.',
    watch: ['digits', 'sum', 'ch', 'byThree', 'last', 'byFive'],
    pic: (v, input, line) => picture(v, input, line === 11 ? 'Both' : line === 14 ? 'Three' : line === 17 ? 'Five' : line === 19 ? 'None' : '?'),
    listing: `function solve({ N }) {
  const digits = String(Math.abs(N));
  let sum = 0;
  for (const ch of digits) {
    sum += Number(ch);
  }
  const byThree = sum % 3 === 0;
  const last = digits[digits.length - 1];
  const byFive = last === '0' || last === '5';
  if (byThree && byFive) {
    return 'Both';
  }
  if (byThree) {
    return 'Three';
  }
  if (byFive) {
    return 'Five';
  }
  return 'None';
}`,
    notes: [
      header,
      N(2, 'Writes the size of N as a string of digits, without any minus sign.', 'Both school rules read digits, and the sign never changes whether 3 or 5 divides a number.', 'Math.abs drops the sign, then String gives the decimal digits, e.g. -1230 becomes "1230".', 'Pulling digits out with % 10 and division would avoid the string but use the very operator we skip.', 'Any rule that reasons about the decimal digits of a number.'),
      N(3, 'Starts the running digit total at zero.', 'The rule for 3 needs the sum of all digits, built up one digit at a time.', 'sum is a plain counter; at most 10 digits of 9 keeps it under 100.', 'Reducing the sum modulo 3 as it grows would also work and stay tiny.', 'Accumulating a total over a loop.'),
      N(4, 'Visits each digit character in turn.', 'Every digit contributes to the digit sum, so none may be skipped.', 'for...of over a string hands over one character at a time, left to right.', 'An index loop over digits.length does the same with more noise.', 'Scanning the digits of a number written as text.'),
      N(5, 'Adds the value of the current digit to the total.', 'The digit sum is what the rule for 3 inspects.', 'Number(ch) turns the character "7" into the number 7 before adding.', 'ch.charCodeAt(0) - 48 is the lower-level way to get the same value.', 'Digit sums, digital roots and checksum rules.'),
      N(7, 'Decides whether 3 divides N using the digit sum.', 'A number and its digit sum leave the same remainder after dividing by 3, because 10 leaves remainder 1.', 'The sum is small, so taking its remainder is quick; true means 3 divides N.', 'Repeating the digit sum until one digit is left (3, 6 or 9) is the pen-and-paper version.', 'Checking divisibility by 3 or 9 without long division.'),
      N(8, 'Takes the last digit of the written number.', 'Divisibility by 5 depends only on the units digit, since every other place is a multiple of 10.', 'digits.length - 1 is the index of the final character.', 'digits.at(-1) reads the same character in newer JavaScript.', 'Reading the units digit of a number.'),
      N(9, 'Decides whether 5 divides N from its last digit.', 'Only numbers ending in 0 or 5 are multiples of 5.', 'Two character comparisons joined by ||; true means 5 divides N.', 'A lookup set {"0", "5"} would also work but is heavier for two values.', 'Checking divisibility by 2, 5 or 10 at a glance.'),
      N(10, 'Checks whether both 3 and 5 divide N.', 'The task wants "Both" ahead of the single answers, so this test must come first.', 'Both flags must be true; 0 passes because its digit sum and last digit are both 0.', 'Testing the single cases first would answer "Three" for 15, which is wrong.', 'Ordering tests from the most specific case to the least.'),
      N(11, 'Returns "Both" when 3 and 5 each divide N.', 'The answer for numbers that are multiples of 15.', 'The exact word with a capital B, nothing before or after it.', 'Printing inside solve would mix the logic with input and output.', 'Returning as soon as the answer is known.'),
      N(13, 'Checks whether only 3 divides N.', 'Both was ruled out above, so byThree here means 3 divides N but 5 does not.', 'Reached only when at least one flag was false.', 'Writing byThree && !byFive spells out what the order already guarantees.', 'Relying on earlier branches to narrow down later ones.'),
      N(14, 'Returns "Three" when 3 divides N and 5 does not.', 'The answer the task gives for multiples of 3 that are not multiples of 5.', 'The exact word with a capital T, nothing before or after it.', 'Returning the digit 3 instead of the word would fail an exact match.', 'Returning early once a branch matches.'),
      N(16, 'Checks whether only 5 divides N.', 'Both and Three are ruled out, so byFive here means 5 divides N but 3 does not.', 'Reached only when 3 does not divide N.', 'Writing byFive && !byThree spells out what the order already guarantees.', 'The last specific case before the default.'),
      N(17, 'Returns "Five" when 5 divides N and 3 does not.', 'The answer the task gives for multiples of 5 that are not multiples of 3.', 'The exact word with a capital F, nothing before or after it.', 'Returning the digit 5 instead of the word would fail an exact match.', 'Returning early once a branch matches.'),
      N(19, 'Returns "None" when neither 3 nor 5 divides N.', 'All three other answers have been ruled out by the tests above.', 'Reached only after every test was false.', 'An extra explicit check here would never be false, so it is left out.', 'The default answer after the special cases.'),
    ],
    complexity: { time: 'O(d)', space: 'O(d)', reason: 'd is the number of digits (at most 10 here): each is added once and the digit string holds them all.' },
  },
  optimal: {
    name: 'Remainder tests, 15 first',
    idea: 'A number is divisible by both 3 and 5 exactly when it is divisible by 15, because 3 and 5 share no factor. So test N % 15 first, then N % 3, then N % 5, and answer None if all three leave a remainder.',
    watch: [],
    pic: (v, input, line) => picture(v, input, line === 3 ? 'Both' : line === 6 ? 'Three' : line === 9 ? 'Five' : line === 11 ? 'None' : '?'),
    listing: `function solve({ N }) {
  if (N % 15 === 0) {
    return 'Both';
  }
  if (N % 3 === 0) {
    return 'Three';
  }
  if (N % 5 === 0) {
    return 'Five';
  }
  return 'None';
}`,
    notes: [
      header,
      N(2, 'Checks whether 15 divides N with nothing left over.', 'Since 3 and 5 share no common factor, being a multiple of both is the same as being a multiple of 15.', 'For negative N the remainder is -0 or negative, and -0 === 0 is still true.', 'Writing N % 3 === 0 && N % 5 === 0 says the same with two remainders.', 'Combining two divisibility tests through the least common multiple.'),
      N(3, 'Returns "Both" for multiples of 15.', 'The task checks the combined case before the single ones.', 'The exact word with a capital B, nothing before or after it.', 'Printing inside solve would mix the logic with input and output.', 'Returning as soon as the answer is known.'),
      N(5, 'Checks whether 3 divides N.', 'Multiples of 15 are already gone, so a multiple of 3 here is not a multiple of 5.', 'One remainder and one comparison with zero.', 'Testing N % 3 === 1 style values would miss negative numbers.', 'The second branch of an ordered list of rules.'),
      N(6, 'Returns "Three" for multiples of 3 that are not multiples of 5.', 'The answer the task gives for that case.', 'The exact word with a capital T, nothing before or after it.', 'Returning the digit 3 instead of the word would fail an exact match.', 'Returning early once a branch matches.'),
      N(8, 'Checks whether 5 divides N.', 'Multiples of 3 are already gone, so a multiple of 5 here is not a multiple of 3.', 'One remainder and one comparison with zero.', 'Checking the last digit is the digit-rule alternative used by the brute force.', 'The last specific rule before the default.'),
      N(9, 'Returns "Five" for multiples of 5 that are not multiples of 3.', 'The answer the task gives for that case.', 'The exact word with a capital F, nothing before or after it.', 'Returning the digit 5 instead of the word would fail an exact match.', 'Returning early once a branch matches.'),
      N(11, 'Returns "None" when no test matched.', 'Neither 3 nor 5 divides N, which is the only case left.', 'Reached only after all three remainders were non-zero.', 'An explicit final test would always be true here, so it is left out.', 'The default answer after the special cases.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most three remainders and comparisons, whatever the size of N; nothing is stored.' },
  },
  teaching: {
    statement: 'You get one whole number N. Decide whether 3 and 5 both divide it exactly, only 3 does, only 5 does, or neither does. The combined case takes priority over the single ones.',
    inputFormat: 'N: one whole number from -1000000000 to 1000000000.',
    outputFormat: 'One word, exactly as written: Both, Three, Five or None.',
    intuition: 'Four answers come from two yes/no facts. Check the case where both facts hold first, or a multiple of 15 gets caught by a single-number rule.',
    bruteForce: 'Use the school rules on the digits: digit sum divisible by 3, last digit 0 or 5. O(number of digits).',
    optimal: 'Test N % 15, then N % 3, then N % 5, in that order: O(1) time and memory.',
    edgeCases: ['N = 0 is divisible by every non-zero number, so the answer is Both.', 'Negative multiples such as -45 behave like their positive partners.', 'N = 1000000000 ends in 0 but its digit sum is 1, so the answer is Five.'],
    mistakes: ['Testing 3 before the combined case, which answers Three for 15.', 'Comparing a remainder with 1 or 2 and getting negative numbers wrong.', 'Returning the words in the wrong case or with extra spaces when an exact match is checked.'],
    hints: ['Which single number is divisible by exactly the multiples of both 3 and 5?', 'In which order must the tests run so that 30 is not reported as just Three?'],
    interview: 'Usually a warm-up: explain why 15 stands in for "3 and 5" (no shared factor), stress the order of checks, and mention the digit rules if asked to avoid division.',
  },
  examples: [
    { name: 'Multiple of 15', raw: { N: '75' }, why: '75 = 15 × 5, so 3 and 5 both divide it: Both.' },
    { name: 'Only 3', raw: { N: '-27' }, why: 'Negative multiple of 3 but not of 5: Three.' },
    { name: 'Only 5', raw: { N: '1000000000' }, why: 'Ends in 0 but the digit sum is 1: Five.' },
    { name: 'Neither', raw: { N: '44' }, why: 'Digit sum 8 and last digit 4: None.' },
    { name: 'Zero', raw: { N: '0' }, why: 'Zero is a multiple of everything, so the combined case wins: Both.' },
  ],
  generate(rand) {
    const pick = randInt(rand, 0, 4);
    const factors: number[] = [1, 3, 5, 15];
    if (pick === 0) return { N: S(randInt(rand, -30, 30)) };
    if (pick === 1) return { N: S(randInt(rand, -LIMIT, LIMIT)) };
    return { N: S(randInt(rand, -60000, 60000) * (factors[randInt(rand, 0, 3)] ?? 1)) };
  },
});
