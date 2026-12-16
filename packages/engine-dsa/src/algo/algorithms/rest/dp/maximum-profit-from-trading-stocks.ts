import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly present: number[];
  readonly future: number[];
  readonly budget: number;
}

const MAX_N = 7;
const MAX_PRICE = 20;
const MAX_FUTURE = 30;
const MAX_BUDGET = 40;

const header = solveNote(
  'returns the largest profit reachable by buying each stock at most once without spending more than the budget',
  'present (today\'s prices), future (next year\'s prices) and budget',
  'A plain function is enough: the prices are only read and one number comes back.',
  'Any "pick a subset of items under a spending cap" question: the 0/1 knapsack.',
);

function draw(v: Vars, input: In): Viz {
  if (Array.isArray(v['dp'])) {
    const dp = v['dp'] as number[];
    const marks: Record<string, number> = {};
    if (typeof v['j'] === 'number' && v['j'] >= 0 && v['j'] < dp.length) marks['j'] = v['j'];
    return arrayViz(dp, { marks, highlight: Object.values(marks) });
  }
  const gains = input.present.map((p, k) => (input.future[k] ?? 0) - p);
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] < gains.length) marks['i'] = v['i'];
  return arrayViz(gains, { marks, highlight: Object.values(marks) });
}

export const maximumProfitFromTradingStocks = problem<In, number>({
  id: 'maximum-profit-from-trading-stocks',
  title: 'Maximum Profit From Trading Stocks',
  source: restCredit(387, 'Maximum Profit From Trading Stocks', [
    tufPage('maximum-profit-from-trading-stocks', 'Maximum Profit From Trading Stocks'),
    doocs(2291, 'Maximum Profit From Trading Stocks'),
    leetcode('maximum-profit-from-trading-stocks', 2291, 'Maximum Profit From Trading Stocks'),
  ]),
  family: 'dp',
  catalogueIds: ['t0387'],
  fields: [
    { name: 'present', label: 'Price today', hint: `Whole numbers from 0 to ${S(MAX_PRICE)}, separated by commas. 1 to ${S(MAX_N)} stocks.` },
    { name: 'future', label: 'Price next year', hint: `Whole numbers from 0 to ${S(MAX_FUTURE)}, one per stock, same count as today's prices.` },
    { name: 'budget', label: 'Budget', hint: `A whole number from 0 to ${S(MAX_BUDGET)}: the most you may spend today.` },
  ],
  limits: `1–${S(MAX_N)} stocks; today's prices 0–${S(MAX_PRICE)}, next year's 0–${S(MAX_FUTURE)}; budget 0–${S(MAX_BUDGET)}. (The original allows 1000 stocks, prices up to 100 and a budget up to 1000; these keep the plain recursion and the budget table readable.)`,
  parse(raw): Parsed<In> {
    const p = intList(raw['present'], 'present', { min: 1, max: MAX_N, lo: 0, hi: MAX_PRICE });
    if (!p.ok) return p;
    const f = intList(raw['future'], 'future', { min: 1, max: MAX_N, lo: 0, hi: MAX_FUTURE });
    if (!f.ok) return f;
    if (f.input.length !== p.input.length) return err('future', `Give one future price per stock: ${S(p.input.length)} expected, ${S(f.input.length)} given.`);
    const b = intValue(raw['budget'], 'budget', 0, MAX_BUDGET);
    if (!b.ok) return b;
    return { ok: true, input: { present: p.input, future: f.input, budget: b.input } };
  },
  oracle({ present, future, budget }) {
    let best = 0;
    for (let mask = 0; mask < 1 << present.length; mask++) {
      let spent = 0;
      let gain = 0;
      present.forEach((p, k) => {
        if ((mask >> k) & 1) {
          spent += p;
          gain += (future[k] ?? 0) - p;
        }
      });
      if (spent <= budget && gain > best) best = gain;
    }
    return best;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Buy or skip each stock, recursively',
    idea: 'For stock i, either skip it or (if the money left allows) buy it and add its profit. Recurse on the next stock with the money that remains and keep the better result. Every subset is tried: 2^n paths.',
    watch: ['i', 'left', 'best'],
    listing: `function solve({ present, future, budget }) {
  function pick(i, left) {
    if (i === present.length) {
      return 0;
    }
    let best = pick(i + 1, left);
    if (present[i] <= left) {
      best = Math.max(best, future[i] - present[i] + pick(i + 1, left - present[i]));
    }
    return best;
  }
  return pick(0, budget);
}`,
    notes: [
      header,
      N(2, 'Declares pick(i, left): the best profit from stocks i onward with left money still to spend.', 'Once earlier stocks are decided, only the money left matters for the rest.', 'Two parameters: the stock index and the remaining budget.', 'Passing the list of bought stocks would carry more than is needed.', 'The usual take-or-skip recursion of a knapsack.'),
      N(3, 'Checks whether every stock has been decided.', 'With no stocks left there is no more profit to make.', 'i equal to the number of stocks ends the path.', 'Stopping when left reaches 0 is not enough: a free stock (price 0) could still be bought.', 'The base case of a recursion over items.'),
      N(4, 'Returns 0 profit for "no stocks left".', 'The caller adds the profits of the stocks it bought.', 'A plain zero keeps the sums right.', 'Returning -Infinity would forbid finishing, which is wrong.', 'The neutral value of a sum at the end of a path.'),
      N(6, 'Tries skipping stock i first and keeps that result as best.', 'Skipping is always allowed, so it is a safe starting answer.', 'pick(i + 1, left) keeps all the money for the remaining stocks.', 'Starting best at 0 and calling skip later gives the same result.', 'The "leave it" branch of a knapsack.'),
      N(7, 'Checks whether stock i is affordable with the money left.', 'You may not spend more than the budget.', 'Compares today\'s price with left.', 'Allowing it and rejecting negative budgets at the base case also works but explores dead paths.', 'Pruning a choice that breaks the cap.'),
      N(8, 'Tries buying stock i and keeps the better of buying and skipping.', 'Buying earns future - present and leaves less money for the rest.', 'Profit of stock i plus pick(i + 1, left - present[i]), folded in with Math.max.', 'Skipping loss-making stocks up front is an optimisation, not needed for correctness: Math.max refuses them anyway.', 'The "take it" branch of a knapsack.'),
      N(10, 'Returns the best profit for stocks i onward.', 'Both choices for stock i have been compared.', 'best holds the larger of skip and buy.', 'Returning the chosen stocks would need a list carried along.', 'Ending a recursive step with its best value.'),
      N(12, 'Starts at stock 0 with the whole budget.', 'That is exactly the question asked.', 'pick(0, budget).', 'Starting from the last stock works just as well.', 'Kicking off a recursion over items.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Every stock is either bought or skipped, so up to 2^n paths are explored; the call stack is n deep.' },
  },
  better: {
    name: 'Same recursion, remembering each (stock, money left)',
    idea: 'pick(i, left) depends only on i and left, so there are at most n · (budget + 1) different calls. Store each answer the first time and return it straight away on any repeat.',
    watch: ['i', 'left', 'best', 'memo'],
    listing: `function solve({ present, future, budget }) {
  const memo = present.map(() => new Array(budget + 1).fill(-1));
  function pick(i, left) {
    if (i === present.length) {
      return 0;
    }
    if (memo[i][left] !== -1) {
      return memo[i][left];
    }
    let best = pick(i + 1, left);
    if (present[i] <= left) {
      best = Math.max(best, future[i] - present[i] + pick(i + 1, left - present[i]));
    }
    memo[i][left] = best;
    return best;
  }
  return pick(0, budget);
}`,
    notes: [
      header,
      N(2, 'Makes a memo table: one row per stock, one slot per possible amount of money left.', 'Each (stock, money left) pair needs a place to keep its answer.', 'Every slot starts at -1, meaning "not worked out yet"; real answers are never negative.', 'A Map keyed by "i,left" also works but is slower.', 'Top-down dynamic programming on a knapsack.'),
      N(3, 'Declares pick(i, left), the best profit from stocks i onward with left money.', 'Same state as the plain recursion; only the cache is new.', 'Two parameters: stock index and money left.', 'Changing the state would change what the table means.', 'Any recursion whose calls repeat.'),
      N(4, 'Checks whether every stock has been decided.', 'No stocks left means no more profit.', 'i equal to the number of stocks ends the path.', 'Caching the base case is possible but unnecessary.', 'The base case of the recursion.'),
      N(5, 'Returns 0 for "no stocks left".', 'The caller adds its own profit on top.', 'A plain zero, so sums stay correct.', 'Anything else would bend every total.', 'The neutral value of a sum.'),
      N(7, 'Checks whether this (stock, money left) was solved before.', 'Two different buying histories can leave the same money at the same stock.', 'Any slot not equal to -1 holds a finished answer.', 'undefined as the marker also works; -1 keeps the table numeric.', 'The cache lookup of memoised recursion.'),
      N(8, 'Returns the stored answer.', 'The whole subtree under this state has already been explored.', 'Reads memo[i][left].', 'Recomputing gives the same number, only slower.', 'A cache hit in memoised recursion.'),
      N(10, 'Tries skipping stock i and keeps that as best.', 'Skipping is always allowed.', 'pick(i + 1, left), possibly a cache hit now.', 'Trying "buy" first works equally well.', 'The "leave it" branch of a knapsack.'),
      N(11, 'Checks whether stock i fits in the money left.', 'Spending above the budget is not allowed.', 'Compares today\'s price with left.', 'Letting left go negative and refusing later wastes calls.', 'Pruning a choice that breaks the cap.'),
      N(12, 'Tries buying stock i and keeps the better total.', 'Buying earns future - present but leaves less money.', 'Profit plus pick(i + 1, left - present[i]), folded in with Math.max.', 'Separate variables for both branches would read the same.', 'The "take it" branch of a knapsack.'),
      N(14, 'Saves this state\'s answer in the memo table.', 'Any later call with the same (i, left) returns at once.', 'Writes best into memo[i][left].', 'Saving before both branches are tried would store a partial answer.', 'Filling the cache after a state is solved.'),
      N(15, 'Returns the best profit for stocks i onward.', 'The caller adds it to its own choice.', 'best is the larger of skip and buy.', 'Returning memo[i][left] is the same value.', 'Ending a memoised call.'),
      N(17, 'Starts at stock 0 with the whole budget.', 'That is the question asked.', 'pick(0, budget).', 'A bottom-up table removes the recursion entirely (the optimal approach).', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n · budget)', space: 'O(n · budget)', reason: 'There are n · (budget + 1) states and each does constant work besides its two calls; the memo table holds one number per state.' },
  },
  optimal: {
    name: 'Bottom-up knapsack over one budget row',
    idea: 'dp[j] is the best profit spending at most j. For each stock with a positive profit, walk j from the budget down to its price and let dp[j] take the stock if dp[j - price] + profit is better. Walking down makes sure each stock is used at most once.',
    watch: ['i', 'gain', 'j', 'dp'],
    listing: `function solve({ present, future, budget }) {
  const dp = new Array(budget + 1).fill(0);
  for (let i = 0; i < present.length; i++) {
    const gain = future[i] - present[i];
    if (gain <= 0) {
      continue;
    }
    for (let j = budget; j >= present[i]; j--) {
      dp[j] = Math.max(dp[j], dp[j - present[i]] + gain);
    }
  }
  return dp[budget];
}`,
    notes: [
      header,
      N(2, 'Makes dp, one slot per amount of money from 0 to budget, all 0.', 'Before any stock is considered, the best profit at every budget is 0.', 'new Array(budget + 1).fill(0).', 'A full n × (budget + 1) table also works but only the latest row is ever read.', 'The space-saving form of a 0/1 knapsack.'),
      N(3, 'Considers each stock in turn.', 'After stock i, dp describes the best profits using stocks 0..i only.', 'i runs over every stock.', 'The order of the stocks does not change the answer.', 'The outer loop of a knapsack.'),
      N(4, 'Works out the profit of stock i.', 'Buying it earns next year\'s price minus today\'s.', 'future[i] - present[i]; it may be zero or negative.', 'Precomputing all gains in an array would work as well.', 'Scoring an item before deciding on it.'),
      N(5, 'Checks whether stock i earns nothing.', 'A stock with no gain can never improve any total, so it can be skipped.', 'gain <= 0 sends the loop to the next stock.', 'Leaving the check out is still correct; Math.max would refuse it, slot by slot.', 'Skipping useless items early.'),
      N(6, 'Skips to the next stock.', 'Nothing in dp changes for a stock not worth buying.', 'continue jumps to the next pass of the outer loop.', 'An else block around the inner loop would read the same.', 'Leaving a loop pass early.'),
      N(8, 'Walks the budget from the top down to stock i\'s price.', 'Going downward means dp[j - price] still holds the value from before stock i, so the stock is counted at most once.', 'j starts at budget and stops at present[i], the smallest budget that can afford it.', 'Walking upward would let one stock be bought many times (the unbounded knapsack).', 'The 0/1 knapsack\'s reverse inner loop.'),
      N(9, 'Lets budget j either skip stock i or buy it on top of the best with j - price.', 'Those are the only two choices for stock i at budget j.', 'Math.max of the old dp[j] and dp[j - present[i]] + gain.', 'Writing into a second array would avoid the reverse loop but uses more memory.', 'The knapsack transition.'),
      N(12, 'Returns the best profit spending at most the budget.', 'dp[budget] has seen every stock and every way of spending up to the budget.', 'Reads the last slot.', 'Taking the maximum of the whole row gives the same value here, because dp only grows with j.', 'Reading the answer from a knapsack table.'),
    ],
    complexity: { time: 'O(n · budget)', space: 'O(budget)', reason: 'Each stock walks the budget row once; only one row of budget + 1 numbers is kept.' },
  },
  teaching: {
    statement: 'You may buy shares of several companies today and sell them all next year. For each company you know today\'s price and next year\'s price, and you may buy at most one share of each. You cannot spend more than your budget today. What is the largest total profit you can make?',
    inputFormat: 'present: today\'s price of each stock. future: next year\'s price of each stock, in the same order. budget: the most you may spend today.',
    outputFormat: 'One whole number: the largest total profit (0 if no purchase helps).',
    intuition: 'Each stock is an item with a weight (today\'s price) and a value (the profit). Choosing items under a weight limit to maximise value is the 0/1 knapsack.',
    bruteForce: 'Recursively buy or skip each stock, keeping the money left, and return the best total: 2^n paths.',
    optimal: 'A one-row knapsack table over the budget, filled from the top down for each stock: O(n · budget) time and O(budget) memory.',
    edgeCases: ['Budget 0 → only stocks that cost 0 today can be bought.', 'A single stock → buy it if it fits and makes a profit, otherwise 0.', 'Every stock loses money → the answer is 0: buy nothing.', 'A stock whose price is 0 today can always be bought.'],
    mistakes: ['Walking the inner loop upward, which buys the same stock more than once.', 'Starting the answer at -Infinity or counting loss-making stocks — buying nothing is always allowed.', 'Using the profit, not today\'s price, as the item\'s weight.'],
    hints: ['Which number limits you (the weight) and which number you want large (the value)?', 'If dp[j] is the best profit with at most j spent, how does one new stock change it?'],
    interview: 'Name it as a 0/1 knapsack right away, give the 2-D recurrence, then compress to one row with a reverse loop and explain why the direction matters.',
  },
  examples: [
    { name: 'Four stocks, room for two', raw: { present: '6, 3, 8, 4', future: '11, 5, 14, 2', budget: '14' }, why: 'Stocks 0 and 2 together cost 14 and earn 5 + 6 = 11; stock 3 loses money and is skipped.' },
    { name: 'Budget 0', raw: { present: '0, 2', future: '3, 9', budget: '0' }, why: 'Only the free stock can be bought, earning 3.' },
    { name: 'Single stock that does not fit', raw: { present: '9', future: '15', budget: '5' }, why: 'The one stock costs more than the budget, so the answer is 0.' },
    { name: 'Cheapest and most profitable differ', raw: { present: '5, 4, 3, 2, 6', future: '9, 9, 6, 5, 7', budget: '9' }, why: 'Many subsets fit; the best is 4 + 2 + 3 = 9 spent for 5 + 3 + 3 = 11 profit.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const present = Array.from({ length: n }, () => randInt(rand, 0, MAX_PRICE));
    const future = Array.from({ length: n }, () => randInt(rand, 0, MAX_FUTURE));
    const budget = rand() < 0.1 ? 0 : randInt(rand, 0, MAX_BUDGET);
    return { present: present.join(', '), future: future.join(', '), budget: S(budget) };
  },
});
