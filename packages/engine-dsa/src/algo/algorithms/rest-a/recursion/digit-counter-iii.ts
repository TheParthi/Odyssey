import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly N: number;
}

const MAX = 1_000_000_000;

const header = solveNote(
  'returns how many decimal digits N has, counted by a recursive helper',
  'N, a whole number from 0 upwards',
  'The recursion lives in a helper count(…) so solve stays a plain entry point.',
  'Sizing a number before printing or padding it, and as a first exercise in recursion on digits.',
);

/** One row: N, what the current call still holds, and the count it got back from below. */
function picture(v: Vars, input: In): Viz {
  const now = typeof v['n'] === 'number' ? S(v['n']) : typeof v['s'] === 'string' ? `"${v['s']}"` : '';
  const rest = typeof v['rest'] === 'number' ? S(v['rest']) : '';
  return gridViz([[S(input.N), now, rest]], {
    rowLabels: ['now'],
    colLabels: ['N', 'this call holds', 'digits counted below'],
    tones: [['plain', now === '' ? 'plain' : 'on', 'done']],
    depsLabel: 'the part of N this call works on and the count returned to it',
  });
}

export const digitCounterIii = problem<In, number>({
  id: 'digit-counter-iii',
  title: 'Digit Counter - III',
  source: restCredit(1420, 'Digit Counter - III', [tufPage('digit-counter-iii', 'Digit Counter - III')]),
  family: 'recursion',
  catalogueIds: ['t1420', 't1393', 't1398'],
  fields: [{ name: 'N', label: 'Number N', hint: 'A whole number from 0 to 1000000000.' }],
  limits: 'N from 0 to 1000000000, the original limit (at most 10 digits). 0 is written with one digit.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['N'], 'N', 0, MAX);
    if (!n.ok) return n;
    return { ok: true, input: { N: n.input } };
  },
  oracle({ N: value }) {
    let digits = 1;
    let limit = 10;
    while (limit <= value) {
      digits += 1;
      limit *= 10;
    }
    return digits;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Recurse on the text, one character shorter each call',
    idea: 'Write N as text. count(s) is 0 for empty text, otherwise 1 for the first character plus count of the rest of the text. Simple, but every call copies the remaining characters with slice, so the copying adds up to about d²/2 characters for d digits.',
    watch: ['s', 'rest'],
    listing: `function solve({ N }) {
  function count(s) {
    if (s.length === 0) {
      return 0;
    }
    const rest = count(s.slice(1));
    return 1 + rest;
  }
  return count(String(N));
}`,
    notes: [
      header,
      N(2, 'Enters count(s), which returns how many characters the text s has.', 'Each call removes one character and lets a deeper call count the rest.', 's is this call\'s own string; every call gets a shorter copy.', 'Passing an index instead of a new string avoids the copies.', 'Recursion on a shrinking string.'),
      N(3, 'Checks for the base case: no characters left.', 'Without a stopping point the calls would never end.', 'The text loses one character per call, so it reaches length 0.', 'Stopping at length 1 also works since String(N) is never empty.', 'The base case of recursion on text.'),
      N(4, 'Returns 0 for the empty text.', 'An empty string has no digits to count.', 'This is the seed each waiting call adds 1 to.', 'Returning 1 here would count one digit too many.', 'The empty case as a base case.'),
      N(6, 'Counts the text after the first character and keeps it as rest.', 'The rest of the text is the same task, one character smaller.', 's.slice(1) builds a new string without the first character: the hidden cost.', 's.substring(1) behaves the same; neither avoids the copy.', 'The recursive step on a smaller input.'),
      N(7, 'Adds 1 for the first character to the count of the rest.', 'The first character is one digit; the rest were counted below.', 'One addition per call on the way back up.', 'Adding before the call would need an extra running-total parameter.', 'Combining a sub-answer with the current piece.'),
      N(9, 'Writes N as text and counts its characters recursively.', 'Each decimal digit of N is one character of its text.', 'String(0) is "0", one character, so N = 0 gives 1 as it should.', 'String(N).length gives the same answer without recursion, which the task asks for.', 'The entry call of a recursive helper.'),
    ],
    complexity: { time: 'O(d²)', space: 'O(d²)', reason: 'd ≈ log₁₀ N calls, and the call for a string of length k copies k - 1 characters; the d live frames each hold their own copy.' },
  },
  optimal: {
    name: 'Drop the last digit with a division each call',
    idea: 'A number below 10 has exactly one digit. Otherwise Math.floor(n / 10) has one digit fewer, so count(n) is 1 plus count of that. No text is built, only one number per call.',
    watch: ['n', 'rest'],
    listing: `function solve({ N }) {
  function count(n) {
    if (n < 10) {
      return 1;
    }
    const rest = count(Math.floor(n / 10));
    return 1 + rest;
  }
  return count(N);
}`,
    notes: [
      header,
      N(2, 'Enters count(n), which returns how many digits n has.', 'Each call removes the last digit and lets a deeper call count the others.', 'n is this frame\'s own number; nothing is shared between calls.', 'A while loop dividing by 10 does the same without the stack.', 'Recursion that shrinks a number digit by digit.'),
      N(3, 'Checks for the base case: n is a single digit.', 'Every number from 0 to 9 has exactly one digit.', 'Stopping at n < 10 (not n === 0) makes N = 0 give 1, not 0.', 'Stopping at n === 0 and returning 0 breaks N = 0.', 'Choosing a base case that covers zero.'),
      N(4, 'Returns 1 for a single-digit number.', 'This last digit is counted here; the callers count the rest.', 'The seed that each waiting call adds 1 to.', 'Returning n would give the digit itself, not the count.', 'The base case value of a digit count.'),
      N(6, 'Counts the digits of n without its last digit and keeps it as rest.', 'n with its last digit dropped is the same task, one digit smaller.', 'Math.floor(n / 10) is whole-number division for n of 0 or more.', 'n / 10 without rounding down never reaches a whole number below 10 cleanly.', 'The recursive step on a smaller input.'),
      N(7, 'Adds 1 for the dropped digit to the count of the rest.', 'The dropped last digit is one more digit than the deeper call counted.', 'One addition per call on the way back up.', 'Math.floor(Math.log10(n)) + 1 jumps straight there but is not recursive.', 'Combining a sub-answer with the current piece.'),
      N(9, 'Starts the recursion at N and returns its digit count.', 'count(N) is exactly the answer asked for.', 'At most 10 calls for N up to 10⁹.', 'String(N).length gives the same answer without recursion.', 'The entry call of a recursive helper.'),
    ],
    complexity: { time: 'O(d)', space: 'O(d)', reason: 'One call and one division per digit, d ≈ log₁₀ N; the call stack is d frames deep at its peak.' },
  },
  teaching: {
    statement: 'Given a whole number N that is zero or positive, find how many digits it has when written in base 10 without leading zeros, using recursion. The number 0 counts as one digit.',
    inputFormat: 'N: one whole number from 0 to 1000000000.',
    outputFormat: 'One number: how many digits N has.',
    intuition: 'Dropping the last digit (a division by 10) leaves a number with one digit fewer. Keep dropping until a single digit is left, and count the drops on the way back.',
    bruteForce: 'Recurse on the text of N, cutting off one character per call with slice: O(d²) time and memory for d digits because of the copies.',
    optimal: 'count(n) = 1 for n < 10, else 1 + count(⌊n/10⌋): O(d) time and O(d) stack.',
    edgeCases: ['N = 0: the answer is 1, so the base case must be n < 10, not n === 0.', 'N = 1000000000: the largest input has 10 digits.', 'Exact powers of ten such as 1000 are where off-by-one errors show up: 1000 has 4 digits.'],
    mistakes: ['Using n === 0 → 0 as the base case, which makes N = 0 answer 0.', 'Dividing without rounding down, so n never becomes a whole single digit.', 'Counting with Math.ceil(log10 n), which is wrong for exact powers of ten.'],
    hints: ['What happens to the number of digits when you divide by 10 and round down?', 'Which numbers can you answer straight away, without another call? Does your rule work for 0?'],
    interview: 'Give the recursion with the n < 10 base case and explain why it covers 0. State O(log N) time and stack, and mention the loop and the logarithm formula as non-recursive alternatives.',
  },
  examples: [
    { name: 'Five digits', raw: { N: '12345' }, why: 'Five calls: 12345, 1234, 123, 12, 1; the answer is 5.' },
    { name: 'Zero', raw: { N: '0' }, why: '0 is written with one digit; the base case must answer 1 here.' },
    { name: 'A power of ten', raw: { N: '1000' }, why: 'Trailing zeros still count: 1000 has 4 digits.' },
    { name: 'The largest input', raw: { N: '1000000000' }, why: '10⁹ has 10 digits, the most the limits allow.' },
  ],
  generate(rand) {
    const pick = rand();
    const n = pick < 0.1 ? 0 : pick < 0.3 ? randInt(rand, 1, 99) : pick < 0.4 ? 10 ** randInt(rand, 1, 9) : randInt(rand, 100, MAX);
    return { N: S(n) };
  },
});
