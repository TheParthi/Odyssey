import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns how many ways 1..n splits into two groups with equal sums, counting a split and its mirror once, modulo 1,000,000,007',
  'n',
  'A plain function; the input is one number and the work is a subset count.',
  'Fair-split and partition counting: dividing items into two equal-weight teams, counting subset sums.',
);

export const setsOfEqualSum = problem<In, number>({
  id: 'sets-of-equal-sum',
  title: 'Sets of Equal Sum',
  source: restCredit(1140, 'Sets of Equal sum', [
    page('TakeUForward practice page: "Sets of Equal sum"', 'https://takeuforward.org/practice/dsa/sets-of-equal-sum'),
    page('CSES Problem Set: "Two Sets II" (same task)', 'https://cses.fi/problemset/task/1093'),
  ]),
  family: 'dp',
  catalogueIds: ['t1140'],
  fields: [
    { name: 'n', label: 'n', hint: 'A whole number from 1 to 10. The numbers 1, 2, …, n are split.' },
  ],
  limits: 'n from 1 to 10. (The original allows n up to 500, where the count is huge and is reported modulo 10^9 + 7; ten keeps the recursion inside the step budget.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 10);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const total = (n * (n + 1)) / 2;
    if (total % 2 === 1) return 0;
    let hits = 0;
    for (let mask = 0; mask < 1 << n; mask++) {
      let sum = 0;
      for (let b = 0; b < n; b++) if ((mask >> b) & 1) sum += b + 1;
      if (sum * 2 === total) hits++;
    }
    return (hits / 2) % 1000000007;
  },
  format: (o) => S(o),
  pic(v, input) {
    const items = Array.from({ length: Math.max(0, input.n - 1) }, (_, k) => k + 1);
    const i = v['i'];
    const marks: Record<string, number> = typeof i === 'number' && i >= 1 ? { i: i - 1 } : {};
    return arrayViz(items, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Include or leave out each number, recursively',
    idea: 'Put n in the second group for good (this counts each split once, not twice). Then for each of 1..n-1 decide: into the first group or not. Count the choices whose first group sums to exactly half the total. That is up to 2^(n-1) branches.',
    watch: ['total', 'i', 'rem'],
    listing: `function solve({ n }) {
  const total = n * (n + 1) / 2;
  if (total % 2 !== 0) {
    return 0;
  }
  function ways(i, rem) {
    if (rem === 0) {
      return 1;
    }
    if (i === 0 || rem < 0) {
      return 0;
    }
    return (ways(i - 1, rem - i) + ways(i - 1, rem)) % 1000000007;
  }
  return ways(n - 1, total / 2);
}`,
    notes: [
      header,
      N(2, 'Adds up 1..n with the formula n(n + 1)/2.', 'Each group must hold exactly half of this total.', 'Gauss\'s formula gives the sum in one step.', 'A loop adding 1..n works too, in n steps.', 'Sum of the first n whole numbers.'),
      N(3, 'Checks whether the total is odd.', 'An odd total cannot be split into two equal whole halves.', 'total % 2 is 1 for odd totals.', 'Letting the search run would also find 0 splits, after far more work.', 'Ruling out an impossible case first.'),
      N(4, 'Returns 0 splits for an odd total.', 'No grouping can make two equal halves.', 'The function ends here.', 'Throwing an error would be wrong: 0 is the true count.', 'An early return on an impossible case.'),
      N(6, 'Declares ways(i, rem): the number of ways to pick from 1..i a group summing to rem.', 'n is fixed in the other group, so only 1..n-1 are chosen from, and each split is counted once.', 'Each call decides about number i and recurses on i - 1.', 'Choosing from all of 1..n and halving the count needs a modular inverse of 2 at large n.', 'Counting subsets by include/exclude recursion.'),
      N(7, 'Checks whether the group already sums to the target.', 'Then every remaining number goes to the other group, which is exactly one way.', 'rem reaching 0 means the chosen numbers hit half the total.', 'Continuing would only add numbers and overshoot, since all are positive.', 'The success base case of a subset-sum count.'),
      N(8, 'Counts this path as one way.', 'The numbers chosen so far form a valid first group.', 'Returns 1 to the caller, which adds it up.', 'Returning true would need turning back into a count.', 'Counting a completed choice.'),
      N(10, 'Checks for no numbers left or an overshoot.', 'With rem still positive and nothing to choose, or rem below 0, this path fails.', 'i === 0 means 1..i is empty; rem < 0 means the group got too big.', 'Testing rem < 0 before choosing would need two checks per branch.', 'The failure base cases of a subset-sum count.'),
      N(11, 'Counts no ways for this path.', 'This set of choices cannot reach half the total.', 'Returns 0 into the caller sum.', 'Returning -1 would corrupt the sums of counts.', 'Pruning a dead branch.'),
      N(13, 'Adds the ways with i in the group to the ways without it.', 'Every choice either uses number i or does not, never both.', 'Two recursive calls, summed and reduced modulo 1,000,000,007.', 'Memoising on (i, rem) would turn this into the DP; without it, branches repeat.', 'The include/exclude recurrence.'),
      N(15, 'Starts the count with numbers 1..n-1 and target total / 2.', 'n sits in the other group, so the first group is chosen from 1..n-1.', 'One call returns the whole count.', 'Starting from n would count every split twice.', 'Fixing one element to break symmetry.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Each call branches twice on a smaller i, so up to 2^(n-1) paths; the recursion is at most n deep.' },
  },
  optimal: {
    name: '0/1 knapsack count over sums',
    idea: 'dp[s] = number of ways to make sum s from the numbers processed so far. Start with dp[0] = 1. For each x in 1..n-1, add dp[s - x] into dp[s] for s from the target down to x; going downwards uses each number at most once. dp[target] is the answer.',
    watch: ['total', 'target', 'dp', 'x', 's'],
    pic(v) {
      const dp = Array.isArray(v['dp']) ? (v['dp'] as number[]) : [];
      const marks: Record<string, number> = {};
      if (typeof v['s'] === 'number' && v['s'] < dp.length) marks['s'] = v['s'];
      if (typeof v['s'] === 'number' && typeof v['x'] === 'number' && v['s'] - v['x'] >= 0) marks['s-x'] = v['s'] - v['x'];
      return arrayViz(dp, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ n }) {
  const total = n * (n + 1) / 2;
  if (total % 2 !== 0) {
    return 0;
  }
  const target = total / 2;
  const MOD = 1000000007;
  const dp = new Array(target + 1).fill(0);
  dp[0] = 1;
  for (let x = 1; x < n; x++) {
    for (let s = target; s >= x; s--) {
      dp[s] = (dp[s] + dp[s - x]) % MOD;
    }
  }
  return dp[target];
}`,
    notes: [
      header,
      N(2, 'Adds up 1..n with n(n + 1)/2.', 'Each group must hold exactly half of it.', 'Gauss\'s formula, no loop needed.', 'Summing in a loop gives the same total in n steps.', 'Sum of the first n whole numbers.'),
      N(3, 'Checks whether the total is odd.', 'Two equal whole halves need an even total.', 'total % 2 is 1 when odd.', 'Running the DP would return 0 anyway, after filling a table.', 'Ruling out an impossible case first.'),
      N(4, 'Returns 0 splits for an odd total.', 'No grouping can work.', 'Ends the function early.', 'An exception would misreport a valid input.', 'An early return on an impossible case.'),
      N(6, 'Sets the target sum for one group: half the total.', 'A group summing to it leaves the other group with the same sum.', 'total / 2, exact because total is even here.', 'Math.floor is not needed after the parity check.', 'Turning a partition into a subset-sum target.'),
      N(7, 'Names the modulus 1,000,000,007.', 'At n = 500 the count is far too big for any integer type, so it is reported modulo this prime.', 'A constant reused in the update line.', 'Writing the literal inline works but is easy to mistype.', 'Counting problems with huge answers.'),
      N(8, 'Creates dp[0..target], all 0.', 'dp[s] will count the ways to reach sum s.', 'One slot per sum from 0 to target.', 'A 2D table dp[x][s] is easier to picture but uses n times the memory.', 'A rolled 1D knapsack table.'),
      N(9, 'Sets dp[0] = 1: one way to make 0.', 'Choosing nothing is the one way to make sum 0.', 'A direct assignment.', 'Leaving it 0 would make every count 0.', 'The base case of a subset-count DP.'),
      N(10, 'Takes the numbers x = 1..n-1 one at a time.', 'n stays in the other group, so every split is counted exactly once.', 'x counts up; after its pass, dp counts sums using 1..x.', 'Including n and halving needs the modular inverse of 2.', 'The item loop of a 0/1 knapsack.'),
      N(11, 'Walks the sums s from the target down to x.', 'Going down reads dp[s - x] before this pass changes it, so x is used at most once.', 's stops at x because smaller sums cannot include x.', 'Going upwards would let x be used again and again (unbounded knapsack).', 'Downward iteration in a 0/1 knapsack.'),
      N(12, 'Adds the ways that make s - x, which become ways to make s by adding x.', 'Ways to reach s either skip x (old dp[s]) or use x (dp[s - x]).', 'The sum is reduced modulo MOD to stay small.', 'Skipping the modulo is fine for small n but overflows at n = 500.', 'The 0/1 knapsack counting update.'),
      N(15, 'Returns the number of ways to reach the target.', 'Each way picks the first group from 1..n-1; n completes the second group.', 'dp[target] after all numbers are processed.', 'Returning dp[target] / 2 would be right only if n had been included.', 'Reading the answer from a DP table.'),
    ],
    complexity: { time: 'O(n · T)', space: 'O(T)', reason: 'T = n(n + 1)/4 is the target; each of n - 1 numbers updates up to T sums. The table has T + 1 entries, so about O(n³) time and O(n²) memory in n.' },
  },
  teaching: {
    statement: 'Split the numbers 1, 2, …, n into two groups so that every number is in exactly one group and both groups have the same sum. Swapping the two groups does not give a new split. Count the splits, modulo 1,000,000,007.',
    inputFormat: 'n: a whole number; the numbers 1..n are split.',
    outputFormat: 'One number: the count of splits, modulo 1,000,000,007.',
    intuition: 'A split is fixed by the group that does not hold n. So count the ways to choose numbers from 1..n-1 summing to half the total. That is a 0/1 subset-sum count: dp over sums, each number used once.',
    bruteForce: 'Include/exclude recursion over 1..n-1 with the remaining target: up to 2^(n-1) paths.',
    optimal: 'A 1D 0/1 knapsack count over sums 0..n(n+1)/4, iterating sums downwards: O(n · T) time, O(T) memory, about n³/4 steps at n = 500.',
    edgeCases: ['n = 1: the total 1 is odd, so the answer is 0.', 'An odd total (n = 1, 2, 5, 6, 9, 10, …): 0 splits.', 'n = 3: only {1, 2} against {3}.', 'Large n: counts must be taken modulo 1,000,000,007 at every step.'],
    mistakes: ['Counting each split twice (A/B and B/A) and forgetting to halve, or halving with plain division under a modulus.', 'Iterating sums upwards, which reuses a number.', 'Forgetting the odd-total check, which leaves total / 2 fractional.', 'Taking the modulo only at the end, after an overflow already happened.'],
    hints: ['If the total is odd, can there be any split?', 'Every split has one group without n. Can you count only those groups?'],
    interview: 'Reduce to "subsets of 1..n-1 summing to n(n+1)/4". Mention the parity check, the 0/1 knapsack with downward sums, and the two ways to avoid double counting (fix n, or halve with the modular inverse of 2).',
  },
  examples: [
    { name: 'n = 8', raw: { n: '8' }, why: 'Total 36, target 18: several groups from 1..7 reach 18, so the DP table fills properly.' },
    { name: 'n = 4', raw: { n: '4' }, why: 'Total 10, target 5: only {2, 3} works from 1..3.' },
    { name: 'n = 1', raw: { n: '1' }, why: 'The smallest case: the total 1 is odd, so there is no split.' },
    { name: 'Odd total', raw: { n: '6' }, why: 'Total 21 is odd, so the parity check answers at once.' },
  ],
  generate(rand) {
    const n = rand() < 0.8 ? randInt(rand, 1, 8) : randInt(rand, 9, 10);
    return { n: S(n) };
  },
});
