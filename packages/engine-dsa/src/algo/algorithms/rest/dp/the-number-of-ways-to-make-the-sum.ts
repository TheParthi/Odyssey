import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly n: number;
}

const MAX_N = 18;
const ORDER = [6, 4, 2, 1];

const header = solveNote(
  'returns how many different coin collections add up to n, using 1, 2 and 6 freely and the 4 at most twice, modulo 1,000,000,007',
  'n (the target sum)',
  'A plain function is enough: one number in, one count out.',
  'Counting change with an unlimited supply of some coins and a limited supply of others.',
);

function draw(v: Vars, input: In): Viz {
  if (Array.isArray(v['dp'])) {
    const dp = v['dp'] as number[];
    const marks: Record<string, number> = {};
    if (typeof v['s'] === 'number' && v['s'] <= input.n) marks['s'] = v['s'];
    if (typeof v['s'] === 'number' && typeof v['coin'] === 'number' && v['s'] <= input.n && v['s'] - v['coin'] >= 0) marks['s - coin'] = v['s'] - v['coin'];
    return arrayViz(dp, { marks, highlight: Object.values(marks) });
  }
  const t = typeof v['t'] === 'number' ? v['t'] : 0;
  const coin = ORDER[t];
  return gridViz([[coin === undefined ? 'done' : S(coin), typeof v['use'] === 'number' ? S(v['use']) : '—', typeof v['left'] === 'number' ? S(v['left']) : S(input.n)]], {
    rowLabels: [`coin kind ${S(t)}`],
    colLabels: ['coin value', 'how many used', 'sum still to make'],
    current: [0, 1],
    depsLabel: 'coins are decided one kind at a time: 6, then 4, then 2, then 1',
  });
}

