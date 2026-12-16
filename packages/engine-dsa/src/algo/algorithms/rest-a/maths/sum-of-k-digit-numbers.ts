import type { Parsed } from '../../../types.js';
import { N, S, err, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly l: number;
  readonly r: number;
  readonly k: number;
}

const header = solveNote(
  'returns the sum, modulo 1,000,000,007, of every k-digit string whose digits all lie between l and r',
  'l, r and k',
  'A plain function is enough: the answer is pure arithmetic on three numbers.',
  'Counting or summing everything a set of choices can build, without listing it.',
);

const MULNOTE = N(3, 'Defines mul, a multiply-then-reduce that never loses precision.', 'Two values below 10^9 + 7 multiply to about 10^18, past the 2^53 where JavaScript numbers stay exact.', 'b is split into its high and low 16-bit parts, so each partial product stays under about 10^14.', 'BigInt arithmetic is the other exact option, but it is slower and harder to show.', 'Modular multiplication in a language whose numbers are doubles.');

export const sumOfKDigitNumbers = problem<In, number>({
  id: 'sum-of-k-digit-numbers',
  title: 'Sum of K-Digit Numbers',
  source: restCredit(1296, 'Sum of K-Digit Numbers', [tufPage('sum-of-k-digit-numbers', 'Sum of K-Digit Numbers')]),
  family: 'math',
  catalogueIds: ['t1296'],
  fields: [
    { name: 'l', label: 'Smallest digit l', hint: 'A digit from 0 to 9.' },
    { name: 'r', label: 'Largest digit r', hint: 'A digit from l to 9.' },
    { name: 'k', label: 'Length k', hint: 'A whole number from 1 to 60.' },
  ],
  limits: '0 ≤ l ≤ r ≤ 9 as in the original; k from 1 to 60. (The original allows k up to 10^9; 60 keeps the digit-by-digit walk short enough to watch.)',
  parse(raw): Parsed<In> {
    const l = intValue(raw['l'], 'l', 0, 9);
    if (!l.ok) return l;
    const r = intValue(raw['r'], 'r', 0, 9);
    if (!r.ok) return r;
    if (r.input < l.input) return err('r', `r (${S(r.input)}) must be at least l (${S(l.input)}).`);
    const k = intValue(raw['k'], 'k', 1, 60);
    if (!k.ok) return k;
    return { ok: true, input: { l: l.input, r: r.input, k: k.input } };
  },
  oracle({ l, r, k }) {
    const m = BigInt(r - l + 1);
    let digitTotal = 0n;
    for (let d = l; d <= r; d++) digitTotal += BigInt(d);
    let place = 0n;
    for (let p = 0; p < k; p++) place = place * 10n + 1n;
    const exact = digitTotal * m ** BigInt(k - 1) * place;
    return Number(exact % 1000000007n);
  },
  format: (o) => S(o),
  pic(v) {
    const names = ['m', 'digitSum', 'p', 'count', 'sum', 'base', 'exp', 'b', 'result', 'ways', 'ones'];
    const shown = names.filter((n) => typeof v[n] === 'number');
    if (shown.length === 0) return gridViz([['—']], { rowLabels: ['value'], colLabels: ['nothing yet'] });
    return gridViz([shown.map((n) => S(v[n]))], { rowLabels: ['value'], colLabels: shown });
  },
  brute: {
    name: 'Grow the numbers one digit at a time',
    idea: 'Listing every number is hopeless (there are m^k of them), so keep only two totals: how many numbers of the current length exist and what they add up to. Appending a digit multiplies the old sum by 10 for each of the m digits and adds each digit once per old number. One pass per digit: O(k).',
    watch: ['M', 'm', 'digitSum', 'count', 'sum', 'p'],
    listing: `function solve({ l, r, k }) {
  const M = 1000000007;
  const mul = (a, b) => ((a * Math.floor(b / 65536)) % M * 65536 + a * (b % 65536)) % M;
  const m = r - l + 1;
  const digitSum = (l + r) * m / 2;
  let count = 1;
  let sum = 0;
  for (let p = 0; p < k; p++) {
    sum = (mul(sum, 10 * m) + mul(digitSum, count)) % M;
    count = mul(count, m);
  }
  return sum;
}`,
    notes: [
      header,
      N(2, 'Stores the modulus M = 10^9 + 7.', 'The true sum has up to about 10^9 digits, so only its remainder is asked for.', 'Every total is reduced by M after each step.', 'Reducing only at the end would overflow long before.', 'Any count or sum asked "modulo a large prime".'),
      MULNOTE,
      N(4, 'Counts the allowed digits, m.', 'Each position can hold any of the m digits from l to r.', 'r - l + 1 counts both ends.', 'r - l would forget one end of the range.', 'Counting the values in an inclusive range.'),
      N(5, 'Adds up the allowed digits.', 'Each digit appears equally often in every position, so their sum is what each position contributes.', 'The sum of a run of consecutive integers is (first + last) × count / 2.', 'A small loop from l to r would also work.', 'Arithmetic series.'),
      N(6, 'Starts with one number of length 0.', 'The empty string is the single starting point every number grows from.', 'count tracks how many numbers of the current length exist, modulo M.', 'Starting count at 0 would make every later sum 0.', 'Initialising a counting recurrence.'),
      N(7, 'Starts the sum of the length-0 numbers at 0.', 'The empty string is worth 0.', 'sum will hold the total of all numbers of the current length, modulo M.', 'Starting from the 1-digit totals is possible but needs a special case.', 'Initialising a summing recurrence.'),
      N(8, 'Adds one more digit position, p.', 'Each pass turns all numbers of length p into all numbers of length p + 1.', 'p counts from 0 up to k - 1, so k passes in total.', 'Fast doubling of the length is what the optimal method does.', 'Building an answer position by position.'),
      N(9, 'Updates the sum after appending a digit.', 'Appending digit d to a number v gives 10·v + d: each old number is extended m ways, and each digit is added once per old number.', 'new sum = sum × 10m + digitSum × count, all modulo M.', 'Listing the numbers would take m^k steps instead.', 'Recurrences for sums over all strings.'),
      N(10, 'Updates how many numbers there are.', 'Every old number can be extended by any of the m digits.', 'count is multiplied by m, modulo M.', 'm ** k directly would overflow for large k.', 'Counting strings over an alphabet.'),
      N(12, 'Returns the sum of all k-digit numbers, modulo M.', 'After k passes the totals describe numbers of length exactly k.', 'sum is already reduced below M.', 'The closed formula gives the same value in O(log k).', 'Finishing a linear recurrence.'),
    ],
    complexity: { time: 'O(k)', space: 'O(1)', reason: 'One pass per digit position, each a few modular multiplications; only two running totals are kept.' },
  },
  optimal: {
    name: 'Closed formula with fast powers',
    idea: 'By symmetry every position holds each allowed digit equally often: m^(k-1) times. So each position contributes digitSum · m^(k-1) times its place value, and the place values add up to the repunit 11…1 = (10^k - 1) / 9. Fast exponentiation gives both powers in O(log k), and 9 is divided out by multiplying with its inverse modulo M.',
    watch: ['M', 'base', 'exp', 'result', 'b', 'm', 'digitSum', 'ways', 'ones'],
    listing: `function solve({ l, r, k }) {
  const M = 1000000007;
  const mul = (a, b) => ((a * Math.floor(b / 65536)) % M * 65536 + a * (b % 65536)) % M;
  function power(base, exp) {
    let result = 1;
    let b = base % M;
    while (exp > 0) {
      if (exp % 2 === 1) {
        result = mul(result, b);
      }
      b = mul(b, b);
      exp = Math.floor(exp / 2);
    }
    return result;
  }
  const m = r - l + 1;
  const digitSum = (l + r) * m / 2;
  const ways = power(m, k - 1);
  const ones = mul((power(10, k) - 1 + M) % M, 111111112);
  return mul(mul(digitSum, ways), ones);
}`,
    notes: [
      header,
      N(2, 'Stores the modulus M = 10^9 + 7.', 'The real sum is astronomically large; only its remainder is asked for.', 'Every product is reduced by M.', 'Reducing only at the end would overflow.', 'Any answer asked "modulo a large prime".'),
      MULNOTE,
      N(4, 'Starts power(base, exp), which computes base^exp modulo M.', 'Both m^(k-1) and 10^k are needed, and k can be huge.', 'Square-and-multiply: one squaring per bit of exp.', 'Multiplying base exp times costs O(exp).', 'Fast modular exponentiation.'),
      N(5, 'Starts the result at 1.', 'Anything to the power 0 is 1, and bits are multiplied in from there.', 'result collects the factors for the 1-bits of exp.', 'Starting at base needs a special case for exp = 0.', 'Initialising a product.'),
      N(6, 'Reduces the base modulo M.', 'mul expects both inputs below M.', 'base % M; here base is at most 10 anyway.', 'Skipping it is safe only while base < M.', 'Keeping operands in range.'),
      N(7, 'Repeats while exp still has bits left.', 'Each pass handles the lowest bit of exp.', 'exp halves every pass, so about log2(exp) passes.', 'A recursive version halves exp the same way.', 'Looping over the binary digits of a number.'),
      N(8, 'Checks whether the lowest bit of exp is 1.', 'A 1-bit means the current power of the base belongs in the product.', 'exp % 2 === 1 reads the last binary digit.', 'exp & 1 tests the same bit for small values.', 'Reading binary digits from the right.'),
      N(9, 'Multiplies the current power into the result.', 'base^exp is the product of base^(2^i) over the 1-bits i of exp.', 'mul keeps the product exact and below M.', 'A plain * could exceed 2^53 and lose digits.', 'Square-and-multiply.'),
      N(11, 'Squares b for the next bit.', 'The next bit is worth twice as much, so its factor is the square.', 'b goes base, base^2, base^4, base^8, …', 'Recomputing each power from scratch is slower.', 'Repeated squaring.'),
      N(12, 'Drops the lowest bit of exp.', 'That bit has been handled.', 'Halving and rounding down shifts exp right by one bit.', 'exp >> 1 is the same while exp < 2^31.', 'Walking through the bits of a number.'),
      N(14, 'Returns base^exp modulo M.', 'Every bit of exp has been used.', 'result holds the product of the selected powers.', 'A library modpow, where available, is the same.', 'The end of fast exponentiation.'),
      N(16, 'Counts the allowed digits, m.', 'Each position may hold any of m digits.', 'r - l + 1 counts both ends of the range.', 'r - l would miss one digit.', 'Counting values in an inclusive range.'),
      N(17, 'Adds up the allowed digits.', 'What one position contributes is this sum times how often each digit appears there.', '(first + last) × count / 2 for consecutive digits.', 'A loop from l to r gives the same.', 'Arithmetic series.'),
      N(18, 'Computes m^(k-1): how often each digit fills a given position.', 'Fixing one position leaves k - 1 free positions with m choices each.', 'One call to power.', 'The digit-by-digit walk reaches the same count in k steps.', 'Counting by symmetry.'),
      N(19, 'Computes the repunit 11…1 (k ones) modulo M.', 'Adding the place values 1, 10, 100, … gives (10^k - 1) / 9.', 'Dividing by 9 modulo a prime is multiplying by 111111112, since 9 × 111111112 = M + 1.', 'Summing the place values one by one is O(k) again.', 'Division under a prime modulus via an inverse.'),
      N(20, 'Returns digitSum × m^(k-1) × repunit, modulo M.', 'Each position adds digitSum · m^(k-1) times its place value, and the place values add to the repunit.', 'Two modular multiplications.', 'Multiplying without mul could exceed 2^53.', 'Closed formulas from symmetry.'),
    ],
    complexity: { time: 'O(log k)', space: 'O(1)', reason: 'Two fast exponentiations, each one pass per bit of k; everything else is a constant number of multiplications.' },
  },
  teaching: {
    statement: 'Two digits l ≤ r and a length k are given. Consider every string of exactly k digits in which each digit is between l and r (leading zeros are allowed, so "07" is the number 7). Read each string as a number and add them all up. Return the total modulo 1,000,000,007.',
    inputFormat: 'l and r: digits with 0 ≤ l ≤ r ≤ 9. k: the length of the strings.',
    outputFormat: 'One number: the total modulo 1,000,000,007.',
    intuition: 'Look at one position at a time. Every allowed digit appears in that position equally often, m^(k-1) times, so the position contributes (sum of allowed digits) × m^(k-1) × its place value. Add that over all places.',
    bruteForce: 'Listing all m^k numbers is impossible for large k. The first workable method keeps a count and a sum and appends one digit at a time: O(k).',
    optimal: 'digitSum × m^(k-1) × (10^k - 1) / 9, using fast modular powers and the inverse of 9: O(log k).',
    edgeCases: ['l = r = 0: every string is all zeros, so the sum is 0.', 'k = 1: just the digits l..r added up.', 'l = r: only one number exists (the digit repeated k times).', 'Large k (up to 10^9 originally): anything linear in k, or in the count of numbers, is too slow.'],
    mistakes: ['Forgetting that strings with leading zeros still count (as smaller numbers).', 'Multiplying two values near 10^9 with plain doubles in JavaScript, which loses precision.', 'Dividing (10^k - 1) by 9 with ordinary division after taking it modulo M.'],
    hints: ['How many times does digit 3 appear in the last position over all the strings?', 'What do 1 + 10 + 100 + … + 10^(k-1) add up to?', 'How do you divide by 9 when you only know a value modulo a prime?'],
    interview: 'Start with the per-position symmetry argument and state the formula. Discuss overflow (use 64-bit with a modular multiply, or split the multiplication) and the modular inverse of 9 via Fermat. For the follow-up with an arbitrary digit set, the same formula works with m = set size and digitSum = sum of the set.',
  },
  examples: [
    { name: 'Two digits, two places', raw: { l: '4', r: '5', k: '2' }, why: 'The numbers are 44, 45, 54 and 55; their sum is 198.' },
    { name: 'One digit', raw: { l: '1', r: '7', k: '1' }, why: 'k = 1: the answer is just 1 + 2 + … + 7 = 28.' },
    { name: 'Only zeros', raw: { l: '0', r: '0', k: '3' }, why: 'The only string is 000, worth 0.' },
    { name: 'Long numbers need the modulus', raw: { l: '0', r: '9', k: '25' }, why: 'All 10^25 strings of 25 digits; the exact total is far beyond any integer type, so only the remainder is shown.' },
  ],
  generate(rand) {
    const l = randInt(rand, 0, 9);
    const r = randInt(rand, l, 9);
    const k = rand() < 0.5 ? randInt(rand, 1, 4) : randInt(rand, 1, 60);
    return { l: S(l), r: S(r), k: S(k) };
  },
});
