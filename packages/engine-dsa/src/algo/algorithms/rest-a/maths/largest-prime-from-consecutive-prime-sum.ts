import type { Parsed, Viz } from '../../../types.js';
import { N, S, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns the largest prime up to n that equals 2 + 3 + 5 + ... (the first few primes added up), or 0 if there is none',
  'n',
  'A plain function is enough; only one number comes back.',
  'Questions about running totals of a special sequence that must themselves be special.',
);

/** Independent check: primes found by counting divisors, prefix sums listed, then the largest prime one kept. */
function divisorCount(x: number): number {
  let c = 0;
  for (let d = 1; d <= x; d++) if (x % d === 0) c++;
  return c;
}

export const largestPrimeFromConsecutivePrimeSum = problem<In, number>({
  id: 'largest-prime-from-consecutive-prime-sum',
  title: 'Largest Prime from Consecutive Prime Sum',
  source: restCredit(1301, 'Largest Prime from Consecutive Prime Sum', [
    page('TakeUForward practice page: "Largest Prime from Consecutive Prime Sum"', 'https://takeuforward.org/practice/dsa/largest-prime-from-consecutive-prime-sum'),
  ]),
  family: 'math',
  catalogueIds: ['t1301'],
  fields: [{ name: 'n', label: 'Limit n', hint: 'A whole number from 1 to 60.' }],
  limits: 'n from 1 to 60. (The original allows up to 500,000; sixty keeps the sieve readable cell by cell and the brute-force scan short.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 60);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const primes: number[] = [];
    for (let x = 2; x <= n; x++) if (divisorCount(x) === 2) primes.push(x);
    const sums: number[] = [];
    let run = 0;
    for (const p of primes) {
      run += p;
      sums.push(run);
    }
    const good = sums.filter((t) => t <= n && divisorCount(t) === 2);
    return good.length === 0 ? 0 : Math.max(...good);
  },
  format: (o) => S(o),
  pic(v, input): Viz {
    const n = input.n;
    const comp = v['composite'];
    const walking = typeof v['sum'] === 'number';
    const marks = Array.from({ length: n + 1 }, (_, k): 'none' | 'unknown' | 'prime' | 'composite' => {
      if (k < 2) return 'none';
      if (Array.isArray(comp)) return comp[k] === true ? 'composite' : walking ? 'prime' : 'unknown';
      return 'unknown';
    });
    const cur = typeof v['m'] === 'number' ? v['m'] : typeof v['p'] === 'number' && v['p'] <= n ? v['p'] : null;
    const hit = typeof v['sum'] === 'number' && v['sum'] >= 2 && v['sum'] <= n ? v['sum'] : null;
    return { kind: 'sieve', n, marks, current: cur, hit };
  },
  brute: {
    name: 'Scan down from n and test each number',
    idea: 'Try every number m from n down to 2. If m is prime (trial division), add up primes from 2 onward until the total reaches m; if it lands exactly on m, m is the answer. The first m found going down is the largest.',
    watch: ['m', 'prime', 'd', 'sum', 'p', 'pPrime'],
    listing: `function solve({ n }) {
  for (let m = n; m >= 2; m--) {
    let prime = true;
    for (let d = 2; d * d <= m; d++) {
      if (m % d === 0) {
        prime = false;
        break;
      }
    }
    if (!prime) continue;
    let sum = 0;
    for (let p = 2; sum < m; p++) {
      let pPrime = true;
      for (let d = 2; d * d <= p; d++) {
        if (p % d === 0) {
          pPrime = false;
          break;
        }
      }
      if (pPrime) sum += p;
    }
    if (sum === m) return m;
  }
  return 0;
}`,
    notes: [
      header,
      N(2, 'Tries every candidate m from n down to 2.', 'Going downward means the first candidate that passes is the largest one.', 'm starts at n and drops by one each pass; 1 is never prime, so 2 is the floor.', 'Scanning upward would need to keep the last success instead of stopping early.', 'Searching for the largest value with a property.'),
      N(3, 'Assumes m is prime until a divisor shows up.', 'Only prime totals count, so m must pass this test first.', 'A boolean flag the divisor loop may clear.', 'A helper isPrime(m) would hide the loop in a function.', 'Trial-division primality tests.'),
      N(4, 'Tries divisors d up to the square root of m.', 'If m has a divisor, it has one no larger than its square root.', 'd * d <= m avoids computing a square root.', 'Trying every d below m works but is far slower.', 'Trial division for small numbers.'),
      N(5, 'Checks whether d divides m exactly.', 'An exact divisor between 2 and the square root proves m is not prime.', 'The remainder m % d is 0 only for an exact divisor.', 'Checking only odd d after 2 would halve the work.', 'Testing divisibility with the remainder operator.'),
      N(6, 'Marks m as not prime.', 'One divisor is enough proof.', 'Clears the flag read just after the loop.', 'Returning from a helper function would replace the flag.', 'Failing a primality test early.'),
      N(7, 'Stops looking for more divisors.', 'Further divisors would not change the verdict.', 'break leaves the divisor loop at once.', 'Letting the loop finish gives the same answer with wasted steps.', 'Short-circuiting a search once decided.'),
      N(10, 'Skips m when it is not prime.', 'A composite total can never be the answer.', 'continue moves straight on to the next smaller m.', 'Wrapping the rest of the body in an if does the same with deeper nesting.', 'Filtering candidates before the expensive check.'),
      N(11, 'Starts the running total of primes at 0.', 'The prefix sum is rebuilt from 2 for every candidate m.', 'A plain number that will receive 2, then 3, then 5, and so on.', 'Storing the prefix sums once would avoid rebuilding, which is the better idea.', 'Recomputing from scratch in a brute force.'),
      N(12, 'Walks p upward from 2 while the total is still below m.', 'Once the total reaches or passes m, it can never land on m later.', 'The loop condition stops as soon as sum >= m.', 'Stopping only at p = m would add many useless steps.', 'Building a prefix sum until it reaches a target.'),
      N(13, 'Assumes p is prime until shown otherwise.', 'Only primes join the running total.', 'A boolean flag the inner divisor loop may clear.', 'A table of known primes would avoid testing p again for every m.', 'Trial-division primality tests.'),
      N(14, 'Tries divisors of p up to its square root.', 'The same square-root bound as for m keeps the test short.', 'd * d <= p avoids square roots.', 'Dividing only by primes found so far is a faster variant.', 'Trial division for small numbers.'),
      N(15, 'Checks whether d divides p exactly.', 'An exact divisor proves p is composite and must be skipped.', 'A zero remainder means exact division.', 'Testing 2 separately and then odd d only halves the work.', 'Testing divisibility with the remainder operator.'),
      N(16, 'Marks p as not prime.', 'Composite p must not be added to the total.', 'Clears the flag checked after this loop.', 'A labelled continue could skip straight to the next p.', 'Failing a primality test early.'),
      N(17, 'Stops testing divisors of p.', 'The verdict is already known.', 'break leaves the inner loop.', 'Finishing the loop is correct but slower.', 'Short-circuiting a search once decided.'),
      N(20, 'Adds p to the running total when it is prime.', 'The total must be 2 + 3 + 5 + ... with no prime skipped and no composite added.', 'sum += p only runs when the flag stayed true.', 'Keeping a list of the primes used would show the sum term by term.', 'Accumulating a prefix sum of a filtered sequence.'),
      N(22, 'Returns m if the running total landed exactly on it.', 'm is prime and equals a sum of the first primes, and nothing larger worked.', 'The total stopped at the first value >= m, so equality means a match.', 'Returning sum is the same number here.', 'Ending a downward search at the first success.'),
      N(24, 'Returns 0 when no candidate passed.', 'Only n = 1 has no prime prefix sum at all, since 2 is always one.', 'Reached only after every m from n down to 2 failed.', 'Returning -1 would break the stated "0 if none" rule.', 'The fallback of an exhaustive search.'),
    ],
    complexity: { time: 'O(n·√n)', space: 'O(1)', reason: 'Up to n candidates, each tested by trial division, and each prime candidate rebuilds its prefix sum with more trial divisions; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Sieve once, then walk the prefix sums',
    idea: 'Mark every composite number up to n with the Sieve of Eratosthenes. Then add the primes 2, 3, 5, ... in order; each total that is still at most n and is unmarked is a prime prefix sum, and the last one seen is the largest.',
    watch: ['composite', 'p', 'm', 'sum', 'best'],
    listing: `function solve({ n }) {
  const composite = new Array(n + 1).fill(false);
  for (let p = 2; p * p <= n; p++) {
    if (composite[p]) continue;
    for (let m = p * p; m <= n; m += p) {
      composite[m] = true;
    }
  }
  let sum = 0;
  let best = 0;
  for (let p = 2; p <= n; p++) {
    if (composite[p]) continue;
    sum += p;
    if (sum > n) break;
    if (!composite[sum]) best = sum;
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates a table of n + 1 flags, all "not known composite".', 'One lookup per number later answers "is this prime?" instantly.', 'new Array(n + 1).fill(false) gives index k for every number k from 0 to n.', 'A Uint8Array is the compact choice for very large n.', 'Setting up a Sieve of Eratosthenes.'),
      N(3, 'Walks p from 2 while p * p is still within n.', 'Every composite up to n has a prime factor no larger than its square root.', 'p * p <= n avoids a square root call.', 'Running p up to n is correct but wastes passes.', 'The outer loop of the sieve.'),
      N(4, 'Skips p when it is already marked composite.', 'Its multiples were already marked by one of its prime factors.', 'continue moves on to the next p.', 'Crossing off from composite p too is correct, just slower.', 'Sieving only from primes.'),
      N(5, 'Visits the multiples of p starting at p * p.', 'Smaller multiples like 2p and 3p were already marked by smaller primes.', 'm starts at p * p and jumps by p each pass.', 'Starting at 2 * p also works with repeated marking.', 'Crossing off multiples in a sieve.'),
      N(6, 'Marks m as composite.', 'm is a multiple of p larger than p, so it has a divisor other than 1 and itself.', 'Sets the flag at index m to true.', 'Counting the marks would also give each number\'s smallest prime factor if stored differently.', 'Recording a sieve result.'),
      N(9, 'Starts the running total of primes at 0.', 'Primes will be added in order: 2, then 3, then 5, and so on.', 'A plain number accumulator.', 'Building an array of all prefix sums first costs extra memory.', 'Accumulating a prefix sum on the fly.'),
      N(10, 'Starts the answer at 0, the value when nothing qualifies.', 'The problem asks for 0 if no prime prefix sum fits within n.', 'Any qualifying total is at least 2, so it replaces 0.', 'null would need a conversion at the end.', 'A running answer with a "none" default.'),
      N(11, 'Walks p from 2 up to n to find the primes in order.', 'The sum must use consecutive primes starting from 2, with none skipped.', 'p goes up one at a time; the sieve says which p are prime.', 'Collecting the primes into a list first is a two-pass version of this.', 'Iterating primes in increasing order.'),
      N(12, 'Skips p when it is composite.', 'Only primes join the running total.', 'One table lookup, thanks to the sieve.', 'Trial division here would redo work the sieve already did.', 'Using a precomputed table to filter.'),
      N(13, 'Adds prime p to the running total.', 'The total is now the sum of the first few primes up to p.', 'sum += p grows the total by this prime.', 'Recomputing the sum from 2 each time is the brute force\'s cost.', 'Extending a prefix sum by one term.'),
      N(14, 'Stops once the total exceeds n.', 'Totals only grow, so no later one can fit within n.', 'break leaves the walk early.', 'Continuing would only find totals that are too big.', 'Early exit on a monotone quantity.'),
      N(15, 'Keeps the total as the answer when it is prime.', 'It fits within n and is unmarked, so it qualifies; later qualifiers are larger.', 'sum is at most n here, so composite[sum] is a valid lookup.', 'Math.max is unnecessary because the totals increase.', 'Recording the latest success of an increasing sequence.'),
      N(17, 'Returns the largest prime total found, or 0.', 'Every prefix sum up to n has been checked.', 'best holds the last qualifying total.', 'Returning the number of primes used would answer a different question.', 'The end of a filtered scan.'),
    ],
    complexity: { time: 'O(n log log n)', space: 'O(n)', reason: 'The sieve crosses off multiples in O(n log log n); the walk is one pass of at most n steps. The flag table holds n + 1 entries.' },
  },
  teaching: {
    statement: 'Add up the primes in order, starting from 2: 2, then 2 + 3, then 2 + 3 + 5, and so on. Among these running totals, some are prime themselves. Given n, return the largest such prime total that is at most n, or 0 if there is none.',
    inputFormat: 'n: a positive whole number.',
    outputFormat: 'One number: the largest prime running total of the primes that is at most n, or 0.',
    intuition: 'The running totals only grow, so walk them in order and stop once they pass n; the last prime one is the answer. The only work is knowing quickly which numbers are prime, which a sieve answers for every number up to n at once.',
    bruteForce: 'Scan m from n down; test m for primality by trial division and rebuild the running total of primes until it reaches m. Roughly O(n·√n).',
    optimal: 'Sieve of Eratosthenes up to n, then one walk over the primes adding them up and keeping the last prime total within n: O(n log log n) time, O(n) memory.',
    edgeCases: ['n = 1 → no total fits (the smallest is 2), so 0.', 'n = 2, 3 or 4 → only the first total, 2, fits: the answer is 2.', 'n exactly equal to a prime total → that total itself is the answer.', 'n up to 500,000 in the original → a quadratic scan is too slow; the sieve is fine.'],
    mistakes: ['Starting the sum at a prime other than 2, or skipping a prime in the middle.', 'Returning the last total within n even when it is not prime (for example 28).', 'Reading composite[sum] after sum has passed n, which is outside the table.'],
    hints: ['The running totals keep growing; when can you stop adding?', 'You will ask "is this prime?" many times for numbers up to n. What can you build once to answer each question instantly?'],
    interview: 'Clarify that the sum must start at 2 and use consecutive primes. Then present sieve + single walk; note the totals are increasing, so the last qualifier is the largest and an early break is safe.',
  },
  examples: [
    { name: 'Several prime totals', raw: { n: '60' }, why: 'Totals 2, 5, 10, 17, 28, 41, 58: the prime ones within 60 are 2, 5, 17 and 41, so the answer is 41.' },
    { name: 'n = 1', raw: { n: '1' }, why: 'The smallest input: even 2 is too big, so the answer is 0.' },
    { name: 'Just above a prime total', raw: { n: '20' }, why: 'Totals within 20 are 2, 5, 10, 17; the last prime one is 17 while the scan from 20 down has to reject 20, 19 and 18 first.' },
    { name: 'Only the first total', raw: { n: '3' }, why: 'The next total, 5, is too big, so the answer is 2.' },
  ],
  generate(rand) {
    const n = rand() < 0.3 ? randInt(rand, 1, 12) : randInt(rand, 1, 60);
    return { n: S(n) };
  },
});
