import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly N: number;
}

const header = solveNote(
  'returns the sum of the decimal digits of N',
  'N, a whole number from 0 upwards',
  'A plain function is enough: one number in, one number out.',
  'Check digits, casting out nines, and any task that treats a number as a row of digits.',
);

function picture(v: Vars, input: In): Viz {
  const text = S(input.N);
  const left = typeof v['n'] === 'number' ? S(v['n']) : typeof v['i'] === 'number' ? text.slice(Number(v['i'])) : text;
  const digit = typeof v['d'] === 'number' ? S(v['d']) : '';
  const sum = typeof v['sum'] === 'number' ? S(v['sum']) : '';
  const tones: Array<Array<'plain' | 'muted' | 'on' | 'done'>> = [['plain', 'muted', digit === '' ? 'plain' : 'on', 'done']];
  return gridViz([[text, left, digit, sum]], {
    rowLabels: ['now'],
    colLabels: ['N', 'still to add', 'digit', 'sum'],
    tones,
    depsLabel: 'the number, the part not yet added, the digit just taken and the running total',
  });
}

export const digitSum = problem<In, number>({
  id: 'digit-sum',
  title: 'Digit Sum',
  source: restCredit(1210, 'Digit Sum', [tufPage('digit-sum', 'Digit Sum')]),
  family: 'math',
  catalogueIds: ['t1210', 't1399', 't1422'],
  fields: [{ name: 'N', label: 'Number N', hint: 'A whole number from 0 to 100000.' }],
  limits: 'N from 0 to 100000, the same as the original limit (at most 6 digits).',
  parse(raw): Parsed<In> {
    const n = intValue(raw['N'], 'N', 0, 100000);
    if (!n.ok) return n;
    return { ok: true, input: { N: n.input } };
  },
  oracle({ N: value }) {
    let rest = value;
    let total = 0;
    for (const p of [100000, 10000, 1000, 100, 10, 1]) {
      const times = Math.floor(rest / p);
      total += times;
      rest -= times * p;
    }
    return total;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Read the digits as text',
    idea: 'Turn N into its decimal text, then walk the characters left to right and add each one back as a number. Easy to follow, but it builds a string copy of the number just to read it.',
    watch: ['text', 'i', 'd', 'sum'],
    listing: `function solve({ N }) {
  const text = String(N);
  let sum = 0;
  for (let i = 0; i < text.length; i++) {
    const d = Number(text[i]);
    sum += d;
  }
  return sum;
}`,
    notes: [
      header,
      N(2, 'Writes N as decimal text.', 'Each character of the text is one digit, ready to be read in order.', 'String(N) gives "0" for zero, so the loop below still runs once.', 'N.toString() is the same call written as a method.', 'Treating a number as a sequence of characters.'),
      N(3, 'Starts the total at 0.', 'Nothing has been added yet; 0 adds nothing to any sum.', 'A plain number that grows by one digit per pass.', 'reduce over the characters would hide the running total.', 'Opening a running sum.'),
      N(4, 'Visits each character position i of the text from the left.', 'Every digit must be added exactly once.', 'i runs from 0 to text.length - 1, at most 6 passes here.', 'for...of over the text gives the characters without an index.', 'Scanning a string position by position.'),
      N(5, 'Turns the character at position i back into a digit value.', 'Adding the character itself would join text ("1" + "2" = "12") instead of adding numbers.', 'Number("7") is 7.', 'text.charCodeAt(i) - 48 does the same through the character code.', 'Converting a digit character to its value.'),
      N(6, 'Adds this digit to the total.', 'The answer is the sum of all digits.', 'sum grows by a value from 0 to 9.', 'Collecting the digits first and adding later needs a list.', 'Accumulating a running sum.'),
      N(8, 'Returns the total of all digits.', 'Every character has been added.', 'For N = 0 the text "0" gave a total of 0.', 'Printing it instead would mix output with the calculation.', 'The end of an accumulation loop.'),
    ],
    complexity: { time: 'O(d)', space: 'O(d)', reason: 'd is the number of digits (about log₁₀ N); the text copy of the number takes d characters.' },
  },
  optimal: {
    name: 'Peel off the last digit with % 10',
    idea: 'N % 10 is the last digit and Math.floor(N / 10) drops it. Repeat until nothing is left, adding each peeled digit. Same number of passes as the text method, but only two numbers are kept.',
    watch: ['n', 'd', 'sum'],
    listing: `function solve({ N }) {
  let n = N;
  let sum = 0;
  while (n > 0) {
    const d = n % 10;
    sum += d;
    n = Math.floor(n / 10);
  }
  return sum;
}`,
    notes: [
      header,
      N(2, 'Copies N into n, the part still to be added.', 'The loop shrinks n; keeping N unchanged leaves the input readable.', 'A plain copy of a number.', 'Changing N itself would work but makes traces harder to follow.', 'Keeping the input intact while consuming a working copy.'),
      N(3, 'Starts the total at 0.', 'Nothing has been added yet, and N = 0 must give 0.', 'A plain number that grows by one digit per pass.', 'Starting at the first digit would need a special case for 0.', 'Opening a running sum.'),
      N(4, 'Keeps going while any digits are left.', 'Once n reaches 0 every digit has been peeled off and added.', 'The test runs before each pass, so N = 0 skips the loop and returns 0.', 'Testing n >= 10 and adding the last digit afterwards is clumsier.', 'The standard digit-peeling loop.'),
      N(5, 'Takes the last decimal digit of n into d.', 'The remainder after dividing by 10 is exactly the ones digit.', 'n % 10 gives a value from 0 to 9 for non-negative n.', 'Converting to text and reading the last character costs a string.', 'Extracting the lowest digit in base 10.'),
      N(6, 'Adds that digit to the total.', 'The answer is the sum of all digits.', 'sum grows by d, a value from 0 to 9.', 'Adding n % 10 directly would skip the named variable but hide the digit in the trace.', 'Accumulating a running sum.'),
      N(7, 'Drops the last digit from n.', 'The next pass must see the next digit to the left.', 'Math.floor(n / 10) is whole-number division for non-negative n.', 'Math.trunc would also work here since n is never negative.', 'Shifting a number one decimal place to the right.'),
      N(9, 'Returns the total of all digits.', 'n is 0, so every digit has been added.', 'For N = 0 the loop never ran and the total is 0.', 'Returning n would give 0, not the sum.', 'The end of a digit-peeling loop.'),
    ],
    complexity: { time: 'O(d)', space: 'O(1)', reason: 'One pass per digit, d ≈ log₁₀ N passes; only n, d and sum are kept.' },
  },
  teaching: {
    statement: 'You are given a whole number N that is zero or positive. Add up its decimal digits and report the total.',
    inputFormat: 'N: a whole number from 0 to 100000.',
    outputFormat: 'One number: the sum of the digits of N.',
    intuition: 'Base 10 means the last digit is the remainder after dividing by 10, and dividing by 10 (rounding down) removes it. Repeating those two steps visits every digit once.',
    bruteForce: 'Convert N to text and add the value of each character: O(d) time and O(d) extra memory for d digits.',
    optimal: 'Peel digits with n % 10 and Math.floor(n / 10) until n is 0: O(d) time and O(1) memory.',
    edgeCases: ['N = 0: the answer is 0, and the % 10 loop never runs.', 'N = 100000: only one digit is not zero, so the answer is 1.', 'Numbers full of 9s give the largest totals, such as 99999 → 45.'],
    mistakes: ['Adding characters as text, which joins them ("1" + "2" = "12").', 'Using n / 10 without rounding down, which never reaches 0 exactly.', 'Writing the loop as while (n >= 10) and forgetting the last digit.'],
    hints: ['What does n % 10 give you, and what does Math.floor(n / 10) leave behind?', 'When should the loop stop, and what happens for N = 0?'],
    interview: 'Show the % 10 / divide-by-10 loop and say it runs once per digit, O(log N). Mention the text-based version as an alternative that costs extra memory.',
  },
  examples: [
    { name: 'A five-digit number', raw: { N: '40817' }, why: '4 + 0 + 8 + 1 + 7 = 20; a zero digit in the middle still has to be passed over.' },
    { name: 'Zero', raw: { N: '0' }, why: 'The smallest input: the answer is 0 and the % 10 loop never starts.' },
    { name: 'The largest input', raw: { N: '100000' }, why: 'Six digits, five of them zeros: the total is just 1.' },
    { name: 'All nines', raw: { N: '99999' }, why: 'Every digit is 9, giving 45, the biggest total in range.' },
  ],
  generate(rand) {
    const pick = rand();
    const n = pick < 0.1 ? 0 : pick < 0.4 ? randInt(rand, 1, 99) : randInt(rand, 100, 100000);
    return { N: S(n) };
  },
});
