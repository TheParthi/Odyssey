import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, gridViz, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly price: number[];
  readonly tastiness: number[];
  readonly maxAmount: number;
  readonly maxCoupons: number;
}

const MAX_N = 5;
const MAX_PRICE = 15;
const MAX_TASTE = 20;
const MAX_AMOUNT = 15;
const MAX_COUPONS = 2;

const header = solveNote(
  'returns the largest total tastiness you can buy with at most maxAmount money and at most maxCoupons half-price coupons',
  'price, tastiness, maxAmount and maxCoupons',
  'A plain function is enough: lists and two limits in, one number out.',
  'Knapsack problems with a second, small resource (here coupons) besides the budget.',
);

function draw(v: Vars, input: In): Viz {
  if (Array.isArray(v['dp'])) {
    const dp = v['dp'] as number[][];
    const cur = typeof v['j'] === 'number' && typeof v['k'] === 'number' && v['j'] >= 0 && v['j'] < dp.length && v['k'] >= 0 ? ([v['j'], v['k']] as [number, number]) : null;
    return gridViz(
      dp.map((row) => row.map((x) => S(x))),
      { rowLabels: dp.map((_, a) => `money ${S(a)}`), colLabels: (dp[0] ?? []).map((_, c) => `${S(c)} coupon${c === 1 ? '' : 's'}`), current: cur, depsLabel: 'best tastiness for this money and these coupons, using the fruits seen so far' },
    );
  }
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] < input.price.length) marks['i'] = v['i'];
  return arrayViz(input.price, { marks, highlight: Object.values(marks) });
}

