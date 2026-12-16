import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly prices: number[];
  readonly profits: number[];
}

const header = solveNote(
  'returns the largest total profit of three items with strictly rising prices in list order, or -1 if no such three exist',
  'prices and profits',
  'A plain function is enough: two parallel lists in, one number out.',
  'Picking an increasing chain of three (cheap, mid, premium) that earns the most.',
);

export const maximumProfitableTripletsWithIncreasingPricesI = problem<In, number>({
  id: 'maximum-profitable-triplets-with-increasing-prices-i',
  title: 'Maximum Profitable Triplets With Increasing Prices I',
  source: restCredit(597, 'Maximum Profitable Triplets With Increasing Prices I', [
    page('TakeUForward practice page: "Maximum Profitable Triplets With Increasing Prices I"', 'https://takeuforward.org/practice/dsa/maximum-profitable-triplets-with-increasing-prices-i'),
    doocs(2907, 'Maximum Profitable Triplets With Increasing Prices I'),
    leetcode('maximum-profitable-triplets-with-increasing-prices-i', 2907, 'Maximum Profitable Triplets With Increasing Prices I'),
  ]),
  family: 'range-tree',
  catalogueIds: ['t0597'],
  fields: [
    { name: 'prices', label: 'Prices', hint: '3 to 10 whole numbers from 1 to 1000000, separated by commas.' },
    { name: 'profits', label: 'Profits', hint: 'One profit per price (same count), each from 1 to 1000000.' },
  ],
  limits: '3–10 items; prices and profits from 1 to 1,000,000. (The original allows up to 2,000 items; ten keeps every triple traceable.)',
  parse(raw): Parsed<In> {
    const p = intList(raw['prices'], 'prices', { min: 3, max: 10, lo: 1, hi: 1000000 });
    if (!p.ok) return p;
    const q = intList(raw['profits'], 'profits', { min: 3, max: 10, lo: 1, hi: 1000000 });
    if (!q.ok) return q;
    if (q.input.length !== p.input.length) return err('profits', `There are ${S(p.input.length)} prices but ${S(q.input.length)} profits; give one profit per price.`);
    return { ok: true, input: { prices: p.input, profits: q.input } };
  },
  oracle({ prices, profits }) {
    const idx = prices.map((_, t) => t);
    const totals = idx.flatMap((a) => idx.flatMap((b) => idx.map((c) => (a < b && b < c && (prices[a] ?? 0) < (prices[b] ?? 0) && (prices[b] ?? 0) < (prices[c] ?? 0) ? (profits[a] ?? 0) + (profits[b] ?? 0) + (profits[c] ?? 0) : -1))));
    return Math.max(-1, ...totals);
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const name of ['i', 'j', 'k']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < input.prices.length) marks[name] = x;
    }
    return arrayViz(input.prices, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every triple',
    idea: 'Check every choice of three positions i < j < k. When the prices rise strictly along them, add their profits and keep the largest total. About n³/6 triples, so it only suits small lists.',
    watch: ['i', 'j', 'k', 'best'],
    listing: `function solve({ prices, profits }) {
  const n = prices.length;
  let best = -1;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        if (prices[i] < prices[j] && prices[j] < prices[k]) {
          best = Math.max(best, profits[i] + profits[j] + profits[k]);
        }
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Saves the number of items, n.', 'All three loops stop at n.', 'prices and profits have the same length.', 'Reading prices.length in each loop works the same.', 'Naming a bound used many times.'),
      N(3, 'Starts best at -1, the answer when no triple fits.', 'The problem asks for -1 if there is no rising triple.', 'Any real total is at least 3, so the first valid triple replaces it.', 'A separate found flag would do the same with more code.', 'A running maximum with a "none" sentinel.'),
      N(4, 'Picks the first item, i.', 'Any item can be the cheapest of the three.', 'i runs over every index.', 'Stopping i at n - 3 would skip passes that find nothing anyway.', 'The outer loop of a triple search.'),
      N(5, 'Picks the middle item, j, after i.', 'The three items must appear in list order.', 'j runs from i + 1.', 'Letting j start at 0 would test orders the problem forbids.', 'Enumerating ordered triples.'),
      N(6, 'Picks the last item, k, after j.', 'k completes the triple i < j < k.', 'k runs from j + 1 to the end.', 'Nothing smarter happens here; that is the point of a brute force.', 'The innermost loop of a triple search.'),
      N(7, 'Checks that prices rise strictly along i, j, k.', 'Only strictly increasing prices make a valid triple; equal prices do not count.', 'Two comparisons joined by &&.', 'Using <= would accept equal prices, which the problem rules out.', 'Filtering candidates by an ordering rule.'),
      N(8, 'Keeps the larger of best and this triple\'s profit.', 'The answer is the maximum total over all valid triples.', 'Math.max of best and the sum of three profits.', 'Storing the triple\'s indices would let you print it too.', 'Updating a running maximum.'),
      N(13, 'Returns the best total, or -1 if none fitted.', 'Every triple has been checked.', 'best is still -1 when no rising triple exists.', 'Returning 0 for "none" would clash with the stated -1.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'Three nested loops visit about n³/6 triples, each checked in O(1); only a few numbers are stored.' },
  },
  better: {
    name: 'Fix the middle item, take the best on each side',
    idea: 'For a fixed middle j, the best triple uses the most profitable cheaper item before j and the most profitable dearer item after j — the two sides do not affect each other. Two linear scans per middle give O(n²).',
    watch: ['j', 'i', 'k', 'leftMax', 'rightMax', 'best'],
    listing: `function solve({ prices, profits }) {
  const n = prices.length;
  let best = -1;
  for (let j = 1; j < n - 1; j++) {
    let leftMax = 0;
    let rightMax = 0;
    for (let i = 0; i < j; i++) {
      if (prices[i] < prices[j]) {
        leftMax = Math.max(leftMax, profits[i]);
      }
    }
    for (let k = j + 1; k < n; k++) {
      if (prices[k] > prices[j]) {
        rightMax = Math.max(rightMax, profits[k]);
      }
    }
    if (leftMax > 0 && rightMax > 0) {
      best = Math.max(best, leftMax + profits[j] + rightMax);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Saves the number of items, n.', 'The scans on both sides of the middle stop at n.', 'prices and profits have the same length.', 'Reading prices.length each time works the same.', 'Naming a bound used many times.'),
      N(3, 'Starts best at -1, the answer when no triple fits.', 'If no middle has partners on both sides, -1 is returned.', 'Every real total is at least 3.', 'Starting at 0 would wrongly return 0 when nothing fits.', 'A running maximum with a "none" sentinel.'),
      N(4, 'Picks the middle item, j.', 'Every valid triple has exactly one middle, so trying each middle covers them all.', 'j runs from 1 to n - 2: the middle needs at least one item on each side.', 'Fixing the first item instead leaves two choices tangled together.', 'Enumerating the middle element of a triple.'),
      N(5, 'Resets the best left profit to 0 (none yet).', 'Profits are at least 1, so 0 means no cheaper item has been found.', 'A plain number per middle.', 'Using -Infinity works too but needs a different "none" test.', 'Per-candidate accumulators.'),
      N(6, 'Resets the best right profit to 0 (none yet).', 'The right side is searched independently of the left.', 'A plain number per middle.', 'Sharing one variable for both sides would mix them up.', 'Per-candidate accumulators.'),
      N(7, 'Scans the items before the middle, i.', 'The first item of the triple must come before j.', 'i runs from 0 up to j - 1.', 'Keeping a running structure instead of rescanning is what the Fenwick tree does.', 'A left-side scan around a fixed middle.'),
      N(8, 'Checks that item i is cheaper than the middle.', 'Only strictly cheaper items can come first.', 'One strict comparison of prices.', 'Using <= would allow equal prices.', 'Filtering partners by price.'),
      N(9, 'Keeps the most profitable cheaper item so far.', 'For a fixed middle, the best left partner is simply the largest profit among valid ones.', 'Math.max of leftMax and profits[i].', 'Remembering the index too would let you print the triple.', 'Taking a constrained maximum.'),
      N(12, 'Scans the items after the middle, k.', 'The last item of the triple must come after j.', 'k runs from j + 1 to the end.', 'Merging this scan into the left one would need two passes anyway.', 'A right-side scan around a fixed middle.'),
      N(13, 'Checks that item k is dearer than the middle.', 'Only strictly dearer items can come last.', 'One strict comparison of prices.', 'Using >= would allow equal prices.', 'Filtering partners by price.'),
      N(14, 'Keeps the most profitable dearer item so far.', 'The best right partner is the largest profit among valid ones.', 'Math.max of rightMax and profits[k].', 'Summing instead of maxing would answer a different question.', 'Taking a constrained maximum.'),
      N(17, 'Checks that the middle has a partner on both sides.', 'A triple needs a cheaper item before and a dearer item after.', 'Both maxima are positive only when some partner was found.', 'Skipping this test would count a "triple" of fewer than three items.', 'Guarding against missing partners.'),
      N(18, 'Keeps the larger of best and this middle\'s best triple.', 'leftMax + profits[j] + rightMax is the best triple with j in the middle.', 'Math.max with the running best.', 'Recomputing the sum later would repeat the scans.', 'Combining independent best choices.'),
      N(21, 'Returns the best total, or -1 if none fitted.', 'Every middle has been tried.', 'best is still -1 when no middle had partners on both sides.', 'Returning leftMax or rightMax would only answer part of the question.', 'The end of a middle-element enumeration.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n middles scans the rest of the list once; only a few running maxima are stored.' },
  },
  optimal: {
    name: 'Two prefix-maximum Fenwick trees over price ranks',
    idea: 'Sweep left to right with a Fenwick tree that answers "largest profit among earlier items with a smaller price" in O(log n), saving the answer per item. Sweep right to left with a second tree over mirrored ranks for "largest profit among later items with a larger price". Each item as the middle combines the two.',
    watch: ['i', 'r', 'k', 'top', 'left', 'right', 'bestLeft', 'best'],
    pic(v, input) {
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < input.prices.length) marks['i'] = v['i'];
      return arrayViz(input.prices, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ prices, profits }) {
  const n = prices.length;
  const sorted = [...new Set(prices)].sort((a, b) => a - b);
  const m = sorted.length;
  const rank = new Map(sorted.map((p, t) => [p, t + 1]));
  const left = new Array(m + 1).fill(0);
  const right = new Array(m + 1).fill(0);
  const bestLeft = new Array(n).fill(0);
  let best = -1;
  let i = 0;
  let k = 0;
  let r = 0;
  let top = 0;
  for (i = 0; i < n; i++) {
    r = rank.get(prices[i]);
    top = 0;
    for (k = r - 1; k > 0; k -= k & -k) {
      top = Math.max(top, left[k]);
    }
    bestLeft[i] = top;
    for (k = r; k <= m; k += k & -k) {
      left[k] = Math.max(left[k], profits[i]);
    }
  }
  for (i = n - 1; i >= 0; i--) {
    r = m + 1 - rank.get(prices[i]);
    top = 0;
    for (k = r - 1; k > 0; k -= k & -k) {
      top = Math.max(top, right[k]);
    }
    if (bestLeft[i] > 0 && top > 0) {
      best = Math.max(best, bestLeft[i] + profits[i] + top);
    }
    for (k = r; k <= m; k += k & -k) {
      right[k] = Math.max(right[k], profits[i]);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Saves the number of items, n.', 'Both sweeps and the saved-answers array use it.', 'prices and profits have the same length.', 'Reading prices.length each time works the same.', 'Naming a bound used many times.'),
      N(3, 'Lists the distinct prices in increasing order.', 'Prices reach 10^6, so they are replaced by their rank among the distinct prices.', 'A Set removes repeats; sort with a - b orders numbers by value.', 'Indexing the tree by raw price would need a million slots.', 'Coordinate compression before a Fenwick tree.'),
      N(4, 'Saves how many distinct prices there are, m.', 'The trees need one slot per distinct price.', 'The length of the sorted distinct list.', 'Using n slots also works but wastes space when prices repeat.', 'Sizing a compressed Fenwick tree.'),
      N(5, 'Maps each price to its rank, 1 for the cheapest.', 'Fenwick trees are 1-based, and equal prices must share one rank.', 'A Map from price to position + 1 in the sorted list.', 'Calling indexOf every time would cost O(m) per lookup.', 'Turning values into compact tree indices.'),
      N(6, 'Makes the left tree: best profit by price rank, all 0.', 'It will answer "best profit among earlier items cheaper than this one".', 'm + 1 slots, index 0 unused; 0 means "none".', 'A segment tree for range maximum works too with more code.', 'A prefix-maximum Fenwick tree.'),
      N(7, 'Makes the right tree, all 0.', 'It answers the mirror question: "best profit among later items dearer than this one".', 'Same size; ranks are mirrored so dearer means a smaller index.', 'Querying a suffix directly is not possible in a Fenwick tree, hence the mirror.', 'Reusing a prefix structure for suffix questions.'),
      N(8, 'Saves, per item, the best cheaper profit to its left.', 'The second sweep needs this value when the item becomes a middle.', 'One slot per item, 0 meaning "no cheaper item before it".', 'Running both sweeps together is impossible: the right side is unknown on the first pass.', 'Storing one sweep\'s results for a second sweep.'),
      N(9, 'Starts best at -1, the answer when no triple fits.', 'Only a middle with partners on both sides can raise it.', 'Any real total is at least 3.', 'Starting at 0 would return 0 instead of -1 when nothing fits.', 'A running maximum with a "none" sentinel.'),
      N(10, 'Declares the item index i once for both sweeps.', 'Declaring loop variables up front keeps the watched values readable.', 'Each sweep sets its own start value.', 'A let inside each for header would hide i between the sweeps.', 'Reusing one index across several loops.'),
      N(11, 'Declares the tree index k once for all four walks.', 'Every Fenwick walk reuses the same variable.', 'Each walk sets its own start.', 'Separate variables per walk would crowd the watch panel.', 'Reusing a loop variable across walks.'),
      N(12, 'Declares r, the current item\'s rank.', 'Each walk starts from the item\'s rank.', 'Set once per item from the rank map.', 'Looking the rank up inside each walk would repeat the lookup.', 'Caching a value used several times.'),
      N(13, 'Declares top, the result of the current query.', 'It holds the best partner profit found by a walk.', 'Reset to 0 before every query.', 'Returning it from a helper would split the listing.', 'Holding a range-query answer.'),
      N(14, 'Sweeps the items left to right, i.', 'When item i is reached, the left tree holds exactly the items before it.', 'i runs from 0 to n - 1.', 'Sweeping by price instead would lose the "before" order.', 'The first pass of a two-sweep method.'),
      N(15, 'Looks up the rank of item i\'s price.', 'Ranks are the tree indices.', 'rank.get returns 1 for the cheapest distinct price.', 'Binary searching sorted works too in O(log m).', 'Compressed indexing.'),
      N(16, 'Resets top before the query.', 'top collects the maximum over the visited slots.', '0 means "no cheaper item yet".', 'Forgetting the reset carries the last item\'s answer over.', 'Preparing an accumulator.'),
      N(17, 'Walks down the left tree from rank r - 1.', 'Strictly cheaper prices have ranks 1..r - 1; equal prices are left out.', 'k drops its lowest set bit each step until 0.', 'Starting at r would also count equal prices.', 'A Fenwick prefix-maximum query.'),
      N(18, 'Keeps the larger of top and slot k.', 'Each visited slot holds the best profit for a block of ranks.', 'Math.max over the disjoint blocks covering 1..r - 1.', 'Summing the slots would answer a sum question, not a max one.', 'Prefix maximum with a Fenwick tree.'),
      N(20, 'Saves item i\'s best cheaper-left profit.', 'The second sweep will use it when i is the middle.', 'Writes top into bestLeft[i].', 'Recomputing it later would need the tree as it was at this moment.', 'Recording a sweep\'s answer per position.'),
      N(21, 'Walks up the left tree from rank r.', 'Item i becomes an "earlier item" for everyone after it.', 'k grows by its lowest set bit until it passes m.', 'Updating only slot r would make queries O(m).', 'A Fenwick point update for maximum.'),
      N(22, 'Raises slot k to at least profits[i].', 'Every block containing rank r may now have a better profit.', 'Math.max keeps the larger of old and new.', 'Assigning directly would lower a slot that held a bigger profit.', 'Point update for a max Fenwick tree (values only grow).'),
      N(25, 'Sweeps the items right to left, i.', 'When item i is reached, the right tree holds exactly the items after it.', 'i runs from n - 1 down to 0.', 'Reusing the left tree here would mix the two sides.', 'The second pass of a two-sweep method.'),
      N(26, 'Mirrors item i\'s rank: dearer prices get smaller indices.', 'Then "dearer than me" becomes a prefix 1..r - 1 that a Fenwick tree can query.', 'r = m + 1 - rank: the dearest price gets 1.', 'A suffix Fenwick tree with reversed walks also works.', 'Mirroring indices to turn suffixes into prefixes.'),
      N(27, 'Resets top before the query.', 'top collects the best dearer profit to the right.', '0 means "no dearer item after it".', 'Reusing the left sweep\'s top would be wrong.', 'Preparing an accumulator.'),
      N(28, 'Walks down the right tree from mirrored rank r - 1.', 'Mirrored ranks 1..r - 1 are exactly the strictly dearer prices.', 'k drops its lowest set bit each step until 0.', 'Starting at r would also count equal prices.', 'A Fenwick prefix-maximum query.'),
      N(29, 'Keeps the larger of top and slot k.', 'Each visited slot holds the best profit for a block of mirrored ranks.', 'Math.max over the covering blocks.', 'Summing would answer a different question.', 'Prefix maximum with a Fenwick tree.'),
      N(31, 'Checks that item i has a partner on both sides.', 'A cheaper item before and a dearer item after are both needed.', 'Profits are at least 1, so a positive value means a partner exists.', 'Without this test a lone item could be scored as a triple.', 'Guarding against missing partners.'),
      N(32, 'Keeps the larger of best and the triple with i in the middle.', 'bestLeft[i] + profits[i] + top is the best triple with this middle.', 'Math.max with the running best.', 'Storing every middle\'s total and taking the max later costs more memory.', 'Combining independent best choices.'),
      N(34, 'Walks up the right tree from mirrored rank r.', 'Item i becomes a "later item" for everything to its left.', 'k grows by its lowest set bit until it passes m.', 'Updating before the query would let i partner itself (equal price, so harmless, but confusing).', 'A Fenwick point update for maximum.'),
      N(35, 'Raises slot k to at least profits[i].', 'Every block containing this mirrored rank may gain a better profit.', 'Math.max keeps the larger value.', 'Assigning directly could lower a slot.', 'Point update for a max Fenwick tree.'),
      N(38, 'Returns the best total, or -1 if none fitted.', 'Every item has been tried as the middle.', 'best stays -1 when no middle had partners on both sides.', 'Returning bestLeft or top would answer only one side.', 'The end of a two-sweep method.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the distinct prices is O(n log n); each sweep does one query and one update per item, O(log n) each; two trees and a saved array take O(n).' },
  },
  teaching: {
    statement: 'A shop lists items in a fixed order; item t has a price and a profit. Choose three items at positions i < j < k whose prices rise strictly: price(i) < price(j) < price(k). Return the largest possible sum of their three profits, or -1 if no such three items exist.',
    inputFormat: 'prices: whole numbers, one per item. profits: whole numbers, one per item, in the same order as prices.',
    outputFormat: 'One number: the largest total profit of a rising-price triple, or -1 if there is none.',
    intuition: 'Fix the middle item. Its best partners are the most profitable cheaper item before it and the most profitable dearer item after it, chosen independently. A Fenwick tree for prefix maximum over price ranks answers "best profit among earlier cheaper items" in O(log n).',
    bruteForce: 'Check every triple i < j < k with rising prices and keep the largest profit sum: O(n³) time, O(1) memory.',
    optimal: 'Two sweeps with prefix-maximum Fenwick trees over compressed (and, for the right side, mirrored) price ranks: O(n log n) time, O(n) memory. Fixing the middle and scanning both sides is the O(n²) middle step.',
    edgeCases: ['No rising triple at all (prices never increase three times) → -1.', 'Equal prices never count as rising: 3, 3, 6 is not a valid triple.', 'Exactly three items: the answer is their total if prices rise, else -1.', 'The most profitable item may be unusable, because nothing dearer follows it.'],
    mistakes: ['Using <= in the price comparisons, which accepts equal prices.', 'Returning 0 instead of -1 when there is no triple.', 'In the Fenwick version, querying up to rank r instead of r - 1, which lets equal prices partner.'],
    hints: ['If the middle item is fixed, do the choice on the left and the choice on the right affect each other?', 'For the left side you need "maximum profit among earlier items with a smaller price": which structure answers prefix maxima while items are added?'],
    interview: 'Start with the O(n³) check, then fix the middle for O(n²) — that already passes 2,000 items. Mention that the harder version (larger n) needs the Fenwick tree for prefix maximum with compressed prices, and that equal prices must be excluded by querying r - 1.',
  },
  examples: [
    { name: 'Several rising triples', raw: { prices: '4, 9, 2, 7, 5, 11, 3', profits: '6, 2, 8, 1, 9, 4, 3' }, why: 'Many triples rise; the best one combines the most profitable cheap item, a profitable middle and a dearer item after it.' },
    { name: 'Prices never rise three times', raw: { prices: '9, 7, 7, 3', profits: '1, 2, 3, 4' }, why: 'Prices only fall or stay equal, so there is no triple and the answer is -1.' },
    { name: 'Exactly three items', raw: { prices: '1, 5, 8', profits: '3, 3, 3' }, why: 'The smallest valid input: the only triple rises, so the answer is 9.' },
    { name: 'Equal prices are not rising', raw: { prices: '3, 3, 6, 6, 9', profits: '5, 1, 2, 8, 4' }, why: 'Equal neighbours must not pair; the best rising triple is 3 → 6 → 9 with profits 5 + 8 + 4 = 17.' },
  ],
  generate(rand) {
    const n = randInt(rand, 3, 10);
    const hi = rand() < 0.5 ? 8 : 1000000;
    const prices = Array.from({ length: n }, () => randInt(rand, 1, hi));
    const profits = Array.from({ length: n }, () => randInt(rand, 1, rand() < 0.5 ? 20 : 1000000));
    return { prices: prices.join(', '), profits: profits.join(', ') };
  },
});
