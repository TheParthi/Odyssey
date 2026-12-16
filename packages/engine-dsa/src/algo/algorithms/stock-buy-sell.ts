import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

interface In {
  readonly prices: number[];
}

const S = String;

const brute: Approach<In, number> = {
  key: 'brute',
  name: 'Every buy day with every later sell day',
  idea: 'A trade is a pair of days: a buying day and a later selling day. Trying every such pair and keeping the largest gain is obviously correct, but there are about n²/2 pairs, so the work grows with the square of the number of days.',
  listing: `function solve({ prices }) {
  let best = 0;
  for (let buy = 0; buy < prices.length; buy++) {
    for (let sell = buy + 1; sell < prices.length; sell++) {
      best = Math.max(best, prices[sell] - prices[buy]);
    }
  }
  return best;
}`,
  syntaxLines: [6, 7, 9],
  notes: [
    N(1, 'Declares solve, which takes the list of daily prices.', 'The best single trade depends only on the prices and their order.', 'The input object is destructured so the list can be used by its name.', 'A plain function keeps the idea visible; nothing else needs to be passed in.', 'Any "best pair of positions" question over a list.'),
    N(2, 'Starts the best profit at 0, the result of not trading at all.', 'Skipping the trade is allowed, so the answer is never below 0.', 'A let that the inner loop only ever raises.', 'Seeding with −Infinity would report a loss when prices only fall.', 'A running maximum with a "do nothing" option.'),
    N(3, 'Picks each day in turn as the buying day.', 'Every trade starts on some day, so trying them all misses nothing.', 'A counting loop over every index of the list.', 'The last day can never be a buying day; the inner loop simply does nothing there.', 'Enumerating the first element of every pair.'),
    N(4, 'Picks each later day as the selling day.', 'A share can only be sold after it was bought, so sell starts at buy + 1.', 'A nested counting loop that begins just after the buying day.', 'Starting at buy would also allow a zero-profit same-day trade, which changes nothing.', 'Enumerating ordered pairs i < j.'),
    N(5, 'Prices this trade and keeps it if it beats the best so far.', 'The answer is the largest gain over all trades tried.', 'Subtracts the buying price from the selling price and takes Math.max.', 'Remembering the two days as well is easy if the trade itself is wanted.', 'Brute-force maximum over all pairs.'),
    N(8, 'Returns the largest profit found over all pairs.', 'Every possible trade has been compared, so nothing better exists.', 'A plain return of the running maximum.', 'The one-pass approach reaches the same number with far less work.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Two nested loops try all n(n − 1)/2 buy-sell pairs once each; only the running best is stored.' },
  run({ prices }, t) {
    const n = prices.length;
    let best = 0;
    let bestPair: [number, number] | null = null;
    t.emit('init', 2, 'best = 0: if no trade earns anything, not trading is the answer.', arrayViz(prices), [['best', best]]);
    for (let buy = 0; ; buy++) {
      t.emit('buy', 3, buy < n ? `Try buying on day ${S(buy)} at price ${S(prices[buy] ?? 0)}.` : 'Every day has been tried as the buying day.', arrayViz(prices, { marks: buy < n ? { buy } : {}, best: bestPair }), [['buy', buy]]);
      if (buy >= n) break;
      for (let sell = buy + 1; ; sell++) {
        t.emit('sell', 4, sell < n ? `Pair it with selling on day ${S(sell)} at price ${S(prices[sell] ?? 0)}.` : `No more selling days after buying on day ${S(buy)}.`, arrayViz(prices, { marks: sell < n ? { buy, sell } : { buy }, best: bestPair }), [['buy', buy], ['sell', sell]]);
        if (sell >= n) break;
        const gain = (prices[sell] ?? 0) - (prices[buy] ?? 0);
        const before = best;
        if (gain > best) {
          best = gain;
          bestPair = [buy, sell];
        }
        t.emit('price', 5, `${S(prices[sell] ?? 0)} − ${S(prices[buy] ?? 0)} = ${S(gain)}; best = max(${S(before)}, ${S(gain)}) = ${S(best)}.`, arrayViz(prices, { marks: { buy, sell }, highlight: [buy, sell], best: bestPair }), [['gain', gain], ['best', best]]);
      }
    }
    t.emit('done', 8, `The largest profit over all pairs is ${S(best)}.`, arrayViz(prices, { best: bestPair }), [['answer', best]]);
    return best;
  },
};

const listing = `function solve({ prices }) {
  let minPrice = prices[0];
  let best = 0;
  for (let i = 1; i < prices.length; i++) {
    best = Math.max(best, prices[i] - minPrice);
    minPrice = Math.min(minPrice, prices[i]);
  }
  return best;
}`;

export const stockBuySell: AlgorithmDef<In, number> = {
  id: 'stock-buy-sell',
  title: 'Best time to buy and sell stock (one trade)',
  source: tufCredit(50, 'Best time to buy and sell stock', 437, [tufPage('best-time-to-buy-and-sell-stock', 'Best time to buy and sell stock'), leetcode('best-time-to-buy-and-sell-stock', 121, 'Best Time to Buy and Sell Stock')]),
  family: 'dp',
  catalogueIds: ['t0050'],
  optimalName: 'One pass with the cheapest price so far',
  approaches: [brute],
  fields: [{ name: 'prices', label: 'Prices', hint: 'One price per day, whole numbers from 0 to 999. Up to 16.' }],
  limits: '1–16 prices, each from 0 to 999.',
  parse(raw) {
    const p = intList(raw['prices'], 'prices', { min: 1, max: 16, lo: 0, hi: 999 });
    return p.ok ? { ok: true, input: { prices: p.input } } : p;
  },
  run({ prices }, t) {
    let minPrice = prices[0] ?? 0;
    let minAt = 0;
    let best = 0;
    let bestPair: [number, number] | null = null;
    const pic = (i: number | null, hl: number[] = []) => arrayViz(prices, { marks: i === null ? { buy: minAt } : { buy: minAt, i }, highlight: hl, best: bestPair });
    t.emit('min', 2, `minPrice = ${String(minPrice)}: the cheapest day to buy so far is day 0.`, pic(null), [['minPrice', minPrice]]);
    t.emit('best', 3, 'best = 0: not trading at all earns 0, so the answer is never negative.', pic(null), [['minPrice', minPrice], ['best', best]]);
    for (let i = 1; i < prices.length; i++) {
      const p = prices[i] ?? 0;
      t.emit('visit', 4, `Day ${String(i)}: price ${String(p)}. Could we sell today?`, pic(i, [i]), [['i', i], ['minPrice', minPrice], ['best', best]]);
      const profit = p - minPrice;
      if (profit > best) {
        best = profit;
        bestPair = [minAt, i];
      }
      t.emit('sell?', 5, `Selling today after buying at ${String(minPrice)} earns ${String(profit)}. ${bestPair !== null && bestPair[1] === i && best === profit ? 'A new best.' : `best stays ${String(best)}.`}`, pic(i, [minAt, i]), [['i', i], ['minPrice', minPrice], ['best', best]]);
      if (p < minPrice) {
        minPrice = p;
        minAt = i;
      }
      t.emit('buy?', 6, minAt === i ? `${String(p)} is the cheapest price yet: future sales should buy on day ${String(i)}.` : `${String(p)} is not cheaper than ${String(minPrice)}; keep the old buying day.`, pic(i, [i]), [['i', i], ['minPrice', minPrice], ['best', best]]);
    }
    t.emit('done', 8, best === 0 ? 'Prices never rose after a low, so the best is not to trade: 0.' : `Best single trade: buy on day ${String(bestPair?.[0] ?? 0)}, sell on day ${String(bestPair?.[1] ?? 0)}, profit ${String(best)}.`, arrayViz(prices, { best: bestPair }), [['best', best]]);
    return best;
  },
  oracle({ prices }) {
    let best = 0;
    for (let b = 0; b < prices.length; b++) for (let s = b + 1; s < prices.length; s++) best = Math.max(best, (prices[s] ?? 0) - (prices[b] ?? 0));
    return best;
  },
  format: (o) => String(o),
  listing,
  syntaxLines: [7, 9],
  notes: [
    { line: 1, what: 'Declares the function; the input is a list of daily prices.', why: 'One purchase followed later by one sale; find the largest profit.', how: 'The prices are only read.', choice: 'Return only the profit; the picture also shows which days.', when: 'Max difference with order constraint: best later minus earlier.' },
    { line: 2, what: 'Remembers the cheapest price seen so far.', why: 'For a sale today, the best buy is the cheapest earlier day.', how: 'Starts with day 0.', choice: 'One number replaces looking back over every earlier day.', when: 'Keeping a prefix minimum while scanning.' },
    { line: 3, what: 'Starts the best profit at 0.', why: 'Not trading is allowed and earns nothing.', how: 'Profit only ever increases.', choice: 'Seeding with −Infinity would report losses; this problem does not.', when: 'Maximum with a "do nothing" option.' },
    { line: 4, what: 'Considers each later day as the selling day.', why: 'Every trade has a selling day; checking each covers all trades.', how: 'n − 1 iterations.', choice: 'One pass instead of every buy/sell pair (O(n²), the oracle).', when: 'Linear scans with a prefix summary.' },
    { line: 5, what: 'Tries selling today.', why: 'Profit today is price minus the cheapest earlier price.', how: 'Compare with the best so far.', choice: 'Line 5 runs before line 6 so the buy day is strictly earlier than the sell day.', when: 'Order-sensitive DP: decide with yesterday\'s state.' },
    { line: 6, what: 'Updates the cheapest price.', why: 'Today may be a better day to buy for future sales.', how: 'Prefix minimum update.', choice: 'Swapping lines 5 and 6 would allow buying and selling on the same day — harmless here (profit 0), wrong in variants.', when: 'Maintaining a running minimum.' },
    { line: 8, what: 'Returns the best profit.', why: 'Every selling day has been tried with its best buying day.', how: 'A non-negative number.', choice: 'Track the two days too if they are needed.', when: 'End of a one-pass DP.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass; two numbers of state (cheapest price, best profit).' },
  teaching: {
    statement: 'You are given the price of a stock on each of several days. Buy once and sell once on a later day to make the largest profit. If no profit is possible, return 0.',
    inputFormat: 'A non-empty list of non-negative whole-number prices, one per day.',
    outputFormat: 'One number: the largest profit, or 0.',
    intuition: 'Walk forward through the days remembering the cheapest day so far; each day, ask what selling today would earn.',
    bruteForce: 'Try every buy day with every later sell day and keep the largest gain: O(n²) time, O(1) memory.',
    optimal: 'Keep the running minimum price and the best profit: O(n) time, O(1) memory.',
    edgeCases: ['Prices only fall or stay flat → the answer is 0.', 'Only one day → nothing to sell later, so 0.', 'The cheapest day is the last day → cannot sell after it.'],
    mistakes: ['Taking max − min without checking that the min comes first.', 'Returning a negative profit.'],
    hints: ['If you sell on day i, which day should you have bought on?', 'Can you know that without looking back each time?'],
    interview: 'Point out the order constraint and why the largest price minus the smallest fails when the low comes after the high (for example 8, 2); then give the pairs brute force and the prefix-minimum scan.',
  },
  examples: [
    { name: 'Low in the middle', raw: { prices: '9, 4, 7, 2, 8, 5' }, why: 'Buying at 2 on day 3 and selling at 8 on day 4 earns 6, more than any trade that buys at 4.' },
    { name: 'Falling prices', raw: { prices: '12, 10, 7, 7, 3' }, why: 'Every later price is lower or equal, so no trade gains anything: 0.' },
    { name: 'Late low', raw: { prices: '3, 8, 1, 2' }, why: 'The cheapest price, 1, comes too late: buying at 3 and selling at 8 earns 5, more than 2 − 1.' },
    { name: 'One day', raw: { prices: '6' }, why: 'With one day there is nothing to sell on later, so the answer is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 14);
    return { prices: Array.from({ length: n }, () => randInt(rand, 0, 40)).join(', ') };
  },
};
