import { intValue, randInt } from '../inputs.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { N, credit } from './maths/kit.js';

interface In {
  readonly n: number;
}

const listing = `function solve({ n }) {
  const composite = new Array(n + 1).fill(false);
  const primes = [];
  for (let p = 2; p <= n; p++) {
    if (composite[p]) continue;
    primes.push(p);
    for (let m = p * p; m <= n; m += p) {
      composite[m] = true;
    }
  }
  return primes;
}`;

const S = String;

/** Trial division for every number up to n: against every smaller number (brute) or only up to its square root (better). */
function trialApproach(key: 'brute' | 'better'): Approach<In, number[]> {
  const sqrt = key === 'better';
  return {
    key,
    name: sqrt ? 'Trial division up to the square root' : 'Trial division by every smaller number',
    idea: sqrt
      ? 'Test each number i only against divisors j with j × j ≤ i: if i has a factor pair, its smaller member is at most √i. That is about n√n work, still one number at a time.'
      : 'For every i from 2 to n, try every j from 2 to i − 1; if none divides i, it is prime. A prime i costs i − 2 divisions, so the whole range costs about n² / 2.',
    listing: `function solve({ n }) {
  const primes = [];
  for (let i = 2; i <= n; i++) {
    let prime = true;
    for (let j = 2; ${sqrt ? 'j * j <= i' : 'j < i'}; j++) {
      if (i % j === 0) {
        prime = false;
        break;
      }
    }
    if (prime) {
      primes.push(i);
    }
  }
  return primes;
}`,
    syntaxLines: [9, 10, 13, 14, 16],
    notes: [
      N(1, 'Declares the function and takes the upper limit n.', 'Every prime from 2 to n is wanted, in increasing order.', 'n may be 1, in which case the loop never runs.', 'The same input as the sieve, so the approaches can be compared on any n.', 'Listing primes in a small range without extra memory.'),
      N(2, 'Creates the list of primes found so far.', 'The answer is the primes in increasing order.', 'Numbers are pushed as the scan proves them prime.', 'Collecting during the scan needs no second pass.', 'Building a result alongside a scan.'),
      N(3, 'Takes every candidate i from 2 to n.', 'Each number in the range must be judged on its own.', 'A counting loop; 0 and 1 are skipped because they are not prime.', 'The sieve judges all numbers together instead (the optimal approach).', 'Checking every item of a range one by one.'),
      N(4, 'Assumes i is prime until a divisor shows otherwise.', 'The inner loop only has to look for evidence against i.', 'A boolean flag set to true before the divisor search.', 'A helper returning early would avoid the flag but hide the loop.', 'Searching for a counterexample.'),
      N(5, sqrt ? 'Tries divisors j from 2 while j × j ≤ i.' : 'Tries every divisor j from 2 up to i − 1.', sqrt ? 'In any factor pair a × b = i, the smaller member is at most √i.' : 'Any divisor other than 1 and i itself lies in that range.', sqrt ? 'j * j <= i avoids computing a square root with floats.' : 'j < i stops just before i, which always divides itself.', sqrt ? 'Going all the way to i − 1 gives the same answer more slowly.' : 'Stopping at √i is enough, which is the better approach.', 'Trial division of small numbers.'),
      N(6, 'Checks whether j divides i exactly.', 'One divisor besides 1 and i proves i is not prime.', 'i % j === 0 means dividing leaves no remainder.', 'The remainder operator is the direct divisibility test.', 'Any divisibility check.'),
      N(7, 'Marks i as not prime.', 'A divisor was found, so i is composite.', 'Sets the flag to false for the check after the loop.', 'A flag keeps the result available after the loop ends.', 'Recording a counterexample.'),
      N(8, 'Stops testing divisors of i.', 'More divisors would not change the verdict.', 'break leaves the inner loop only; the outer loop goes on.', 'Without it the loop would run to the end for nothing.', 'Early exit from a search.'),
      N(11, 'Checks whether i survived every test.', 'Only numbers with no divisor are prime.', 'Reads the flag set by the inner loop.', 'Keeps the decision separate from the search.', 'Acting on the result of a search.'),
      N(12, 'Adds i to the list of primes.', 'No divisor was found, so i is prime.', 'push keeps the list in increasing order, because i only grows.', 'Appending is O(1); no sorting is needed later.', 'Collecting the items that pass a test.'),
      N(15, 'Returns the primes from 2 to n.', 'Every candidate has been judged.', 'An empty list when n is 1.', 'The same output as the sieve.', 'End of a filtering loop.'),
    ],
    complexity: sqrt
      ? { time: 'O(n√n)', space: 'O(1)', reason: 'Each of the n numbers is tested by at most √n divisors. Apart from the answer list nothing is stored.' }
      : { time: 'O(n²)', space: 'O(1)', reason: 'A prime i is tested by all i − 2 smaller numbers, so the total grows with n². Apart from the answer list nothing is stored.' },
    run({ n }, t) {
      const marks: Array<'none' | 'unknown' | 'prime' | 'composite'> = Array.from({ length: n + 1 }, (_, i) => (i < 2 ? 'none' : 'unknown'));
      const primes: number[] = [];
      let current: number | null = null;
      let hit: number | null = null;
      const pic = (): Viz => ({ kind: 'sieve', n, marks, current, hit });
      t.emit('init', 2, 'No primes found yet; every number from 2 waits to be tested.', pic(), [['primes', primes]]);
      for (let i = 2; i <= n; i++) {
        current = i;
        hit = null;
        t.emit('candidate', 3, `Candidate i = ${S(i)}.`, pic(), [['i', i]]);
        let prime = true;
        t.emit('assume', 4, `Assume ${S(i)} is prime until a divisor turns up.`, pic(), [['prime', true]]);
        t.emit('inner', 5, sqrt ? `Try divisors j from 2 while j × j ≤ ${S(i)}.` : `Try divisors j from 2 to ${S(i - 1)}.`, pic(), [['i', i]]);
        for (let j = 2; sqrt ? j * j <= i : j < i; j++) {
          hit = j;
          const divides = i % j === 0;
          t.emit('test', 6, divides ? `${S(j)} divides ${S(i)}: ${S(i)} = ${S(j)} × ${S(i / j)}.` : `${S(i)} % ${S(j)} = ${S(i % j)}, so ${S(j)} is not a divisor.`, pic(), [['i', i], ['j', j]]);
          if (divides) {
            prime = false;
            marks[i] = 'composite';
            t.emit('not', 7, `${S(i)} has a divisor, so it is not prime.`, pic(), [['prime', false]]);
            t.emit('break', 8, `Stop testing ${S(i)}; one divisor is enough.`, pic(), [['i', i]]);
            break;
          }
        }
        hit = null;
        t.emit('check', 11, prime ? `No divisor found: ${S(i)} is prime.` : `${S(i)} had a divisor, so it is skipped.`, pic(), [['prime', prime]]);
        if (prime) {
          marks[i] = 'prime';
          primes.push(i);
          t.emit('push', 12, `Add ${S(i)}: primes = [${primes.join(', ')}].`, pic(), [['primes', primes]]);
        }
      }
      current = null;
      t.emit('done', 15, primes.length === 0 ? `There are no primes up to ${S(n)}.` : `The primes up to ${S(n)}: ${primes.join(', ')}.`, pic(), [['primes', primes]]);
      return primes;
    },
  };
}

