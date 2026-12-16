import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns the n-th positive whole number (counting from 1) whose decimal digits contain no 9',
  'n',
  'A plain function: one number in, one number out, no state to keep.',
  'Numbering schemes that skip a forbidden digit, such as tickets or floors that never show a 9 (or a 4, or a 13).',
);

const MAX = 300;
const SHOWN = ['k', 'seen', 'rest', 'digit', 'place', 'answer'];

function pic(v: Readonly<Record<string, unknown>>): Viz {
  const values: number[] = [];
  const marks: Record<string, number> = {};
  for (const name of SHOWN) {
    const x = v[name];
    if (typeof x === 'number') {
      marks[name] = values.length;
      values.push(x);
    }
  }
  return arrayViz(values, { marks, highlight: values.length > 0 ? [values.length - 1] : [] });
}

export const remove9 = problem<In, number>({
  id: 'remove-9',
  title: 'Remove-9',
  source: restCredit(600, 'Remove-9', [
    page('TakeUForward practice page: "Remove-9"', 'https://takeuforward.org/practice/dsa/remove-9'),
    doocs(660, 'Remove 9'),
    leetcode('remove-9', 660, 'Remove 9'),
  ]),
  family: 'math',
  catalogueIds: ['t0600'],
  fields: [{ name: 'n', label: 'n', hint: 'A whole number from 1 to 300: which number of the 9-free list to return.' }],
  limits: '1 ≤ n ≤ 300. (The original allows n up to 8 × 10⁸; the base-9 method handles that in about 10 steps, but the counting brute force needs one pass per number, so the playground stops at 300.)',
  parse(raw): Parsed<In> {
    const v = intValue(raw['n'], 'n', 1, MAX);
    if (!v.ok) return v;
    return { ok: true, input: { n: v.input } };
  },
  oracle({ n }) {
    return Number(n.toString(9));
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Count up, skipping 9s',
    idea: 'Walk through 1, 2, 3, … and skip every number whose digits include a 9. Count the ones kept; the number that makes the count reach n is the answer. Simple, but it visits every number up to the answer, which is larger than n.',
    watch: ['k', 'seen'],
    listing: `function solve({ n }) {
  let seen = 0;
  let k = 0;
  while (seen < n) {
    k++;
    if (!String(k).includes('9')) {
      seen++;
    }
  }
  return k;
}`,
    notes: [
      header,
      N(2, 'Starts the count of kept numbers at 0.', 'The answer is the number that brings this count to n.', 'A plain counter.', 'Building the whole kept list would cost memory just to read its last entry.', 'Counting until a target is reached.'),
      N(3, 'Starts the candidate number k at 0.', 'k is increased before each test, so the first number tested is 1.', 'The list starts from 1, not 0.', 'Starting k at 1 and increasing at the end works too.', 'Walking the positive whole numbers in order.'),
      N(4, 'Keeps going until n numbers have been kept.', 'Once seen reaches n, k is the n-th kept number.', 'Compares seen with n before every pass.', 'A for loop with an inner skip does the same.', 'A search loop with a counting stop rule.'),
      N(5, 'Moves to the next candidate number.', 'Every whole number is looked at in order.', 'k grows by one each pass.', 'Jumping straight past runs like 90–99 would be faster but harder to get right.', 'Stepping through candidates.'),
      N(6, 'Checks that k has no digit 9.', 'Only 9-free numbers belong to the list.', 'String(k) writes k in decimal; includes("9") looks for the digit.', 'Peeling digits with % 10 avoids building text.', 'Filtering candidates by a digit rule.'),
      N(7, 'Counts k as one more kept number.', 'k is 9-free, so it is the next entry of the list.', 'seen grows by one.', 'Recording k in a list would let you print the list.', 'Counting matches.'),
      N(10, 'Returns k, the n-th number with no 9.', 'The loop stopped exactly when k was kept for the n-th time.', 'k is the last kept number.', 'Returning seen would just give n back.', 'The end of a counting search.'),
    ],
    complexity: { time: 'O(n^1.05 · log n)', space: 'O(log n)', reason: 'The answer is n written in base 9 and read as decimal, about n^(log 10 / log 9) ≈ n^1.05; every number up to it is visited and its O(log n) digits are written as text.' },
  },
  optimal: {
    name: 'Write n in base 9',
    idea: 'The kept numbers use only the nine digits 0–8, so counting through them is exactly counting in base 9: the n-th kept number is n written in base 9, then read as an ordinary decimal number. Peel base-9 digits off n with % 9 and / 9 and place them at decimal positions 1, 10, 100, …',
    watch: ['rest', 'digit', 'place', 'answer'],
    listing: `function solve({ n }) {
  let rest = n;
  let place = 1;
  let answer = 0;
  let digit = 0;
  while (rest > 0) {
    digit = rest % 9;
    answer += digit * place;
    rest = Math.floor(rest / 9);
    place *= 10;
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Copies n into rest, the part still to convert.', 'Its base-9 digits are peeled off one at a time.', 'A working copy, so n itself stays readable.', 'Changing n directly would also work but loses the original.', 'Base conversion by repeated division.'),
      N(3, 'Starts the decimal place value at 1.', 'The lowest base-9 digit becomes the ones digit of the answer.', 'place will go 1, 10, 100, … as digits are added.', 'Building a string of digits and parsing it at the end is the text version.', 'Placing digits by their position.'),
      N(4, 'Starts the answer at 0.', 'Digits are added into it one place at a time.', 'A plain accumulator.', 'An array of digits joined at the end gives the same number.', 'Assembling a number from its digits.'),
      N(5, 'Prepares the variable for the current base-9 digit.', 'Each pass of the loop takes one digit.', 'Declared before the loop so it can be watched on every step.', 'Declaring it inside the loop is just as correct.', 'Holding the digit being moved.'),
      N(6, 'Keeps going while base-9 digits remain.', 'When rest reaches 0, every digit of n in base 9 has been used.', 'Compares rest with 0 before each pass.', 'A loop counting a fixed number of digits would need the length first.', 'The loop of a base conversion.'),
      N(7, 'Takes the lowest base-9 digit of rest.', 'This digit is a value from 0 to 8, never 9, which is why 9 never appears.', 'rest % 9 is the remainder after dividing by 9.', 'n.toString(9) produces all the digits at once.', 'Reading the last digit in a chosen base.'),
      N(8, 'Writes that digit into the answer at the current decimal place.', 'Base-9 digit number i becomes decimal digit number i.', 'digit · place lands in the right column because digit < 10.', 'Pushing the digit to a list and reversing it later also works.', 'Reinterpreting digits in another base.'),
      N(9, 'Drops the digit just used from rest.', 'The next pass must see the next base-9 digit.', 'Whole-number division by 9; Math.floor drops the fraction.', 'rest = (rest - digit) / 9 gives the same value.', 'Shifting a number right by one digit in base 9.'),
      N(10, 'Moves to the next decimal place.', 'The next base-9 digit belongs one column to the left.', 'Multiplies place by 10.', 'Keeping a digit index and using 10 ** i costs a power each time.', 'Tracking place value while building a number.'),
      N(12, 'Returns the n-th number with no 9.', 'All base-9 digits of n have been placed in decimal.', 'answer holds the reinterpreted number.', 'Returning text would not match the numeric output.', 'The end of a base conversion.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(1)', reason: 'One loop pass per base-9 digit of n, about log₉ n passes (10 for n = 8 × 10⁸); only four numbers are kept.' },
  },
  teaching: {
    statement: 'Write out the positive whole numbers 1, 2, 3, … but leave out every number that has the digit 9 anywhere in it (9, 19, 90 to 99, 109, …). Given n, return the n-th number of the list that remains, counting from 1.',
    inputFormat: 'n: a positive whole number, the position in the 9-free list.',
    outputFormat: 'One whole number: the n-th positive number whose decimal digits contain no 9.',
    intuition: 'A list of numbers that use only digits 0–8 is exactly how you count in base 9. Position n in that list is n written with nine digits, so convert n to base 9 and read the result as a normal number.',
    bruteForce: 'Count 1, 2, 3, … skipping numbers containing a 9 until n have been kept: about n^1.05 numbers visited.',
    optimal: 'Convert n to base 9 by repeated % 9 and / 9, placing each digit at the next power of ten: O(log n) time, O(1) memory.',
    edgeCases: ['n = 1 → 1, the first kept number.', 'n = 8 → 8, the last one-digit kept number.', 'n = 81 = 9² → 100: every two-digit 9-free number has been used up.', 'n near the original limit 8 × 10⁸ would need about 10⁹ steps by counting; the base-9 method takes about 10.'],
    mistakes: ['Answering with n written in base 9 as text when a number is expected (or the other way round).', 'Using base 10 arithmetic on the digits (rest % 10) instead of base 9.', 'Starting the count at 0, which shifts every answer by one.'],
    hints: ['Which digits can a kept number use, and how many are there?', 'How do you count when you only have the digits 0 to 8?'],
    interview: 'Spot the base-9 pattern from the first few terms (…, 8, 10, 11, …), explain why it holds, then convert with % 9 and / 9. Mention that the same idea works for removing any single non-zero digit with a digit remapping.',
  },
  examples: [
    { name: 'Just past the first skip', raw: { n: '17' }, why: '17 is 18 in base 9: the list skipped 9 only, so the 17th kept number is 18.' },
    { name: 'All two-digit numbers used', raw: { n: '81' }, why: '81 = 9², written 100 in base 9, so the answer is 100.' },
    { name: 'The first number', raw: { n: '1' }, why: 'The smallest input: 1 has no 9 and is first.' },
    { name: 'Last one-digit answer', raw: { n: '8' }, why: '8 is below 9, so it is its own answer.' },
    { name: 'Largest playground input', raw: { n: '300' }, why: '300 = 3·81 + 6·9 + 3, so the answer is 363; the brute force walks 363 numbers.' },
  ],
  generate(rand) {
    const n = rand() < 0.3 ? randInt(rand, 1, 20) : randInt(rand, 1, MAX);
    return { n: S(n) };
  },
});
