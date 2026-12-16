import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly prices: number[];
}

const MAX_N = 10;
const MAX_V = 100;

const header = solveNote(
  'returns the largest total price of a set of days whose prices rise exactly as fast as the days pass',
  'prices, one price per day',
  'A plain function fits: one list goes in and one number comes out.',
  'Finding the best group of records that lie on one straight line of slope 1, such as steady one-per-day growth.',
);

export const maximumLinearStockScore = problem<In, number>({
  id: 'maximum-linear-stock-score',
  title: 'Maximum Linear Stock Score',
  source: restCredit(560, 'Maximum Linear Stock Score', [
    tufPage('maximum-linear-stock-score', 'Maximum Linear Stock Score'),
    doocs(2898, 'Maximum Linear Stock Score'),
    leetcode('maximum-linear-stock-score', 2898, 'Maximum Linear Stock Score'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0560'],
  fields: [{ name: 'prices', label: 'Prices', hint: `Whole numbers from 1 to ${S(MAX_V)}, separated by commas. 1 to ${S(MAX_N)} of them.` }],
  limits: `1–${S(MAX_N)} prices, each 1–${S(MAX_V)}. (The original allows 100,000 prices up to 10^9, so totals need 64-bit numbers; ten small prices keep every step visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['prices'], 'prices', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!a.ok) return a;
    return { ok: true, input: { prices: a.input } };
  },
  oracle({ prices }) {
    const n = prices.length;
    let top = 0;
    for (let mask = 1; mask < 1 << n; mask++) {
      const picked = prices.map((_, k) => k).filter((k) => (mask >> k) & 1);
      let linear = true;
      for (let t = 1; t < picked.length; t++) {
        const a = picked[t - 1] ?? 0;
        const b = picked[t] ?? 0;
        if ((prices[b] ?? 0) - (prices[a] ?? 0) !== b - a) linear = false;
      }
      if (linear) top = Math.max(top, picked.reduce((s, k) => s + (prices[k] ?? 0), 0));
    }
    return top;
  },
  format: (o) => S(o),
  pic(v, input) {
    const table = v['sumByKey'] instanceof Map ? (v['sumByKey'] as Map<number, number>) : new Map<number, number>();
    const i = typeof v['i'] === 'number' && v['i'] < input.prices.length ? v['i'] : null;
    const key = typeof v['key'] === 'number' ? v['key'] : null;
    return hashViz(input.prices, table, i, key === null ? null : S(key), key === null ? null : table.has(key));
  },
  brute: {
    name: 'Grow the longest chain from every starting day',
    idea: 'Start a selection at each day i. Walk the later days and add day j whenever the price rose by exactly the number of days since the last chosen day. All prices are positive, so taking every fitting day only helps. Keep the best total over all starts.',
    watch: ['i', 'last', 'score', 'j', 'best'],
    pic(v, input) {
      const marks: Record<string, number> = {};
      for (const k of ['i', 'last', 'j']) {
        const x = v[k];
        if (typeof x === 'number' && x < input.prices.length) marks[k] = x;
      }
      return arrayViz(input.prices, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ prices }) {
  let best = 0;
  for (let i = 0; i < prices.length; i++) {
    let last = i;
    let score = prices[i];
    for (let j = i + 1; j < prices.length; j++) {
      if (prices[j] - prices[last] === j - last) {
        score += prices[j];
        last = j;
      }
    }
    best = Math.max(best, score);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best score at 0.', 'Every real selection has a positive total, so the first one replaces it.', 'Prices are at least 1, so 0 is below every possible answer.', 'Starting at -Infinity works too but is not needed with positive prices.', 'A running maximum with a safe start value.'),
      N(3, 'Picks the first day i of the selection.', 'Each day may be the earliest day of the best selection.', 'i runs over every index.', 'Trying every subset of days instead costs 2^n.', 'The outer loop of a try-every-start search.'),
      N(4, 'Remembers the last chosen day, which is i so far.', 'The next day must rise from this one by exactly the gap in days.', 'last starts at i and moves forward when a day is added.', 'Comparing against day i alone also works, using prices[i] + (j - i).', 'Tracking the tail of a growing chain.'),
      N(5, 'Starts the selection\'s total with day i\'s price.', 'A selection of one day is always allowed.', 'score holds the sum of the chosen prices.', 'Starting at 0 and adding day i in the loop is the same with one more step.', 'Seeding a running total.'),
      N(6, 'Looks at each later day j.', 'Any later day that fits the line can join.', 'j runs from i + 1 to the end.', 'Looking back at earlier days would count each chain from several ends.', 'Scanning forward to extend a chain.'),
      N(7, 'Checks whether day j rose by exactly the number of days since day last.', 'That is the rule for two neighbouring chosen days.', 'Price difference compared with index difference.', 'Testing prices[j] - j against prices[i] - i is the same rule in another form.', 'Checking that a point lies on a line of slope 1.'),
      N(8, 'Adds day j\'s price to the total.', 'Day j fits, and with positive prices adding it never hurts.', 'score grows by prices[j].', 'Skipping some fitting days can only lower the total.', 'Extending a running total.'),
      N(9, 'Makes day j the new last chosen day.', 'The next candidate is compared with this day.', 'last is overwritten with the index j.', 'Keeping last fixed at i gives the same result because the rule is a straight line.', 'Moving the tail of a chain.'),
      N(12, 'Keeps the larger of best and this selection\'s total.', 'This start\'s chain may be the best so far.', 'Math.max returns the larger number.', 'An if (score > best) best = score does the same.', 'Updating a running maximum.'),
      N(14, 'Returns the best total found.', 'Every start has been tried.', 'best is at least the largest single price.', 'Returning the chosen days would need them stored.', 'The end of a try-every-start search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n starts scans all later days once; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Group days by price minus day number',
    idea: 'Two chosen days fit together exactly when prices[i] - i is the same for both, so a valid selection is any set of days sharing that value. Sum the prices per value in a hash map in one pass and keep the largest sum.',
    watch: ['sumByKey', 'best', 'i', 'key', 'total'],
    listing: `function solve({ prices }) {
  const sumByKey = new Map();
  let best = 0;
  for (let i = 0; i < prices.length; i++) {
    const key = prices[i] - i;
    const total = (sumByKey.get(key) ?? 0) + prices[i];
    sumByKey.set(key, total);
    best = Math.max(best, total);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates the map from price minus day number to the sum of those prices.', 'Days sharing that value form one valid selection.', 'A Map keyed by the number prices[i] - i.', 'An array cannot be used directly because the key can be negative and huge.', 'Grouping by a derived key with a hash map.'),
      N(3, 'Starts the best score at 0.', 'Any group\'s total is positive, so the first one replaces it.', 'Prices are at least 1.', 'Taking the maximum over the map after the loop also works.', 'A running maximum.'),
      N(4, 'Walks the days once, left to right.', 'Each day joins exactly one group.', 'i runs over every index.', 'No second loop is needed: groups never need to be compared pairwise.', 'The single pass of a group-and-sum.'),
      N(5, 'Works out the day\'s key, its price minus its index.', 'prices[j] - prices[i] = j - i is the same as prices[j] - j = prices[i] - i.', 'One subtraction.', 'Using 1-based day numbers shifts every key by 1 and changes nothing.', 'Turning a pairwise rule into a per-item key.'),
      N(6, 'Adds the price to its group\'s running sum.', 'The group\'s total so far plus this day.', 'get gives the old sum or undefined, which ?? turns into 0.', 'Checking has first takes another line.', 'Updating a running sum per group.'),
      N(7, 'Stores the group\'s new sum.', 'Later days with the same key add to it.', 'set writes total under key.', 'Writing before reading would lose the old sum.', 'Saving an updated group total.'),
      N(8, 'Keeps the larger of best and this group\'s sum.', 'The group just grew and may now be the best.', 'Math.max returns the larger number.', 'Scanning the map at the end gives the same answer.', 'Updating a running maximum.'),
      N(10, 'Returns the best group total.', 'Every day has joined its group.', 'best is the largest sum over all keys.', 'Returning the key too would identify the winning line.', 'The end of a group-and-sum pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass with O(1) average map work per day; the map holds up to n different keys.' },
  },
  teaching: {
    statement: 'You get the price of a stock on n days in a row (day 0, 1, 2, …). Choose a non-empty set of days. The set is linear when, for every two neighbouring chosen days a < b, the price went up by exactly b - a between them. The score of a set is the sum of the chosen prices. Return the highest score a linear set can have.',
    inputFormat: 'prices: a list of positive whole numbers, the price on each day in order.',
    outputFormat: 'One whole number: the largest total price of a linear set of days (it can exceed 32 bits in the original limits).',
    intuition: 'The rule prices[b] - prices[a] = b - a rearranges to prices[b] - b = prices[a] - a. So a linear set is just a group of days sharing the value price minus day number, and since prices are positive, the best set takes the whole group. Sum each group and take the largest.',
    bruteForce: 'Start a chain at every day and add every later day that fits: O(n²) time, too slow for 100,000 days. Trying every subset would be O(2^n).',
    optimal: 'Group by prices[i] - i in a hash map, summing prices, and keep the largest sum: O(n) time, O(n) memory.',
    edgeCases: ['A single day: the answer is its price.', 'Strictly decreasing prices: no two days fit, so the answer is the largest single price.', 'One very large price can beat a long chain of small ones.', 'With prices up to 10^9 and 100,000 days, totals need a 64-bit integer.'],
    mistakes: ['Requiring the chosen days to be next to each other; gaps are allowed if the price rose by the gap.', 'Using an absolute difference, which wrongly lets falling prices fit.', 'Storing the sum in a 32-bit integer in a typed language.'],
    hints: ['Rewrite prices[b] - prices[a] = b - a so each side mentions only one day.', 'Once days are grouped by that value, which days of a group should you take?'],
    interview: 'Confirm that the chosen days need not be adjacent. The key step is the rearrangement to prices[i] - i; after that it is a group-by-and-sum. Mention 64-bit totals.',
  },
  examples: [
    { name: 'Chain with a gap', raw: { prices: '1, 5, 3, 7, 8' }, why: 'Days 1, 3, 4 (prices 5, 7, 8) share price minus day = 4: total 20. Days 0 and 2 share 1 and give only 4.' },
    { name: 'One big price wins', raw: { prices: '10, 2, 3, 4' }, why: 'Days 1–3 form a chain worth 9, but day 0 alone is worth 10.' },
    { name: 'Single day', raw: { prices: '42' }, why: 'The smallest input: the only set is the one day, so the answer is 42.' },
    { name: 'Falling prices', raw: { prices: '5, 4, 3' }, why: 'No two days fit, so the answer is the largest single price, 5.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const base = randInt(rand, 1, 60);
    const prices = Array.from({ length: n }, (_, k) => (rand() < 0.5 ? Math.min(MAX_V, base + k) : randInt(rand, 1, rand() < 0.5 ? 15 : MAX_V)));
    return { prices: prices.join(', ') };
  },
});
