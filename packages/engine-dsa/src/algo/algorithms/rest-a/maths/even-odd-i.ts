import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly N: number;
}

const header = solveNote(
  'returns "Even" when N divides by 2 with nothing left over and "Odd" otherwise',
  'N, a whole number that may be negative',
  'A plain function is enough: the answer depends on one number and one test.',
  'Alternating row colours, splitting items into two teams, or any rule that depends on parity.',
);

/** N, the amount still left (repeated-subtraction approach) and the verdict once known. */
function picture(v: Vars, input: In, verdict: string): Viz {
  const left = typeof v['left'] === 'number' ? S(v['left']) : '—';
  return gridViz([[S(input.N), left, verdict]], {
    rowLabels: ['value'],
    colLabels: ['N', 'left to remove', 'verdict'],
    tones: [[('plain' as const), typeof v['left'] === 'number' ? ('on' as const) : ('muted' as const), verdict === '?' ? ('plain' as const) : ('done' as const)]],
    depsLabel: 'the number and what the code has worked out about it',
  });
}

export const evenOddI = problem<In, string>({
  id: 'even-odd-i',
  title: 'Even Odd - I',
  source: restCredit(1205, 'Even Odd - I', [tufPage('even-odd-i', 'Even Odd - I')]),
  family: 'math',
  catalogueIds: ['t1205'],
  fields: [{ name: 'N', label: 'Number N', hint: 'A whole number from -100 to 100.' }],
  limits: 'N from -100 to 100, the same as the original limit.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['N'], 'N', -100, 100);
    if (!n.ok) return n;
    return { ok: true, input: { N: n.input } };
  },
  oracle({ N: value }) {
    const last = String(Math.abs(value)).slice(-1);
    return '02468'.includes(last) ? 'Even' : 'Odd';
  },
  format: (o) => o,
  pic: (v, input) => picture(v, input, '?'),
  brute: {
    name: 'Take away 2 until under 2',
    idea: 'Remove pairs from the size of N one at a time. Whatever is left at the end is 0 or 1: 0 means everything paired off (even), 1 means one was left over (odd). It is slow on purpose, so the meaning of "even" is visible.',
    watch: ['left'],
    pic: (v, input, line) => picture(v, input, line === 7 ? 'Even' : line === 9 ? 'Odd' : '?'),
    listing: `function solve({ N }) {
  let left = Math.abs(N);
  while (left >= 2) {
    left -= 2;
  }
  if (left === 0) {
    return 'Even';
  }
  return 'Odd';
}`,
    notes: [
      header,
      N(2, 'Starts left at the size of N, ignoring its sign.', 'A negative number is even exactly when its positive partner is, and counting down from a positive value always stops.', 'Math.abs turns -7 into 7 and leaves 7 unchanged.', 'Counting up towards 0 for negative N would need a second loop for the other sign.', 'Reducing a signed question to an unsigned one first.'),
      N(3, 'Keeps going while at least one whole pair can still be removed.', 'Once fewer than 2 remain, no more pairs fit and the remainder is the answer.', 'The condition is checked before each pass, so 0 or 1 skips the loop entirely.', 'Testing left > 1 is the same test written differently.', 'Repeated subtraction, the slow way of dividing.'),
      N(4, 'Removes one pair from what is left.', 'Each pass accounts for two units that pair off with each other.', 'left drops by 2 each time; at most 50 passes for N up to 100.', 'Dividing once (the % operator) does all these passes in a single step.', 'Explaining division as repeated subtraction.'),
      N(6, 'Checks whether nothing at all is left over.', 'Zero left means every unit was in a pair, which is what even means.', 'After the loop left is either 0 or 1, so one comparison settles it.', 'Testing left === 1 first would work equally well with the answers swapped.', 'Reading off a remainder after the division work is done.'),
      N(7, 'Returns "Even" when the pairs used everything up.', 'The task asks for the word Even for numbers divisible by 2.', 'The exact text, capital E, no spaces around it.', 'Returning true or false would need the caller to pick the word.', 'Ending early once the answer is certain.'),
      N(9, 'Returns "Odd" when one unit was left without a partner.', 'Only 0 or 1 can remain, and 0 was handled above.', 'The exact text, capital O, no spaces around it.', 'An else block around it would say the same with one more bracket.', 'The fall-through answer after the special case.'),
    ],
    complexity: { time: 'O(|N|)', space: 'O(1)', reason: 'The loop removes 2 per pass, so it runs about |N| / 2 times; only one counter is kept.' },
  },
  optimal: {
    name: 'Remainder after dividing by 2',
    idea: 'Ask the % operator for the remainder of N divided by 2 in one step. A remainder of 0 means even; anything else means odd. In JavaScript a negative odd number gives -1, so compare with 0 rather than with 1.',
    watch: [],
    pic: (v, input, line) => picture(v, input, line === 3 ? 'Even' : line === 5 ? 'Odd' : '?'),
    listing: `function solve({ N }) {
  if (N % 2 === 0) {
    return 'Even';
  }
  return 'Odd';
}`,
    notes: [
      header,
      N(2, 'Checks whether N leaves remainder 0 when divided by 2.', 'Divisible by 2 is the definition of even, and % gives exactly that remainder.', 'N % 2 is 0 for even N and 1 or -1 for odd N, depending on the sign.', 'N % 2 === 1 would miss negative odd numbers, which give -1.', 'Any parity test, the standard first step in many puzzles.'),
      N(3, 'Returns "Even" when the remainder is 0.', 'The number splits into two equal whole halves.', 'The exact text the task asks for, with no extra spaces.', 'Printing inside the function would mix input/output with logic.', 'Returning as soon as the answer is known.'),
      N(5, 'Returns "Odd" for every other number.', 'A remainder that is not 0 can only mean odd.', 'Reached only when the test above was false.', 'A bitwise test (N & 1) also works, but % reads more plainly.', 'The default branch after a single test.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One remainder and one comparison, whatever the size of N; nothing is stored.' },
  },
  teaching: {
    statement: 'You are given one whole number N, which may be negative or zero. Report whether it is even (divisible by 2 with nothing left over) or odd.',
    inputFormat: 'N: a whole number from -100 to 100.',
    outputFormat: 'The word Even or the word Odd, exactly as written, with nothing else.',
    intuition: 'Even means the number can be split into pairs with none left over. The remainder after dividing by 2 tells you how many are left over: 0 or 1.',
    bruteForce: 'Take away 2 from the size of N until fewer than 2 are left, then look at what remains: O(|N|) time.',
    optimal: 'Compute N % 2 once and compare it with 0: O(1) time and memory.',
    edgeCases: ['N = 0 is even: zero divided by 2 leaves nothing over.', 'Negative odd numbers give a remainder of -1 in JavaScript, not 1.', 'The ends of the range, -100 and 100, are both even.'],
    mistakes: ['Testing N % 2 === 1, which calls -7 even.', 'Printing "even" in lower case or with a trailing space when the checker wants an exact match.', 'Treating 0 as neither even nor odd.'],
    hints: ['What is left over when you split N items into pairs?', 'Which operator gives the remainder of a division, and what does it give for a negative number?'],
    interview: 'A warm-up: state the remainder rule, then mention the negative-number trap with % and that (N & 1) is an equivalent bitwise test.',
  },
  examples: [
    { name: 'A positive odd number', raw: { N: '9' }, why: 'Nine leaves one over after pairing, so the answer is Odd.' },
    { name: 'Zero', raw: { N: '0' }, why: 'Zero is even; the subtraction loop never runs.' },
    { name: 'A negative odd number', raw: { N: '-15' }, why: 'The remainder is -1 here, so only a test against 0 gets it right.' },
    { name: 'A negative even number', raw: { N: '-42' }, why: 'Negative even numbers leave remainder 0 just like positive ones.' },
  ],
  generate(rand) {
    return { N: S(randInt(rand, -100, 100)) };
  },
});
