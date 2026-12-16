import type { Parsed } from '../../../types.js';
import { digitViz } from '../../maths/kit.js';
import { N, S, arrayViz, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns n with every 0 digit changed to 1 and every other digit left where it is',
  'n',
  'A plain function is enough: the digits of one number are the whole input.',
  'Digit-rewriting puzzles, and any task that edits a number one decimal place at a time.',
);

const MAX = 1000000000;

export const replaceAllZerosWithOnes = problem<In, number>({
  id: 'replace-all-zeros-with-ones',
  title: 'Replace All Zeros With Ones',
  source: restCredit(1018, 'Replace All Zeros With Ones', [
    tufPage('replace-all-zeros-with-ones', 'Replace All Zeros With Ones'),
    page('TakeUForward article: "Replace All Zeros With Ones"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/replace-all-zeros-with-ones'),
  ]),
  family: 'math',
  catalogueIds: ['t1018'],
  fields: [{ name: 'n', label: 'Number n', hint: 'A whole number from 1 to 1000000000, written without leading zeros.' }],
  limits: 'n from 1 to 1,000,000,000, the same as the original limit; the answer is at most 1,111,111,111.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    return Number(String(n).replace(/0/g, '1'));
  },
  format: (o) => S(o),
  pic(v, input) {
    const rest = typeof v['rest'] === 'number' ? v['rest'] : input.n;
    const peeled = String(input.n).length - (rest === 0 ? 0 : String(rest).length);
    return digitViz(input.n, peeled);
  },
  brute: {
    name: 'Edit the digits as text',
    idea: 'Write the number as a list of digit characters, change every "0" to "1" while walking the list, then join the list and read it back as a number. Easy to follow; it holds a copy of every digit.',
    watch: ['digits', 'i'],
    pic(v, input) {
      const ds = Array.isArray(v['digits']) ? (v['digits'] as string[]).map(Number) : String(input.n).split('').map(Number);
      const i = typeof v['i'] === 'number' && v['i'] < ds.length ? v['i'] : null;
      return arrayViz(ds, { marks: i === null ? {} : { i }, highlight: i === null ? [] : [i], settled: i === null ? [] : Array.from({ length: i }, (_, k) => k) });
    },
    listing: `function solve({ n }) {
  const digits = String(n).split('');
  for (let i = 0; i < digits.length; i++) {
    if (digits[i] === '0') {
      digits[i] = '1';
    }
  }
  return Number(digits.join(''));
}`,
    notes: [
      header,
      N(2, 'Turns n into a list of digit characters, digits.', 'In text form each decimal place is a separate character that can be replaced.', 'String gives the decimal text; split with "" cuts it into characters.', 'Peeling digits with % 10 avoids the list; that is the optimal version.', 'Working on the decimal digits of a number as text.'),
      N(3, 'Visits each digit position i, left to right.', 'Every zero, wherever it sits, has to be found.', 'i runs from 0 to the number of digits minus 1.', 'Walking right to left gives the same result here.', 'A single scan over a short list.'),
      N(4, 'Checks whether the digit at i is "0".', 'Only zeros change; other digits stay as they are.', 'A strict comparison with the character "0", not the number 0.', 'Comparing with the number 0 would never match a character.', 'Filtering the positions an edit applies to.'),
      N(5, 'Replaces that "0" with "1".', 'This is the edit the problem asks for.', 'Arrays, unlike strings, can be changed in place.', 'A replace with a /0/g pattern does all the edits at once.', 'An in-place edit of one list element.'),
      N(8, 'Joins the digits and returns them as a number.', 'The answer is a number, not text.', 'join("") glues the characters; Number reads the result.', 'parseInt works too but needs care with its base argument.', 'Converting edited text back into a number.'),
    ],
    complexity: { time: 'O(D)', space: 'O(D)', reason: 'D is the number of digits (at most 10): one look per digit, and the list holds a copy of all D digits.' },
  },
  optimal: {
    name: 'Peel the digits and rebuild with place values',
    idea: 'Take digits off the right end with % 10 and / 10. Turn a 0 into a 1, multiply the digit by its place value (1, 10, 100, …) and add it to the result. No text and no list: just three numbers.',
    watch: ['rest', 'place', 'd', 'result'],
    listing: `function solve({ n }) {
  let rest = n;
  let place = 1;
  let result = 0;
  while (rest > 0) {
    let d = rest % 10;
    if (d === 0) {
      d = 1;
    }
    result += d * place;
    place *= 10;
    rest = Math.floor(rest / 10);
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Copies n into rest, the digits not yet handled.', 'rest shrinks by one digit per pass until nothing is left.', 'A plain number copy; n itself is not changed.', 'Changing n directly would lose the original for the picture.', 'Peeling the digits of a number.'),
      N(3, 'Starts place at 1, the value of the units position.', 'Each digit must go back into the same decimal place it came from.', 'place is multiplied by 10 after every digit.', 'Computing 10 to the power k each time is slower and less exact.', 'Rebuilding a number from its digits.'),
      N(4, 'Starts result at 0.', 'Digits are added into it one place at a time.', 'A plain number accumulator.', 'Building text and converting at the end is the brute force.', 'Accumulating a rebuilt number.'),
      N(5, 'Repeats while digits remain in rest.', 'Once rest is 0 every digit has been handled.', 'n is at least 1, so the loop always runs at least once.', 'Looping over the length of the text would need the text.', 'Loop until a number is used up.'),
      N(6, 'Takes the last digit of rest into d.', 'The rightmost digit is the one handled this pass.', 'rest % 10 is the remainder after dividing by 10.', 'Reading characters from the left would need the place value known in advance.', 'Peeling one decimal digit.'),
      N(7, 'Checks whether the digit is 0.', 'Only zeros are replaced.', 'A strict comparison with the number 0.', 'Math.max(d, 1) would make the same change without a branch.', 'Deciding whether an edit applies.'),
      N(8, 'Changes the digit to 1.', 'This is the edit the problem asks for.', 'A plain assignment to d.', 'Adding place to the answer for each zero is an equivalent idea.', 'Editing one digit before putting it back.'),
      N(10, 'Adds the digit, at its place value, into result.', 'The digit returns to the same position it was taken from.', 'd times place, then +=.', 'Building the result from the left would need the digit count first.', 'Rebuilding a number right to left.'),
      N(11, 'Moves place up to the next decimal position.', 'The next digit peeled is ten times as valuable.', 'Multiply by 10 in place.', 'A counter k with 10 ** k does the same with a power each time.', 'Tracking the place value while peeling.'),
      N(12, 'Drops the last digit from rest.', 'That digit is finished.', 'Divide by 10 and round down.', 'Subtracting d and dividing gives the same whole number.', 'Peeling one decimal digit.'),
      N(14, 'Returns the rebuilt number.', 'Every digit has been put back, zeros now ones.', 'result fits easily: the largest is 1,111,111,111.', 'Returning text would not match the expected number.', 'The end of a peel-and-rebuild loop.'),
    ],
    complexity: { time: 'O(D)', space: 'O(1)', reason: 'One pass per decimal digit (D ≤ 10) with constant work; only three numbers are stored. TakeUForward\'s article lists O(D) space for its own version.' },
  },
  teaching: {
    statement: 'Given a positive whole number n, change every digit 0 in it to the digit 1 and leave the other digits where they are. Return the new number.',
    inputFormat: 'n: one whole number from 1 upward, written without leading zeros.',
    outputFormat: 'One whole number: n with its zeros turned into ones.',
    intuition: 'Edit the number one decimal place at a time. Either work on its text, or peel digits off the right with % 10 and put each one back, a 1 instead of a 0, at the same place value.',
    bruteForce: 'Convert to text, replace each "0" with "1", convert back: O(D) time and O(D) extra space for the digit list.',
    optimal: 'Peel digits with % 10 and / 10, replace a 0 by 1, and rebuild the number with a running place value: O(D) time, O(1) extra space.',
    edgeCases: ['No zeros, like 5 → the number comes back unchanged.', 'Trailing zeros, like 1000 → 1111; they must not be lost.', 'The largest input, 1,000,000,000 → 1,111,111,111, still inside a 32-bit int.', 'Zeros in the middle, like 102030 → 112131.'],
    mistakes: ['Stopping the peeling loop at a zero digit instead of when the number is used up.', 'Forgetting to multiply by the place value, which adds the digits instead of rebuilding the number.', 'Comparing a digit character with the number 0.'],
    hints: ['How do you get the last digit of a number, and how do you remove it?', 'When you put a digit back, how do you know what it is worth?'],
    interview: 'Offer the text version first, then the arithmetic peel to avoid extra memory. Mention that adding 10^k for each zero position is another way to see it, and check trailing zeros.',
  },
  examples: [
    { name: 'Zeros in between', raw: { n: '102030' }, why: 'Zeros in the middle and at the end all change: the answer is 112131.' },
    { name: 'Only trailing zeros', raw: { n: '1000' }, why: 'Three zeros at the right end become 1111.' },
    { name: 'No zeros', raw: { n: '5' }, why: 'A single non-zero digit: nothing changes, and the peeling loop runs once.' },
    { name: 'The largest input', raw: { n: '1000000000' }, why: 'Ten digits, nine of them zero: the answer 1111111111 still fits a 32-bit int.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, 9);
    let s = S(randInt(rand, 1, 9));
    for (let k = 1; k < len; k++) s += rand() < 0.4 ? '0' : S(randInt(rand, 0, 9));
    return { n: rand() < 0.05 ? S(MAX) : s };
  },
});
