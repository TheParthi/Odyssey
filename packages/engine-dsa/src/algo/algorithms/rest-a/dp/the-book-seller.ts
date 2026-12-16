import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly x: number;
  readonly prices: number[];
  readonly pages: number[];
}

const MAX_N = 6;
const MAX_X = 30;
const MAX_PRICE = 20;

const header = solveNote(
  'returns the most pages you can own by buying each book at most once without spending more than x',
  'x (the budget), prices and pages (one entry per book, same order)',
  'A plain function is enough; the recursive helper only needs the book index and the money left.',
  'Any "pick items under a budget to maximise value" task: cargo loading, ad slots, project selection.',
);

export const theBookSeller = problem<In, number>({
  id: 'the-book-seller',
  title: 'The Book Seller',
  source: restCredit(1119, 'The Book Seller', [tufPage('the-book-seller', 'The Book Seller')]),
  family: 'dp',
  catalogueIds: ['t1119'],
  fields: [
    { name: 'x', label: 'Budget x', hint: `A whole number from 1 to ${String(MAX_X)}.` },
    { name: 'prices', label: 'Prices', hint: `1 to ${String(MAX_N)} whole numbers from 1 to ${String(MAX_PRICE)}, separated by commas: the price of each book.` },
    { name: 'pages', label: 'Pages', hint: 'One whole number from 1 to 1000 per book, in the same order as the prices.' },
  ],
  limits: `1–${String(MAX_N)} books, prices 1–${String(MAX_PRICE)}, pages 1–1000, budget 1–${String(MAX_X)}. (The original allows 1000 books and a budget of 100,000; small values keep the budget table on one screen and the take-or-skip recursion inside the step budget.)`,
  parse(raw): Parsed<In> {
    const x = intValue(raw['x'], 'x', 1, MAX_X);
    if (!x.ok) return x;
    const prices = intList(raw['prices'], 'prices', { min: 1, max: MAX_N, lo: 1, hi: MAX_PRICE });
    if (!prices.ok) return prices;
    const pages = intList(raw['pages'], 'pages', { min: 1, max: MAX_N, lo: 1, hi: 1000 });
    if (!pages.ok) return pages;
    if (pages.input.length !== prices.input.length) return err('pages', `There are ${S(prices.input.length)} prices, so there must be ${S(prices.input.length)} page counts; ${S(pages.input.length)} given.`);
    return { ok: true, input: { x: x.input, prices: prices.input, pages: pages.input } };
  },
  oracle({ x, prices, pages }) {
    let top = 0;
    for (let mask = 0; mask < 1 << prices.length; mask++) {
      let cost = 0;
      let got = 0;
      prices.forEach((p, k) => {
        if ((mask >> k) & 1) {
          cost += p;
          got += pages[k] ?? 0;
        }
      });
      if (cost <= x && got > top) top = got;
    }
    return top;
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    if (Array.isArray(v['dp'])) {
      const dp = v['dp'] as number[];
      const b = typeof v['b'] === 'number' ? v['b'] : -1;
      const price = input.prices[i] ?? 0;
      const marks: Record<string, number> = {};
      if (b >= 0 && b < dp.length) marks['b'] = b;
      const highlight = b >= 0 && b < dp.length && b - price >= 0 ? [b - price] : [];
      return arrayViz(dp, { marks, highlight, range: b >= 0 && b < dp.length ? [Math.max(0, b - price), b] : null });
    }
    const marks: Record<string, number> = {};
    if (i >= 0 && i < input.prices.length) marks['i'] = i;
    return arrayViz(input.prices, { marks, highlight: Object.values(marks), settled: input.prices.map((_, k) => k).filter((k) => k < i) });
  },
  brute: {
    name: 'Take or skip each book, by recursion',
    idea: 'Go through the books in order. For each one, either skip it or (if the money left allows) buy it, and keep whichever choice leads to more pages. That explores every affordable subset: up to 2^n of them.',
    watch: ['i', 'money', 'result'],
    listing: `function solve({ x, prices, pages }) {
  function best(i, money) {
    if (i === prices.length) return 0;
    let result = best(i + 1, money);
    if (prices[i] <= money) {
      result = Math.max(result, pages[i] + best(i + 1, money - prices[i]));
    }
    return result;
  }
  return best(0, x);
}`,
    notes: [
      header,
      N(2, 'Defines best(i, money): the most pages from books i onwards with money left to spend.', 'After deciding book i, what remains is the same question on fewer books and possibly less money.', 'It calls itself on i + 1, once without buying and once after buying.', 'A table indexed by money (the optimal approach) avoids repeating equal sub-questions.', 'The take-or-skip recursion of 0/1 knapsack.'),
      N(3, 'With no books left, no more pages can be added.', 'This ends every chain of decisions.', 'Returns 0 when i has passed the last book.', 'Stopping when money is 0 too is only a shortcut; books still cost at least 1.', 'The base case of an item-by-item recursion.'),
      N(4, 'First assumes book i is skipped and asks for the best from the rest.', 'Skipping is always allowed, so it is a safe starting answer.', 'Calls best(i + 1, money) with the money unchanged.', 'Trying the "buy" branch first gives the same maximum.', 'Considering the "leave it" choice.'),
      N(5, 'Checks whether book i is affordable with the money left.', 'A book that costs more than the money left cannot be bought.', 'Compares the price with money; equal is allowed.', 'Letting money go negative and returning minus infinity is another style.', 'Guarding the "take it" choice.'),
      N(6, 'Buys book i and keeps the better of the two choices.', 'Buying adds its pages but leaves less money for the remaining books.', 'pages[i] + best(i + 1, money - prices[i]), compared with the skip result.', 'Memoising best(i, money) in a table would make each pair computed once.', 'Maximising over the two choices of 0/1 knapsack.'),
      N(8, 'Returns the most pages for books i onwards.', 'Both choices for book i have been weighed.', 'result holds the larger of skip and take.', 'Returning the chosen books would need the decisions recorded too.', 'Finishing a take-or-skip recursion.'),
      N(10, 'Starts at the first book with the full budget and returns the answer.', 'That is exactly the question asked.', 'Calls best(0, x).', 'Processing the books from the last one backwards is the same recursion.', 'Launching a top-down recursion.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Every book doubles the number of decision paths when it is affordable; the recursion is n calls deep.' },
  },
  optimal: {
    name: 'One budget table, filled from high money to low',
    idea: 'dp[b] is the most pages for a spend of at most b using the books seen so far. Adding book i improves dp[b] to dp[b - price] + pages when that is larger. Going from b = x down to the price keeps each book bought at most once.',
    watch: ['i', 'b', 'dp'],
    listing: `function solve({ x, prices, pages }) {
  const dp = new Array(x + 1).fill(0);
  for (let i = 0; i < prices.length; i++) {
    for (let b = x; b >= prices[i]; b--) {
      dp[b] = Math.max(dp[b], dp[b - prices[i]] + pages[i]);
    }
  }
  return dp[x];
}`,
    notes: [
      header,
      N(2, 'Makes a table of x + 1 zeros, one per amount of money from 0 to x.', 'With no books considered, every budget buys 0 pages.', 'new Array(x + 1).fill(0).', 'A 2D table books × money is easier to read but uses n times the memory.', 'Allocating a 1D knapsack table.'),
      N(3, 'Considers the books one at a time.', 'After book i, dp describes the best choice among books 0 … i.', 'i runs over every book once.', 'The order of the books does not change the final answer.', 'The item loop of a knapsack DP.'),
      N(4, 'Visits each budget b from x down to this book\'s price.', 'Going downwards means dp[b - price] still holds the value before book i, so the book is never bought twice.', 'b starts at x and stops once the book no longer fits.', 'Going upwards would let one book be counted many times (that is the unbounded knapsack).', 'The reverse budget loop of 0/1 knapsack.'),
      N(5, 'Keeps the better of skipping the book and buying it with this budget.', 'Buying leaves b - price for the earlier books, whose best is dp[b - price].', 'Math.max of the old dp[b] and dp[b - prices[i]] + pages[i].', 'An if comparison followed by an assignment does the same.', 'The knapsack transition.'),
      N(8, 'Returns the best for the full budget.', 'dp[x] allows spending anything up to x, which is the question.', 'Reads the last cell of the table.', 'Taking the maximum of the whole table also works, but dp[x] is already that maximum.', 'Reading the answer from a knapsack table.'),
    ],
    complexity: { time: 'O(n · x)', space: 'O(x)', reason: 'Each book scans at most x + 1 budgets once; only one row of x + 1 numbers is kept.' },
  },
  teaching: {
    statement: 'A shop sells n different books. Book i costs prices[i] and has pages[i] pages. You have x to spend and may buy each book at most once. Choose books whose total price is at most x so that the total number of pages is as large as possible, and report that total.',
    inputFormat: 'x: the budget. prices: the price of each book. pages: the page count of each book, in the same order.',
    outputFormat: 'One number: the largest total of pages you can afford (0 if no book is affordable).',
    intuition: 'For each book you either buy it or not. If you knew, for every budget up to x, the best you could do with the books before it, adding this book is one comparison per budget: keep the old best, or buy it and use the best for the money left.',
    bruteForce: 'Try every subset by taking or skipping each book recursively: O(2^n).',
    optimal: 'The classic 0/1 knapsack table dp[0..x], updated once per book with the budget going downwards. O(n · x) time, O(x) memory.',
    edgeCases: ['n = 1: the answer is that book\'s pages if it is affordable, otherwise 0.', 'No book is affordable: 0.', 'Everything is affordable together: the sum of all pages.', 'Spending less than x is allowed and is often best.'],
    mistakes: ['Looping the budget upwards in the 1D table, which buys a book more than once.', 'Using dp[b] to mean "spend exactly b" and then returning dp[x] instead of the maximum.', 'Greedily buying the most pages per price, which can miss the best combination.'],
    hints: ['For one book, what are the only two choices?', 'If you knew the best for every smaller budget without this book, how would you include it?'],
    interview: 'Name it as 0/1 knapsack at once. Explain why the 1D table must go from high budgets to low, and mention that x up to 100,000 with n up to 1000 makes n · x = 10^8 simple steps, which is the intended bound.',
  },
  examples: [
    { name: 'Two cheaper books beat the biggest one', raw: { x: '10', prices: '4, 8, 5, 3', pages: '5, 12, 8, 1' }, why: 'The 8-cost book alone gives 12 pages, but the books costing 4 and 5 fit together for 13.' },
    { name: 'One book, too expensive', raw: { x: '3', prices: '5', pages: '100' }, why: 'The edge case n = 1 where nothing is affordable: 0 pages.' },
    { name: 'Everything fits', raw: { x: '20', prices: '2, 3, 4', pages: '1, 2, 3' }, why: 'The budget covers all books, so the answer is every page: 6.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hiPrice = rand() < 0.5 ? 8 : MAX_PRICE;
    const prices = Array.from({ length: n }, () => randInt(rand, 1, hiPrice));
    const pages = Array.from({ length: n }, () => randInt(rand, 1, rand() < 0.5 ? 20 : 1000));
    const x = randInt(rand, 1, MAX_X);
    return { x: S(x), prices: prices.join(', '), pages: pages.join(', ') };
  },
});
