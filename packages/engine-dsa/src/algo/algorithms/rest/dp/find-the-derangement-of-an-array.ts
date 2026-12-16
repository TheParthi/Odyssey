import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly n: number;
}

const MAX_N = 12;
const MOD = 1000000007;

const header = solveNote(
  'returns how many orderings of 1..n leave no number in its own position, modulo 1,000,000,007',
  'n',
  'A plain function is enough: one number goes in and one count comes out.',
  'Counting arrangements where nothing may stay where it started, such as a gift swap.',
);

export const findTheDerangementOfAnArray = problem<In, number>({
  id: 'find-the-derangement-of-an-array',
  title: 'Find the Derangement of An Array',
  source: restCredit(478, 'Find the Derangement of An Array', [
    tufPage('find-the-derangement-of-an-array', 'Find the Derangement of An Array'),
    doocs(634, 'Find the Derangement of An Array'),
    leetcode('find-the-derangement-of-an-array', 634, 'Find the Derangement of An Array'),
  ]),
  family: 'dp',
  catalogueIds: ['t0478'],
  fields: [{ name: 'n', label: 'n', hint: `A whole number from 1 to ${S(MAX_N)}: the array holds 1, 2, …, n.` }],
  limits: `n from 1 to ${S(MAX_N)}. (The original allows n up to 100,000; ${S(MAX_N)} keeps the plain recursion's call tree within the step budget. The answer is taken modulo 1,000,000,007 as in the original.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    return n.ok ? { ok: true, input: { n: n.input } } : n;
  },
  oracle({ n }) {
    let fact = 1;
    for (let x = 2; x <= n; x++) fact *= x;
    let total = 0;
    let term = fact;
    for (let j = 0; j <= n; j++) {
      total += j % 2 === 0 ? term : -term;
      term = j + 1 <= n ? term / (j + 1) : 0;
    }
    return Math.round(total) % MOD;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['memo'])) {
      const memo = v['memo'] as number[];
      const m = typeof v['m'] === 'number' ? v['m'] : -1;
      return arrayViz(memo, { marks: m >= 0 && m < memo.length ? { m } : {}, highlight: m >= 0 && m < memo.length ? [m] : [], settled: memo.flatMap((x, k) => (x !== -1 ? [k] : [])) });
    }
    if (typeof v['prev1'] === 'number' && typeof v['prev2'] === 'number') {
      return arrayViz([v['prev2'], v['prev1']], { marks: { 'D(m-2)': 0, 'D(m-1)': 1 }, highlight: [1] });
    }
    const sizes = Array.from({ length: input.n }, (_, k) => k + 1);
    const m = typeof v['m'] === 'number' ? v['m'] - 1 : -1;
    return arrayViz(sizes, { marks: m >= 0 ? { m } : {}, highlight: m >= 0 ? [m] : [] });
  },
  brute: {
    name: 'Plain recursion on the derangement recurrence',
    idea: 'Look at where element 1 goes, say position p (n - 1 choices). Either p goes to position 1 (a swap, leaving m - 2 elements to derange) or it does not (then p acts like a fresh element with a forbidden spot, leaving m - 1 to derange). So D(m) = (m - 1)(D(m - 1) + D(m - 2)), called recursively with no memory.',
    watch: ['m'],
    listing: `function solve({ n }) {
  const MOD = 1000000007;
  function d(m) {
    if (m === 1) {
      return 0;
    }
    if (m === 2) {
      return 1;
    }
    return ((m - 1) * ((d(m - 1) + d(m - 2)) % MOD)) % MOD;
  }
  return d(n);
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'The real counts grow like n!/e and overflow quickly, so the answer is reported modulo this prime.', 'A constant used by every reduction below.', 'Writing the number inline three times invites typos.', 'Counting problems with huge answers.'),
      N(3, 'Declares d(m): the number of derangements of m elements.', 'The count for m depends only on the counts for m - 1 and m - 2.', 'One parameter, the size of the group to derange.', 'Building the actual arrangements would cost m! time.', 'Recursion on a counting recurrence.'),
      N(4, 'Checks for a single element.', 'One element has nowhere else to go.', 'm === 1 is the smallest size.', 'Starting from D(0) = 1 also works but is less obvious to a reader.', 'The first base case of the recurrence.'),
      N(5, 'Returns 0: one element cannot be moved off its own spot.', 'There is no valid arrangement of size 1.', 'A constant base value.', 'Returning 1 here would count the identity, which is not a derangement.', 'A base case that rules everything out.'),
      N(7, 'Checks for two elements.', 'Two elements have exactly one way: swap them.', 'm === 2 is the second base case.', 'Deriving it from D(1) and D(0) needs D(0) = 1 defined.', 'The second base case of a two-step recurrence.'),
      N(8, 'Returns 1: the swap is the only derangement of two.', 'Both elements leave their spots only by trading places.', 'A constant base value.', 'Returning 2 would count the identity too.', 'A base case of a two-step recurrence.'),
      N(10, 'Combines the two smaller counts: (m - 1) · (D(m - 1) + D(m - 2)).', 'Element 1 goes to one of m - 1 places; then either a swap (D(m - 2)) or not (D(m - 1)).', 'Both calls are made, added, reduced, multiplied by m - 1 and reduced again.', 'Without memory the same sizes are recomputed many times, like plain Fibonacci.', 'Applying a counting recurrence top-down.'),
      N(12, 'Asks for the count of the full size n.', 'That is the question.', 'd(n) unfolds the whole recursion tree.', 'Calling d for every size up to n first would be the bottom-up idea.', 'Kicking off a recursion.'),
    ],
    complexity: { time: 'O(φⁿ)', space: 'O(n)', reason: 'Each call makes two calls on sizes one and two smaller, like Fibonacci, so about 1.6ⁿ calls happen; the stack is n deep.' },
  },
  better: {
    name: 'Same recursion with a memo table',
    idea: 'd(m) is asked for again and again with the same m. Keep a table of answers by size; the first call for a size computes it, every later call reads it. Only n different sizes exist, so the work becomes linear.',
    watch: ['m', 'memo'],
    listing: `function solve({ n }) {
  const MOD = 1000000007;
  const memo = new Array(n + 1).fill(-1);
  function d(m) {
    if (m === 1) {
      return 0;
    }
    if (m === 2) {
      return 1;
    }
    if (memo[m] !== -1) {
      return memo[m];
    }
    memo[m] = ((m - 1) * ((d(m - 1) + d(m - 2)) % MOD)) % MOD;
    return memo[m];
  }
  return d(n);
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Counts are reported modulo this prime to keep them small.', 'A constant used by every reduction.', 'Inline literals repeated in several places invite typos.', 'Counting problems with huge answers.'),
      N(3, 'Makes the memo table, one slot per size, all -1.', 'Each size needs a place for its answer; -1 means "not computed yet".', 'new Array(n + 1).fill(-1) so slot m holds D(m).', 'Using 0 as the marker would clash with D(1) = 0.', 'Top-down dynamic programming over a single integer.'),
      N(4, 'Declares d(m): the derangement count of m elements.', 'Same recurrence as the plain version; only caching is added.', 'One parameter, the size.', 'Changing the meaning of m would break the table.', 'A recursion whose calls repeat.'),
      N(5, 'Checks for a single element.', 'Size 1 has no derangement.', 'm === 1 ends the recursion.', 'Storing base cases in the table is possible but unnecessary.', 'A base case of the recurrence.'),
      N(6, 'Returns 0 for size 1.', 'One element cannot leave its spot.', 'A constant base value for this size.', 'Returning 1 would count the identity.', 'A base case that rules everything out.'),
      N(8, 'Checks for two elements.', 'Size 2 has exactly the swap.', 'm === 2 is the second base case.', 'Defining D(0) = 1 instead would also seed the recurrence.', 'A base case of the recurrence.'),
      N(9, 'Returns 1 for size 2.', 'Only the swap moves both elements.', 'A constant base value for this size.', 'Returning 2 would count the identity.', 'A base case of a two-step recurrence.'),
      N(11, 'Checks whether this size is already in the table.', 'A second call for the same size can skip all its work.', 'Any value other than -1 is a finished answer.', 'A Map would work too, but sizes are small integers, ideal as indices.', 'The cache lookup of memoised recursion.'),
      N(12, 'Returns the stored count.', 'It was computed once already and cannot change.', 'Reads the stored slot memo[m].', 'Recomputing would re-expand the whole subtree.', 'A cache hit in memoised recursion.'),
      N(14, 'Computes (m - 1) · (D(m - 1) + D(m - 2)) and stores it.', 'The first call for size m fills its slot for every later call.', 'The two calls are mostly cache hits after the first descent; each step is reduced modulo MOD.', 'Storing before computing is impossible; storing after is the rule.', 'Filling the cache with a recurrence.'),
      N(15, 'Returns the count for size m.', 'The caller combines it with its other term.', 'Reads the slot just filled.', 'Returning the expression directly would skip the store.', 'Ending a memoised call.'),
      N(17, 'Asks for the full size n.', 'That is the question.', 'd(n) fills the table down to the base cases.', 'Filling the table from small to large is the bottom-up version.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each size from 3 to n is computed once with constant work; the table and the call stack both hold O(n) entries.' },
  },
  optimal: {
    name: 'Bottom-up with two running values',
    idea: 'Start from D(0) = 1 and D(1) = 0 and apply D(m) = (m - 1)(D(m - 1) + D(m - 2)) for m = 2, 3, …, n. Each step only needs the two previous values, so two variables replace the table.',
    watch: ['m', 'cur', 'prev2', 'prev1'],
    listing: `function solve({ n }) {
  const MOD = 1000000007;
  let prev2 = 1;
  let prev1 = 0;
  for (let m = 2; m <= n; m++) {
    const cur = ((m - 1) * ((prev1 + prev2) % MOD)) % MOD;
    prev2 = prev1;
    prev1 = cur;
  }
  return prev1;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Every new value is reduced so it stays well inside exact integer range.', 'A constant used in the loop.', 'BigInt would avoid the modulus but the problem asks for it.', 'Counting problems with huge answers.'),
      N(3, 'Sets prev2 = D(0) = 1: the empty arrangement counts once.', 'With D(0) = 1 the recurrence gives D(2) = 1 · (0 + 1) = 1 correctly.', 'Plain assignment of the seed value.', 'Seeding with D(1) and D(2) instead needs a special case for n = 1.', 'Seeding a two-term recurrence.'),
      N(4, 'Sets prev1 = D(1) = 0.', 'One element cannot be deranged.', 'Plain assignment; it is also the answer when n = 1.', 'Any other start value would shift every later count.', 'Seeding a two-term recurrence.'),
      N(5, 'Builds sizes 2, 3, …, n in order.', 'Each size needs the two sizes before it, which are already known.', 'm runs from 2 to n; for n = 1 the loop does not run.', 'Top-down recursion reaches the same values in reverse.', 'Bottom-up dynamic programming over one index.'),
      N(6, 'Computes D(m) = (m - 1)(D(m - 1) + D(m - 2)) modulo MOD.', 'Element 1 picks one of m - 1 spots, then a swap or a chain decides the rest.', 'The sum is reduced first so the product stays exact (below 2^53 even for n = 100,000).', 'Reducing only at the end would overflow exact integers for large n.', 'One step of a modular recurrence.'),
      N(7, 'Shifts D(m - 1) into prev2.', 'For the next size, today\'s m - 1 becomes m - 2.', 'Must happen before prev1 is overwritten.', 'Destructuring [prev2, prev1] = [prev1, cur] does both shifts at once.', 'Rolling a two-value window forward.'),
      N(8, 'Stores D(m) in prev1.', 'It is the newest value the next step needs.', 'Plain assignment from cur.', 'Keeping a full array would allow printing every D(m) but costs O(n).', 'Rolling a two-value window forward.'),
      N(10, 'Returns D(n), the final count.', 'After the loop prev1 holds the count for size n.', 'For n = 1 it is still the seed 0.', 'Returning cur would fail for n = 1, where the loop never runs.', 'Reading the last value of a rolling recurrence.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One loop from 2 to n with constant work per size; only two previous values are kept.' },
  },
  teaching: {
    statement: 'An array holds 1, 2, …, n, each number at its own position. A derangement is a reordering where no number stays at its own position. Count the derangements of size n. The count grows very fast, so report it modulo 1,000,000,007.',
    inputFormat: 'n: one positive whole number, the size of the array.',
    outputFormat: 'One whole number: the number of derangements of n elements, modulo 1,000,000,007.',
    intuition: 'Follow element 1 to its new spot p (n - 1 choices). If p comes back to spot 1, those two have swapped and n - 2 elements remain. If not, p is now just another element with one forbidden spot, which is exactly a derangement of n - 1. Adding the two cases gives the recurrence.',
    bruteForce: 'Recurse on D(m) = (m - 1)(D(m - 1) + D(m - 2)) without memory: about 1.6ⁿ calls. (Listing every permutation would be even slower, n!.)',
    optimal: 'Run the recurrence from small sizes up, keeping only the last two values and reducing modulo 1,000,000,007 each step: O(n) time, O(1) memory.',
    edgeCases: ['n = 1 → 0: the only arrangement leaves 1 in place.', 'n = 2 → 1: only the swap works.', 'Large n → the true count is enormous, so reduce every step.'],
    mistakes: ['Seeding D(1) = 1 or D(0) = 0, which shifts every later value.', 'Multiplying before reducing the sum, so the product leaves the exact integer range at large n.', 'Counting the identity arrangement as a derangement.'],
    hints: ['Where can element 1 go, and what happens to the element it displaces?', 'Split on whether the displaced element moves into spot 1.'],
    interview: 'State the recurrence and justify it with the swap / no-swap split, mention the closed form n! · Σ(-1)^k / k! as a check, then code the O(1)-memory loop with the modulus applied at every step.',
  },
  examples: [
    { name: 'Size 5', raw: { n: '5' }, why: 'Big enough to show repeated sizes in the plain recursion and cache hits in the memo: D(5) = 44.' },
    { name: 'Single element', raw: { n: '1' }, why: 'The smallest case: no derangement exists, the answer is 0.' },
    { name: 'Two elements', raw: { n: '2' }, why: 'Only the swap works: 1.' },
    { name: 'Largest allowed', raw: { n: '12' }, why: 'The biggest size the call tree allows; the count is 176,214,841.' },
  ],
  generate(rand) {
    return { n: S(randInt(rand, 1, MAX_N)) };
  },
});
