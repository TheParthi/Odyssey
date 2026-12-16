import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly n: number;
  readonly m: number;
}

const MAX_N = 12;
const MAX_M = 6;

const header = solveNote(
  'returns the fewest primes, taken from the first m primes with repeats allowed, that add up to exactly n (or -1)',
  'n, the target sum, and m, how many of the smallest primes may be used',
  'A plain function is enough: two numbers go in and one number comes out.',
  'Making an amount with the fewest pieces from a fixed set of sizes: coins, stamps, packs.',
);

const PRIME_NOTES = (from: number) => [
  N(from, 'Starts an empty list for the allowed primes.', 'The problem only allows the first m primes, so they have to be found first.', 'An empty array that fills up to length m.', 'A hard-coded table of primes would hide where they come from.', 'Building the "coin" set before a coin-change search.'),
  N(from + 1, 'Starts the candidate number x at 2, the smallest prime.', 'Numbers are tested one by one from the smallest prime upwards.', 'x grows by one after every single test.', 'Starting at 1 would wrongly need a special case, since 1 is not prime.', 'Scanning candidates in order.'),
  N(from + 2, 'Keeps testing candidates until m primes have been found.', 'Exactly the first m primes are allowed, no more.', 'The loop stops as soon as primes has length m.', 'A sieve up to a fixed bound also works when m is large.', 'Collecting the first m items that pass a test.'),
  N(from + 3, 'Assumes x is prime until a divisor shows up.', 'A number is prime when no smaller number from 2 up divides it.', 'A flag that the divisor loop may switch off.', 'Calling a helper isPrime(x) would hide the loop.', 'Proving something by failing to find a counter-example.'),
  N(from + 4, 'Tries each divisor d from 2 while d · d is at most x.', 'Any factor pair of x has one member no bigger than its square root.', 'd * d <= x stops at the square root without calling Math.sqrt.', 'Trying every d below x is correct but slower.', 'Trial division for primality.'),
  N(from + 5, 'Checks whether d divides x evenly.', 'A divisor means x is not prime.', 'x % d is 0 exactly when d divides x.', 'Stopping right away with break would save a few steps.', 'Testing divisibility.'),
  N(from + 6, 'Marks x as not prime.', 'A divisor was found, so x is composite.', 'Sets the flag to false; it never turns back to true for this x.', 'Returning early from a helper function does the same.', 'Recording a counter-example.'),
  N(from + 9, 'Checks whether x survived every divisor test.', 'Only primes may join the allowed list.', 'The flag is still true when nothing divided x.', 'Pushing first and popping later would be clumsier.', 'Acting on the result of a test.'),
  N(from + 10, 'Adds x to the allowed primes.', 'x is prime and fewer than m primes have been found so far.', 'push appends it, so the list stays in increasing order.', 'Using a Set would lose the order, which the search does not need but the picture does.', 'Filling the list of pieces.'),
  N(from + 12, 'Moves on to the next candidate number.', 'The next prime, if needed, is larger than x.', 'x grows by one with x++.', 'Skipping even numbers after 2 is a speed-up not needed here.', 'Advancing a scan.'),
];

const PRIME_LINES = `  const primes = [];
  let x = 2;
  while (primes.length < m) {
    let isPrime = true;
    for (let d = 2; d * d <= x; d++) {
      if (x % d === 0) {
        isPrime = false;
      }
    }
    if (isPrime) {
      primes.push(x);
    }
    x++;
  }`;

function draw(v: Vars, input: In): Viz {
  const table = Array.isArray(v['dp']) ? (v['dp'] as unknown[]) : Array.isArray(v['memo']) ? (v['memo'] as unknown[]) : null;
  if (table !== null) {
    const at = typeof v['a'] === 'number' ? v['a'] : typeof v['rest'] === 'number' ? v['rest'] : -1;
    const values = table.map((x) => (typeof x === 'number' && Number.isFinite(x) ? x : -1));
    const marks: Record<string, number> = {};
    if (at >= 0 && at <= input.n) marks['sum'] = at;
    const settled = values.flatMap((x, k) => (x >= 0 ? [k] : []));
    return arrayViz(values, { marks, highlight: Object.values(marks), settled });
  }
  const primes = Array.isArray(v['primes']) ? (v['primes'] as number[]) : [];
  const marks: Record<string, number> = {};
  const p = typeof v['p'] === 'number' ? primes.indexOf(v['p']) : -1;
  if (p >= 0) marks['p'] = p;
  return arrayViz(primes, { marks, highlight: Object.values(marks) });
}

