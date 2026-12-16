import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly n: number;
  readonly k: number;
}

const MAX_N = 6;
const MOD = 1_000_000_007;

const header = solveNote(
  'returns how many ways n labelled candies can be shared among k identical bags with no bag left empty, modulo 1,000,000,007',
  'n (candies) and k (bags)',
  'A plain function is enough: two numbers come in and one count goes out.',
  'Counting ways to split labelled items into a fixed number of unlabelled non-empty groups (Stirling numbers of the second kind).',
);

function draw(v: Vars, input: In): Viz {
  if (Array.isArray(v['dp'])) {
    const marks: Record<string, number> = {};
    if (typeof v['j'] === 'number' && v['j'] >= 0 && v['j'] <= input.k) marks['j'] = v['j'];
    return arrayViz(v['dp'] as number[], { marks, highlight: Object.values(marks) });
  }
  if (Array.isArray(v['memo'])) {
    const memo = v['memo'] as number[][];
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    const j = typeof v['j'] === 'number' ? v['j'] : -1;
    const cells = memo.map((r) => r.map((x) => (x === -1 ? '·' : S(x))));
    return gridViz(cells, {
      rowLabels: memo.map((_, r) => `${S(r)} candies`),
      colLabels: (memo[0] ?? []).map((_, c) => `${S(c)} bags`),
      current: i >= 0 && i < memo.length && j >= 0 && j < (memo[0]?.length ?? 0) ? [i, j] : null,
      depsLabel: 'the (candies, bags) state being counted',
    });
  }
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] < input.n) marks['i'] = v['i'];
  return arrayViz(Array.from({ length: input.n }, (_, c) => c + 1), { marks, highlight: Object.values(marks) });
}