export const maximizeTotalTastinessOfPurchasedFruits = problem<In, number>({
  id: 'maximize-total-tastiness-of-purchased-fruits',
  title: 'Maximize Total Tastiness of Purchased Fruits',
  source: restCredit(630, 'Maximize Total Tastiness of Purchased Fruits', [
    page('TakeUForward practice page: "Maximize Total Tastiness of Purchased Fruits"', 'https://takeuforward.org/practice/dsa/maximize-total-tastiness-of-purchased-fruits'),
    doocs(2431, 'Maximize Total Tastiness of Purchased Fruits'),
    leetcode('maximize-total-tastiness-of-purchased-fruits', 2431, 'Maximize Total Tastiness of Purchased Fruits'),
  ]),
  family: 'dp',
  catalogueIds: ['t0630'],
  fields: [
    { name: 'price', label: 'Prices', hint: `Whole numbers from 0 to ${S(MAX_PRICE)}, separated by commas. 1 to ${S(MAX_N)} fruits.` },
    { name: 'tastiness', label: 'Tastiness', hint: `One whole number from 0 to ${S(MAX_TASTE)} per fruit, in the same order as the prices.` },
    { name: 'maxAmount', label: 'Money', hint: `A whole number from 0 to ${S(MAX_AMOUNT)}: the most you may spend.` },
    { name: 'maxCoupons', label: 'Coupons', hint: `A whole number from 0 to ${S(MAX_COUPONS)}: how many half-price coupons you hold.` },
  ],
  limits: `1–${S(MAX_N)} fruits, prices 0–${S(MAX_PRICE)}, tastiness 0–${S(MAX_TASTE)}, money 0–${S(MAX_AMOUNT)}, coupons 0–${S(MAX_COUPONS)}. (The original allows 100 fruits, values up to 1000 and 5 coupons; these keep the three-way search within the step budget.)`,
  parse(raw): Parsed<In> {
    const p = intList(raw['price'], 'price', { min: 1, max: MAX_N, lo: 0, hi: MAX_PRICE });
    if (!p.ok) return p;
    const t = intList(raw['tastiness'], 'tastiness', { min: 1, max: MAX_N, lo: 0, hi: MAX_TASTE });
    if (!t.ok) return t;
    if (t.input.length !== p.input.length) return err('tastiness', `Give one tastiness per fruit: ${S(p.input.length)} prices but ${S(t.input.length)} tastiness values.`);
    const a = intValue(raw['maxAmount'], 'maxAmount', 0, MAX_AMOUNT);
    if (!a.ok) return a;
    const c = intValue(raw['maxCoupons'], 'maxCoupons', 0, MAX_COUPONS);
    if (!c.ok) return c;
    return { ok: true, input: { price: p.input, tastiness: t.input, maxAmount: a.input, maxCoupons: c.input } };
  },
  oracle({ price, tastiness, maxAmount, maxCoupons }) {
    const n = price.length;
    let best = 0;
    for (let code = 0; code < 3 ** n; code++) {
      let x = code;
      let cost = 0;
      let used = 0;
      let taste = 0;
      for (let f = 0; f < n; f++) {
        const how = x % 3;
        x = Math.floor(x / 3);
        if (how === 1) cost += price[f] ?? 0;
        if (how === 2) {
          cost += Math.floor((price[f] ?? 0) / 2);
          used++;
        }
        if (how !== 0) taste += tastiness[f] ?? 0;
      }
      if (cost <= maxAmount && used <= maxCoupons) best = Math.max(best, taste);
    }
    return best;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Skip, buy, or buy with a coupon: try all three',
    idea: 'Walk the fruits in order. For each one there are three choices: leave it, pay full price, or pay half price (rounded down) with a coupon. Try every choice that is still affordable and keep the tastiest total; about 3^n paths.',
    watch: ['i', 'money', 'coupons', 'half', 'best'],
    listing: `function solve({ price, tastiness, maxAmount, maxCoupons }) {
  const n = price.length;
  function pick(i, money, coupons) {
    if (i === n) {
      return 0;
    }
    let best = pick(i + 1, money, coupons);
    if (price[i] <= money) {
      best = Math.max(best, tastiness[i] + pick(i + 1, money - price[i], coupons));
    }
    const half = Math.floor(price[i] / 2);
    if (coupons > 0 && half <= money) {
      best = Math.max(best, tastiness[i] + pick(i + 1, money - half, coupons - 1));
    }
    return best;
  }
  return pick(0, maxAmount, maxCoupons);
}`,
    notes: [
      header,
      N(2, 'Stores the number of fruits in n.', 'The recursion stops once every fruit has been decided.', 'price.length, read once.', 'Writing price.length in every check works too, just longer.', 'Naming the size a recursion runs up to.'),
      N(3, 'Declares pick(i, money, coupons): the best tastiness from fruit i on, with this much money and these coupons left.', 'Those three numbers are everything the remaining choices depend on.', 'i is the next fruit; money and coupons are what is still unspent.', 'Passing the list of bought fruits would carry more than the choices need.', 'A take-or-skip recursion with two budgets.'),
      N(4, 'Checks whether every fruit has been decided.', 'Past the last fruit there is nothing left to buy.', 'i equal to n ends this path.', 'Stopping when money hits 0 would be wrong: free fruits could still be taken.', 'The base case of a take-or-skip recursion.'),
      N(5, 'Returns 0: no more tastiness can be added.', 'The tastiness already bought is added by the callers on the way back.', 'Returns the number 0 directly.', 'Returning the running total instead needs it passed down as a fourth argument.', 'The empty answer of a maximising recursion.'),
      N(7, 'Tries leaving fruit i on the shelf.', 'Skipping is always allowed and is the starting candidate.', 'pick(i + 1, money, coupons): same budgets, next fruit.', 'Starting best at 0 and treating skip like the others works equally well.', 'The skip branch of take-or-skip.'),
      N(8, 'Checks whether fruit i is affordable at full price.', 'Spending more money than is left is not allowed.', 'Compares price[i] with the money left.', 'Recursing anyway and returning minus infinity on overspend also works but costs more calls.', 'Pruning an unaffordable branch.'),
      N(9, 'Tries buying fruit i at full price and keeps the better total.', 'Its tastiness plus the best of the rest might beat skipping.', 'Adds tastiness[i] to pick on the reduced money; Math.max keeps the larger.', 'Storing each option in its own variable first is clearer but longer.', 'The take branch of a knapsack recursion.'),
      N(11, 'Works out the coupon price of fruit i: half, rounded down.', 'A coupon halves the price and the problem rounds down.', 'Math.floor(price[i] / 2).', 'price[i] >> 1 gives the same for these non-negative numbers.', 'Preparing the cost of the discounted option.'),
      N(12, 'Checks that a coupon is left and the half price is affordable.', 'The coupon option needs both budgets to allow it.', 'Both tests joined with &&.', 'Checking only money would let more coupons be used than you hold.', 'Pruning on two resources at once.'),
      N(13, 'Tries buying fruit i with a coupon and keeps the better total.', 'Paying less now can leave money for other fruits.', 'Adds tastiness[i] to pick with less money and one coupon fewer.', 'Using a coupon on every fruit greedily can waste coupons on cheap fruits.', 'The third branch of a three-way choice.'),
      N(15, 'Returns the best total from fruit i on.', 'All three options have been compared.', 'best holds the largest of them.', 'Returning the choices too would allow printing the basket.', 'Ending a maximising recursion.'),
      N(17, 'Starts at fruit 0 with the full money and every coupon.', 'That is the whole question.', 'pick(0, maxAmount, maxCoupons).', 'A loop-based search over 3^n codes gives the same answer.', 'Kicking off a recursion.'),
    ],
    complexity: { time: 'O(3^n)', space: 'O(n)', reason: 'Each fruit splits the search three ways, so up to 3^n paths are tried; the call stack is n deep.' },
  },
  better: {
    name: 'The same search, memoised on (fruit, money, coupons)',
    idea: 'Different baskets often reach the same fruit with the same money and coupons left; the best finish from there is then the same. Cache it under the key "i,money,coupons" so each state is solved once.',
    watch: ['i', 'money', 'coupons', 'key', 'half', 'best', 'memo'],
    listing: `function solve({ price, tastiness, maxAmount, maxCoupons }) {
  const n = price.length;
  const memo = new Map();
  function pick(i, money, coupons) {
    if (i === n) {
      return 0;
    }
    const key = i + ',' + money + ',' + coupons;
    if (memo.has(key)) {
      return memo.get(key);
    }
    let best = pick(i + 1, money, coupons);
    if (price[i] <= money) {
      best = Math.max(best, tastiness[i] + pick(i + 1, money - price[i], coupons));
    }
    const half = Math.floor(price[i] / 2);
    if (coupons > 0 && half <= money) {
      best = Math.max(best, tastiness[i] + pick(i + 1, money - half, coupons - 1));
    }
    memo.set(key, best);
    return best;
  }
  return pick(0, maxAmount, maxCoupons);
}`,
    notes: [
      header,
      N(2, 'Stores the number of fruits in n.', 'The recursion stops once every fruit has been decided.', 'price.length, read once.', 'Writing price.length in every check works too, just longer.', 'Naming the size a recursion runs up to.'),
      N(3, 'Creates an empty cache of finished states.', 'The same (fruit, money, coupons) state is reached by many baskets.', 'A Map from a text key to the best tastiness.', 'A 3-D array sized n × (money + 1) × (coupons + 1) is faster but bulkier to show.', 'Top-down dynamic programming with a composite state.'),
      N(4, 'Declares pick(i, money, coupons): the best tastiness from fruit i on with these budgets left.', 'The answer depends only on these three numbers, which makes caching safe.', 'Same parameters as the plain search.', 'Adding the bought list as a parameter would make every state unique and kill the cache.', 'A recursion whose state is small enough to cache.'),
      N(5, 'Checks whether every fruit has been decided.', 'Past the last fruit nothing more can be bought.', 'i equal to n ends this path.', 'Caching this trivial case too would only add entries.', 'The base case of the recursion.'),
      N(6, 'Returns 0: nothing more to add.', 'Callers add the tastiness bought on the way back.', 'Returns the number 0 directly.', 'Returning minus infinity here would break every total.', 'The empty answer of a maximising recursion.'),
      N(8, 'Builds the cache key from the three state numbers.', 'A Map compares arrays by identity, so the state is turned into one text value.', 'Joins i, money and coupons with commas.', 'A number key like (i * 16 + money) * 3 + coupons also works and is faster.', 'Encoding a multi-part state as a map key.'),
      N(9, 'Checks whether this state was already solved.', 'If so, the whole subtree below it can be skipped.', 'memo.has looks the key up.', 'Checking memo.get(key) !== undefined is the same here.', 'The cache lookup of memoised recursion.'),
      N(10, 'Returns the stored best for this state.', 'It was worked out by an earlier basket that reached the same state.', 'memo.get(key) reads the saved value.', 'Recomputing gives the same number after many more calls.', 'A cache hit in memoised recursion.'),
      N(12, 'Tries leaving fruit i on the shelf.', 'Skipping is always allowed and is the starting candidate.', 'pick(i + 1, money, coupons).', 'Starting best at 0 and comparing skip like the others works too.', 'The skip branch of take-or-skip.'),
      N(13, 'Checks whether fruit i is affordable at full price.', 'Overspending is not allowed.', 'Compares price[i] with the money left.', 'Recursing and rejecting negative money later costs more calls.', 'Pruning an unaffordable branch.'),
      N(14, 'Tries buying fruit i at full price and keeps the better total.', 'Its tastiness plus the best of the rest might beat skipping.', 'tastiness[i] plus pick on less money; Math.max keeps the larger.', 'Separate variables per option are clearer but longer.', 'The take branch of a knapsack recursion.'),
      N(16, 'Works out the coupon price of fruit i: half, rounded down.', 'A coupon halves the price and the problem rounds down.', 'Math.floor(price[i] / 2).', 'price[i] >> 1 gives the same for these numbers.', 'Preparing the discounted cost.'),
      N(17, 'Checks that a coupon is left and the half price is affordable.', 'The coupon option needs both budgets.', 'Two tests joined with &&.', 'Checking only money would overuse coupons.', 'Pruning on two resources.'),
      N(18, 'Tries buying fruit i with a coupon and keeps the better total.', 'Paying less now can leave money for other fruits.', 'tastiness[i] plus pick with less money and one coupon fewer.', 'Always using coupons first is a greedy guess that can fail.', 'The third branch of a three-way choice.'),
      N(20, 'Saves this state\'s best in the cache.', 'The next basket reaching the same state reads it instead of searching.', 'memo.set(key, best).', 'Forgetting this line turns the code back into the plain search.', 'The cache write of memoised recursion.'),
      N(21, 'Returns the best total from fruit i on.', 'The caller adds it to its own choice.', 'best, now also cached.', 'Returning memo.get(key) is the same value.', 'Ending a memoised call.'),
      N(23, 'Starts at fruit 0 with the full money and every coupon.', 'That is the whole question.', 'pick(0, maxAmount, maxCoupons).', 'Filling a table bottom-up removes the recursion (the optimal approach).', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n · M · C)', space: 'O(n · M · C)', reason: 'There are at most n × (M + 1) × (C + 1) states (M = money, C = coupons), each solved once with constant work; the cache holds them all.' },
  },
  optimal: {
    name: 'Bottom-up knapsack table over money and coupons',
    idea: 'dp[j][k] = the best tastiness using the fruits seen so far with at most j money and k coupons. Add one fruit at a time, walking j and k downwards so each fruit is used at most once: either pay full price from dp[j - price][k], or half price from dp[j - half][k - 1].',
    watch: ['i', 'half', 'j', 'k', 'dp'],
    listing: `function solve({ price, tastiness, maxAmount, maxCoupons }) {
  const dp = Array.from({ length: maxAmount + 1 }, () => new Array(maxCoupons + 1).fill(0));
  let i, j, k, half;
  for (i = 0; i < price.length; i++) {
    half = Math.floor(price[i] / 2);
    for (j = maxAmount; j >= half; j--) {
      for (k = maxCoupons; k >= 0; k--) {
        if (j >= price[i]) {
          dp[j][k] = Math.max(dp[j][k], dp[j - price[i]][k] + tastiness[i]);
        }
        if (k > 0) {
          dp[j][k] = Math.max(dp[j][k], dp[j - half][k - 1] + tastiness[i]);
        }
      }
    }
  }
  return dp[maxAmount][maxCoupons];
}`,
    notes: [
      header,
      N(2, 'Builds the table dp[money][coupons], all 0.', 'With no fruits considered yet, the best tastiness for any budget is 0.', 'maxAmount + 1 rows of maxCoupons + 1 zeros; each row is its own array.', 'new Array(...).fill(row) would share one row everywhere, a classic bug.', 'Setting up a 2-D knapsack table.'),
      N(3, 'Declares the loop counters and the half price once.', 'Declaring them before the loops keeps the variables panel cheap and steady.', 'let with no starting values; the loops set them.', 'Declaring them inside each for is more usual but costs the tracer more.', 'Loop variables shared by nested loops.'),
      N(4, 'Adds the fruits to the table one at a time.', 'After fruit i, the table answers the question for fruits 0..i.', 'i runs over every fruit.', 'Keeping a full 3-D table per fruit uses more memory for the same answer.', 'The item loop of a 0/1 knapsack.'),
      N(5, 'Works out fruit i\'s coupon price.', 'Both the j range and the coupon update need it.', 'Math.floor(price[i] / 2).', 'Computing it in the inner loop repeats the work.', 'Hoisting a per-item value out of the inner loops.'),
      N(6, 'Walks the money budget from high to low, down to the half price.', 'Going downwards means dp[j - cost] still holds the value before fruit i, so the fruit is not bought twice.', 'j stops at half because below it neither option is affordable.', 'Walking upwards would allow buying the same fruit again (the unbounded knapsack).', 'The capacity loop of a 0/1 knapsack, in reverse.'),
      N(7, 'Walks the coupon count from high to low.', 'dp[j - half][k - 1] must also be the value from before this fruit, and with half = 0 it is the same row.', 'k runs from maxCoupons down to 0.', 'Upwards would let one fruit use two coupons when its half price is 0.', 'A second capacity loop in reverse.'),
      N(8, 'Checks that the full price fits in budget j.', 'A row index below 0 does not exist.', 'Compares j with price[i].', 'Starting j at price[i] would skip the coupon-only budgets in between.', 'Guarding the full-price transition.'),
      N(9, 'Takes the better of not buying fruit i and buying it at full price.', 'Buying adds its tastiness to the best that fits in the money left.', 'dp[j - price[i]][k] + tastiness[i] against the current dp[j][k].', 'Writing into a fresh table avoids the reverse loops but doubles memory.', 'The take-or-skip update of a knapsack.'),
      N(11, 'Checks that budget k has a coupon to spend.', 'k - 1 must not go below 0.', 'Compares k with 0.', 'A separate loop for k ≥ 1 would split the code in two.', 'Guarding the coupon transition.'),
      N(12, 'Takes the better of the current best and buying fruit i with a coupon.', 'The coupon option costs half the money and one coupon.', 'dp[j - half][k - 1] + tastiness[i] against dp[j][k].', 'Using the updated dp[j][k] from line 9 is fine: it is already a valid option for this cell.', 'A second resource in the knapsack update.'),
      N(17, 'Returns the best for the full money and every coupon.', 'dp[j][k] means "at most j and k", so the last cell is the answer.', 'dp[maxAmount][maxCoupons].', 'Taking the maximum over the whole table gives the same value here.', 'Reading the answer off a knapsack table.'),
    ],
    complexity: { time: 'O(n · M · C)', space: 'O(M · C)', reason: 'Each of the n fruits updates every (money, coupon) cell once; only one (M + 1) × (C + 1) table is kept, with M = money and C = coupons.' },
  },
  teaching: {
    statement: 'A stall has n fruits; fruit i costs price[i] and has tastiness tastiness[i]. You have maxAmount money and maxCoupons coupons. Each fruit can be bought at most once, either at full price or, by spending one coupon on it, at half price rounded down. No fruit can take two coupons. Find the largest total tastiness you can buy without spending more than your money or coupons.',
    inputFormat: 'price and tastiness: lists of the same length, one entry per fruit. maxAmount: the money available. maxCoupons: the number of coupons.',
    outputFormat: 'One whole number: the largest total tastiness that fits both budgets (0 if nothing is bought).',
    intuition: 'This is the 0/1 knapsack with a second budget. For every fruit there are three choices — skip, full price, half price with a coupon — and the best finish only depends on which fruit you are at and how much money and how many coupons remain.',
    bruteForce: 'Recursively try skip / full / coupon for each fruit, pruning unaffordable branches: O(3^n) time.',
    optimal: 'A table dp[money][coupons] updated once per fruit, walking both budgets downwards so each fruit is used once: O(n · maxAmount · maxCoupons) time, O(maxAmount · maxCoupons) memory.',
    edgeCases: ['A single fruit: buy it at full price, with a coupon, or not at all.', 'maxCoupons = 0: it is a plain 0/1 knapsack.', 'A fruit with price 0 (or 1, whose half is 0) costs nothing with a coupon.', 'maxAmount = 0: only fruits whose (coupon) price is 0 can be bought.'],
    mistakes: ['Walking money upwards in the table, which buys the same fruit many times.', 'Rounding the half price up instead of down.', 'Using two coupons on one fruit.'],
    hints: ['Forget coupons for a moment: what is the classic table for "best value within a budget"?', 'A coupon is a second, small budget. What extra index does the table need?'],
    interview: 'Name it as a 0/1 knapsack with two capacities, give the three-way recurrence, then memoise and finally roll it into a 2-D table iterated in reverse. Point out that coupons ≤ 5 keeps the extra dimension cheap.',
  },
  examples: [
    { name: 'A coupon makes room for a second fruit', raw: { price: '8, 4, 10, 6', tastiness: '5, 3, 9, 4', maxAmount: '12', maxCoupons: '1' }, why: 'Halving the price-10 fruit to 5 leaves room for the price-6 fruit: 9 + 4 = 13, more than any full-price basket.' },
    { name: 'No coupons', raw: { price: '7, 3, 5', tastiness: '6, 2, 5', maxAmount: '10', maxCoupons: '0' }, why: 'Edge case: a plain knapsack. Best is 7 + 3 for 6 + 2 = 8.' },
    { name: 'One fruit, only a coupon makes it affordable', raw: { price: '7', tastiness: '6', maxAmount: '3', maxCoupons: '1' }, why: 'The smallest input: 7 halves to 3, which fits exactly, so the answer is 6.' },
    { name: 'Free fruits and two coupons', raw: { price: '0, 5, 9, 1', tastiness: '2, 7, 8, 3', maxAmount: '7', maxCoupons: '2' }, why: 'Coupons on the 9 and the 5 (4 + 2) plus the free and price-1 fruits fit in 7: all four, 20. Many baskets share states, so the cache is hit.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const price = Array.from({ length: n }, () => randInt(rand, 0, MAX_PRICE));
    const tastiness = Array.from({ length: n }, () => randInt(rand, 0, MAX_TASTE));
    return { price: price.join(', '), tastiness: tastiness.join(', '), maxAmount: S(randInt(rand, 0, MAX_AMOUNT)), maxCoupons: S(randInt(rand, 0, MAX_COUPONS)) };
  },
});
