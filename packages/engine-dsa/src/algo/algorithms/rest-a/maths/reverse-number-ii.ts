import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly N: number;
}

const TITLE = 'Reverse Number - II';
const MAX = 1_000_000_000;

const header = solveNote(
  'returns the number whose digits are those of N in reverse order, with leading zeros of the result dropped',
  'N, a whole number from 0 upwards',
  'A plain function: N is read, never changed, and one number comes back.',
  'Digit puzzles such as palindromic numbers, checksums and "reverse and add" sequences.',
);

/** One row: N, what is left to read (number or text) and the reversed part built so far. */
function picture(v: Vars, input: In): Viz {
  const left = typeof v['n'] === 'number' ? S(v['n']) : typeof v['s'] === 'string' ? `"${v['s']}"` : '';
  const built = typeof v['rev'] === 'number' ? S(v['rev']) : typeof v['text'] === 'string' ? `"${v['text']}"` : '';
  return gridViz([[S(input.N), left, built]], {
    rowLabels: ['now'],
    colLabels: ['N', 'digits still to read', 'reversed so far'],
    tones: [['plain', left === '' ? 'muted' : 'on', built === '' ? 'muted' : 'done']],
    depsLabel: 'digits move from the right end of N to the right end of the result',
  });
}

export const reverseNumberIi = problem<In, number>({
  id: 'reverse-number-ii',
  title: TITLE,
  source: restCredit(1400, TITLE, [tufPage('reverse-number-ii', TITLE)]),
  family: 'math',
  catalogueIds: ['t1400'],
  fields: [{ name: 'N', label: 'Number N', hint: `One whole number from 0 to ${S(MAX)}, for example 1200.` }],
  limits: '0 ≤ N ≤ 1,000,000,000, the same limits as the original. N has at most ten digits, and the reversed number never exceeds 999,999,999.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['N'], 'N', 0, MAX);
    if (!n.ok) return n;
    return { ok: true, input: { N: n.input } };
  },
  oracle({ N: n }) {
    const digits = S(n).split('');
    digits.reverse();
    return parseInt(digits.join(''), 10);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Reverse the digits as text, then read the text back as a number',
    idea: 'Write N as text, copy its characters from last to first into a new string, and turn that string back into a number. Converting the text to a number drops any zeros that ended up at the front, which is exactly what happens to the trailing zeros of N. It builds two strings, so it uses memory for every digit.',
    watch: ['s', 'text'],
    listing: `function solve({ N }) {
  const s = String(N);
  let text = '';
  for (let k = s.length - 1; k >= 0; k--) {
    text += s[k];
  }
  return Number(text);
}`,
    notes: [
      header,
      N(2, 'Writes N as decimal text.', 'Text lets each digit be read by its position.', 'String(1200) is "1200": one character per digit, no leading zeros.', 'N.toString() gives the same text.', 'Switching to text to work on digits by position.'),
      N(3, 'Starts the reversed text empty.', 'Characters will be added one at a time, last digit first.', 'An empty string that grows by one character per pass.', 'Collecting characters in an array and joining them is the same idea.', 'Building a result piece by piece.'),
      N(4, 'Walks the positions of s from the last one back to the first.', 'The last digit of N must become the first digit of the answer.', 'k starts at s.length - 1 and decreases to 0.', 's.split(\'\').reverse().join(\'\') does the same walk inside library calls.', 'A backwards pass over a string.'),
      N(5, 'Appends the character at position k to the reversed text.', 'Taking characters from the end first puts them in reverse order.', 'text grows by one digit character.', 'Prepending each character while walking forwards gives the same text.', 'Copying characters in reverse order.'),
      N(7, 'Turns the reversed text into a number and returns it.', 'A number cannot start with zeros, so "0021" becomes 21: the trailing zeros of N vanish.', 'Number("0021") is 21 and Number("0") is 0.', 'parseInt(text, 10) gives the same value here.', 'Normalising text back to a number.'),
    ],
    complexity: { time: 'O(d)', space: 'O(d)', reason: 'd = number of digits (at most 10); each digit is copied once into a new string of d characters.' },
  },
  optimal: {
    name: 'Peel the last digit with % 10 and push it onto the result',
    idea: 'n % 10 is the last digit of n and Math.floor(n / 10) is n without it. Move that digit onto the result with rev * 10 + digit, which shifts the result one place left first. Repeat until n is 0. Trailing zeros of N are added while rev is still 0, so they leave no trace. No text is built.',
    watch: ['n', 'rev'],
    listing: `function solve({ N }) {
  let n = N;
  let rev = 0;
  while (n > 0) {
    rev = rev * 10 + (n % 10);
    n = Math.floor(n / 10);
  }
  return rev;
}`,
    notes: [
      header,
      N(2, 'Copies N into n, the digits still to be read.', 'n will shrink to 0; N itself stays as given.', 'A working copy, so the input is not changed.', 'Changing N directly works too, but loses the original value.', 'Keeping the input intact while consuming a copy.'),
      N(3, 'Starts the reversed number at 0.', 'No digit has been moved yet.', 'rev gains one digit on its right each pass.', 'Starting from the first digit would need a separate first step.', 'The empty value of a number built digit by digit.'),
      N(4, 'Keeps going while n still has digits.', 'Each pass moves one digit; when n is 0 every digit has moved.', 'For N = 0 the loop never runs and rev stays 0, the right answer.', 'Looping a fixed digit count would need that count first.', 'Consuming a number digit by digit.'),
      N(5, 'Moves the last digit of n onto the right end of rev.', 'Multiplying by 10 makes room; adding n % 10 fills it.', 'For n = 1200 the digit is 0, and 0 * 10 + 0 is still 0: trailing zeros of N leave no trace.', 'Building text and converting it would do the same with more memory.', 'Appending a digit to a number in base 10.'),
      N(6, 'Drops the last digit of n.', 'That digit is now part of rev and must not be read again.', 'Math.floor(n / 10) is whole-number division for n of 0 or more.', 'n / 10 without rounding down leaves fractions and never reaches 0 cleanly.', 'Removing the last digit of a number.'),
      N(8, 'Returns the reversed number.', 'Every digit of N has been moved, last one first.', 'rev is at most 999,999,999, safely inside integer range.', 'In a language with 32-bit integers and larger inputs, check for overflow before line 5.', 'The result of a digit-by-digit build.'),
    ],
    complexity: { time: 'O(d)', space: 'O(1)', reason: 'One pass per digit of N, d ≈ log₁₀ N (at most 10), holding only two numbers.' },
  },
  teaching: {
    statement: 'You are given a whole number N that is zero or positive. Return the number formed by writing the digits of N in the opposite order. Zeros that would land at the front of the result are dropped, so 1200 becomes 21 and 0 stays 0.',
    inputFormat: 'N: one whole number from 0 to 1,000,000,000.',
    outputFormat: 'One number: N with its digits reversed, without leading zeros.',
    intuition: 'The last digit of N is n % 10, and dividing by 10 removes it. Each digit you remove from the right of N goes onto the right of the answer, so the order flips.',
    bruteForce: 'Turn N into text, build the reversed text, and convert it back into a number: O(d) time, O(d) extra memory for d digits.',
    optimal: 'Loop while n > 0: rev = rev · 10 + n % 10, then n = ⌊n / 10⌋. O(d) time, O(1) memory.',
    edgeCases: ['N = 0: the loop never runs and the answer is 0.', 'Trailing zeros: 1200 → 21, and 1,000,000,000 → 1.', 'A single digit such as 7 reverses to itself.', 'A palindrome such as 12321 reverses to itself.'],
    mistakes: ['Returning the reversed text "0021" instead of the number 21.', 'Using n / 10 without rounding down, so the loop never ends cleanly.', 'Writing the loop as while (n >= 0), which never stops once n reaches 0.'],
    hints: ['Which arithmetic operation gives you the last digit of a number? Which one removes it?', 'If rev is 12 and the next digit is 3, how do you make 123?'],
    interview: 'Give the % 10 / ÷ 10 loop and explain why trailing zeros disappear on their own. Mention the overflow check needed in languages with fixed-size integers (the LeetCode-style signed variant), and the text-based approach as a simpler but memory-hungrier alternative.',
  },
  examples: [
    { name: 'Plain digits', raw: { N: '1234' }, why: 'Four passes move 4, 3, 2, 1 onto the result: 4321.' },
    { name: 'Trailing zeros', raw: { N: '1200' }, why: 'The two zeros are moved while rev is still 0, so the answer is 21.' },
    { name: 'Zero', raw: { N: '0' }, why: 'The loop never runs; 0 reversed is 0.' },
    { name: 'The largest input', raw: { N: '1000000000' }, why: 'Nine zeros vanish and the answer is 1.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.08) return { N: '0' };
    if (r < 0.15) return { N: S(MAX) };
    if (r < 0.35) return { N: S(randInt(rand, 1, 999) * 10 ** randInt(rand, 1, 6)) };
    if (r < 0.6) return { N: S(randInt(rand, 1, 9999)) };
    return { N: S(randInt(rand, 0, MAX)) };
  },
});
