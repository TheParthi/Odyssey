import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'counts the numbers from 1 to n that have exactly two different prime factors',
  'n',
  'A plain function is enough; the work is counting over a range.',
  'Counting numbers by the shape of their prime factorisation.',
);

export const almostPrime = problem<In, number>({
  id: 'almost-prime',
  title: 'Almost Prime',
  source: restCredit(1164, 'Almost Prime', [
    page('TakeUForward practice page: "Almost Prime"', 'https://takeuforward.org/practice/dsa/almost-prime'),
    page('Codeforces 26A "Almost Prime" (listed as similar)', 'https://codeforces.com/problemset/problem/26/A', 'related'),
  ]),
  family: 'math',
  catalogueIds: ['t1164'],
  fields: [{ name: 'n', label: 'Upper limit n', hint: 'A whole number from 1 to 60.' }],
  limits: 'n from 1 to 60. (The original allows n up to 3000; 60 keeps every number visible.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 60);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const primes: number[] = [];
    for (let p = 2; p <= n; p++) if (primes.every((q) => p % q !== 0)) primes.push(p);
    const found = new Set<number>();
    for (let a = 0; a < primes.length; a++) {
      for (let b = a + 1; b < primes.length; b++) {
        for (let x = primes[a] ?? 1; x <= n; x *= primes[a] ?? 1) {
          for (let y = primes[b] ?? 1; x * y <= n; y *= primes[b] ?? 1) found.add(x * y);
        }
      }
    }
    return found.size;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['cnt'])) {
      const marks: Record<string, number> = {};
      if (typeof v['p'] === 'number' && v['p'] <= input.n) marks['p'] = v['p'];
      if (typeof v['m'] === 'number' && v['m'] <= input.n) marks['m'] = v['m'];
      if (typeof v['k'] === 'number' && v['k'] <= input.n) marks['k'] = v['k'];
      return arrayViz(v['cnt'] as number[], { marks, highlight: Object.values(marks) });
    }
    const values: number[] = Array.from({ length: input.n + 1 }, (_, i): number => i);
    const marks: Record<string, number> = {};
    if (typeof v['k'] === 'number' && v['k'] <= input.n) marks['k'] = v['k'];
    return arrayViz(values, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Factor every number by trial division',
    idea: 'For each k from 2 to n, divide out its prime factors one by one with trial division, counting how many different primes appear. Count the k that end with exactly two.',
    watch: ['k', 'm', 'd', 'distinct', 'total'],
    listing: `function solve({ n }) {
  let total = 0;
  for (let k = 2; k <= n; k++) {
    let m = k;
    let distinct = 0;
    for (let d = 2; d * d <= m; d++) {
      if (m % d === 0) {
        distinct++;
        while (m % d === 0) {
          m = m / d;
        }
      }
    }
    if (m > 1) {
      distinct++;
    }
    if (distinct === 2) {
      total++;
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the count of almost-prime numbers at 0.', 'Nothing has been checked yet, and n = 1 must give 0.', 'A plain counter, raised once per qualifying number.', 'Collecting the numbers in a list would also allow printing them.', 'Counting items that pass a test.'),
      N(3, 'Walks k over every number from 2 to n.', '1 has no prime factors, so it can never qualify.', 'k grows by one per pass; nothing runs when n is 1.', 'Starting at 6, the smallest almost prime, would also be correct.', 'Testing every number in a range.'),
      N(4, 'Copies k into m, the part not yet factored.', 'Trial division strips factors from m while k stays as the label.', 'A plain copy of k.', 'Dividing k itself would break the loop counter.', 'Setting up a factorisation.'),
      N(5, 'Starts the count of different primes for this k at 0.', 'Each new prime that divides m raises it by one.', 'Reset for every k.', 'A Set of primes would also work but costs more.', 'Counting distinct prime factors.'),
      N(6, 'Tries every divisor d while d² is at most m.', 'A leftover m with no divisor up to its square root is 1 or a prime.', 'd starts at 2; the bound d * d <= m shrinks as m is divided.', 'Trying d up to m itself is slower and needs no leftover check.', 'Trial division up to the square root.'),
      N(7, 'Checks whether d divides what is left of m.', 'Because smaller primes were already removed, such a d is a prime.', 'A remainder of 0 means d divides m.', 'Checking d for primality first is unnecessary for that reason.', 'Spotting a prime factor during trial division.'),
      N(8, 'Counts d as one more different prime factor.', 'Only the first time d divides counts; its powers are removed next.', 'distinct grows by one.', 'Counting every division would count 12 = 2 × 2 × 3 as three.', 'Counting distinct prime factors.'),
      N(9, 'Repeats while d still divides m.', 'All copies of d must go, or d would be counted again later.', 'Each pass removes one factor of d.', 'Dividing once would leave 2 in 8 = 2³ and break the square-root bound logic.', 'Removing a prime completely.'),
      N(10, 'Divides one factor d out of m.', 'm shrinks toward the part made of larger primes.', 'Exact division; m stays a whole number.', 'Using Math.floor is unnecessary since d divides m.', 'Stripping a prime factor.'),
      N(14, 'Checks whether a prime above the square root is left over.', 'At most one prime factor can exceed the square root of the original number.', 'Any m above 1 at this point is that prime.', 'Skipping this check would miss 10 = 2 × 5.', 'The final step of trial division.'),
      N(15, 'Counts the leftover prime.', 'It is a different prime from every d already removed.', 'distinct grows by one.', 'Recording its value would allow printing the factorisation.', 'Finishing a distinct-prime count.'),
      N(17, 'Checks whether k has exactly two different primes.', 'That is the definition of almost prime; powers do not matter.', 'An equality test on distinct.', 'Testing >= 2 would also count 30 = 2 × 3 × 5.', 'Filtering numbers by a counted property.'),
      N(18, 'Counts k as almost prime.', 'k passed the test.', 'total grows by one.', 'Pushing k to a list would show which numbers counted.', 'Counting items that pass a test.'),
      N(21, 'Returns how many almost primes lie in 1..n.', 'Every number has been tested.', 'total holds the count.', 'Returning the list instead would answer a different question.', 'The end of a counting scan.'),
    ],
    complexity: { time: 'O(n √n)', space: 'O(1)', reason: 'Each of the n numbers is trial-divided up to its square root; only a few counters are kept.' },
  },
  optimal: {
    name: 'Sieve that counts prime factors',
    idea: 'Like the sieve of Eratosthenes, but instead of crossing numbers out, add 1 to every multiple of each prime. A number whose counter is still 0 when reached is prime. At the end, count the entries equal to 2.',
    watch: ['p', 'm', 'k', 'cnt', 'total'],
    listing: `function solve({ n }) {
  const cnt = new Array(n + 1).fill(0);
  for (let p = 2; p <= n; p++) {
    if (cnt[p] === 0) {
      for (let m = p; m <= n; m += p) {
        cnt[m]++;
      }
    }
  }
  let total = 0;
  for (let k = 1; k <= n; k++) {
    if (cnt[k] === 2) {
      total++;
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Makes cnt, the number of different prime factors of each number, all 0.', 'Every prime will add 1 to each of its multiples.', 'n + 1 slots so cnt[k] is indexed by k itself.', 'A Map would work but an array indexed by number is simpler.', 'Sieve-style counting over 1..n.'),
      N(3, 'Walks p from 2 to n.', 'Each prime p must mark all of its multiples.', 'p grows by one per pass.', 'Walking only to √n is enough for a plain sieve, but here every prime must add its count.', 'The outer loop of a sieve.'),
      N(4, 'Checks whether p has no smaller prime factor, so it is prime.', 'Every smaller prime already added 1 to its multiples, so a 0 means none divides p.', 'A count of 0 at p means p is prime.', 'A separate isPrime array would repeat the information.', 'Detecting primes inside a sieve.'),
      N(5, 'Walks m over the multiples of p: p, 2p, 3p, ….', 'Each multiple has p as one of its prime factors.', 'm grows by p each pass.', 'Starting at p² (as in a plain sieve) would skip counts for 2p, 3p, ….', 'Visiting multiples in a sieve.'),
      N(6, 'Adds 1 to the prime-factor count of m.', 'p is one more different prime dividing m; each prime adds once, whatever its power.', 'cnt[m] grows by one.', 'Adding the power of p would count prime factors with repetition instead.', 'Accumulating per-number data in a sieve.'),
      N(10, 'Starts the almost-prime count at 0.', 'The counting pass below raises it.', 'A plain counter.', 'Counting inside the sieve is harder because a number\'s count changes until the end.', 'Counting after the data is complete.'),
      N(11, 'Walks k over every number from 1 to n.', 'Each number\'s final count is now known.', 'k grows by one; 1 has count 0 and is skipped by the test.', 'A filter call on the array does the same.', 'Scanning a finished table.'),
      N(12, 'Checks whether k has exactly two different primes.', 'That is the definition of almost prime.', 'Compares cnt[k] with 2.', 'Testing cnt[k] >= 2 would also count numbers with three primes.', 'Filtering by a counted property.'),
      N(13, 'Counts k as almost prime.', 'k passed the test.', 'total grows by one.', 'Collecting k would let the answer list the numbers.', 'Counting items that pass a test.'),
      N(16, 'Returns how many almost primes lie in 1..n.', 'Every number has been checked.', 'total holds the count.', 'Returning cnt would hand back the whole table instead.', 'The end of a counting scan.'),
    ],
    complexity: { time: 'O(n log log n)', space: 'O(n)', reason: 'Each prime p visits n/p multiples, and the sum of n/p over primes is about n log log n; the count table holds n + 1 numbers.' },
  },
  teaching: {
    statement: 'Call a positive whole number "almost prime" when exactly two different primes divide it; how often each one divides does not matter (so 12 = 2 × 2 × 3 counts). Given n, return how many numbers from 1 to n are almost prime.',
    inputFormat: 'n: one positive whole number.',
    outputFormat: 'One number: the count of almost primes in 1..n.',
    intuition: 'Only the set of prime factors matters, not their powers. A sieve can count that set for every number at once: each prime adds 1 to all of its multiples.',
    bruteForce: 'Factor each number by trial division and count its different primes: O(n √n) time, O(1) memory.',
    optimal: 'A counting sieve: for each prime, add 1 to every multiple, then count the entries equal to 2: O(n log log n) time, O(n) memory.',
    edgeCases: ['n = 1 → 0; 1 has no prime factors at all.', 'n below 6 → 0; 6 = 2 × 3 is the smallest almost prime.', 'Powers of a single prime (4, 8, 9, 16 …) have only one prime and do not count.', 'Numbers with three primes, like 30, do not count either.'],
    mistakes: ['Counting prime factors with repetition, so 12 looks like it has three.', 'Forgetting the leftover prime above the square root in trial division (missing 10 = 2 × 5).', 'Starting the inner sieve loop at p², which skips 2p, 3p and leaves their counts too low.'],
    hints: ['Does 18 = 2 × 3 × 3 count? What matters, the primes or their powers?', 'Could each prime "announce" itself to all of its multiples instead of each number searching for its primes?'],
    interview: 'Clarify that "exactly two distinct primes" ignores powers. Trial division is fine for n = 3000; the counting sieve is the scalable answer and reuses the sieve of Eratosthenes idea.',
  },
  examples: [
    { name: 'Up to 15', raw: { n: '15' }, why: 'Five qualify: 6, 10, 12, 14 and 15; 12 shows that powers are allowed.' },
    { name: 'n = 1', raw: { n: '1' }, why: 'The smallest input: no number has two primes, so the answer is 0.' },
    { name: 'Up to 30', raw: { n: '30' }, why: '30 itself has three primes (2, 3, 5) and is excluded, while 18, 20, 24 and 28 are counted.' },
    { name: 'Below the first one', raw: { n: '5' }, why: 'Primes and 4 = 2² each have one prime factor; the answer is 0.' },
  ],
  generate(rand) {
    const n = rand() < 0.3 ? randInt(rand, 1, 8) : randInt(rand, 1, 60);
    return { n: S(n) };
  },
});