export const sieve: AlgorithmDef<In, number[]> = {
  id: 'sieve',
  title: 'Sieve of Eratosthenes',
  source: credit(836, 'Print all primes till N', 493, 'print-all-primes-till-n'),
  optimalName: 'Sieve of Eratosthenes, crossing out from p²',
  approaches: [trialApproach('brute'), trialApproach('better')],
  family: 'math',
  catalogueIds: ['t0836'],
  fields: [{ name: 'n', label: 'Up to', hint: 'List every prime from 2 to this number. Up to 60.' }],
  limits: 'n from 1 to 60. (The original allows n up to 500,000; Odyssey stops at 60 so every number fits in the picture and the trial-division traces stay short.)',
  parse(raw) {
    const n = intValue(raw['n'], 'n', 1, 60);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  run({ n }, t) {
    const marks: Array<'none' | 'unknown' | 'prime' | 'composite'> = Array.from({ length: n + 1 }, (_, i) => (i < 2 ? 'none' : 'unknown'));
    const primes: number[] = [];
    let current: number | null = null;
    let hit: number | null = null;
    const pic = (): Viz => ({ kind: 'sieve', n, marks, current, hit });
    t.emit('init', 2, `Numbers 0 to ${String(n)}, none crossed out yet. 0 and 1 are not primes and are never considered.`, pic());
    t.emit('init', 3, 'No primes found yet.', pic(), [['primes', primes]]);
    for (let p = 2; p <= n; p++) {
      current = p;
      hit = null;
      t.emit('next', 4, `Next candidate: p = ${String(p)}.`, pic(), [['p', p]]);
      if (marks[p] === 'composite') {
        t.emit('skip', 5, `${String(p)} was crossed out by a smaller prime, so it is not prime. Its multiples are already crossed out too.`, pic(), [['p', p]]);
        continue;
      }
      marks[p] = 'prime';
      primes.push(p);
      t.emit('prime', 6, `${String(p)} survived every smaller prime, so it is prime.`, pic(), [['p', p], ['primes', primes]]);
      t.emit('cross-from', 7, p * p <= n ? `Cross out its multiples, starting at ${String(p)}² = ${String(p * p)}: anything smaller with a factor ${String(p)} also has a smaller factor, and is already crossed out.` : `${String(p)}² = ${String(p * p)} is past ${String(n)}: nothing left to cross out for ${String(p)}.`, pic(), [['p', p], ['m', p * p]]);
      for (let m = p * p; m <= n; m += p) {
        const already = marks[m] === 'composite';
        marks[m] = 'composite';
        hit = m;
        t.emit('cross', 8, already ? `${String(m)} = ${String(p)} × ${String(m / p)} — already crossed out by a smaller prime; crossing again changes nothing.` : `Cross out ${String(m)} = ${String(p)} × ${String(m / p)}.`, pic(), [['p', p], ['m', m]]);
      }
      hit = null;
    }
    current = null;
    t.emit('done', 11, primes.length === 0 ? `There are no primes up to ${String(n)}.` : `The primes up to ${String(n)}: ${primes.join(', ')}.`, pic(), [['primes', primes]]);
    return primes;
  },
  oracle({ n }) {
    // Trial division: a number is prime if no number from 2 to its square root divides it.
    const out: number[] = [];
    for (let k = 2; k <= n; k++) {
      let prime = true;
      for (let d = 2; d * d <= k; d++) if (k % d === 0) prime = false;
      if (prime) out.push(k);
    }
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  listing,
  syntaxLines: [9, 10, 12],
  notes: [
    { line: 1, what: 'Declares the function and takes the upper limit.', why: 'Every prime from 2 to n is wanted.', how: '`n` may be below 2, giving no primes.', choice: 'A sieve, because the question asks for all primes in a range rather than testing one number.', when: 'Precomputing primes: factorising many numbers, counting primes, prime-indexed tables.' },
    { line: 2, what: 'Creates one "crossed out" flag per number 0..n.', why: 'The sieve works by elimination: whatever is never crossed out is prime.', how: '`n + 1` slots so index k is the number k.', choice: 'A boolean array — or a bitset for very large n; `Uint8Array` would use less memory than a JavaScript array.', when: 'Marking properties over a dense range of integers.' },
    { line: 3, what: 'Creates the list of primes found.', why: 'The answer is the primes in increasing order.', how: 'Filled as the scan meets them.', choice: 'Collecting during the scan instead of a second pass over the flags.', when: 'Building a result alongside a scan.' },
    { line: 4, what: 'Walks the numbers from 2 upward.', why: 'By the time p is reached, every smaller prime has crossed out its multiples.', how: 'p goes from 2 up to n.', choice: 'Going all the way to n so every prime is pushed; the crossing-out could stop at √n.', when: 'An increasing scan where earlier work settles later questions.' },
    { line: 5, what: 'Skips p if it was crossed out.', why: 'A crossed-out number has a smaller prime factor, so it is not prime.', how: '`continue` to the next p.', choice: 'Skipping composites also skips crossing out their multiples, which a smaller prime already did.', when: 'Filtering in a sieve.' },
    { line: 6, what: 'Records p as prime.', why: 'No smaller prime divides it, or it would have been crossed out.', how: 'Pushed in increasing order.', choice: 'The sieve never divides — that is why it beats trial division on a whole range.', when: 'Collecting survivors.' },
    { line: 7, what: 'Crosses out p’s multiples, starting at p².', why: 'Smaller multiples k·p with k < p have the factor k, so a smaller prime already crossed them out.', how: 'Steps by p. When p² > n the loop does nothing.', choice: 'Starting at p² rather than 2p saves work and is what gives O(n log log n).', when: 'Every sieve of Eratosthenes.' },
    { line: 8, what: 'Crosses out one multiple.', why: 'It has the factor p, so it is not prime.', how: 'Some numbers are crossed out more than once, once per prime factor — harmless.', choice: 'Plain overwrite; a linear sieve crosses each composite exactly once at the cost of more bookkeeping.', when: 'Marking in a sieve.' },
    { line: 11, what: 'Returns the primes.', why: 'Every number up to n has been decided.', how: 'An empty list when n < 2.', choice: 'Returning the list; return the flags too when later code needs O(1) "is k prime?".', when: 'The end of a sieve.' },
  ],
  complexity: { time: 'O(n log log n)', space: 'O(n)', reason: 'Prime p crosses out about n/p numbers, and the sum of n/p over primes up to n grows like n log log n. One flag per number.' },
  teaching: {
    statement: 'Given a whole number n, list every prime number from 2 to n in increasing order.',
    inputFormat: 'A whole number n, the upper limit.',
    outputFormat: 'The primes up to n, smallest first.',
    intuition: 'Instead of testing each number for divisors, let each prime cross out its own multiples. Whatever is never crossed out has no smaller prime factor — so it is prime.',
    bruteForce: 'Test every number by trial division against every smaller number (about n² work), or, better, only up to its square root (about n√n work).',
    optimal: 'The sieve of Eratosthenes, crossing out from p²: O(n log log n).',
    edgeCases: ['n = 1: there are no primes at all.', 'n = 2: the answer is just [2].', 'n itself prime: it is included.'],
    mistakes: ['Starting the inner loop at 2p — correct but slower — or at p, which crosses out p itself.', 'Allocating n slots instead of n + 1 and missing n.', 'Treating 1 as a prime number.'],
    hints: ['If p is prime, which other numbers can you be sure are not?', 'When you reach a number nobody crossed out, what do you know about it?', 'Why can crossing out for p start at p × p?'],
    interview: 'Give the sieve and the p² start, quote O(n log log n), and mention the segmented sieve for large ranges and the smallest-prime-factor sieve for fast factorisation.',
  },
  examples: [
    { name: 'Up to 34', raw: { n: '34' }, why: 'Only 2, 3 and 5 cross anything out; 7² = 49 is past 34. The primes are 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31.' },
    { name: 'Up to 1', raw: { n: '1' }, why: 'The loop never runs: no primes.' },
    { name: 'Up to 12', raw: { n: '12' }, why: '6 and 12 are crossed out twice, once by 2 and once by 3.' },
  ],
  generate(rand) {
    return { n: String(randInt(rand, 1, 60)) };
  },
};
