import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly prob: number[];
  readonly target: number;
}

const MAX_N = 8;
const PROB = /^(0(\.\d{1,2})?|1(\.0{1,2})?|\.\d{1,2})$/;

const header = solveNote(
  'returns the chance that exactly target of the tossed coins land heads',
  'prob, one heads-chance per coin, and target',
  'A plain function is enough: the chances are only read and one probability comes back.',
  'Counting outcomes of independent yes/no events, each with its own chance.',
);

function parseProbs(raw: string | undefined): Parsed<number[]> {
  const text = (raw ?? '').trim();
  if (text === '') return err('prob', 'Enter at least one heads-chance between 0 and 1, separated by commas.');
  const parts = text.split(/[\s,]+/).filter((p) => p.length > 0);
  if (parts.length > MAX_N) return err('prob', `${S(parts.length)} coins is over the limit of ${S(MAX_N)}.`);
  for (const p of parts) {
    if (!PROB.test(p)) return err('prob', `"${p}" is not a chance between 0 and 1 with at most two decimals (like 0.25).`);
  }
  return { ok: true, input: parts.map(Number) };
}

/** Five decimals; the tiny nudge makes values that sit exactly on a rounding boundary round the same way whatever order the sums were added in. */
const fixed5 = (x: number): string => (Math.round(x * 1e5 + 1e-6) / 1e5).toFixed(5);
const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;