export const countWaysToDistributeCandies = problem<In, number>({
  id: 'count-ways-to-distribute-candies',
  title: 'Count Ways to Distribute Candies',
  source: restCredit(472, 'Count Ways to Distribute Candies', [
    tufPage('count-ways-to-distribute-candies', 'Count Ways to Distribute Candies'),
    doocs(1692, 'Count Ways to Distribute Candies'),
    leetcode('count-ways-to-distribute-candies', 1692, 'Count Ways to Distribute Candies'),
  ]),
  family: 'dp',
  catalogueIds: ['t0472'],
  fields: [
    { name: 'n', label: 'Candies n', hint: `A whole number from 1 to ${S(MAX_N)}: the candies, labelled 1 to n.` },
    { name: 'k', label: 'Bags k', hint: 'A whole number from 1 to n: the bags, which all look the same and must each get a candy.' },
  ],
  limits: `1 ≤ k ≤ n ≤ ${S(MAX_N)}. (The original allows n up to 1000, answer modulo 1,000,000,007; six candies keep the plain enumeration within the step budget.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const k = intValue(raw['k'], 'k', 1, n.input);
    if (!k.ok) return k;
    return { ok: true, input: { n: n.input, k: k.input } };
  },
  oracle({ n, k }) {
    let fact = 1;
    for (let t = 2; t <= k; t++) fact *= t;
    let sum = 0;
    let choose = 1;
    for (let t = 0; t <= k; t++) {
      sum += (t % 2 === 0 ? 1 : -1) * choose * (k - t) ** n;
      choose = (choose * (k - t)) / (t + 1);
    }
    return Math.round(sum / fact) % MOD;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Place the candies one by one',
    idea: 'Hand out candy 1, 2, … in order. Each candy goes into one of the bags already opened, or opens a new bag if fewer than k are open. Opening bags in order means identical bags are never counted twice. Count the endings with exactly k bags.',
    watch: ['i', 'bags', 'b', 'ways'],
    listing: `function solve({ n, k }) {
  const MOD = 1000000007;
  function place(i, bags) {
    if (i === n) {
      return bags === k ? 1 : 0;
    }
    let ways = 0;
    for (let b = 0; b < bags; b++) {
      ways = (ways + place(i + 1, bags)) % MOD;
    }
    if (bags < k) {
      ways = (ways + place(i + 1, bags + 1)) % MOD;
    }
    return ways;
  }
  return place(0, 0);
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Real answers grow huge, so every count is kept as its remainder.', 'A prime just over a billion; sums of two remainders still fit in a number.', 'Using BigInt avoids the modulus but is slower and not what is asked.', 'Any counting problem that asks for the answer modulo a prime.'),
      N(3, 'Declares place(i, bags): the number of ways to finish when candies 0..i-1 are placed and bags bags are open.', 'Which earlier candy is in which bag does not change how the rest can be placed; only the count of open bags does.', 'Two parameters: the next candy and the number of open bags.', 'Passing the full bag contents would work but carries more than needed.', 'Enumerating set partitions one element at a time.'),
      N(4, 'Checks whether every candy has been placed.', 'At the end the only question is whether exactly k bags were used.', 'i equal to n means no candy is left.', 'Stopping early when too few candies remain is a valid speed-up, left out here.', 'The base case of an enumeration.'),
      N(5, 'Counts this ending as 1 if exactly k bags are open, else 0.', 'Every bag must hold a candy, and opened bags always do, so k open bags is exactly the rule.', 'A conditional returns 1 or 0.', 'Collecting the partitions and counting later would use far more memory.', 'Turning a finished arrangement into a count.'),
      N(7, 'Starts ways at 0 for this candy.', 'The counts of every choice for candy i are added into it.', 'A plain zero, the empty sum.', 'An array of per-choice counts would be summed the same way.', 'A running sum over choices.'),
      N(8, 'Tries putting candy i into each bag that is already open.', 'Open bags hold different candies, so each one is a different choice.', 'b runs over the bags opened so far.', 'Multiplying one call by bags gives the same count with fewer calls — that is the next approach\'s idea.', 'Branching over existing groups.'),
      N(9, 'Adds the ways to finish after putting candy i into bag b.', 'The bag count does not change, so the rest is place(i + 1, bags).', 'The recursive count is added and reduced modulo MOD.', 'Skipping the modulus here is safe for tiny inputs but not for the real limits.', 'Summing the counts of independent choices.'),
      N(11, 'Checks whether a new bag may still be opened.', 'There are only k bags, so a (k + 1)-th cannot be opened.', 'bags must be below k.', 'Letting bags pass k and rejecting at the end wastes whole subtrees.', 'Pruning a choice that breaks a limit.'),
      N(12, 'Adds the ways to finish after candy i opens a new bag.', 'The new bag is the next one in order, so identical bags are never told apart.', 'Calls place(i + 1, bags + 1) and adds it modulo MOD.', 'Choosing which of the unused bags to open would count each split several times.', 'The "start a new group" branch of a partition enumeration.'),
      N(14, 'Returns the number of ways for this state.', 'Both kinds of choice have been added up.', 'ways holds the sum modulo MOD.', 'Returning the partitions themselves is a different question.', 'Ending a counting recursion.'),
      N(16, 'Starts with candy 0 and no bags open.', 'The whole sharing is the question.', 'place(0, 0) explores every arrangement.', 'Placing candy 0 in bag 0 by hand would also work, since it always opens the first bag.', 'Kicking off an enumeration.'),
    ],
    complexity: { time: 'O(Bell(n))', space: 'O(n)', reason: 'Every partition of the n candies into at most k groups is visited once (Bell numbers grow faster than 2^n); the stack is n deep.' },
  },
  better: {
    name: 'Count by the last candy, remembering each (candies, bags)',
    idea: 'Look at the last candy: either it sits alone in its own bag (the other i - 1 candies fill j - 1 bags), or it joins one of the j bags the others already fill (j choices). count(i, j) = j · count(i - 1, j) + count(i - 1, j - 1), stored once per pair.',
    watch: ['i', 'j', 'ways', 'memo'],
    listing: `function solve({ n, k }) {
  const MOD = 1000000007;
  const memo = Array.from({ length: n + 1 }, () => new Array(k + 1).fill(-1));
  function count(i, j) {
    if (i === 0) {
      return j === 0 ? 1 : 0;
    }
    if (j === 0 || j > i) {
      return 0;
    }
    if (memo[i][j] !== -1) {
      return memo[i][j];
    }
    const ways = (count(i - 1, j) * j + count(i - 1, j - 1)) % MOD;
    memo[i][j] = ways;
    return ways;
  }
  return count(n, k);
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Counts are kept as remainders so they never grow too large.', 'count · j stays below about 10^12, well inside exact number range.', 'BigInt would avoid the modulus but is slower and not what is asked.', 'Counting modulo a prime.'),
      N(3, 'Makes the memo table: rows 0..n for candies, columns 0..k for bags, -1 meaning unknown.', 'Each (candies, bags) pair is solved once and then reused.', 'Array.from builds n + 1 separate rows of k + 1 slots.', 'new Array(n + 1).fill(row) would share one row between all of them.', 'Top-down dynamic programming over a 2-D state.'),
      N(4, 'Declares count(i, j): ways to put the first i candies into exactly j non-empty bags.', 'This smaller question has the same shape as the whole problem.', 'Two parameters, both shrinking towards 0.', 'Counting by the first candy works the same way.', 'Defining the state of a recurrence.'),
      N(5, 'Checks whether no candies are left.', 'Zero candies can only fill zero bags.', 'i equal to 0 is the base row.', 'Starting the base at i = 1 needs more special cases.', 'The base case of the recurrence.'),
      N(6, 'Returns 1 if no bags are wanted either, else 0.', 'There is exactly one way to put nothing into nothing, and none to fill a bag with nothing.', 'A conditional returns 1 or 0.', 'Returning 1 always would count empty bags.', 'Base values of Stirling numbers.'),
      N(8, 'Checks for impossible states: no bags for some candies, or more bags than candies.', 'Some candy would have no bag, or some bag would stay empty.', 'j === 0 or j > i returns 0 straight away.', 'Letting the recursion find these zeros costs many more calls.', 'Cutting off impossible states early.'),
      N(9, 'Returns 0 for an impossible state.', 'No arrangement satisfies the rules here.', 'A plain zero added into the caller\'s sum.', 'Storing these zeros in the memo is possible but not needed.', 'Pruning in a counting recursion.'),
      N(11, 'Checks whether this state was already counted.', 'The same (i, j) is reached from several callers.', 'Any value other than -1 is a finished count, since counts are never negative.', 'A Map would do the same with string keys.', 'The cache lookup of memoised recursion.'),
      N(12, 'Returns the stored count.', 'Recomputing would repeat a whole subtree.', 'Reads memo[i][j].', 'Recomputing gives the same number more slowly.', 'A cache hit in memoised recursion.'),
      N(14, 'Counts the two cases for the last candy.', 'It joins one of the j bags the others fill (j · count(i - 1, j)), or it sits alone (count(i - 1, j - 1)).', 'Both recursive counts, combined and reduced modulo MOD.', 'Enumerating every placement is the plain approach this replaces.', 'The Stirling-number recurrence S(i, j) = j · S(i - 1, j) + S(i - 1, j - 1).'),
      N(15, 'Saves the count for this state.', 'Later calls with the same (i, j) return at once.', 'Writes ways into memo[i][j].', 'Not saving it would make this the plain exponential recursion again.', 'Filling the cache.'),
      N(16, 'Returns the count for this state.', 'The caller combines it with its other case.', 'ways is already reduced modulo MOD.', 'Returning memo[i][j] gives the same value.', 'Ending a memoised call.'),
      N(18, 'Asks for all n candies in exactly k bags.', 'That is the whole question.', 'count(n, k) fills only the states it needs.', 'A bottom-up table fills every state; that is the next approach.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n · k)', space: 'O(n · k)', reason: 'There are (n + 1) · (k + 1) states and each does O(1) work besides its two calls; the memo table holds them all.' },
  },
  optimal: {
    name: 'Bottom-up, one row of bag counts',
    idea: 'Keep dp[j] = ways to split the candies seen so far into j bags. Adding one candy turns dp[j] into j · dp[j] + dp[j - 1]. Walking j downward means dp[j - 1] still holds the old row when it is read, so one array is enough.',
    watch: ['i', 'j', 'dp'],
    listing: `function solve({ n, k }) {
  const MOD = 1000000007;
  const dp = new Array(k + 1).fill(0);
  dp[0] = 1;
  let j = 0;
  for (let i = 1; i <= n; i++) {
    for (j = Math.min(i, k); j >= 1; j--) {
      dp[j] = (dp[j] * j + dp[j - 1]) % MOD;
    }
    dp[0] = 0;
  }
  return dp[k];
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Every count is kept as its remainder.', 'dp[j] · j is below about 10^12, so it is exact before the modulus.', 'BigInt is not needed at these sizes.', 'Counting modulo a prime.'),
      N(3, 'Makes dp with k + 1 zeros: dp[j] for 0..k bags.', 'Only the current row of the table is needed.', 'new Array(k + 1).fill(0).', 'A full (n + 1) × (k + 1) table works too, with more memory.', 'Rolling a 2-D table into one row.'),
      N(4, 'Sets dp[0] = 1: zero candies fill zero bags in one way.', 'Every count is built up from this one empty arrangement.', 'A single assignment.', 'Starting from the one-candy row needs its own special case.', 'The base row of a counting table.'),
      N(5, 'Declares j, the bag count being updated.', 'It is watched on every step, so it is declared before the loops.', 'Starts at 0; the inner loop sets it.', 'let j inside the for would hide it between passes.', 'Declaring a loop variable early.'),
      N(6, 'Adds candy i, one at a time.', 'Each candy turns the row for i - 1 candies into the row for i.', 'i runs from 1 to n.', 'Counting by bags first and candies second gives the same table.', 'Bottom-up dynamic programming.'),
      N(7, 'Walks j down from min(i, k) to 1.', 'dp[j] needs the old dp[j - 1]; going downward keeps it unchanged until it is read.', 'j starts at the largest useful bag count and stops at 1.', 'Going upward would read a dp[j - 1] already updated for candy i.', 'The downward sweep of a one-row table.'),
      N(8, 'Updates dp[j] = j · dp[j] + dp[j - 1].', 'The new candy joins one of j existing bags, or starts bag j on its own.', 'Old values on the right, result reduced modulo MOD.', 'A second array for the new row avoids the downward walk.', 'The Stirling-number recurrence, in place.'),
      N(10, 'Sets dp[0] = 0 once a candy exists.', 'One or more candies can never fill zero bags.', 'A single assignment after the row is done.', 'Starting the inner loop at j = 0 with a special case does the same.', 'Fixing the base column of a rolled table.'),
      N(12, 'Returns dp[k], the ways for all n candies in k bags.', 'After the last candy the row holds the counts for n candies.', 'Reads the entry at index k.', 'Returning the whole row would answer every k at once.', 'Reading the answer off the last row.'),
    ],
    complexity: { time: 'O(n · k)', space: 'O(k)', reason: 'Each of the n candies updates at most k entries with O(1) work; only one row of k + 1 counts is kept.' },
  },
  teaching: {
    statement: 'You have n different candies, labelled 1 to n, and k bags that all look the same. Share out every candy so that each bag gets at least one. Two sharings are the same if they put the same groups of candies together, whatever bag each group is in. Count the sharings, modulo 1,000,000,007.',
    inputFormat: 'n: the number of candies. k: the number of bags, with 1 ≤ k ≤ n.',
    outputFormat: 'One whole number: the number of different sharings, modulo 1,000,000,007.',
    intuition: 'Follow the last candy. Either it is alone in a bag — the rest fill k - 1 bags — or it joins one of the k groups the rest already form, which gives k different sharings. That is a two-term recurrence over (candies, bags).',
    bruteForce: 'Place the candies in order, each into an already-opened bag or a new one (bags opened in order so identical bags are not double counted), and count the endings with k bags. The work grows like the Bell numbers.',
    optimal: 'Fill dp[j] = j · dp[j] + dp[j - 1] one candy at a time, sweeping j downward in a single row: O(n · k) time, O(k) memory.',
    edgeCases: ['k = 1 → every candy in one bag: exactly 1 way.', 'k = n → every candy alone: exactly 1 way.', 'n = 1, k = 1 → the smallest input, 1 way.'],
    mistakes: ['Treating the bags as labelled, which multiplies every answer by k!.', 'Writing j · S(i - 1, j - 1) — the factor j belongs to the "joins an existing bag" case.', 'Sweeping j upward in the one-row version, which reads a value already updated.'],
    hints: ['Where can the last candy go, given a valid sharing of the others?', 'If the others fill exactly j bags, how many different bags can it join?'],
    interview: 'Recognise Stirling numbers of the second kind. Explain the recurrence by the last element, give the O(n · k) table, then roll it into one row. Mention that labelled bags would multiply by k!.',
  },
  examples: [
    { name: 'Four candies, two bags', raw: { n: '4', k: '2' }, why: 'Small enough to list by hand: one candy alone (4 ways) or two pairs (3 ways), 7 in all.' },
    { name: 'Six candies, three bags', raw: { n: '6', k: '3' }, why: 'The largest input; the same (candies, bags) states come up again and again (answer 90).' },
    { name: 'One candy, one bag', raw: { n: '1', k: '1' }, why: 'The smallest input: one way.' },
    { name: 'As many bags as candies', raw: { n: '5', k: '5' }, why: 'Every candy must be alone, so there is exactly one way.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const k = randInt(rand, 1, n);
    return { n: S(n), k: S(k) };
  },
});
