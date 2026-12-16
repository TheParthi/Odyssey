import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, gridViz, intList, intValue, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly stones: number[];
  readonly k: number;
}

const TITLE = 'Minimum Cost to Merge Stones';
const MAX_N = 6;

const header = solveNote(
  'returns the cheapest total cost of merging all piles into one, k neighbouring piles at a time, or -1 if it cannot be done',
  'stones and k',
  'A plain function is enough; every sub-answer depends only on a range of piles.',
  'Interval problems where neighbours are combined and each combination costs the size of the result.',
);

const isNum = (x: unknown): x is number => typeof x === 'number';

export const minimumCostToMergeStones = problem<In, number>({
  id: 'minimum-cost-to-merge-stones',
  title: TITLE,
  source: xCredit('x064', TITLE, [
    page(`TakeUForward article: "${TITLE}"`, 'https://takeuforward.org/blogs/data-structure-and-algorithm/minimum-cost-to-merge-stones'),
    doocs(1000, TITLE),
    leetcode('minimum-cost-to-merge-stones', 1000, TITLE),
  ]),
  family: 'dp',
  catalogueIds: ['x064'],
  fields: [
    { name: 'stones', label: 'Piles', hint: `Whole numbers from 1 to 20, separated by commas: the stones in each pile, left to right. 1 to ${S(MAX_N)} piles.` },
    { name: 'k', label: 'Merge size k', hint: 'A whole number from 2 to 6: how many neighbouring piles each merge combines.' },
  ],
  limits: `1–${S(MAX_N)} piles of 1–20 stones; k from 2 to 6. (The original allows up to 30 piles of up to 100 stones and k up to 30; ${S(MAX_N)} keeps the plain recursion within the step budget.)`,
  parse(raw): Parsed<In> {
    const s = intList(raw['stones'], 'stones', { min: 1, max: MAX_N, lo: 1, hi: 20 });
    if (!s.ok) return s;
    const k = intValue(raw['k'], 'k', 2, 6);
    if (!k.ok) return k;
    return { ok: true, input: { stones: s.input, k: k.input } };
  },
  oracle({ stones, k }) {
    const memo = new Map<string, number>();
    const go = (piles: ReadonlyArray<number>): number => {
      if (piles.length === 1) return 0;
      if (piles.length < k) return Infinity;
      const key = piles.join(',');
      const seen = memo.get(key);
      if (seen !== undefined) return seen;
      let best = Infinity;
      for (let start = 0; start + k <= piles.length; start++) {
        let merged = 0;
        for (let t = start; t < start + k; t++) merged += piles[t] ?? 0;
        const rest = [...piles.slice(0, start), merged, ...piles.slice(start + k)];
        best = Math.min(best, merged + go(rest));
      }
      memo.set(key, best);
      return best;
    };
    const out = go(stones);
    return out === Infinity ? -1 : out;
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = v['i'];
    const j = v['j'];
    const range: [number, number] | null = isNum(i) && isNum(j) && i <= j && j < input.stones.length ? [i, j] : null;
    const marks: Record<string, number> = {};
    if (isNum(v['m']) && v['m'] < input.stones.length) marks['m'] = v['m'];
    return arrayViz(input.stones, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Plain recursion over ranges and pile counts',
    idea: 'cost(i, j, piles) is the cheapest way to turn piles i..j into the given number of piles. One pile means: first make k piles, then merge them for the range total. More piles means: split off a left part that becomes one pile and recurse on the right. Without memory the same ranges are solved again and again, so the time is exponential.',
    watch: ['n', 'pre', 'i', 'j', 'piles', 'best', 'm'],
    listing: `function solve({ stones, k }) {
  const n = stones.length;
  if ((n - 1) % (k - 1) !== 0) return -1;
  const pre = [0];
  for (let i = 0; i < n; i++) {
    pre.push(pre[i] + stones[i]);
  }
  function cost(i, j, piles) {
    if (i === j) return piles === 1 ? 0 : Infinity;
    if (piles === 1) return cost(i, j, k) + pre[j + 1] - pre[i];
    let best = Infinity;
    for (let m = i; m < j; m++) {
      best = Math.min(best, cost(i, m, 1) + cost(m + 1, j, piles - 1));
    }
    return best;
  }
  return cost(0, n - 1, 1);
}`,
    notes: [
      header,
      N(2, 'Reads the number of piles, n.', 'The feasibility test and the ranges below need it.', 'stones.length counts the piles.', 'Reading stones.length everywhere works but is noisier.', 'Caching a size before interval work.'),
      N(3, 'Returns -1 when the piles can never end as one.', 'Each merge turns k piles into 1, removing k - 1; going from n to 1 needs n - 1 to be a multiple of k - 1.', 'The remainder of (n - 1) divided by (k - 1) must be 0.', 'Letting the recursion discover it would give Infinity after much more work.', 'A counting check before an expensive search.'),
      N(4, 'Starts the prefix sums with 0.', 'Every final merge of a range costs the range total, which prefix sums give in O(1).', 'pre[t] will hold the stones in piles 0..t-1.', 'Summing the range each time costs O(n) per merge.', 'Prefix sums for range totals.'),
      N(5, 'Visits each pile index i.', 'Each pile extends the prefix sums by one.', 'i runs from 0 to n - 1.', 'reduce could build the array, but a loop shows each step.', 'Building prefix sums.'),
      N(6, 'Appends the running total up to pile i.', 'pre[i + 1] = pre[i] + stones[i] is the total of the first i + 1 piles.', 'push adds the new sum at the end.', 'Storing totals ending at i (not i + 1) shifts every index by one.', 'Building prefix sums.'),
      N(8, 'Declares cost(i, j, piles): the cheapest way to turn piles i..j into the given number of piles.', 'Every merge plan for a range splits into a left part that ends as one pile and a right part that ends as the rest.', 'i and j bound the range; piles is the target count.', 'A two-index state (i, j) is enough once you notice the pile count is fixed by the length; that is the optimal idea.', 'Interval recursion with an extra count.'),
      N(9, 'Handles a single pile.', 'One pile is already one pile at no cost; it can never become more piles.', 'Returns 0 when piles is 1, otherwise Infinity for "impossible".', 'Returning -1 for impossible would mix with real costs in Math.min.', 'Base case of an interval recursion.'),
      N(10, 'Makes one pile: first make k piles, then merge them.', 'The last merge of a range always joins exactly k piles and costs the range total.', 'cost(i, j, k) plus the range sum from the prefix sums.', 'Adding the cost before checking feasibility is fine: Infinity plus a number stays Infinity.', 'The "last operation" view of an interval DP.'),
      N(11, 'Starts best at Infinity.', 'No split has been tried yet.', 'Infinity loses to any real cost in Math.min.', 'A large constant works but guesses the limits.', 'A running minimum with a sentinel.'),
      N(12, 'Tries each split point m.', 'The leftmost resulting pile is piles i..m; the rest i.e. m+1..j forms piles - 1 piles.', 'm runs from i to j - 1.', 'Splitting at every m repeats states the optimal version skips by stepping k - 1.', 'Choosing where the first group ends.'),
      N(13, 'Prices this split and keeps the cheaper of it and best.', 'Left part into one pile plus right part into piles - 1 piles covers this whole plan.', 'Two recursive calls added; Math.min keeps the smaller.', 'Memoising these calls turns the exponential search into O(n³·k).', 'Combining sub-answers in an interval recursion.'),
      N(15, 'Returns the best cost for this range and pile count.', 'The caller combines it with other parts.', 'best may still be Infinity when the target is impossible.', 'Returning early on the first finite cost would miss cheaper splits.', 'Finishing one call of a recursive search.'),
      N(17, 'Asks for the whole row as one pile.', 'That is exactly the question.', 'cost(0, n - 1, 1).', 'Nothing simpler states the goal.', 'The entry call of a top-down recursion.'),
    ],
    complexity: { time: 'O(4^n)', space: 'O(n)', reason: 'Without memory the same (range, piles) states are re-solved through many paths; for k = 2 the calls follow every way of bracketing the row, which grows like the Catalan numbers (about 4^n). The call stack is O(n) deep and the prefix sums take O(n).' },
  },
  optimal: {
    name: 'Bottom-up interval DP, splits stepped by k - 1',
    idea: 'dp[i][j] is the cheapest way to merge piles i..j into as few piles as possible. Split so the left part i..m ends as one pile: m moves in steps of k - 1. When (len - 1) is a multiple of k - 1 the range can become one pile, so the final merge adds the range total. Ranges are filled shortest first.',
    watch: ['n', 'pre', 'dp', 'len', 'i', 'j', 'best', 'm'],
    pic(v, input) {
      const n = input.stones.length;
      const dp = Array.isArray(v['dp']) ? (v['dp'] as number[][]) : null;
      const i = v['i'];
      const j = v['j'];
      const len = v['len'];
      const cells = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c): string => {
        if (c < r || dp === null) return '';
        const x = dp[r]?.[c];
        if (!isNum(x)) return '';
        const filled = r === c || (isNum(len) && c - r + 1 < len) || (isNum(len) && c - r + 1 === len && isNum(i) && r < i);
        return filled ? S(x) : '';
      }));
      const tones = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c): 'plain' | 'muted' => (c < r ? 'muted' : 'plain')));
      const deps: Array<[number, number]> = [];
      const m = v['m'];
      if (isNum(i) && isNum(j) && isNum(m) && m < j) deps.push([i, m], [m + 1, j]);
      const current: [number, number] | null = isNum(i) && isNum(j) && j < n ? [i, j] : null;
      return gridViz(cells, { tones, current, deps, depsLabel: 'the two parts of the split being tried', rowLabels: input.stones.map((_, r) => `from ${S(r)}`), colLabels: input.stones.map((_, c) => `to ${S(c)}`) });
    },
    listing: `function solve({ stones, k }) {
  const n = stones.length;
  if ((n - 1) % (k - 1) !== 0) return -1;
  const pre = [0];
  for (let i = 0; i < n; i++) {
    pre.push(pre[i] + stones[i]);
  }
  const dp = stones.map(() => stones.map(() => 0));
  for (let len = 2; len <= n; len++) {
    for (let i = 0; i + len - 1 < n; i++) {
      const j = i + len - 1;
      let best = Infinity;
      for (let m = i; m < j; m += k - 1) {
        best = Math.min(best, dp[i][m] + dp[m + 1][j]);
      }
      if ((len - 1) % (k - 1) === 0) {
        best += pre[j + 1] - pre[i];
      }
      dp[i][j] = best;
    }
  }
  return dp[0][n - 1];
}`,
    notes: [
      header,
      N(2, 'Reads the number of piles, n.', 'The feasibility test and the table size need it.', 'stones.length counts the piles.', 'Reading stones.length everywhere works but is noisier.', 'Caching a size before interval work.'),
      N(3, 'Returns -1 when the piles can never end as one.', 'Each merge removes k - 1 piles, so n - 1 must be a multiple of k - 1.', 'The remainder of (n - 1) by (k - 1) must be 0.', 'Filling the table first would waste the work.', 'A counting check before a DP.'),
      N(4, 'Starts the prefix sums with 0.', 'Range totals are needed whenever a range is merged into one pile.', 'pre[t] will hold the stones in piles 0..t-1.', 'Summing the range each time costs O(n).', 'Prefix sums for range totals.'),
      N(5, 'Visits each pile index i.', 'Each pile extends the prefix sums by one.', 'i runs from 0 to n - 1.', 'reduce could build the array, but a loop shows each step.', 'Building prefix sums.'),
      N(6, 'Appends the running total up to pile i.', 'pre[i + 1] - pre[i] is then pile i, and any range total is one subtraction.', 'push adds pre[i] + stones[i].', 'Storing totals ending at i shifts every index by one.', 'Building prefix sums.'),
      N(8, 'Creates an n × n table of zeros.', 'dp[i][j] will hold the cheapest cost to shrink piles i..j as far as they can go; a single pile costs 0.', 'Two nested maps make fresh rows.', 'A 3-D table with a pile count also works but is k times larger.', 'Allocating an interval DP table.'),
      N(9, 'Visits range lengths from 2 up to n.', 'A range\'s answer uses shorter ranges only, so shorter ones must be ready.', 'len grows by one each pass; length 1 is already 0.', 'Iterating i downwards with j upwards gives the same order guarantee.', 'Filling an interval DP by length.'),
      N(10, 'Visits each start i for this length.', 'Every range of this length needs its own answer.', 'i runs while the range end stays inside the row.', 'Computing j first and looping on it works the same.', 'Enumerating ranges of one length.'),
      N(11, 'Works out the range end, j.', 'The range is piles i..j.', 'Adds len - 1 to the start i.', 'Storing it saves recomputing it on each line below.', 'Interval bounds from start and length.'),
      N(12, 'Starts best at Infinity.', 'No split has been tried yet.', 'Infinity loses to any real cost in Math.min.', 'Starting from the first split\'s cost works too.', 'A running minimum with a sentinel.'),
      N(13, 'Tries split points m stepping by k - 1.', 'The left part i..m must shrink to exactly one pile, which only happens when its length is 1 more than a multiple of k - 1.', 'm starts at i and grows by k - 1 while it is before j.', 'Stepping by 1 tries splits whose left part cannot become one pile.', 'Skipping impossible states in an interval DP.'),
      N(14, 'Prices this split and keeps the cheaper.', 'Left part as one pile plus the right part shrunk as far as it goes.', 'dp[i][m] + dp[m + 1][j]; Math.min keeps the smaller.', 'Recomputing those parts recursively is the brute force.', 'Combining two smaller intervals.'),
      N(16, 'Checks whether this range can end as a single pile.', 'Only then is a final merge of k piles possible, costing the range total.', '(len - 1) must be a multiple of k - 1.', 'Adding the total on every range would charge merges that never happen.', 'Deciding when the closing merge applies.'),
      N(17, 'Adds the range total for the final merge.', 'The last merge combines every stone in i..j once.', 'pre[j + 1] - pre[i] is the range sum.', 'Summing stones in a loop costs O(n).', 'Range sums from prefix sums.'),
      N(19, 'Stores the answer for piles i..j.', 'Longer ranges will read it.', 'A plain assignment into the table.', 'Keeping only best without storing loses the sub-answer.', 'Filling one DP cell.'),
      N(22, 'Returns the answer for the whole row.', 'Piles 0..n-1 form the full range and, after the check, can end as one pile.', 'Reads dp[0][n - 1].', 'Nothing more is needed: the -1 case was handled first.', 'Reading the top interval of the DP.'),
    ],
    complexity: { time: 'O(n³/k)', space: 'O(n²)', reason: 'There are O(n²) ranges and each tries about n/(k - 1) split points; the table holds n² entries and the prefix sums n + 1.' },
  },
  teaching: {
    statement: 'Some piles of stones stand in a row. One move merges exactly k neighbouring piles into one, and costs the total stones in those k piles. Return the smallest total cost to end with a single pile, or -1 if that is impossible.',
    inputFormat: 'stones: the number of stones in each pile, left to right. k: how many neighbouring piles one move merges.',
    outputFormat: 'One number: the smallest total cost, or -1.',
    intuition: 'Look at the last move: it merges k piles, and each of them came from a contiguous range of the original row. So the answer for a range is built from answers for smaller ranges. Each move removes k - 1 piles, which also tells you which range lengths can become one pile.',
    bruteForce: 'Recurse on (range, number of piles to make): to make one pile, make k then merge; to make p piles, split off a left range that becomes one pile. Without memory this is exponential.',
    optimal: 'Interval DP on (i, j) only, filled by length: split with the left part stepping by k - 1, and add the range total when (len - 1) is a multiple of k - 1: O(n³/k) time, O(n²) memory.',
    edgeCases: ['One pile → already done, cost 0.', '(n - 1) not a multiple of (k - 1) → impossible: -1.', 'k = 2 → every adjacent pair merge is allowed; it is the classic "merge neighbours" problem.', 'n = k → one move merges everything: the cost is the total.'],
    mistakes: ['Forgetting the -1 feasibility check.', 'Adding the range total for every range, not only ranges that can end as one pile.', 'Stepping split points by 1, which mixes in left parts that cannot become one pile.', 'Merging non-neighbouring piles.'],
    hints: ['How many piles does one move remove?', 'Which original piles ended up inside each of the k piles merged by the very last move?', 'When can a range of length len become exactly one pile?'],
    interview: 'Start with the feasibility count (n - 1) % (k - 1). Then the 3-D state (i, j, piles), then note the pile count is fixed by the length, giving the 2-D DP with the k - 1 step. Prefix sums make each final merge O(1).',
  },
  examples: [
    { name: 'Merge pairs', raw: { stones: '4, 1, 3, 2', k: '2' }, why: 'With k = 2 every pair of neighbours may merge; the order of merges changes the total cost.' },
    { name: 'Impossible', raw: { stones: '4, 1, 3, 2', k: '3' }, why: 'Four piles minus two per move can never reach one pile, so the answer is -1.' },
    { name: 'Single pile', raw: { stones: '7', k: '2' }, why: 'Already one pile: nothing to merge, cost 0.' },
    { name: 'Triples', raw: { stones: '2, 6, 1, 5, 3', k: '3' }, why: 'Two moves of three piles; the split points jump by k - 1 = 2.' },
  ],
  generate(rand) {
    const k = randInt(rand, 2, rand() < 0.5 ? 3 : 6);
    const n = rand() < 0.7 ? Math.min(MAX_N, 1 + (k - 1) * randInt(rand, 0, Math.floor((MAX_N - 1) / (k - 1)))) : randInt(rand, 1, MAX_N);
    const stones = Array.from({ length: n }, (): number => randInt(rand, 1, 20));
    return { stones: stones.join(', '), k: S(k) };
  },
});