export const tossStrangeCoins = problem<In, number>({
  id: 'toss-strange-coins',
  title: 'Toss Strange Coins',
  source: restCredit(499, 'Toss Strange Coins', [
    tufPage('toss-strange-coins', 'Toss Strange Coins'),
    doocs(1230, 'Toss Strange Coins'),
    page('Code360: "Toss Strange Coins" (similar problem; title differs per the list, not checked by hand)', 'https://www.naukri.com/code360/problems/toss-strange-coins_1459385', 'related'),
    leetcode('toss-strange-coins', 1230, 'Toss Strange Coins'),
  ]),
  family: 'dp',
  catalogueIds: ['t0499'],
  fields: [
    { name: 'prob', label: 'Heads chances', hint: `Numbers from 0 to 1 with at most two decimals (like 0.4), separated by commas. 1 to ${S(MAX_N)} coins.` },
    { name: 'target', label: 'Target heads', hint: 'A whole number from 0 up to the number of coins.' },
  ],
  limits: `1–${S(MAX_N)} coins, each chance from 0 to 1 with at most two decimals; target from 0 to the number of coins. (The original allows 1,000 coins; eight keeps all 2^n outcomes of the plain recursion inside the step budget.) Answers are printed to 5 decimals.`,
  parse(raw): Parsed<In> {
    const p = parseProbs(raw['prob']);
    if (!p.ok) return p;
    const t = intValue(raw['target'], 'target', 0, p.input.length);
    if (!t.ok) return t;
    return { ok: true, input: { prob: p.input, target: t.input } };
  },
  oracle({ prob, target }) {
    const n = prob.length;
    let total = 0;
    for (let mask = 0; mask < 1 << n; mask++) {
      let heads = 0;
      let chance = 1;
      for (let c = 0; c < n; c++) {
        const up = (mask >> c) & 1;
        heads += up;
        chance *= up === 1 ? (prob[c] ?? 0) : 1 - (prob[c] ?? 0);
      }
      if (heads === target) total += chance;
    }
    return total;
  },
  format: fixed5,
  pic(v, input) {
    if (Array.isArray(v['dp'])) {
      const dp = (v['dp'] as number[]).map(r4);
      const j = typeof v['j'] === 'number' && v['j'] >= 0 && v['j'] < dp.length ? v['j'] : -1;
      return arrayViz(dp, { marks: j >= 0 ? { j } : {}, highlight: j >= 0 ? [j] : [] });
    }
    const coins = input.prob.map(r4);
    const i = typeof v['i'] === 'number' && v['i'] < coins.length ? v['i'] : -1;
    return arrayViz(coins, { marks: i >= 0 ? { i } : {}, highlight: i >= 0 ? [i] : [], settled: i >= 0 ? Array.from({ length: i }, (_, k) => k) : [] });
  },
  brute: {
    name: 'Branch on heads or tails for every coin',
    idea: 'Coin i lands heads with chance prob[i] or tails with chance 1 - prob[i]. Recurse on both outcomes, carrying the heads count; at the end a path is worth 1 if it hit the target exactly. Weighting each branch by its chance sums the probability over all 2^n outcomes.',
    watch: ['i', 'heads'],
    listing: `function solve({ prob, target }) {
  function toss(i, heads) {
    if (i === prob.length) {
      return heads === target ? 1 : 0;
    }
    return prob[i] * toss(i + 1, heads + 1) + (1 - prob[i]) * toss(i + 1, heads);
  }
  return toss(0, 0);
}`,
    notes: [
      header,
      N(2, 'Declares toss(i, heads): the chance of finishing on exactly target heads from coin i on, with heads so far.', 'The future only depends on which coin is next and how many heads are already in.', 'Two parameters: the next coin and the heads count.', 'Carrying the whole outcome sequence would work but adds nothing.', 'Recursion over independent binary choices.'),
      N(3, 'Checks whether every coin has been tossed.', 'With no coins left the outcome is settled.', 'i equal to the number of coins ends the path.', 'Stopping early when heads passes target is a valid pruning step, left out to keep it plain.', 'The base case of a recursion over positions.'),
      N(4, 'Returns 1 if the path hit the target exactly, else 0.', 'A finished path either counts fully or not at all; the chances were multiplied in on the way down.', 'A ternary on heads === target.', 'Returning heads and comparing in the caller would spread the rule around.', 'Turning a finished path into a 0/1 indicator.'),
      N(6, 'Adds the heads branch weighted by prob[i] and the tails branch weighted by 1 - prob[i].', 'The two outcomes of coin i are exclusive, so their chances add (the law of total probability).', 'heads + 1 for the heads branch, heads unchanged for tails.', 'Listing outcomes first and summing later would hold 2^n paths in memory.', 'Expected value over a binary branch.'),
      N(8, 'Starts with the first coin and no heads yet.', 'That is the whole question.', 'toss(0, 0) returns the probability.', 'Starting from the last coin backwards would work symmetrically.', 'Kicking off a recursion.'),
    ],
    complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Each coin doubles the number of paths, so about 2^(n+1) calls are made; the call stack is n deep.' },
  },
  better: {
    name: 'Same recursion, remembering each (coin, heads so far)',
    idea: 'toss(i, heads) depends only on i and heads, so at most (n + 1)² different calls exist even though there are 2^n paths. Store each answer in a table the first time and reuse it.',
    watch: ['i', 'heads', 'memo'],
    listing: `function solve({ prob, target }) {
  const memo = prob.map(() => new Array(prob.length + 1).fill(-1));
  function toss(i, heads) {
    if (i === prob.length) {
      return heads === target ? 1 : 0;
    }
    if (memo[i][heads] !== -1) {
      return memo[i][heads];
    }
    memo[i][heads] = prob[i] * toss(i + 1, heads + 1) + (1 - prob[i]) * toss(i + 1, heads);
    return memo[i][heads];
  }
  return toss(0, 0);
}`,
    notes: [
      header,
      N(2, 'Makes the memo: one row per coin, one slot per possible heads count, all -1.', 'Each (coin, heads) state needs a place for its probability; -1 means "not yet".', 'Probabilities are never negative, so -1 cannot be mistaken for an answer.', 'A Map keyed by "i,heads" works too, but array slots are simpler here.', 'Top-down dynamic programming over a two-number state.'),
      N(3, 'Declares toss(i, heads), the chance of ending on target from coin i with heads so far.', 'Same state as the plain recursion; only caching is added.', 'Two parameters: next coin and heads count.', 'Changing the state would change what the memo slots mean.', 'A recursion whose calls repeat.'),
      N(4, 'Checks whether every coin has been tossed.', 'The outcome is then settled.', 'i equal to the number of coins.', 'Storing base cases in the memo is unnecessary.', 'The base case of the recursion.'),
      N(5, 'Returns 1 on exactly target heads, else 0.', 'Chances were already multiplied in by the callers.', 'A ternary on heads === target.', 'Returning booleans would need converting before multiplying.', 'Turning a finished path into a 0/1 indicator.'),
      N(7, 'Checks whether this state was already solved.', 'Many paths reach the same (coin, heads) pair, e.g. heads-then-tails and tails-then-heads.', 'Any value other than -1 is a finished probability.', 'Using undefined as the marker works too.', 'The cache lookup of memoised recursion.'),
      N(8, 'Returns the stored probability.', 'The subtree below this state was solved once already.', 'Reads memo[i][heads] straight back.', 'Recomputing gives the same value more slowly.', 'A cache hit in memoised recursion.'),
      N(10, 'Computes heads-branch and tails-branch chances and stores the sum.', 'Exclusive outcomes add; each is weighted by the coin\'s chance.', 'The recursive calls may now be cache hits.', 'Storing before both calls return would save a partial sum.', 'Filling the cache with a total-probability step.'),
      N(11, 'Returns the probability for this state.', 'The caller weights it by its own coin\'s chance.', 'Reads the slot just filled.', 'Returning the expression directly would skip the store.', 'Ending a memoised call.'),
      N(13, 'Starts with the first coin and no heads.', 'That is the whole question.', 'toss(0, 0) fills only the states that are reachable.', 'Filling the table bottom-up is the next version.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'There are at most n · (n + 1) states, each solved once with constant work; the table has that many slots and the stack is n deep.' },
  },
  optimal: {
    name: 'Bottom-up, one row of "exactly j heads" chances',
    idea: 'dp[j] is the chance of exactly j heads among the coins tossed so far. Adding coin i: exactly j heads now means j heads before and tails now, or j - 1 before and heads now. Updating j from high to low lets one array hold both the old and the new row. Only counts up to target matter.',
    watch: ['i', 'j', 'dp'],
    listing: `function solve({ prob, target }) {
  const dp = new Array(target + 1).fill(0);
  dp[0] = 1;
  let j = -1;
  for (let i = 0; i < prob.length; i++) {
    for (j = Math.min(i + 1, target); j >= 1; j--) {
      dp[j] = dp[j] * (1 - prob[i]) + dp[j - 1] * prob[i];
    }
    dp[0] = dp[0] * (1 - prob[i]);
    j = -1;
  }
  return dp[target];
}`,
    notes: [
      header,
      N(2, 'Makes dp with slots for 0..target heads, all 0.', 'Counts above target can never come back down, so they are not needed.', 'new Array(target + 1).fill(0).', 'Keeping n + 1 slots works but wastes the slots past target.', 'Bottom-up dynamic programming over a count.'),
      N(3, 'Sets dp[0] = 1: before any toss, zero heads is certain.', 'Every later chance is built from this starting certainty.', 'A plain assignment of probability 1.', 'Starting all at 0 would make every answer 0.', 'Seeding a probability table.'),
      N(4, 'Declares j, the heads count being updated.', 'Declared before the loops so the picture can always read it.', '-1 means "not updating a slot right now".', 'A loop-local let would hide it from the panel between coins.', 'Reusing one cursor across passes.'),
      N(5, 'Adds the coins one by one.', 'Each coin turns the row "after i coins" into "after i + 1 coins".', 'i runs over every coin.', 'Recursion over coins reaches the same states top-down.', 'Bottom-up dynamic programming over items.'),
      N(6, 'Walks the heads counts from high to low, down to 1.', 'dp[j] reads dp[j - 1] from before this coin; going downwards keeps it unchanged until it is read.', 'Starts at min(i + 1, target): i + 1 coins cannot give more heads than that.', 'Going upwards would read a dp[j - 1] already updated for this coin.', 'The reverse-order trick of one-row knapsack updates.'),
      N(7, 'New chance of j heads: (j heads, then tails) + (j - 1 heads, then heads).', 'The two ways to reach exactly j heads after this coin are exclusive, so they add.', 'Old dp[j] times 1 - prob[i], plus old dp[j - 1] times prob[i].', 'A second array for the new row avoids the reverse order at O(target) extra memory.', 'A total-probability transition.'),
      N(9, 'New chance of zero heads: zero before and tails now.', 'Zero heads has only one way to arise.', 'dp[0] times 1 - prob[i]; done after the loop that read the old dp[0].', 'Folding it into the loop needs a guard for dp[-1].', 'Updating the edge slot of a row.'),
      N(10, 'Parks j at -1 between coins.', 'The picture stops marking a slot.', 'A plain assignment of the "not updating" value.', 'Leaving j at 0 would mark a slot that is not being updated.', 'Clearing a cursor after its pass ends.'),
      N(12, 'Returns the chance of exactly target heads.', 'After the last coin, dp[target] is the answer.', 'Reads the last slot of the row.', 'Summing several slots would answer "at least" or "at most" instead.', 'Reading the answer off a finished table.'),
    ],
    complexity: { time: 'O(n · target)', space: 'O(target)', reason: 'Each of the n coins updates at most target + 1 slots once; one row of target + 1 chances is kept.' },
  },
  teaching: {
    statement: 'You have a handful of unfair coins. Coin i lands heads with its own chance prob[i] (between 0 and 1). You toss every coin once. What is the probability that exactly target of them land heads?',
    inputFormat: 'prob: a list of chances between 0 and 1 (here with at most two decimals). target: a whole number from 0 up to the number of coins.',
    outputFormat: 'One probability between 0 and 1, printed with exactly 5 decimal places (rounded half up), e.g. 0.37500.',
    intuition: 'Coins are independent, so tossing them one at a time and tracking only "how many heads so far" is enough. The chance of j heads after a new coin comes from j heads before (then tails) or j - 1 before (then heads).',
    bruteForce: 'Branch on heads or tails for every coin, weighting each branch by its chance, and sum the paths that hit the target: O(2ⁿ) time.',
    optimal: 'Keep one row dp[0..target] of "exactly j heads" chances and fold in each coin, updating j from high to low: O(n · target) time, O(target) memory.',
    edgeCases: ['A single coin → the answer is prob[0] for target 1, or 1 - prob[0] for target 0.', 'target = 0 → the product of all tails chances.', 'Coins with chance 0 or 1 → they never or always land heads.', 'target larger than the number of coins is refused by the input.'],
    mistakes: ['Updating dp[j] from low to high, which uses the new dp[j - 1] by mistake.', 'Forgetting to update dp[0] for each coin.', 'Comparing floating-point answers exactly; the original accepts any answer within 10^-5, so here they are printed to 5 decimals.'],
    hints: ['After tossing some coins, does the order of heads and tails matter, or only the count?', 'How can you have exactly j heads after one more coin?'],
    interview: 'Mention independence, the 2ⁿ baseline, then the count-based DP; point out the reverse-order update for one row and that the table only needs target + 1 slots.',
  },
  examples: [
    { name: 'Four mixed coins', raw: { prob: '0.5, 0.2, 0.9, 0.4', target: '2' }, why: 'Several paths reach two heads by different coins; the memo reuses shared states and the row update folds them together.' },
    { name: 'No heads wanted', raw: { prob: '0.3, 0.6', target: '0' }, why: 'target = 0: only the all-tails path counts, 0.7 · 0.4 = 0.28.' },
    { name: 'Single coin', raw: { prob: '0.75', target: '1' }, why: 'The smallest input: the answer is the coin\'s own chance.' },
    { name: 'Certain and impossible coins', raw: { prob: '1, 0, 0.5', target: '1' }, why: 'The first coin is always heads and the second never, so the third must be tails: 0.5.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const prob = Array.from({ length: n }, () => {
      const x = rand();
      if (x < 0.1) return '0';
      if (x < 0.2) return '1';
      return (randInt(rand, 1, 99) / 100).toFixed(2);
    });
    return { prob: prob.join(', '), target: S(randInt(rand, 0, n)) };
  },
});
