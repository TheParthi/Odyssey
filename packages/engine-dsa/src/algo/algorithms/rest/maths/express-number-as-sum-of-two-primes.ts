import { textViz } from '../../basics/kit.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns true when n is the sum of two primes (the same prime twice is allowed)',
  'n',
  'A plain function: the answer depends on n alone, no class is needed.',
  'Prime-pair questions: Goldbach-style checks, splitting a number into prime parts.',
);

const MAX = 150;

function sumOfTwoPrimesOracle(n: number): boolean {
  const divisorCount = (x: number): number => Array.from({ length: x }, (_, i) => i + 1).filter((d) => x % d === 0).length;
  const primes = new Set(Array.from({ length: n + 1 }, (_, i) => i).filter((x) => divisorCount(x) === 2));
  return [...primes].some((p) => primes.has(n - p));
}

export const expressNumberAsSumOfTwoPrimes = problem<In, boolean>({
  id: 'express-number-as-sum-of-two-primes',
  title: 'Express Number as Sum of Two Primes',
  source: restCredit(893, 'Express Number as Sum of Two Primes', [
    page('TakeUForward practice page: "Express Number as Sum of Two Primes"', 'https://takeuforward.org/practice/dsa/express-number-as-sum-of-two-primes'),
    page('TakeUForward article: "Express a number as the sum of two primes"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/express-a-number-as-the-sum-of-two-primes'),
  ]),
  family: 'math',
  catalogueIds: ['t0893'],
  fields: [{ name: 'n', label: 'n', hint: `One whole number from 2 to ${S(MAX)}.` }],
  limits: `2 ≤ n ≤ ${S(MAX)} here so every sieve cell stays visible; the original allows 2 ≤ n ≤ 10⁶.`,
  parse(raw): Parsed<In> {
    const v = intValue(raw['n'], 'n', 2, MAX);
    if (!v.ok) return v;
    return { ok: true, input: { n: v.input } };
  },
  oracle: ({ n }) => sumOfTwoPrimesOracle(n),
  format: (o) => S(o),
  pic(v, input) {
    const rows = [{ label: 'n', text: S(input.n) }];
    for (const name of ['a', 'aPrime', 'bPrime', 'x', 'd']) {
      const val = v[name];
      if (typeof val === 'number' || typeof val === 'boolean') rows.push({ label: name, text: S(val) });
    }
    return textViz(rows, 'the smaller prime candidate a, its partner n - a, and the trial divisor d of the number x being tested');
  },
  brute: {
    name: 'Test each pair by trial division',
    idea: 'Try every a from 2 up to n / 2 as the smaller prime; its partner is n - a. Test a, and if it is prime test n - a, each by dividing by every d with d² ≤ the number. Each test costs up to √n divisions and there are up to n / 2 values of a.',
    watch: ['a', 'aPrime', 'bPrime', 'x', 'd'],
    listing: `function solve({ n }) {
  for (let a = 2; a <= n / 2; a++) {
    const aPrime = isPrime(a);
    if (!aPrime) continue;
    const bPrime = isPrime(n - a);
    if (bPrime) return true;
  }
  return false;
}
function isPrime(x) {
  for (let d = 2; d * d <= x; d++) {
    if (x % d === 0) return false;
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Tries each a from 2 up to n / 2 as the smaller prime.', 'If n = a + b with a ≤ b, then a is at most n / 2; larger a only repeats pairs in the other order.', 'a grows by one; a = n / 2 is included so 2 + 2 or 5 + 5 are found.', 'Stopping below n / 2 would miss sums of a prime with itself.', 'Searching pairs that add up to a target.'),
      N(3, 'Tests whether a is prime.', 'A pair only counts if both parts are prime; testing a first avoids testing its partner for nothing.', 'Calls isPrime on a and stores the answer.', 'Putting both calls in one condition would run the tests again when the line is recorded here.', 'Checking the cheaper half of a pair first.'),
      N(4, 'Skips to the next a when a is not prime.', 'Its partner does not matter then.', 'continue jumps to the next pass of the loop.', 'An if around the next two lines does the same.', 'Pruning a search early.'),
      N(5, 'Tests whether the partner n - a is prime.', 'a is prime, so this decides the pair.', 'Calls isPrime on n - a.', 'Looking it up in a prepared table is the optimal version.', 'Checking the second half of a pair.'),
      N(6, 'Answers true as soon as both parts are prime.', 'One pair is enough; the question is yes or no.', 'Returns from solve immediately.', 'Collecting every pair would answer a different question.', 'Stopping a search at the first witness.'),
      N(8, 'Answers false when no a worked.', 'Every possible smaller prime was tried.', 'Reached only after the loop ends.', 'There is no shortcut for odd n here; the optimal version also scans.', 'The "not found" end of a search.'),
      N(10, 'Declares isPrime(x), a trial-division primality test.', 'Both halves of a pair need the same test.', 'Divides x by small numbers d and gives up at √x.', 'A sieve answers many such questions faster at once.', 'Testing one number for primality.'),
      N(11, 'Tries each divisor d while d² is at most x.', 'A composite x always has a factor no larger than √x.', 'd grows by one from 2.', 'Going up to x - 1 gives the same answer much more slowly.', 'Trial division up to the square root.'),
      N(12, 'Reports "not prime" when d divides x.', 'x has a factor other than 1 and itself.', 'The remainder x % d is 0.', 'Counting all divisors would keep going after the answer is known.', 'Early exit from a primality test.'),
      N(14, 'Reports "prime" when no divisor was found.', 'No factor up to √x means x is prime (x ≥ 2 here).', 'Reached only after the loop ends.', 'Callers never pass 0 or 1, so no extra check is needed.', 'The default answer of a primality test.'),
    ],
    complexity: { time: 'O(n√n)', space: 'O(1)', reason: 'Up to n / 2 values of a, each with up to two trial-division tests of about √n divisions; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Sieve once, then look pairs up',
    idea: 'Mark every number up to n as prime or not with the Sieve of Eratosthenes: for each prime p, cross out p², p² + p, … . Then walk a from 2 to n / 2 and answer each "are a and n - a both prime?" with two table look-ups instead of two divisions loops.',
    watch: ['prime', 'p', 'm', 'a'],
    pic(v, input): Viz {
      const prime = Array.isArray(v['prime']) ? (v['prime'] as boolean[]) : [];
      const a = typeof v['a'] === 'number' ? v['a'] : null;
      const p = typeof v['p'] === 'number' ? v['p'] : null;
      const m = typeof v['m'] === 'number' ? v['m'] : null;
      const marks = Array.from({ length: input.n + 1 }, (_, x): 'none' | 'unknown' | 'prime' | 'composite' => {
        if (x < 2 || prime.length === 0) return 'none';
        if (prime[x] === false) return 'composite';
        return a !== null || (p !== null && x <= p) ? 'prime' : 'unknown';
      });
      return { kind: 'sieve', n: input.n, marks, current: a ?? p, hit: a !== null ? input.n - a : m };
    },
    listing: `function solve({ n }) {
  const prime = new Array(n + 1).fill(true);
  prime[0] = false;
  prime[1] = false;
  for (let p = 2; p * p <= n; p++) {
    if (!prime[p]) continue;
    for (let m = p * p; m <= n; m += p) {
      prime[m] = false;
    }
  }
  for (let a = 2; a <= n / 2; a++) {
    if (prime[a] && prime[n - a]) return true;
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Makes a table prime[0..n], every entry starting as true.', 'Each number is innocent until a smaller prime is found to divide it.', 'An array of n + 1 booleans, indexed by the number itself.', 'Testing each number separately is the brute force this replaces.', 'Setting up a Sieve of Eratosthenes.'),
      N(3, 'Marks 0 as not prime.', 'By definition 0 is not a prime number.', 'A direct write to slot 0.', 'Starting all loops at 2 and never reading slot 0 also works.', 'Fixing the special small cases of a sieve.'),
      N(4, 'Marks 1 as not prime.', 'By definition 1 is not a prime number either.', 'A direct write to slot 1.', 'Leaving it true would make 1 + (n - 1) look like a prime pair.', 'Fixing the special small cases of a sieve.'),
      N(5, 'Walks p from 2 while p² is at most n.', 'Every composite up to n has a prime factor no larger than √n, so larger p cross out nothing new.', 'p grows by one; the bound is checked each pass.', 'Running p to n gives the same table with wasted passes.', 'The outer loop of a sieve.'),
      N(6, 'Skips p when it is already crossed out.', 'Multiples of a composite were already crossed out by its prime factors.', 'continue moves to the next p.', 'Crossing out from composites too is correct but slower.', 'Only primes do the crossing out in a sieve.'),
      N(7, 'Walks m over p², p² + p, p² + 2p, … up to n.', 'Smaller multiples of p have a smaller prime factor and are already crossed out.', 'm starts at p · p and grows by p.', 'Starting at 2p repeats work done by smaller primes.', 'The inner loop of a sieve.'),
      N(8, 'Crosses m out as not prime.', 'm is a multiple of p larger than p, so it has a factor other than 1 and itself.', 'Writes false into slot m.', 'Counting how often a slot is crossed would give factor counts instead.', 'Marking composites.'),
      N(11, 'Tries each a from 2 up to n / 2 as the smaller prime.', 'A pair a + b = n with a ≤ b has a ≤ n / 2; a = n / 2 allows the same prime twice.', 'a grows by one from 2 up to n / 2.', 'Going to n - 2 would test each pair twice.', 'Searching pairs that add up to a target.'),
      N(12, 'Answers true when both a and n - a are marked prime.', 'That pair writes n as a sum of two primes.', 'Two table reads, joined with &&; no division needed.', 'Calling a primality test here is the brute force.', 'Answering many primality questions from one table.'),
      N(14, 'Answers false when no pair worked.', 'Every possible smaller prime has been tried.', 'Reached only after the pair loop ends.', 'Using parity shortcuts would need extra facts (Goldbach) to be trusted.', 'The "not found" end of a search.'),
    ],
    complexity: { time: 'O(n log log n)', space: 'O(n)', reason: 'The sieve crosses out about n · (1/2 + 1/3 + 1/5 + …) ≈ n log log n cells; the pair scan adds n / 2 look-ups. The table holds n + 1 booleans.' },
  },
  teaching: {
    statement: 'Given a whole number n of at least 2, decide whether it can be written as p + q where p and q are both prime numbers. p and q may be the same prime. Return true or false.',
    inputFormat: 'n: a whole number, at least 2.',
    outputFormat: 'true if n is a sum of two primes, otherwise false.',
    intuition: 'Fix the smaller prime a; its partner must be exactly n - a. So the question is just "is there an a ≤ n / 2 with both a and n - a prime?". Many primality questions about numbers up to n are answered fastest by one sieve.',
    bruteForce: 'For each a from 2 to n / 2, test a and n - a by trial division: O(n√n) time, O(1) memory.',
    optimal: 'Build a Sieve of Eratosthenes up to n, then scan a from 2 to n / 2 with two table look-ups each: O(n log log n) time, O(n) memory.',
    edgeCases: ['n = 2 or 3 → no pair exists: false.', 'n = 4 → 2 + 2: the same prime twice is allowed, so true.', 'An odd n needs 2 as one part (odd = even + odd), so it is true only when n - 2 is prime.', 'Every even n from 4 up to the limits here is true (Goldbach\'s conjecture, checked by computer far beyond 10⁶).'],
    mistakes: ['Stopping a below n / 2 and missing pairs like 5 + 5.', 'Leaving 1 marked as prime in the sieve.', 'Starting the inner sieve loop at p instead of 2p or p², which crosses out p itself.'],
    hints: ['Once you pick the first prime a, how many choices are left for the second one?', 'You will ask "is x prime?" many times for x ≤ n. Can you answer all of those in advance?'],
    interview: 'Clarify whether the two primes may be equal. Give the trial-division pair scan, then the sieve. Mention the parity shortcut: odd n needs n - 2 prime, and even n ≥ 4 works by Goldbach\'s conjecture (verified for all n far above 10⁶, but unproven in general).',
  },
  examples: [
    { name: 'Even, several tries', raw: { n: '28' }, why: 'a = 2, 3 have composite partners and 4 is not prime; a = 5 gives 5 + 23, so true.' },
    { name: 'Odd with no pair', raw: { n: '27' }, why: 'An odd sum needs 2, and 27 - 2 = 25 is not prime: false after trying every a.' },
    { name: 'Same prime twice', raw: { n: '4' }, why: '4 = 2 + 2; the scan must include a = n / 2.' },
    { name: 'Smallest n', raw: { n: '2' }, why: 'No a fits between 2 and n / 2 = 1, so the answer is false without any test.' },
    { name: 'Odd that works', raw: { n: '33' }, why: '33 = 2 + 31, found at the very first a.' },
  ],
  generate(rand) {
    const n = rand() < 0.3 ? randInt(rand, 2, 20) : randInt(rand, 2, MAX);
    return { n: S(n) };
  },
});
