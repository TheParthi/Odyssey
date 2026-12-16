import type { Parsed, Viz } from '../../../types.js';
import { N, S, intValue, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly x: number;
  readonly n: number;
}

const MAX_N = 500;

const header = solveNote(
  'returns x to the power n, taken modulo 1,000,000,007',
  'x and n',
  'A plain function; the exact multiply-and-reduce helper sits inside it so every step is visible.',
  'Modular powers: hashing, cryptography, counting answers that would overflow, matrix powers.',
);

/** n and the exponent still to be processed (or the multiplications done), drawn in binary. */
function powPic(v: Vars, input: In): Viz {
  const rows = [{ label: 'n', value: input.n }];
  if (typeof v['e'] === 'number') rows.push({ label: 'e', value: v['e'] });
  if (typeof v['t'] === 'number') rows.push({ label: 't (multiplications done)', value: v['t'] });
  const width = Math.max(1, input.n.toString(2).length);
  return { kind: 'bits', width, rows, hot: rows.length > 1 ? rows.length - 1 : null };
}

/** Exact BigInt arithmetic, one multiplication per unit of the exponent. */
function oracle({ x, n }: In): number {
  const m = 1000000007n;
  let r = 1n;
  for (let k = 0; k < n; k++) r = (r * BigInt(x)) % m;
  return Number(r);
}

const MOD_NOTE = N(2, 'Stores the modulus, MOD = 1,000,000,007.', 'The true power is astronomically large; only its remainder is asked for.', 'A prime just above 10^9, the usual choice for modular answers.', 'BigInt arithmetic is exact too, but slower and harder to show step by step.', 'Any answer requested "modulo 10^9 + 7".');
const MUL_NOTES = [
  N(3, 'Declares mulmod, which returns a × b modulo MOD exactly.', 'a × b can reach 10^18, beyond the 2^53 where JavaScript numbers stop being exact.', 'It splits b into a high and a low 16-bit part so no product passes 2^47.', 'BigInt(a) * BigInt(b) % BigInt(MOD) is the simpler, slower alternative.', 'Modular multiplication in languages without 64-bit integers.'),
  N(4, 'Multiplies a by the high part of b and reduces, high.', 'a < 2^30 and the high part < 2^14, so the product stays below 2^44 and is exact.', 'Math.floor(b / 65536) is b without its low 16 bits.', 'Splitting a instead of b works the same way.', 'Keeping intermediate products small.'),
  N(5, 'Shifts high back up by 16 bits, adds a times the low part, and reduces.', 'a × b = a × high-part × 65536 + a × low-part; every term stays below 2^47.', 'b % 65536 is the low 16 bits; the final % MOD gives the remainder.', 'Doing the shift before reducing high would overflow 2^53.', 'Recombining a split multiplication.'),
];

