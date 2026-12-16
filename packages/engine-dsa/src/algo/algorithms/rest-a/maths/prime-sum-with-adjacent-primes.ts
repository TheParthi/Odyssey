import type { Parsed, Viz } from '../../../types.js';
import { N, S, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly k: number;
}

const header = solveNote(
  'returns true when at least k primes up to n equal one more than the sum of two neighbouring primes',
  'n and k',
  'A plain function; the work is a prime table and one walk over neighbouring primes.',
  'Prime-pattern counting: any question that needs every prime up to a bound and a property of consecutive primes.',
);

type Mark = 'none' | 'unknown' | 'prime' | 'composite';

function sieveOf(n: number, mark: (x: number) => Mark, current: unknown, hit: unknown): Viz {
  const marks: Mark[] = Array.from({ length: n + 1 }, (_, x) => (x < 2 ? 'none' : mark(x)));
  const c = typeof current === 'number' && current <= n ? current : null;
  const h = typeof hit === 'number' && hit <= n ? hit : null;
  return { kind: 'sieve', n, marks, current: c, hit: h };
}

export const primeSumWithAdjacentPrimes = problem<In, boolean>({
  id: 'prime-sum-with-adjacent-primes',
  title: 'Prime Sum With Adjacent Primes',
  source: restCredit(1139, 'Prime Sum With Adjacent Primes', [
    page('TakeUForward practice page: "Prime Sum With Adjacent Primes"', 'https://takeuforward.org/practice/dsa/prime-sum-with-adjacent-primes'),
  ]),
  family: 'math',
  catalogueIds: ['t1139'],
  fields: [
    { name: 'n', label: 'Upper bound n', hint: 'A whole number from 2 to 60. Primes from 2 to n are counted.' },
    { name: 'k', label: 'Needed count k', hint: 'A whole number from 0 to 20.' },
  ],
  limits: 'n from 2 to 60; k from 0 to 20. (The original allows n and k up to 1,000; 60 keeps every number of the sieve drawable.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, 60);
    if (!n.ok) return n;
    const k = intValue(raw['k'], 'k', 0, 20);
    if (!k.ok) return k;
    return { ok: true, input: { n: n.input, k: k.input } };
  },
  oracle({ n, k }) {
    const isP = (x: number): boolean => {
      if (x < 2) return false;
      for (let d = 2; d < x; d++) if (x % d === 0) return false;
      return true;
    };
    const nextP = (p: number): number => {
      let q = p + 1;
      while (!isP(q)) q++;
      return q;
    };
    let found = 0;
    for (let x = 2; x <= n; x++) {
      if (!isP(x)) continue;
      let special = false;
      for (let p = 2; p < x; p++) if (isP(p) && p + nextP(p) + 1 === x) special = true;
      if (special) found++;
    }
    return found >= k;
  },
  format: (o) => S(o),
  pic(v, input) {
    const primes = Array.isArray(v['primes']) ? (v['primes'] as number[]) : [];
    const upto = typeof v['x'] === 'number' ? v['x'] : input.n;
    return sieveOf(input.n, (x) => (primes.includes(x) ? 'prime' : x < upto ? 'composite' : 'unknown'), v['x'], v['s']);
  },
  brute: {
    name: 'Trial division, then check each neighbouring pair',
    idea: 'Test every number from 2 to n for primality by trying divisors up to its square root, collecting the primes in a list. Then for each neighbouring pair of primes, form p + q + 1 and look it up in the list. Simple, but each test repeats division work a sieve would share.',
    watch: ['x', 'd', 'prime', 'primes', 'count', 'i', 's'],
    listing: `function solve({ n, k }) {
  const primes = [];
  for (let x = 2; x <= n; x++) {
    let prime = true;
    for (let d = 2; d * d <= x; d++) {
      if (x % d === 0) {
        prime = false;
        break;
      }
    }
    if (prime) {
      primes.push(x);
    }
  }
  let count = 0;
  for (let i = 0; i + 1 < primes.length; i++) {
    const s = primes[i] + primes[i + 1] + 1;
    if (s <= n && primes.includes(s)) {
      count++;
    }
  }
  return count >= k;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list of the primes found so far.', 'Neighbouring primes are next to each other in this list, and sums are looked up in it.', 'Numbers are pushed in increasing order, so the list stays sorted.', 'A boolean table indexed by number would make lookups O(1); the list keeps this version plain.', 'Collecting items that pass a test.'),
      N(3, 'Visits every candidate x from 2 to n.', 'Every prime up to n is needed, both as a neighbour and as a possible sum.', 'x counts up by one.', 'Skipping even numbers above 2 halves the work at the cost of a special case.', 'Scanning a range of candidates.'),
      N(4, 'Assumes x is prime until a divisor shows otherwise.', 'Only finding a divisor can prove x is composite.', 'A boolean flag set to true.', 'A helper function returning early would avoid the flag.', 'A flag cleared by a counterexample.'),
      N(5, 'Tries divisors d from 2 while d squared is at most x.', 'If x has a divisor, it has one no bigger than its square root.', 'd * d <= x avoids computing a square root.', 'Trying every d below x is correct but much slower.', 'Trial division up to the square root.'),
      N(6, 'Checks whether d divides x exactly.', 'One exact divisor makes x composite.', 'The remainder x % d is 0 for a divisor.', 'Checking only prime d would need the list, which is not complete yet for larger d.', 'The divisibility test of trial division.'),
      N(7, 'Marks x as not prime.', 'A divisor between 2 and the square root was found.', 'The flag becomes false.', 'Returning straight away is not possible inside one solve without a helper.', 'Clearing a flag on a counterexample.'),
      N(8, 'Stops trying more divisors.', 'One divisor is proof enough; more tests would be wasted.', 'break leaves the inner loop only.', 'Letting the loop finish gives the same answer more slowly.', 'Leaving a search early once it is decided.'),
      N(11, 'Checks whether x survived every divisor test.', 'Only primes go into the list.', 'Reads the prime flag left by the divisor loop.', 'Pushing every x and filtering later wastes space.', 'Acting on the result of a test.'),
      N(12, 'Adds x to the list of primes.', 'It may be a neighbour in a pair and a sum to look up.', 'push keeps the list in increasing order.', 'unshift would reverse the order and break the neighbour pairs.', 'Building a sorted list by appending in order.'),
      N(15, 'Starts the count of special primes at 0.', 'Each neighbouring pair whose sum plus one is a prime up to n adds one.', 'A plain counter.', 'Collecting the special primes themselves would also allow printing them.', 'Counting matches.'),
      N(16, 'Visits each pair of neighbouring primes, primes[i] and primes[i + 1].', 'Neighbouring means no prime lies between them, which is exactly adjacent list entries.', 'i stops one before the end so i + 1 is valid.', 'Starting a pair at every prime and searching for the next prime repeats work.', 'Walking adjacent pairs of a sorted list.'),
      N(17, 'Forms the candidate s = p + q + 1.', 'A special prime is one more than the sum of two neighbouring primes.', 'Adds the two list entries and 1.', 'Writing the sum inside the condition would hide its value from the trace.', 'Computing a candidate before testing it.'),
      N(18, 'Checks that s is at most n and is in the prime list.', 'Only primes from 2 to n are counted.', 'includes scans the list, O(number of primes).', 'A boolean table would answer in O(1); that is what the sieve version uses.', 'Membership test in a list.'),
      N(19, 'Counts s as a special prime.', 'Different pairs give different sums, so no prime is counted twice.', 'count grows by one.', 'Using a Set of sums would guard against duplicates that cannot happen here.', 'Incrementing a counter.'),
      N(22, 'Returns whether at least k special primes were found.', 'The question is a yes/no threshold, not the count.', 'count >= k is true or false.', 'Stopping as soon as count reaches k also works and can finish earlier.', 'Turning a count into a threshold answer.'),
    ],
    complexity: { time: 'O(n√n + P²)', space: 'O(P)', reason: 'Each of n numbers tries up to √n divisors; the P primes up to n form P - 1 pairs, each looked up in a list of P. The list holds P numbers.' },
  },
  optimal: {
    name: 'Sieve of Eratosthenes, then one walk over neighbouring primes',
    idea: 'Cross out the multiples of each prime p from p² upwards; what survives is prime, with an O(1) table lookup. Then walk the primes in order holding the previous prime; each new prime q gives the candidate prev + q + 1. Sums only grow, so stop as soon as one passes n.',
    watch: ['isPrime', 'p', 'm', 'count', 'prev', 'q', 's'],
    pic(v, input) {
      const table = Array.isArray(v['isPrime']) ? (v['isPrime'] as boolean[]) : [];
      return sieveOf(input.n, (x) => (table[x] === true ? 'prime' : table[x] === false ? 'composite' : 'unknown'), typeof v['q'] === 'number' ? v['q'] : v['p'], typeof v['s'] === 'number' ? v['s'] : v['m']);
    },
    listing: `function solve({ n, k }) {
  const isPrime = new Array(n + 1).fill(true);
  isPrime[0] = false;
  isPrime[1] = false;
  for (let p = 2; p * p <= n; p++) {
    if (isPrime[p]) {
      for (let m = p * p; m <= n; m += p) {
        isPrime[m] = false;
      }
    }
  }
  let count = 0;
  let prev = 2;
  for (let q = 3; q <= n; q++) {
    if (isPrime[q]) {
      const s = prev + q + 1;
      if (s > n) {
        break;
      }
      if (isPrime[s]) {
        count++;
      }
      prev = q;
    }
  }
  return count >= k;
}`,
    notes: [
      header,
      N(2, 'Creates a table isPrime[0..n], every entry true to begin with.', 'The sieve works by crossing out; whatever is never crossed out is prime.', 'new Array(n + 1).fill(true) so index x answers "is x prime?".', 'A Uint8Array uses less memory for large n; a plain array prints better here.', 'Starting a sieve with every number a candidate.'),
      N(3, 'Marks 0 as not prime.', '0 is divisible by everything and is never a prime.', 'A direct assignment.', 'Leaving it would not matter for this problem, but the table would lie.', 'Fixing the special small cases of a sieve.'),
      N(4, 'Marks 1 as not prime.', 'By definition 1 is not a prime.', 'A direct assignment.', 'Starting the outer loop at 2 never reaches 1, so it must be set by hand.', 'Fixing the special small cases of a sieve.'),
      N(5, 'Visits p from 2 while p squared is at most n.', 'A composite up to n always has a prime factor no bigger than √n.', 'p * p <= n bounds the loop without a square root.', 'Running p to n is correct but does useless passes.', 'The outer loop of the sieve of Eratosthenes.'),
      N(6, 'Checks whether p is still marked prime.', 'Only primes need their multiples crossed out; a composite\'s multiples are already crossed out by its factors.', 'Reads the table entry.', 'Crossing out for every p gives the same table with more work.', 'Skipping composites in a sieve.'),
      N(7, 'Visits the multiples of p from p squared upwards.', 'Smaller multiples k·p with k < p were crossed out by the smaller factor k.', 'm starts at p * p and grows by p.', 'Starting at 2 * p is correct but repeats crossings.', 'The inner loop of the sieve.'),
      N(8, 'Crosses out m as composite.', 'm is a multiple of p bigger than p, so it is not prime.', 'Sets the table entry to false.', 'Counting how often m is crossed would give the number of prime factors instead.', 'Marking composites in a sieve.'),
      N(12, 'Starts the count of special primes at 0.', 'Each neighbouring pair whose sum plus one is a prime up to n adds one.', 'A plain counter.', 'Returning true as soon as count reaches k would also work.', 'Counting matches.'),
      N(13, 'Remembers 2 as the previous prime.', '2 is the smallest prime, so the first pair is (2, next prime).', 'prev always holds the prime just before q.', 'Collecting all primes into a list first and pairing them is the brute-force shape.', 'Keeping the previous item while walking a sequence.'),
      N(14, 'Visits q from 3 to n, looking for the next prime.', 'Every prime after 2 closes a neighbouring pair with prev.', 'q counts up by one; the table tells which q are prime.', 'Stepping q by 2 skips even numbers but needs care for the pair (2, 3).', 'Walking primes in order using a sieve table.'),
      N(15, 'Checks whether q is prime.', 'Only primes form neighbouring pairs.', 'An O(1) table lookup.', 'Trial division here would undo the point of the sieve.', 'Filtering a scan with a precomputed table.'),
      N(16, 'Forms s = prev + q + 1 for this neighbouring pair.', 'This is the only number this pair can make special.', 'Adds the two primes and 1.', 'Writing the sum inside the next condition would hide it from the trace.', 'Computing a candidate before testing it.'),
      N(17, 'Checks whether the sum has passed n.', 'Later pairs only have larger primes, so their sums are larger too.', 'Compares s with n.', 'Checking s <= n on every pair without stopping gives the same count, more slowly.', 'Stopping a monotone scan early.'),
      N(18, 'Stops the walk over q for good.', 'No later pair can give a special prime up to n.', 'break leaves the loop over q.', 'Continuing would also index past the table end for s.', 'Ending a monotone search.'),
      N(20, 'Checks whether the sum s is prime.', 'Only a prime s counts as special.', 'An O(1) table lookup; s <= n is guaranteed here.', 'A list includes would cost O(P) per pair.', 'Membership by table lookup.'),
      N(21, 'Counts s as a special prime.', 'Each pair gives a different sum, so no prime is counted twice.', 'count grows by one.', 'Recording s in a list would let the special primes be shown.', 'Incrementing a counter.'),
      N(23, 'Moves prev up to q.', 'q is the previous prime for the next pair.', 'A plain assignment.', 'Forgetting it would pair every prime with 2.', 'Sliding a pair window along a sequence.'),
      N(26, 'Returns whether at least k special primes were found.', 'The answer is a yes/no threshold.', 'count >= k is true or false; with k = 0 it is always true.', 'Returning count would answer a different question.', 'Turning a count into a threshold answer.'),
    ],
    complexity: { time: 'O(n log log n)', space: 'O(n)', reason: 'The sieve crosses out about n log log n entries; the walk over q is O(n). The table holds n + 1 booleans.' },
  },
  teaching: {
    statement: 'Call a prime x special when x = p + q + 1 for two neighbouring primes p < q, meaning no prime lies strictly between p and q. Given n and k, decide whether there are at least k special primes between 2 and n.',
    inputFormat: 'n: the upper bound (inclusive). k: how many special primes are needed.',
    outputFormat: 'true if at least k special primes are at most n, otherwise false.',
    intuition: 'Neighbouring primes are just consecutive entries in the list of primes. Each pair makes one candidate, p + q + 1, and the candidates only grow. So: get all primes up to n quickly (a sieve), then walk consecutive pairs, test each candidate with a table lookup, and stop once candidates pass n.',
    bruteForce: 'Trial-divide every number up to n, keep a prime list, then look up each pair\'s sum in the list: about O(n√n) plus O(P²).',
    optimal: 'Sieve of Eratosthenes, then one walk over consecutive primes with an early stop: O(n log log n) time, O(n) memory.',
    edgeCases: ['k = 0: zero special primes are always enough, so the answer is true for every n.', 'n = 2: there is no pair whose sum fits, so the answer is true only for k = 0.', 'Small n such as 12: the first special prime is 13 (5 + 7 + 1), so none fit.', 'Pairs like (2, 3) give 6 and (11, 13) give 25: not every pair yields a prime.'],
    mistakes: ['Pairing any two primes instead of neighbouring ones.', 'Forgetting the + 1.', 'Counting primes above n, or reading the sieve past index n.', 'Starting the inner sieve loop at 2p and then thinking that is required, or forgetting to mark 0 and 1.'],
    hints: ['In the sorted list of primes, what does "no prime between them" mean for their positions?', 'If p + q + 1 is already bigger than n, can a later pair give a smaller sum?'],
    interview: 'Restate "neighbouring" as consecutive in the prime list. Build a sieve, walk consecutive primes with an early stop, and mention that k = 0 is always true. The sieve is the reusable piece.',
  },
  examples: [
    { name: 'Enough special primes', raw: { n: '45', k: '3' }, why: 'Up to 45 the pairs give 13, 19, 31, 37 and 43, so at least 3 is reached.' },
    { name: 'Walk stops early', raw: { n: '60', k: '7' }, why: 'The pair (29, 31) gives 61 > 60 and stops the walk with six special primes, fewer than 7.' },
    { name: 'None small enough', raw: { n: '12', k: '1' }, why: 'The first special prime is 13, so up to 12 there are none.' },
    { name: 'k = 0, n = 2', raw: { n: '2', k: '0' }, why: 'The smallest inputs: no pairs at all, yet zero special primes is enough.' },
  ],
  generate(rand) {
    const n = rand() < 0.85 ? randInt(rand, 2, 30) : randInt(rand, 31, 60);
    const k = rand() < 0.2 ? 0 : randInt(rand, 0, 8);
    return { n: S(n), k: S(k) };
  },
});
