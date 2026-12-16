import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly N: number;
}

const MAX = 1_000_000_000;

const header = solveNote(
  'returns the product of the decimal digits of N, worked out by a recursive helper',
  'N, a whole number from 0 upwards',
  'The recursion lives in a helper product(…) so solve stays a plain entry point.',
  'Digit puzzles (persistence of a number, digit-product rules) and practising recursion with a base case.',
);

/** One row: N, what the current call holds, its last digit and the product returned from below. */
function picture(v: Vars, input: In): Viz {
  const now = typeof v['n'] === 'number' ? S(v['n']) : typeof v['s'] === 'string' ? `"${v['s']}"` : '';
  const digit = typeof v['d'] === 'number' ? S(v['d']) : '';
  const rest = typeof v['rest'] === 'number' ? S(v['rest']) : '';
  return gridViz([[S(input.N), now, digit, rest]], {
    rowLabels: ['now'],
    colLabels: ['N', 'this call holds', 'digit', 'product below'],
    tones: [['plain', now === '' ? 'plain' : 'on', digit === '' ? 'plain' : 'on', 'done']],
    depsLabel: 'the part of N this call works on, its digit and the product returned to it',
  });
}

export const productOfDigitsIi = problem<In, number>({
  id: 'product-of-digits-ii',
  title: 'Product of Digits - II',
  source: restCredit(1421, 'Product of Digits - II', [tufPage('product-of-digits-ii', 'Product of Digits - II')]),
  family: 'recursion',
  catalogueIds: ['t1421'],
  fields: [{ name: 'N', label: 'Number N', hint: 'A whole number from 0 to 1000000000.' }],
  limits: 'N from 0 to 1000000000, the original limit (at most 10 digits). N = 0 has the single digit 0, so its product is 0.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['N'], 'N', 0, MAX);
    if (!n.ok) return n;
    return { ok: true, input: { N: n.input } };
  },
  oracle({ N: value }) {
    let total = 1;
    for (const ch of S(value)) total *= ch.charCodeAt(0) - 48;
    return total;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Recurse on the text, one character shorter each call',
    idea: 'Write N as text. A one-character text is its own product; otherwise multiply the first digit by the product of the text after it. Every call copies the remaining characters with slice, and a 0 digit early on does not stop the work.',
    watch: ['s', 'rest'],
    listing: `function solve({ N }) {
  function product(s) {
    if (s.length === 1) {
      return Number(s);
    }
    const rest = product(s.slice(1));
    return Number(s[0]) * rest;
  }
  return product(String(N));
}`,
    notes: [
      header,
      N(2, 'Enters product(s), which multiplies the digits written in the text s.', 'Each call keeps one character and hands the rest to a deeper call.', 's is this call\'s own string; every call gets a shorter copy.', 'Passing an index into one string avoids the copies.', 'Recursion on a shrinking string.'),
      N(3, 'Checks for the base case: one character left.', 'A single digit is its own product, so no further call is needed.', 'String(N) is never empty, so the text always reaches length 1.', 'Stopping at length 0 and returning 1 also works but makes one extra call.', 'The base case of recursion on text.'),
      N(4, 'Returns the value of the last remaining digit.', 'The product of one digit is that digit; for N = 0 this gives 0.', 'Number("7") is 7.', 'Returning s itself would hand back text and break the multiplications.', 'A single-item base case.'),
      N(6, 'Finds the product of the text after the first character and keeps it as rest.', 'The rest of the text is the same task, one character smaller.', 's.slice(1) builds a new string without the first character: the hidden cost.', 's.substring(1) behaves the same; neither avoids the copy.', 'The recursive step on a smaller input.'),
      N(7, 'Multiplies the first digit into the product of the rest.', 'The answer is every digit multiplied together.', 'Number(s[0]) turns the first character into its digit value.', 'Multiplying the characters directly would rely on silent text-to-number conversion.', 'Combining a sub-answer with the current piece.'),
      N(9, 'Writes N as text and multiplies its digits recursively.', 'Each character of the text is one decimal digit of N.', 'String(0) is "0", so N = 0 returns 0 from the base case.', 'A loop over the characters gives the same answer without recursion.', 'The entry call of a recursive helper.'),
    ],
    complexity: { time: 'O(d²)', space: 'O(d²)', reason: 'd ≈ log₁₀ N calls, and the call for a string of length k copies k - 1 characters; the d live frames each hold their own copy.' },
  },
  optimal: {
    name: 'Peel the last digit with % 10, stop early at a zero',
    idea: 'A number below 10 is its own product. Otherwise take the last digit d = n % 10: if it is 0 the whole product is 0 and nothing deeper is needed; if not, multiply d by the product of Math.floor(n / 10).',
    watch: ['n', 'd', 'rest'],
    listing: `function solve({ N }) {
  function product(n) {
    if (n < 10) {
      return n;
    }
    const d = n % 10;
    if (d === 0) {
      return 0;
    }
    const rest = product(Math.floor(n / 10));
    return d * rest;
  }
  return product(N);
}`,
    notes: [
      header,
      N(2, 'Enters product(n), which multiplies the digits of n.', 'Each call deals with the last digit and hands the others to a deeper call.', 'n is this frame\'s own number; nothing is shared between calls.', 'A while loop with a running product does the same without the stack.', 'Recursion that shrinks a number digit by digit.'),
      N(3, 'Checks for the base case: n is a single digit.', 'A one-digit number is its own product.', 'Stopping at n < 10 makes N = 0 answer 0, its only digit.', 'Stopping at n === 0 and returning 1 would make N = 0 answer 1, which is wrong.', 'Choosing a base case that covers zero.'),
      N(4, 'Returns the single digit n.', 'The product of one digit is that digit; this is also the leftmost digit of N.', 'The seed the waiting calls multiply their digits into.', 'Returning 1 here would drop the leftmost digit from the product.', 'A single-item base case.'),
      N(6, 'Takes the last decimal digit of n into d.', 'The remainder after dividing by 10 is exactly the ones digit.', 'n % 10 gives a value from 0 to 9 for n of 0 or more.', 'Reading the last character of String(n) costs a string per call.', 'Extracting the lowest digit in base 10.'),
      N(7, 'Checks whether that digit is 0.', 'Any 0 digit makes the whole product 0, so the other digits do not matter.', 'Tested before the recursive call, so the deeper calls are skipped.', 'Without this check the answer is still right, just with more calls.', 'Short-circuiting a product on a zero factor.'),
      N(8, 'Returns 0 at once.', 'Zero times anything is zero.', 'Every waiting caller multiplies its digit by 0 and also gets 0.', 'Throwing a flag up through the calls would be more machinery for the same result.', 'An early exit in a recursion.'),
      N(10, 'Finds the product of the digits left of d and keeps it as rest.', 'n with its last digit dropped is the same task, one digit smaller.', 'Math.floor(n / 10) is whole-number division for n of 0 or more.', 'n / 10 without rounding down would keep a fraction and never reach a single digit.', 'The recursive step on a smaller input.'),
      N(11, 'Multiplies d into the product of the other digits.', 'The answer is every digit multiplied together.', 'One multiplication per call on the way back up.', 'Multiplying before the call needs an extra running-product parameter.', 'Combining a sub-answer with the current piece.'),
      N(13, 'Starts the recursion at N and returns its digit product.', 'product(N) is exactly the answer asked for.', 'At most 10 calls for N up to 10⁹, fewer when a 0 digit stops it.', 'A loop with a running product gives the same answer without recursion.', 'The entry call of a recursive helper.'),
    ],
    complexity: { time: 'O(d)', space: 'O(d)', reason: 'At most one call and one division per digit, d ≈ log₁₀ N; the call stack is at most d frames deep, fewer when a 0 digit ends it early.' },
  },
  teaching: {
    statement: 'Given a whole number N that is zero or positive, multiply all of its decimal digits together and return the result, using recursion. N = 0 has the single digit 0, so its product is 0.',
    inputFormat: 'N: one whole number from 0 to 1000000000.',
    outputFormat: 'One number: the product of the digits of N.',
    intuition: 'The last digit is n % 10 and the rest of the number is ⌊n/10⌋, so the product is the last digit times the product of the rest. A single digit needs no more work, and a 0 digit settles the answer straight away.',
    bruteForce: 'Recurse on the text of N, cutting off the first character per call with slice: O(d²) time and memory for d digits, and a 0 does not stop it.',
    optimal: 'product(n) = n for n < 10, 0 when n % 10 is 0, else (n % 10) × product(⌊n/10⌋): O(d) time and stack.',
    edgeCases: ['N = 0: the answer is 0, so the base case must return n itself, not 1.', 'Any 0 digit, as in 105 or 1000000000, makes the product 0.', 'N = 999999999: nine 9s give 387420489, the largest product in range.'],
    mistakes: ['Using "n === 0 → return 1" as the base case: it looks harmless, but N = 0 then answers 1 instead of 0.', 'Starting the product at 0 instead of 1 in a loop version, so every answer is 0.', 'Dividing by 10 without rounding down.'],
    hints: ['How do you split n into its last digit and the number in front of it?', 'What should a one-digit number return? What does a 0 digit do to the whole product?'],
    interview: 'Show the last-digit recursion with the n < 10 base case and say why it handles N = 0. Mention the early return on a 0 digit as a cheap win, and the O(log N) time and stack.',
  },
  examples: [
    { name: 'No zero digits', raw: { N: '1234' }, why: '1 × 2 × 3 × 4 = 24: every call recurses down to the single digit 1.' },
    { name: 'A zero in the middle', raw: { N: '105' }, why: 'The 0 digit makes the product 0; the fast version stops as soon as it sees it.' },
    { name: 'Zero', raw: { N: '0' }, why: 'N = 0 is a single digit 0, so the answer is 0, not 1.' },
    { name: 'All nines', raw: { N: '999999999' }, why: 'Nine 9s give 387420489, the largest product the limits allow.' },
  ],
  generate(rand) {
    const pick = rand();
    const n = pick < 0.1 ? 0 : pick < 0.3 ? randInt(rand, 1, 99) : pick < 0.6 ? Number(Array.from({ length: randInt(rand, 3, 9) }, (): string => S(randInt(rand, 1, 9))).join('')) : randInt(rand, 100, MAX);
    return { N: S(n) };
  },
});
