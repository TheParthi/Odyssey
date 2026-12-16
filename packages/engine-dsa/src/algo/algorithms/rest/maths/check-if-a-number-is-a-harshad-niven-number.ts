import { textViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns true when n is divisible by the sum of its own decimal digits',
  'n',
  'A plain function with arithmetic only: the rules forbid a library call for the digit sum.',
  'Digit sums are the core of Harshad, Armstrong, strong-number and digital-root questions.',
);

const MAX = 1_000_000_000;

export const checkIfANumberIsAHarshadNivenNumber = problem<In, boolean>({
  id: 'check-if-a-number-is-a-harshad-niven-number',
  title: 'Check if a Number is a Harshad (Niven) Number',
  source: restCredit(904, 'Check if a Number is a Harshad (Niven) Number', [
    page('TakeUForward practice page: "Check if a Number is a Harshad (Niven) Number"', 'https://takeuforward.org/practice/dsa/check-if-a-number-is-a-harshad-niven-number'),
  ]),
  family: 'math',
  catalogueIds: ['t0904'],
  fields: [{ name: 'n', label: 'n', hint: 'One whole number from 1 to 1000000000, for example 1729.' }],
  limits: '1 ≤ n ≤ 10⁹, the same as the original; the digit sum must be computed by hand.',
  parse(raw): Parsed<In> {
    const v = intValue(raw['n'], 'n', 1, MAX);
    if (!v.ok) return v;
    return { ok: true, input: { n: v.input } };
  },
  oracle({ n }) {
    const total = String(n)
      .split('')
      .reduce((acc, c) => acc + Number(c), 0);
    return n % total === 0;
  },
  format: (o) => String(o),
  pic(v, input) {
    const rows = [{ label: 'n', text: String(input.n), hot: [] as number[], done: [] as number[] }];
    for (const name of ['digits', 'rest', 'k', 'place', 'digit', 'sum']) {
      if (typeof v[name] === 'number') rows.push({ label: name, text: String(v[name]), hot: [], done: [] });
    }
    return textViz(rows, 'n and the digit-sum work so far');
  },
  brute: {
    name: 'Read each digit by its place value',
    idea: 'Count the digits first. Then for each position k rebuild the place value 10^k from scratch with an inner loop and read that digit as floor(n / 10^k) % 10. Adding them gives the digit sum; finally test n % sum.',
    watch: ['digits', 'rest', 'k', 'place', 'sum'],
    listing: `function solve({ n }) {
  let digits = 0;
  let rest = n;
  let sum = 0;
  let k = 0;
  let place = 1;
  let j = 0;
  while (rest > 0) {
    digits += 1;
    rest = Math.floor(rest / 10);
  }
  for (k = 0; k < digits; k++) {
    place = 1;
    for (j = 0; j < k; j++) {
      place *= 10;
    }
    sum += Math.floor(n / place) % 10;
  }
  return n % sum === 0;
}`,
    notes: [
      header,
      N(2, 'Starts the digit count at zero.', 'The second loop needs to know how many positions to read.', 'The first while loop adds one per digit.', 'String(n).length would count faster but uses a library conversion.', 'Counting digits before processing them.'),
      N(3, 'Copies n into rest so it can be cut down while counting.', 'n itself is still needed to read digits and for the final test.', 'rest loses its last digit each pass of the first loop.', 'Reusing n would destroy the value needed later.', 'Working on a copy of the input.'),
      N(4, 'Starts the digit sum at zero.', 'Each digit read in the second loop is added to it.', 'A let because it grows inside the loop.', 'Starting from the first digit would need a special case.', 'Accumulating a total.'),
      N(5, 'Declares k, the position being read (0 = units).', 'Declared up front so the trace can show it on every step.', 'The for loop below sets it to 0, 1, … digits - 1.', 'A let in the for header would behave the same.', 'Loop counters in a trace.'),
      N(6, 'Declares place, the value 10^k for the current position.', 'Dividing n by it moves the wanted digit to the units place.', 'Rebuilt from 1 for every position, which is the slow part.', 'Keeping it from the previous position would remove the inner loop.', 'Place values in positional notation.'),
      N(7, 'Declares j, the counter of the inner multiplying loop.', 'Declared up front so the trace can show it.', 'The inner loop runs it from 0 to k - 1.', 'A let in the inner for header would behave the same.', 'Nested loop counters.'),
      N(8, 'Repeats while rest still has digits left.', 'One pass per digit of n counts them.', 'rest reaches 0 after as many passes as n has digits.', 'Math.log10 could count digits but has floating-point edge cases.', 'Counting digits by repeated division.'),
      N(9, 'Adds one to the digit count.', 'This pass found one more digit.', 'A compound assignment digits += 1.', 'digits++ is the same thing.', 'Counting how many times a loop runs.'),
      N(10, 'Drops the last digit of rest.', 'So the loop ends after the last digit has been counted.', 'Math.floor(rest / 10) is integer division.', 'The digit value is ignored here; the next loop reads digits.', 'Peeling digits off the right end.'),
      N(12, 'Visits every digit position from the units upward.', 'Each position contributes one digit to the sum.', 'k runs from 0 to digits - 1.', 'Any order works, since addition does not care.', 'Iterating over positions of a number.'),
      N(13, 'Resets the place value to 1 for this position.', 'The inner loop rebuilds 10^k from scratch each time.', 'A plain assignment before the multiplying loop.', 'Carrying place over from the last position is the obvious improvement.', 'Recomputing a value from scratch, the mark of a brute force.'),
      N(14, 'Multiplies by 10 exactly k times.', 'After k multiplications place equals 10^k.', 'j runs from 0 to k - 1.', 'Math.pow(10, k) would hide the work being counted.', 'Building a power with a loop.'),
      N(15, 'Multiplies the place value by ten once.', 'Each pass moves place one decimal position left.', 'A compound assignment place *= 10.', 'place stays at most 10⁹ here, well within range.', 'Growing a place value.'),
      N(17, 'Reads the digit at position k and adds it to the sum.', 'floor(n / 10^k) moves that digit to the units place; % 10 isolates it.', 'Integer division then a remainder.', 'Reading the digit from String(n) is the library route the rules rule out.', 'Extracting the k-th digit of a number.'),
      N(19, 'Returns whether n is divisible by its digit sum.', 'That is the definition of a Harshad (Niven) number.', 'n % sum === 0 gives true or false; sum ≥ 1 because n ≥ 1.', 'Dividing and checking for a whole result would risk floating-point issues.', 'Testing divisibility.'),
    ],
    complexity: { time: 'O(D²)', space: 'O(1)', reason: 'Position k costs k multiplications, so D positions cost about D²/2; only a few counters are stored.' },
  },
  optimal: {
    name: 'Peel digits with % 10',
    idea: 'The last digit of rest is rest % 10. Take it, add it to the sum, and drop it with integer division by 10. One pass over the digits gives the sum, then test n % sum.',
    watch: ['rest', 'digit', 'sum'],
    listing: `function solve({ n }) {
  let sum = 0;
  let rest = n;
  let digit = 0;
  while (rest > 0) {
    digit = rest % 10;
    sum += digit;
    rest = Math.floor(rest / 10);
  }
  return n % sum === 0;
}`,
    notes: [
      header,
      N(2, 'Starts the digit sum at zero.', 'Each peeled digit is added to it.', 'A let because it grows in the loop.', 'For n ≤ 10⁹ the sum is at most 81, tiny.', 'Accumulating a digit sum.'),
      N(3, 'Copies n into rest so its digits can be peeled off.', 'n itself is still needed for the final divisibility test.', 'rest loses its last digit each pass.', 'Reusing n would destroy the value needed at the end.', 'Working on a copy of the input.'),
      N(4, 'Declares digit, the digit peeled off on this pass.', 'Naming it lets the trace show each digit as it is taken.', 'Set from rest % 10 on every pass.', 'Adding rest % 10 straight to sum also works but hides the digit.', 'Naming an intermediate value.'),
      N(5, 'Repeats while rest still has digits.', 'Every digit must be added once.', 'rest reaches 0 after D passes.', 'A for loop with the same condition would be equivalent.', 'Digit-by-digit processing.'),
      N(6, 'Takes the last digit of rest.', 'In base ten the remainder by 10 is the units digit.', 'rest % 10 gives a value from 0 to 9.', 'No place value needs building, unlike the brute force.', 'Reading the units digit.'),
      N(7, 'Adds that digit to the running sum.', 'The answer depends on the sum of all digits.', 'A compound assignment sum += digit.', 'Storing the digits in an array first would waste memory.', 'Accumulating a total.'),
      N(8, 'Drops the last digit of rest.', 'The next pass then sees the next digit in its units place.', 'Math.floor(rest / 10) is integer division.', 'In C++ or Java plain rest / 10 already truncates.', 'Peeling digits off the right end.'),
      N(10, 'Returns whether n is divisible by its digit sum.', 'That is the definition of a Harshad (Niven) number.', 'n % sum === 0 gives true or false; sum ≥ 1 because n ≥ 1.', 'Comparing n / sum with Math.floor(n / sum) also works but is longer.', 'Testing divisibility.'),
    ],
    complexity: { time: 'O(D)', space: 'O(1)', reason: 'One pass per digit of n, D ≤ 10 digits; only three numbers are stored.' },
  },
  teaching: {
    statement: 'A positive whole number is a Harshad (or Niven) number when it divides exactly by the sum of its own decimal digits. Given n, report whether it is one. Compute the digit sum yourself, with arithmetic.',
    inputFormat: 'n: one whole number, 1 ≤ n ≤ 10⁹.',
    outputFormat: 'true when n is divisible by the sum of its digits, otherwise false.',
    intuition: 'Everything hinges on the digit sum, and n % 10 hands you the last digit for free. Peel digits off the right until nothing is left.',
    bruteForce: 'Count the digits, then for each position build 10^k with a loop and read the digit as floor(n / 10^k) % 10. O(D²) time, O(1) space.',
    optimal: 'Peel digits with rest % 10 and rest = floor(rest / 10), summing as you go, then test n % sum. O(D) time, O(1) space.',
    edgeCases: ['n = 1: the digit sum is 1, which divides 1, so it is Harshad.', 'Every single-digit number is Harshad, since it equals its own digit sum.', 'n = 10⁹: the digit sum is 1, so it is Harshad.', 'Zeros inside n add nothing to the sum but must not stop the loop.'],
    mistakes: ['Peeling digits from n itself and then testing the destroyed value (0) at the end.', 'Stopping the loop when a 0 digit appears instead of when the whole number is used up.', 'Testing sum % n instead of n % sum.'],
    hints: ['What does n % 10 give you? And Math.floor(n / 10)?', 'Keep a copy of n before you start cutting it down.'],
    interview: 'Write the % 10 / ÷ 10 loop directly and point out that you keep a copy of n for the final check. Mention that the sum is at most 81 for n ≤ 10⁹, so no overflow worries.',
  },
  examples: [
    { name: 'Harshad', raw: { n: '1729' }, why: 'The digits add to 19 and 1729 = 19 · 91, so the answer is true.' },
    { name: 'Not Harshad', raw: { n: '23' }, why: 'The digit sum is 5, and 23 leaves remainder 3 when divided by 5: false.' },
    { name: 'Smallest', raw: { n: '1' }, why: 'One digit, sum 1, and 1 % 1 = 0: true.' },
    { name: 'Largest, many zeros', raw: { n: '1000000000' }, why: 'Nine zeros add nothing; the sum is 1, which divides anything: true.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.2) return { n: String(randInt(rand, 1, 9)) };
    if (r < 0.6) return { n: String(randInt(rand, 10, 500)) };
    if (r < 0.75) return { n: String(randInt(rand, 1, 999) * randInt(rand, 1, 30)) };
    return { n: String(randInt(rand, 1, MAX)) };
  },
});