export const calculateThePowerOfANumberUsingBinaryExponentiation = problem<In, number>({
  id: 'calculate-the-power-of-a-number-using-binary-exponentiation',
  title: 'Calculate the Power of a Number using Binary Exponentiation',
  source: restCredit(870, 'Calculate the Power of a Number using Binary Exponentiation', [
    page(
      'TakeUForward practice page: "Calculate the Power of a Number using Binary Exponentiation"',
      'https://takeuforward.org/practice/dsa/calculate-the-power-of-a-number-using-binary-exponentiation',
    ),
    leetcode('powx-n', 50, 'Pow(x, n)', 'related', 'there x is a real number, n may be negative and there is no modulus'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0870'],
  fields: [
    { name: 'x', label: 'Base x', hint: 'A whole number from 1 to 1000000000.' },
    { name: 'n', label: 'Exponent n', hint: `A whole number from 0 to ${String(MAX_N)}.` },
  ],
  limits: `x from 1 to 10^9; n from 0 to ${String(MAX_N)}. (The original allows n up to 10^9, where only binary exponentiation is fast enough; ${String(MAX_N)} keeps the multiply-n-times brute force inside the step budget.) The answer is x^n modulo 1,000,000,007.`,
  parse(raw): Parsed<In> {
    const x = intValue(raw['x'], 'x', 1, 1000000000);
    if (!x.ok) return x;
    const n = intValue(raw['n'], 'n', 0, MAX_N);
    if (!n.ok) return n;
    return { ok: true, input: { x: x.input, n: n.input } };
  },
  oracle,
  format: (o) => S(o),
  pic: powPic,
  brute: {
    name: 'Multiply n times',
    idea: 'Start from 1 and multiply by x, n times, reducing modulo 1,000,000,007 after every multiplication so the numbers stay small. Exact and simple, but n can be 10^9, which means a billion multiplications.',
    watch: ['t', 'result', 'base', 'a', 'b', 'high'],
    listing: `function solve({ x, n }) {
  const MOD = 1000000007;
  function mulmod(a, b) {
    const high = (a * Math.floor(b / 65536)) % MOD;
    return (high * 65536 + a * (b % 65536)) % MOD;
  }
  const base = x % MOD;
  let result = 1;
  for (let t = 0; t < n; t++) {
    result = mulmod(result, base);
  }
  return result;
}`,
    notes: [
      header,
      MOD_NOTE,
      ...MUL_NOTES,
      N(7, 'Reduces x modulo MOD once, base.', 'Only the remainder of x matters for the remainder of the power.', 'x % MOD; with x ≤ 10^9 it is x itself.', 'Skipping it is safe here but not when x may exceed MOD.', 'Normalising inputs before modular arithmetic.'),
      N(8, 'Starts the running product, result, at 1.', 'x^0 = 1, and 1 changes nothing when multiplied.', 'The multiplicative identity.', 'Starting at x would need one fewer loop pass and a special case for n = 0.', 'Running products.'),
      N(9, 'Repeats n times, counting with t.', 'x^n is x multiplied by itself n times.', 't runs from 0 to n - 1.', 'Halving the exponent instead needs only about log2 n passes.', 'Repeated multiplication.'),
      N(10, 'Multiplies result by base, modulo MOD.', 'Reducing every time keeps result below MOD, so the next product stays exact.', 'mulmod returns result × base mod MOD.', 'Reducing only at the end would overflow long before.', 'Accumulating a product under a modulus.'),
      N(12, 'Returns x^n modulo MOD.', 'All n factors have been multiplied in.', 'result is already reduced.', 'Returning result % MOD again would change nothing.', 'The end of an accumulation.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One modular multiplication per unit of the exponent, each O(1); only a few numbers are stored.' },
  },
  better: {
    name: 'Halve the exponent recursively',
    idea: 'x^e is (x^(e/2))² when e is even and (x^(e/2))² · x when e is odd (e/2 rounded down). One recursive call per halving gives about log2 n calls instead of n multiplications, at the cost of a call stack log2 n deep.',
    watch: ['e', 'half', 'sq', 'base', 'a', 'b', 'high'],
    listing: `function solve({ x, n }) {
  const MOD = 1000000007;
  function mulmod(a, b) {
    const high = (a * Math.floor(b / 65536)) % MOD;
    return (high * 65536 + a * (b % 65536)) % MOD;
  }
  const base = x % MOD;
  function power(e) {
    if (e === 0) {
      return 1;
    }
    const half = power(Math.floor(e / 2));
    const sq = mulmod(half, half);
    if (e % 2 === 1) {
      return mulmod(sq, base);
    }
    return sq;
  }
  return power(n);
}`,
    notes: [
      header,
      MOD_NOTE,
      ...MUL_NOTES,
      N(7, 'Reduces x modulo MOD once, base.', 'Only the remainder of x matters for the remainder of the power.', 'x % MOD; with x ≤ 10^9 it is x itself.', 'Skipping it is safe here but not when x may exceed MOD.', 'Normalising inputs before modular arithmetic.'),
      N(8, 'Declares power, which returns base^e modulo MOD.', 'A power with exponent e is built from the power with exponent e / 2.', 'Each call halves e, so the calls go log2 n deep.', 'A loop over the bits of e (the optimal approach) avoids the call stack.', 'Divide-and-conquer on a number.'),
      N(9, 'Checks for exponent 0.', 'Every chain of halvings ends at 0, where the answer is known.', 'A strict comparison with 0.', 'Stopping at e === 1 also works but needs e = 0 handled separately.', 'The base case of a halving recursion.'),
      N(10, 'Returns 1 for exponent 0.', 'Any number to the power 0 is 1 (x is at least 1 here).', 'The literal 1, the empty product.', 'Returning base would be wrong for n = 0.', 'Base cases of products.'),
      N(12, 'Computes base^(e/2) once by recursion, half.', 'Both halves of the exponent are equal, so one call serves both.', 'Math.floor drops the remainder; the odd leftover is handled below.', 'Calling power twice would bring back O(n) calls.', 'Reusing a subresult instead of recomputing it.'),
      N(13, 'Squares the half power, sq.', 'base^(2·⌊e/2⌋) = (base^⌊e/2⌋)².', 'mulmod multiplies half by itself exactly, modulo MOD.', 'half * half directly could exceed 2^53 and lose digits.', 'Doubling an exponent by squaring.'),
      N(14, 'Checks whether e is odd.', 'An odd exponent has one factor of base left over after halving.', 'The remainder of e by 2.', 'Checking the lowest bit with e & 1 is the same test.', 'Handling the leftover in halving.'),
      N(15, 'Returns the square times one more base.', 'base^e = base^(e - 1) · base, and e - 1 = 2·⌊e/2⌋ for odd e.', 'mulmod multiplies sq by base, modulo MOD.', 'Recursing on e - 1 instead costs an extra call.', 'Odd steps of binary exponentiation.'),
      N(17, 'Returns the square for an even exponent.', 'Nothing is left over when e is even.', 'sq already equals base^e modulo MOD.', 'Multiplying by 1 would be a wasted step.', 'Even steps of binary exponentiation.'),
      N(19, 'Computes base^n by the recursion and returns it.', 'The whole answer is the top call.', 'power(n) unwinds about log2 n calls.', 'Starting from the bits of n gives the iterative version.', 'Starting a recursion at the root.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(log n)', reason: 'Each call halves the exponent and does at most two modular multiplications; the call stack is about log2 n frames deep.' },
  },
  optimal: {
    name: 'Binary exponentiation with a loop',
    idea: 'Read the exponent\'s bits from the lowest up. base holds x^1, x^2, x^4, x^8, … by repeated squaring; whenever the current bit of e is 1, multiply that power into result. About log2 n squarings and at most as many multiplications, with no call stack.',
    watch: ['e', 'result', 'base', 'a', 'b', 'high'],
    listing: `function solve({ x, n }) {
  const MOD = 1000000007;
  function mulmod(a, b) {
    const high = (a * Math.floor(b / 65536)) % MOD;
    return (high * 65536 + a * (b % 65536)) % MOD;
  }
  let result = 1;
  let base = x % MOD;
  let e = n;
  while (e > 0) {
    if (e % 2 === 1) {
      result = mulmod(result, base);
    }
    base = mulmod(base, base);
    e = Math.floor(e / 2);
  }
  return result;
}`,
    notes: [
      header,
      MOD_NOTE,
      ...MUL_NOTES,
      N(7, 'Starts the answer, result, at 1.', 'x^0 = 1, and multiplying by 1 changes nothing.', 'The multiplicative identity.', 'Starting at x would mishandle n = 0.', 'Running products.'),
      N(8, 'Starts base at x modulo MOD, the power for the lowest bit.', 'base will hold x^1, x^2, x^4, … in turn, one per bit of n.', 'x % MOD; with x ≤ 10^9 it is x itself.', 'Precomputing every square in an array uses more memory.', 'Square-and-multiply.'),
      N(9, 'Copies n into e, the bits still to process.', 'e loses its lowest bit on every pass.', 'A plain copy; n stays for the reader.', 'Shifting n itself would lose the input.', 'Consuming a number bit by bit.'),
      N(10, 'Repeats while bits of e remain.', 'Each pass handles one bit of the exponent.', 'e > 0; the loop runs about log2 n times.', 'A for loop over 30 fixed bits would do extra passes for small n.', 'Bit-by-bit loops.'),
      N(11, 'Checks whether the lowest bit of e is 1.', 'A 1 bit means the current power of x is a factor of x^n.', 'e % 2 gives the lowest bit.', 'e & 1 is the same test but only for e below 2^31.', 'Reading binary digits.'),
      N(12, 'Multiplies the current power into result.', 'x^n is the product of x^(2^k) over the 1 bits k of n.', 'mulmod gives result × base mod MOD exactly.', 'result * base directly could exceed 2^53 and lose digits.', 'The multiply half of square-and-multiply.'),
      N(14, 'Squares base for the next bit.', 'x^(2^(k+1)) = (x^(2^k))².', 'mulmod multiplies base by itself, modulo MOD.', 'Recomputing each power from scratch costs far more.', 'The square half of square-and-multiply.'),
      N(15, 'Drops the lowest bit of e.', 'That bit has been handled; the next one moves down.', 'Math.floor(e / 2) is a right shift that also works above 2^31.', 'e >>= 1 breaks once e reaches 2^31.', 'Consuming a number bit by bit.'),
      N(17, 'Returns x^n modulo MOD.', 'Every 1 bit of n has contributed its power.', 'result is already reduced.', 'Another % MOD would change nothing.', 'The end of square-and-multiply.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(1)', reason: 'One pass per bit of n, each with at most two O(1) modular multiplications; only a few numbers are kept.' },
  },
  teaching: {
    statement: 'Given two whole numbers x and n, compute x raised to the power n. The true value is far too large to store, so return its remainder when divided by 1,000,000,007. Use binary exponentiation so the work grows with the number of digits of n, not with n itself.',
    inputFormat: 'x: the base, a whole number from 1 upwards. n: the exponent, a whole number from 0 upwards.',
    outputFormat: 'One number: x^n modulo 1,000,000,007 (1 when n = 0).',
    intuition: 'x^13 = x^8 · x^4 · x^1 because 13 is 1101 in binary. Repeated squaring produces x, x², x⁴, x⁸, … with one multiplication each, and the bits of n say which of them to multiply into the answer.',
    bruteForce: 'Multiply by x, n times, reducing after every step: O(n) multiplications, a billion when n = 10^9.',
    optimal: 'Square-and-multiply: about log2 n squarings and at most log2 n extra multiplications, O(log n) time and O(1) space; the recursive halving version is the middle step with an O(log n) call stack.',
    edgeCases: ['n = 0 → the answer is 1 for any x.', 'x = 1 → the answer is always 1.', 'x near 10^9: a product of two remainders reaches about 10^18, so it must be computed exactly (here with a split multiplication).', 'n = 1 → x modulo 1,000,000,007.'],
    mistakes: ['Multiplying two remainders as ordinary JavaScript numbers: products above 2^53 lose their last digits.', 'Reducing only at the end instead of after every multiplication.', 'Calling the recursive half-power twice, which brings back O(n) calls.', 'Using e >> 1 or e & 1 on numbers that do not fit in 32 bits.'],
    hints: ['How can x^8 be computed with only three multiplications?', 'Write n in binary. Which powers x^(2^k) does x^n need?', 'Why must every product be reduced before the next multiplication?'],
    interview: 'State the modulus and the overflow issue up front (in Java or C++, use 64-bit integers; in JavaScript, BigInt or a split multiplication). Present the recursive halving, then the iterative bit loop as the O(1)-space version.',
  },
  examples: [
    { name: 'Odd exponent', raw: { x: '3', n: '13' }, why: '13 is 1101 in binary, so x^8, x^4 and x^1 are multiplied together: 1594323.' },
    { name: 'Exponent zero', raw: { x: '12', n: '0' }, why: 'Any number to the power 0 is 1; the loops never run.' },
    { name: 'Large base, needs exact products', raw: { x: '1000000000', n: '6' }, why: 'Every product of remainders is near 10^18, so plain multiplication would lose digits.' },
    { name: 'Even exponent', raw: { x: '5', n: '8' }, why: 'Only one bit of 8 is set; the answer 390625 comes from squaring three times.' },
    { name: 'Largest exponent here', raw: { x: '7', n: '500' }, why: 'The brute force needs 500 multiplications; the loop needs 9 passes.' },
  ],
  generate(rand) {
    const x = rand() < 0.3 ? randInt(rand, 999000000, 1000000000) : randInt(rand, 1, rand() < 0.5 ? 10 : 100000);
    const n = rand() < 0.2 ? randInt(rand, 0, 2) : rand() < 0.6 ? randInt(rand, 3, 60) : randInt(rand, 61, MAX_N);
    return { x: S(x), n: S(n) };
  },
});