export const minimumPrimes = problem<In, number>({
  id: 'minimum-primes',
  title: 'Minimum Primes',
  source: restCredit(510, 'Minimum Primes', [tufPage('minimum-primes', 'Minimum Primes')]),
  family: 'dp',
  catalogueIds: ['t0510'],
  fields: [
    { name: 'n', label: 'Target sum n', hint: `A whole number from 1 to ${S(MAX_N)}.` },
    { name: 'm', label: 'How many primes m', hint: `A whole number from 1 to ${S(MAX_M)}: the first m primes (2, 3, 5, 7, 11, 13) may be used.` },
  ],
  limits: `n from 1 to ${S(MAX_N)}, m from 1 to ${S(MAX_M)}. (The original allows both up to 1000; these keep the plain recursion inside the step budget.) In the table pictures, -1 means "not known yet" or "cannot be made".`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const m = intValue(raw['m'], 'm', 1, MAX_M);
    if (!m.ok) return m;
    return { ok: true, input: { n: n.input, m: m.input } };
  },
  oracle({ n, m }) {
    const sieve = new Array<boolean>(200).fill(true);
    const allowed: number[] = [];
    for (let q = 2; q < 200 && allowed.length < m; q++) {
      if (!sieve[q]) continue;
      allowed.push(q);
      for (let r = q * q; r < 200; r += q) sieve[r] = false;
    }
    const level = new Map<number, number>([[0, 0]]);
    let frontier = [0];
    while (frontier.length > 0) {
      const nextFrontier: number[] = [];
      for (const at of frontier) {
        for (const q of allowed) {
          const to = at + q;
          if (to <= n && !level.has(to)) {
            level.set(to, (level.get(at) ?? 0) + 1);
            nextFrontier.push(to);
          }
        }
      }
      frontier = nextFrontier;
    }
    return level.get(n) ?? -1;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Try every prime as the next piece',
    idea: 'To make rest, pick any allowed prime p no bigger than rest, make rest - p recursively, and keep the fewest pieces over all choices. Every ordered way of writing n as a sum of allowed primes is explored, which grows exponentially with n.',
    watch: ['primes', 'x', 'd', 'isPrime', 'rest', 'p', 'best', 'ans'],
    listing: `function solve({ n, m }) {
${PRIME_LINES}
  function fewest(rest) {
    if (rest === 0) {
      return 0;
    }
    let best = Infinity;
    for (const p of primes) {
      if (p <= rest) {
        best = Math.min(best, 1 + fewest(rest - p));
      }
    }
    return best;
  }
  const ans = fewest(n);
  return ans === Infinity ? -1 : ans;
}`,
    notes: [
      header,
      ...PRIME_NOTES(2),
      N(16, 'Declares fewest(rest): the fewest allowed primes adding up to exactly rest.', 'The smaller question "make what is left" has the same shape as the whole problem.', 'One parameter, the amount still to be made; Infinity means it cannot be made.', 'Passing the pieces chosen so far would only be needed to print them.', 'The usual recursion of a coin-change search.'),
      N(17, 'Checks whether nothing is left to make.', 'An amount of 0 is already made, with no pieces.', 'rest equal to 0 ends this path.', 'Stopping at rest < 2 would forget that 1 cannot be made.', 'The base case of a coin-change recursion.'),
      N(18, 'Returns 0 pieces for an amount of 0.', 'The callers add one piece for each prime they took.', 'A plain zero keeps the counts right.', 'Returning 1 would count a piece that was never taken.', 'The neutral value at the end of a path.'),
      N(20, 'Starts best at Infinity: "cannot be made yet".', 'If no prime fits, Infinity tells the caller this amount is impossible.', 'Infinity loses every Math.min.', 'Using -1 for "impossible" would need extra checks before every Math.min.', 'A running minimum with a sentinel that doubles as "impossible".'),
      N(21, 'Tries each allowed prime p as the next piece.', 'Any of them could be part of the best sum.', 'Walks the primes list in increasing order.', 'Trying only the largest prime first (greedy) can miss the answer.', 'Branching over every choice of piece.'),
      N(22, 'Checks that p is not bigger than what is left.', 'A piece bigger than rest would overshoot the target.', 'p <= rest keeps rest - p at 0 or more.', 'Letting rest go negative and returning Infinity there also works, with more calls.', 'Pruning a choice that cannot fit.'),
      N(23, 'Counts one piece for p plus the fewest pieces for the rest, keeping the smaller count.', 'Taking p leaves rest - p to make.', '1 + fewest(rest - p); Infinity + 1 stays Infinity for impossible rests.', 'Collecting all counts in a list first would use more memory.', 'The core step of a minimum-pieces recursion.'),
      N(26, 'Returns the fewest pieces for rest (Infinity if impossible).', 'Every prime has been tried as the next piece.', 'best holds the minimum.', 'Returning -1 here would break the + 1 in the caller.', 'Ending a recursive step with its best value.'),
      N(28, 'Asks for the fewest pieces for the whole target n.', 'This is the question being asked.', 'Stores the result in ans.', 'Returning fewest(n) directly would need the -1 conversion inside.', 'Kicking off the recursion.'),
      N(29, 'Returns the count, or -1 when n cannot be made.', 'The problem asks for -1 when no sum of allowed primes equals n.', 'Infinity is turned into -1; any finite count is returned as it is.', 'Throwing an error for "impossible" is not what the problem asks.', 'Turning an internal sentinel into the required output.'),
    ],
    complexity: { time: 'O(m^(n/2))', space: 'O(n)', reason: 'Every piece is at least 2, so a path has at most n/2 pieces and each step branches over up to m primes; the call stack is at most n/2 deep.' },
  },
  better: {
    name: 'Same recursion, remembering each amount',
    idea: 'fewest(rest) depends only on rest, and rest can only be 0 to n. Store each amount\'s answer the first time it is worked out and hand it back on every later call, so each amount is solved once.',
    watch: ['primes', 'x', 'd', 'isPrime', 'memo', 'rest', 'p', 'best', 'ans'],
    listing: `function solve({ n, m }) {
${PRIME_LINES}
  const memo = new Array(n + 1).fill(null);
  function fewest(rest) {
    if (rest === 0) {
      return 0;
    }
    if (memo[rest] !== null) {
      return memo[rest];
    }
    let best = Infinity;
    for (const p of primes) {
      if (p <= rest) {
        best = Math.min(best, 1 + fewest(rest - p));
      }
    }
    memo[rest] = best;
    return best;
  }
  const ans = fewest(n);
  return ans === Infinity ? -1 : ans;
}`,
    notes: [
      header,
      ...PRIME_NOTES(2),
      N(16, 'Makes a memo slot for every amount from 0 to n, all empty.', 'Each amount\'s answer only needs to be worked out once.', 'null means "not solved yet"; Infinity will mean "solved, impossible".', 'A Map from amount to answer would also work.', 'Top-down dynamic programming over amounts.'),
      N(17, 'Declares fewest(rest): the fewest allowed primes adding up to exactly rest.', 'Same question as the plain recursion; only the caching is new.', 'One parameter, the amount still to be made.', 'Adding the prime index as a parameter would count combinations instead.', 'Any recursion whose calls repeat with the same argument.'),
      N(18, 'Checks whether nothing is left to make.', 'An amount of 0 needs no pieces.', 'rest equal to 0 ends the path.', 'Storing memo[0] = 0 up front would also work.', 'The base case of a coin-change recursion.'),
      N(19, 'Returns 0 pieces for an amount of 0.', 'The callers add one piece per prime taken.', 'A plain zero, so the counts stay right.', 'Returning 1 would count a piece never taken.', 'The neutral value at the end of a path.'),
      N(21, 'Checks whether this amount was already solved.', 'Many paths reach the same amount, e.g. 2 + 3 and 3 + 2.', 'Anything other than null is a finished answer, Infinity included.', 'Using -1 as the marker would clash with nothing here but reads less clearly.', 'The cache lookup of memoised recursion.'),
      N(22, 'Returns the stored answer without searching again.', 'The amount\'s whole subtree was explored once already.', 'Reads memo[rest] straight back.', 'Recomputing gives the same number, only slower.', 'A cache hit in memoised recursion.'),
      N(24, 'Starts best at Infinity: "cannot be made yet".', 'If no prime fits, Infinity marks the amount as impossible.', 'Infinity loses every Math.min.', 'Using -1 would need extra checks before Math.min.', 'A running minimum with a sentinel.'),
      N(25, 'Tries each allowed prime p as the next piece.', 'Any of them could be in the best sum.', 'Walks the primes in increasing order.', 'Greedy "largest prime first" can miss the answer.', 'Branching over every piece.'),
      N(26, 'Checks that p is not bigger than what is left.', 'A bigger piece would overshoot.', 'p <= rest keeps rest - p non-negative, so memo indices stay valid.', 'Allowing negative rest would need a guard before reading memo.', 'Pruning a choice that cannot fit.'),
      N(27, 'Counts one piece for p plus the fewest for the rest, keeping the smaller.', 'Taking p leaves rest - p to make; that call may now be a cache hit.', '1 + fewest(rest - p); Infinity + 1 stays Infinity.', 'Storing every candidate first would waste memory.', 'The core step of a minimum-pieces recursion.'),
      N(30, 'Saves the answer for this amount.', 'Every later request for rest can return at once.', 'Writes best (possibly Infinity) into memo[rest].', 'Saving before the loop ends would store a half-finished minimum.', 'Filling the cache after a state is solved.'),
      N(31, 'Returns the fewest pieces for rest.', 'The caller adds one for its own piece.', 'best holds the minimum over all primes.', 'Returning memo[rest] is the same value.', 'Ending a memoised call.'),
      N(33, 'Asks for the fewest pieces for the whole target n.', 'This is the question being asked.', 'Stores the result in ans.', 'Returning fewest(n) directly would need the -1 conversion inside.', 'Kicking off top-down dynamic programming.'),
      N(34, 'Returns the count, or -1 when n cannot be made.', 'The problem asks for -1 in the impossible case.', 'Infinity becomes -1; a finite count is returned unchanged.', 'Throwing would not match the required output.', 'Turning a sentinel into the required output.'),
    ],
    complexity: { time: 'O(n · m)', space: 'O(n)', reason: 'Each of the n amounts is solved once and tries all m primes; the memo array and the call stack are O(n). Finding the primes adds a little on top.' },
  },
  optimal: {
    name: 'Bottom-up table of amounts',
    idea: 'dp[a] is the fewest allowed primes summing to a. dp[0] = 0, and every amount a takes the best of dp[a - p] + 1 over the primes p that fit. Filling a from 1 up to n means every smaller amount is ready when it is needed.',
    watch: ['primes', 'x', 'd', 'isPrime', 'dp', 'a', 'p'],
    listing: `function solve({ n, m }) {
${PRIME_LINES}
  const dp = new Array(n + 1).fill(Infinity);
  dp[0] = 0;
  for (let a = 1; a <= n; a++) {
    for (const p of primes) {
      if (p <= a && dp[a - p] + 1 < dp[a]) {
        dp[a] = dp[a - p] + 1;
      }
    }
  }
  return dp[n] === Infinity ? -1 : dp[n];
}`,
    notes: [
      header,
      ...PRIME_NOTES(2),
      N(16, 'Makes a table of answers for amounts 0 to n, all "impossible" for now.', 'Every amount up to n may be needed on the way to n.', 'Infinity means no way to make that amount has been found.', 'Filling with -1 would need a special check before every comparison.', 'Bottom-up dynamic programming over amounts.'),
      N(17, 'Sets the answer for amount 0 to 0 pieces.', 'Making nothing needs nothing; every other amount builds on it.', 'A single assignment seeds the table.', 'Starting from the primes themselves (dp[p] = 1) also works but needs more lines.', 'Seeding the base case of a table.'),
      N(18, 'Works out each amount a from 1 up to n.', 'dp[a] only reads smaller amounts, which are already final.', 'a counts upwards.', 'Going downwards would read amounts not yet filled.', 'Filling a table in dependency order.'),
      N(19, 'Tries each allowed prime p as the last piece of amount a.', 'Whatever the best sum is, it ends with some allowed prime.', 'Walks the primes in increasing order.', 'Looping primes outside and amounts inside also works for "fewest pieces".', 'The inner loop of unbounded coin change.'),
      N(20, 'Checks that p fits and that using it beats the current best for a.', 'Only a piece no bigger than a can be last, and only a smaller count improves dp[a].', 'p <= a guards the index; Infinity + 1 is never smaller, so impossible amounts never win.', 'Math.min in one line is the same, but this shows when an update happens.', 'Relaxing one table cell.'),
      N(21, 'Records the better count for amount a.', 'The fewest pieces for a - p, plus p itself, is the new best for a.', 'dp[a - p] + 1 overwrites the old value.', 'Storing which p was used would let the sum be printed.', 'Updating a cell of a dynamic-programming table.'),
      N(25, 'Returns the count for n, or -1 when it stayed impossible.', 'The table is complete, so dp[n] is final.', 'Infinity becomes -1; any finite count is returned.', 'Returning dp[n] alone would print Infinity.', 'Reading the answer off a finished table.'),
    ],
    complexity: { time: 'O(n · m)', space: 'O(n)', reason: 'For each of the n amounts every one of the m primes is tried once; the table holds n + 1 numbers. Finding the first m primes by trial division costs a little extra.' },
  },
  teaching: {
    statement: 'You may use only the first m prime numbers (2, 3, 5, 7, …), each as many times as you like. Using as few of them as possible, make a sum equal to exactly n. Return how many you used, or -1 if n cannot be made from them at all.',
    inputFormat: 'n: the target sum, a positive whole number. m: how many of the smallest primes are allowed, a positive whole number.',
    outputFormat: 'One whole number: the fewest primes adding up to n, or -1 when no such sum exists.',
    intuition: 'This is coin change with primes as coins. The best way to make a ends with some prime p, and the part before it must itself be the best way to make a - p. So the answer for a is 1 + the smallest answer among a - p.',
    bruteForce: 'Recursively try every allowed prime as the next piece and keep the fewest pieces. Without memory the same amounts are solved again and again: exponential in n.',
    optimal: 'Fill a table dp[0..n] from small to large: dp[a] = 1 + min dp[a - p] over primes p ≤ a. O(n · m) time, O(n) memory.',
    edgeCases: ['n = 1: no prime is that small, so the answer is -1.', 'm = 1: only 2 is allowed, so odd n is impossible and even n needs n / 2 pieces.', 'n itself among the allowed primes: the answer is 1.', 'Larger m never makes the answer worse, since it only adds choices.'],
    mistakes: ['Greedily taking the largest prime that fits: with 2 and 3 allowed and n = 4, greedy takes 3 and is stuck with 1, although 2 + 2 works.', 'Treating 1 as a prime.', 'Returning Infinity (or a huge number) instead of -1 when n cannot be made.'],
    hints: ['Have you seen "fewest coins to make an amount"? Which part of this problem are the coins?', 'What is the last prime in the best sum, and what must be true of everything before it?'],
    interview: 'Recognise unbounded coin change, list the first m primes (trial division or a sieve), then give the O(n · m) table. Mention the -1 case and that greedy is not safe in general.',
  },
  examples: [
    { name: 'Needs a mix of primes', raw: { n: '12', m: '3' }, why: 'With 2, 3 and 5 the best is 5 + 5 + 2 = three pieces; the trace shows smaller amounts being reused.' },
    { name: 'Only 2 allowed, odd target', raw: { n: '9', m: '1' }, why: 'Every sum of 2s is even, so 9 cannot be made and the answer is -1.' },
    { name: 'Target 1', raw: { n: '1', m: '4' }, why: 'The smallest input: no prime is as small as 1, so the answer is -1.' },
    { name: 'Target is an allowed prime', raw: { n: '11', m: '5' }, why: '11 is the fifth prime, so a single piece is enough.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const m = randInt(rand, 1, MAX_M);
    return { n: S(n), m: S(m) };
  },
});