export const theNumberOfWaysToMakeTheSum = problem<In, number>({
  id: 'the-number-of-ways-to-make-the-sum',
  title: 'The Number of Ways to Make the Sum',
  source: restCredit(784, 'The Number of Ways to Make the Sum', [
    tufPage('the-number-of-ways-to-make-the-sum', 'The Number of Ways to Make the Sum'),
    doocs(3183, 'The Number of Ways to Make the Sum'),
    leetcode('the-number-of-ways-to-make-the-sum', 3183, 'The Number of Ways to Make the Sum'),
  ]),
  family: 'dp',
  catalogueIds: ['t0784'],
  fields: [{ name: 'n', label: 'Sum n', hint: `A whole number from 1 to ${S(MAX_N)}.` }],
  limits: `n from 1 to ${S(MAX_N)}. (The original allows up to 100,000, with the count taken modulo 1,000,000,007; ${S(MAX_N)} keeps the plain search inside the step budget.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    let count = 0;
    for (let fours = 0; fours <= 2; fours++) {
      for (let sixes = 0; 4 * fours + 6 * sixes <= n; sixes++) {
        const rest = n - 4 * fours - 6 * sixes;
        count += Math.floor(rest / 2) + 1;
      }
    }
    return count % 1000000007;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Choose how many of each coin',
    idea: 'Decide the coins one kind at a time: how many 6s, then how many 4s (at most two), then 2s, then 1s. Each choice leaves a smaller sum for the next kind; a collection counts when the sum is exactly used up after the last kind. Nothing is remembered.',
    watch: ['MOD', 'coins', 't', 'left', 'use', 'total'],
    listing: `function solve({ n }) {
  const MOD = 1000000007;
  const coins = [6, 4, 2, 1];
  function ways(t, left) {
    if (t === coins.length) {
      return left === 0 ? 1 : 0;
    }
    let total = 0;
    for (let use = 0; use * coins[t] <= left; use++) {
      if (coins[t] === 4 && use > 2) {
        break;
      }
      total = (total + ways(t + 1, left - use * coins[t])) % MOD;
    }
    return total;
  }
  return ways(0, n);
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'For large n the count is huge, so the problem asks for it modulo this prime.', 'A constant used in every addition.', 'BigInt would give the exact count but is slow and is not what is asked.', 'Counting problems whose answers overflow.'),
      N(3, 'Lists the coin kinds in the order they are decided.', 'Deciding kinds in a fixed order counts each collection once, never in two orders.', '6, 4, 2, then 1; only the 4 is limited.', 'Any fixed order works; this one decides the big coins first.', 'Counting combinations rather than sequences.'),
      N(4, 'Declares ways(t, left): the collections that make left using coin kinds t and later.', 'The kinds before t are already decided.', 't indexes coins; left is the sum still to make.', 'Passing the counts chosen so far would work but adds nothing.', 'A recursion over item kinds with a remaining budget.'),
      N(5, 'Checks whether every coin kind has been decided.', 'A collection is complete once the 1s are chosen.', 't equal to the number of kinds.', 'Stopping at the 1s and returning 1 is a valid shortcut, but hides the rule.', 'The base case of a choice recursion.'),
      N(6, 'Counts 1 if the sum was hit exactly, else 0.', 'Only collections that add up to n count.', 'A conditional expression on left.', 'Pruning earlier is possible but this check is the clearest.', 'The test at the end of a counting recursion.'),
      N(8, 'Starts this level\'s count at 0.', 'The counts for each choice of how many coins are added to it.', 'A plain accumulator.', 'Collecting a list of collections would use more memory.', 'Summing over choices.'),
      N(9, 'Tries using 0, 1, 2, … coins of this kind while they fit.', 'Each number of coins of this kind gives a different collection.', 'use grows until use × value would pass left.', 'Trying one coin at a time with a "stay or move on" recursion also works.', 'Branching over how many copies of an item to take.'),
      N(10, 'Checks for a third 4.', 'There are only two 4s.', 'True only for the 4 kind once use passes 2.', 'Putting the limit in the loop condition would make it harder to read.', 'Enforcing a limited supply.'),
      N(11, 'Stops trying more 4s.', 'Three or more 4s are not available.', 'break leaves the loop for this kind.', 'continue would keep looping uselessly.', 'Cutting a loop short at a hard limit.'),
      N(13, 'Adds the collections that continue with this many coins of kind t.', 'The rest is made by the later kinds.', 'ways(t + 1, left - use × value), added modulo MOD.', 'Adding without the modulus overflows for large n.', 'The sum rule of counting.'),
      N(15, 'Returns the number of collections from kind t on.', 'Every count of this coin has been tried.', 'total is already reduced modulo MOD.', 'Returning the collections themselves is enumeration, not counting.', 'Ending a counting recursion.'),
      N(17, 'Starts with the first coin kind and the whole sum.', 'Nothing has been decided yet.', 'ways(0, n) is the full answer.', 'Starting from the 1s works too with the list reversed.', 'Kicking off a choice recursion.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'Up to n/6 sixes, three choices of 4s and n/2 twos, and the 1s loop then runs up to n times for each, so the calls grow like n³; the recursion is only five levels deep.' },
  },
  better: {
    name: 'Same choices, memoised on (kind, sum left)',
    idea: 'The plain search asks for the same (coin kind, sum left) pair many times, for example after one 6 or after three 2s. Store each answer the first time; there are only 4 · (n + 1) pairs.',
    watch: ['MOD', 'coins', 'memo', 't', 'left', 'key', 'use', 'total'],
    listing: `function solve({ n }) {
  const MOD = 1000000007;
  const coins = [6, 4, 2, 1];
  const memo = new Map();
  function ways(t, left) {
    if (t === coins.length) {
      return left === 0 ? 1 : 0;
    }
    const key = t + ',' + left;
    if (memo.has(key)) {
      return memo.get(key);
    }
    let total = 0;
    for (let use = 0; use * coins[t] <= left; use++) {
      if (coins[t] === 4 && use > 2) {
        break;
      }
      total = (total + ways(t + 1, left - use * coins[t])) % MOD;
    }
    memo.set(key, total);
    return total;
  }
  return ways(0, n);
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'The real counts grow far past safe integers.', 'Used in every addition.', 'BigInt would be exact but slower and not what is asked.', 'Counting problems with a modulus.'),
      N(3, 'Lists the coin kinds in a fixed order.', 'A fixed order counts each collection once.', '6, 4, 2, 1; only the 4 is limited to two.', 'Any fixed order gives the same counts.', 'Counting combinations rather than sequences.'),
      N(4, 'Makes an empty memo.', 'Many paths leave the same sum for the same coin kind.', 'A Map from "t,left" to a count.', 'A 2-D array of size 4 × (n + 1) works the same.', 'Top-down dynamic programming on two values.'),
      N(5, 'Declares ways(t, left), the same question as the plain search.', 'Caching changes how often it runs, not what it means.', 't is the coin kind; left is the sum still to make.', 'A loop version is the bottom-up step that follows.', 'Wrapping a recursion with a cache.'),
      N(6, 'Checks whether every coin kind is decided.', 'The collection is complete.', 't equal to the number of kinds.', 'Caching this trivial case would waste space.', 'The base case of a choice recursion.'),
      N(7, 'Counts 1 if the sum is hit exactly, else 0.', 'Only exact sums count.', 'A conditional expression on left.', 'Pruning earlier changes nothing in the totals.', 'The test at the end of a counting recursion.'),
      N(9, 'Builds the memo key from t and left.', 'The pair is the whole state.', 'Joins them with a comma, for example "2,8".', 'A number like t × 1000 + left also works but reads worse.', 'Turning a small tuple into a Map key.'),
      N(10, 'Checks whether this pair was counted already.', 'If so the search below it is skipped.', 'Map.has looks it up.', 'Without the check this is the plain search again.', 'The cache lookup of memoised recursion.'),
      N(11, 'Returns the stored count.', 'It was worked out on an earlier path.', 'Map.get reads it back.', 'Recomputing gives the same number slowly.', 'A cache hit in memoised recursion.'),
      N(13, 'Starts this pair\'s count at 0.', 'The counts for each number of coins are added to it.', 'A plain accumulator.', 'A list of sub-counts summed later uses more memory.', 'Summing over choices.'),
      N(14, 'Tries using 0, 1, 2, … coins of this kind while they fit.', 'Each number of coins is a different collection.', 'use grows until use × value would pass left.', 'A "take one more or move on" recursion avoids the loop.', 'Branching over how many copies to take.'),
      N(15, 'Checks for a third 4.', 'Only two 4s exist.', 'True only for the 4 kind once use passes 2.', 'Writing the limit into the loop condition is shorter but harder to read.', 'Enforcing a limited supply.'),
      N(16, 'Stops trying more 4s.', 'More 4s are not available.', 'break leaves this loop.', 'continue would loop on uselessly.', 'Cutting a loop short at a hard limit.'),
      N(18, 'Adds the collections that continue with this many coins.', 'The later kinds make up the rest.', 'ways(t + 1, ...) added modulo MOD.', 'Adding without the modulus overflows for big n.', 'The sum rule of counting.'),
      N(20, 'Saves the count for this pair.', 'Later visits read it instead of searching.', 'Map.set writes it.', 'Forgetting it brings back the plain search.', 'Filling the cache after a miss.'),
      N(21, 'Returns the count for this pair.', 'The caller adds it into its own total.', 'Returns total, the value just stored.', 'Returning memo.get(key) is the same number.', 'Ending a memoised call.'),
      N(23, 'Starts with the first kind and the whole sum.', 'Nothing has been decided yet.', 'ways(0, n) is called once from solve.', 'Starting from the 1s works with the list reversed.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'There are 4 · (n + 1) pairs, each solved once, but each loops over up to n + 1 counts of its coin (the 1s are the worst); the memo holds O(n) entries.' },
  },
  optimal: {
    name: 'Unbounded knapsack for 1, 2, 6, then add the 4s',
    idea: 'First count, for every sum s, the collections of 1s, 2s and 6s alone with the classic coin-change table (coins in the outer loop, so order does not matter). The 4s can only be 0, 1 or 2 coins, so the answer is dp[n] + dp[n - 4] + dp[n - 8], skipping terms that go below 0.',
    watch: ['MOD', 'coin', 's', 'dp', 'answer'],
    listing: `function solve({ n }) {
  const MOD = 1000000007;
  const dp = new Array(n + 1).fill(0);
  dp[0] = 1;
  for (const coin of [1, 2, 6]) {
    for (let s = coin; s <= n; s++) {
      dp[s] = (dp[s] + dp[s - coin]) % MOD;
    }
  }
  let answer = dp[n];
  if (n >= 4) {
    answer = (answer + dp[n - 4]) % MOD;
  }
  if (n >= 8) {
    answer = (answer + dp[n - 8]) % MOD;
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Counts for n up to 100,000 are astronomically large.', 'Every addition is reduced by it.', 'BigInt would be exact but much slower.', 'Counting problems with a modulus.'),
      N(3, 'Makes dp[0..n], all zero.', 'dp[s] will count collections of 1s, 2s and 6s that make s.', 'One slot per sum from 0 to n.', 'A 2-D table by coin and sum keeps every stage but needs more memory.', 'Setting up a coin-change table.'),
      N(4, 'Sets dp[0] to 1.', 'The empty collection is the one way to make 0; every other way grows from it.', 'A single assignment into slot 0.', 'Leaving it 0 keeps every count at 0.', 'Seeding a counting table.'),
      N(5, 'Takes the unlimited coins 1, 2 and 6 one kind at a time.', 'Coins in the outer loop means each collection is counted once, in one order.', 'A for…of over the three values.', 'Putting sums in the outer loop would count orderings (1 + 2 and 2 + 1 apart).', 'The item loop of an unbounded knapsack.'),
      N(6, 'Walks the sums s upward from the coin\'s value.', 'Going upward lets dp[s - coin] already include this coin, so it can be used again and again.', 's runs from coin to n.', 'Walking downward would allow each coin kind only once.', 'The capacity loop of an unbounded knapsack.'),
      N(7, 'Adds the collections for s - coin, each with one more of this coin.', 'A collection of sum s either has none of this coin (already counted) or at least one.', 'dp[s] + dp[s - coin], reduced modulo MOD.', 'Looping over how many coins to use is slower.', 'The update of a counting coin-change table.'),
      N(10, 'Starts the answer with the collections that use no 4.', 'dp[n] counts sums of n from 1s, 2s and 6s only.', 'Reads the last slot.', 'Adding all three cases in one expression needs the bounds checks inline.', 'Splitting a count by a limited item.'),
      N(11, 'Checks whether one 4 fits in n.', 'Using a 4 leaves n - 4 for the other coins, which must not be negative.', 'Compares n with 4.', 'Reading dp at a negative index gives undefined and NaN.', 'Guarding an index before reading it.'),
      N(12, 'Adds the collections that use exactly one 4.', 'The other coins then make n - 4.', 'answer + dp[n - 4], modulo MOD.', 'A loop over 0..2 fours does the same with more code.', 'Adding one case of a limited item.'),
      N(14, 'Checks whether two 4s fit in n.', 'Two 4s leave n - 8, which must not be negative.', 'Compares n with 8.', 'Skipping the check reads past the start of the table.', 'Guarding an index before reading it.'),
      N(15, 'Adds the collections that use both 4s.', 'The other coins then make n - 8.', 'answer + dp[n - 8], modulo MOD.', 'Treating the 4 as an unlimited coin would overcount.', 'Adding the last case of a limited item.'),
      N(17, 'Returns the number of collections modulo 1,000,000,007.', 'All three cases for the 4s have been added.', 'answer is already reduced.', 'Returning dp[n] alone would forget the 4s.', 'Reading off a combined count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Three passes over the sums 1..n with constant work each, then two lookups; the table has n + 1 slots.' },
  },
  teaching: {
    statement: 'You have as many coins of value 1, 2 and 6 as you like, and exactly two coins of value 4. Count the different collections of coins whose values add up to n. Collections are unordered: 1 + 2 and 2 + 1 are the same. Give the count modulo 1,000,000,007.',
    inputFormat: 'n: the target sum, a positive whole number.',
    outputFormat: 'One whole number: the number of collections, modulo 1,000,000,007.',
    intuition: 'Without the 4s this is the classic coin-change count. The 4 can only appear 0, 1 or 2 times, so split by that: the answer is the coin-change count for n, plus the one for n - 4, plus the one for n - 8.',
    bruteForce: 'Pick how many 6s, then how many 4s (at most two), then 2s, then 1s, and count the choices that hit n exactly. The loops multiply, roughly n³ work.',
    optimal: 'Build the unbounded coin-change table for 1, 2 and 6 (coins in the outer loop, sums walked upward), then add dp[n], dp[n - 4] and dp[n - 8] where they exist. O(n) time and memory.',
    edgeCases: ['n = 1 → 1: just one 1.', 'n smaller than 4 → the 4 cannot be used at all.', 'n = 12 → three 4s would fit, but only two exist.', 'Large n → the count must be reduced modulo 1,000,000,007.'],
    mistakes: ['Putting sums in the outer loop, which counts orderings instead of collections.', 'Treating the 4 as unlimited.', 'Including the 4 in the knapsack and then adding dp[n - 4] again, counting it twice.', 'Reading dp[n - 4] or dp[n - 8] when n is too small.'],
    hints: ['How many 4s can a collection contain?', 'If you knew how to count collections of only 1s, 2s and 6s for every sum, how would you add the 4s?', 'Which loop order counts each collection once instead of each ordering?'],
    interview: 'Spot that the limited coin splits the problem into three cases. Then the classic "coin change II" table solves each case; stress the loop order (coins outside) and the modulus.',
  },
  examples: [
    { name: 'Ten', raw: { n: '10' }, why: 'Big enough for 6s, one or two 4s and many 2s at once.' },
    { name: 'Smallest sum', raw: { n: '1' }, why: 'n = 1: only a single 1 works, and no 4 fits.' },
    { name: 'Room for three 4s', raw: { n: '13' }, why: 'Three 4s would fit in 13, but only two exist, so the third is refused.' },
    { name: 'Seven', raw: { n: '7' }, why: 'One 4 fits but two do not, so only the first of the two checks adds.' },
  ],
  generate(rand) {
    return { n: S(rand() < 0.06 ? MAX_N : rand() < 0.08 ? randInt(rand, 8, MAX_N - 1) : randInt(rand, 1, 7)) };
  },
});
