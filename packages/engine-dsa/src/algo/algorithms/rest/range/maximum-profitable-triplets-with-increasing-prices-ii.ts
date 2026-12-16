import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly prices: number[];
  readonly profits: number[];
}

const header = solveNote(
  'returns the largest total profit of three items picked left to right with strictly rising prices, or -1 if no such three exist',
  'prices and profits',
  'A plain function is enough: the answer is one number over two fixed arrays.',
  'Picking an increasing chain of three items that maximises a second score.',
);

export const maximumProfitableTripletsWithIncreasingPricesIi = problem<In, number>({
  id: 'maximum-profitable-triplets-with-increasing-prices-ii',
  title: 'Maximum Profitable Triplets With Increasing Prices II',
  source: restCredit(660, 'Maximum Profitable Triplets With Increasing Prices II', [
    page('TakeUForward practice page: "Maximum Profitable Triplets With Increasing Prices II"', 'https://takeuforward.org/practice/dsa/maximum-profitable-triplets-with-increasing-prices-ii'),
    doocs(2921, 'Maximum Profitable Triplets With Increasing Prices II'),
    leetcode('maximum-profitable-triplets-with-increasing-prices-ii', 2921, 'Maximum Profitable Triplets With Increasing Prices II'),
  ]),
  family: 'range-tree',
  catalogueIds: ['t0660'],
  fields: [
    { name: 'prices', label: 'Prices', hint: '3 to 8 whole numbers from 1 to 12, separated by commas.' },
    { name: 'profits', label: 'Profits', hint: 'One profit per price (the same count), each from 1 to 50.' },
  ],
  limits: '3–8 items; prices 1–12, profits 1–50. (The original allows 50,000 items, prices up to 5,000 and profits up to 1,000,000; small prices keep the Fenwick tree readable.)',
  parse(raw): Parsed<In> {
    const p = intList(raw['prices'], 'prices', { min: 3, max: 8, lo: 1, hi: 12 });
    if (!p.ok) return p;
    const q = intList(raw['profits'], 'profits', { min: 3, max: 8, lo: 1, hi: 50 });
    if (!q.ok) return q;
    if (q.input.length !== p.input.length) return err('profits', `There are ${S(p.input.length)} prices but ${S(q.input.length)} profits; give one profit per price.`);
    return { ok: true, input: { prices: p.input, profits: q.input } };
  },
  oracle({ prices, profits }) {
    let best = -1;
    prices.forEach((pa, a) => {
      prices.forEach((pb, b) => {
        prices.forEach((pc, c) => {
          if (a < b && b < c && pa < pb && pb < pc) best = Math.max(best, (profits[a] ?? 0) + (profits[b] ?? 0) + (profits[c] ?? 0));
        });
      });
    });
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const key of ['i', 'j', 'k']) {
      const x = v[key];
      if (typeof x === 'number' && x >= 0 && x < input.prices.length) marks[key] = x;
    }
    return arrayViz(input.prices, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every triple',
    idea: 'Pick the first, second and third item with three nested loops, skip any triple whose prices do not strictly rise, and keep the largest profit total. About n³/6 triples are looked at.',
    watch: ['i', 'j', 'k', 'answer'],
    listing: `function solve({ prices, profits }) {
  const n = prices.length;
  let answer = -1;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (prices[i] >= prices[j]) {
        continue;
      }
      for (let k = j + 1; k < n; k++) {
        if (prices[j] < prices[k]) {
          answer = Math.max(answer, profits[i] + profits[j] + profits[k]);
        }
      }
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Reads the number of items n.', 'All three loops run up to it.', 'prices.length, read once.', 'Reading it in each loop header works the same.', 'Caching a length used often.'),
      N(3, 'Starts the answer at -1.', 'If no rising triple exists, -1 is what the problem asks for.', 'Every real total is at least 3, so the first triple replaces it.', 'A found flag plus a number does the same with more code.', 'A running maximum whose start is the "none" answer.'),
      N(4, 'Picks the first item i.', 'Any item may be the cheapest of the three.', 'i runs over every index.', 'Stopping at n - 3 would skip starts that cannot have two items after them.', 'The outer loop of an all-triples search.'),
      N(5, 'Picks the second item j after i.', 'The three items must appear in order: i before j.', 'j runs from i + 1.', 'Starting at 0 would test out-of-order triples.', 'Enumerating ordered pairs.'),
      N(6, 'Checks whether the price fails to rise from i to j.', 'Prices must be strictly increasing; equal prices do not count.', 'prices[i] >= prices[j] means this pair cannot start a triple.', 'Testing inside the third loop instead would repeat it for every k.', 'Pruning a search early.'),
      N(7, 'Skips to the next j.', 'No third item can rescue a pair whose prices already fall.', 'continue jumps to the next pass of the j loop.', 'Wrapping the third loop in an if does the same.', 'Pruning a search early.'),
      N(9, 'Picks the third item k after j.', 'The third item must come after the second.', 'k runs from j + 1.', 'Nothing simpler enumerates it.', 'The innermost loop of an all-triples search.'),
      N(10, 'Checks that the price rises again from j to k.', 'A valid triple needs prices[i] < prices[j] < prices[k].', 'The first half was already checked for this pair.', 'Using <= would allow equal prices.', 'Completing a chain of comparisons.'),
      N(11, 'Keeps the larger of the answer and this triple\'s total profit.', 'This triple is valid, so its total competes for the maximum.', 'Adds the three profits and compares.', 'An if (total > answer) does the same.', 'Updating a running maximum.'),
      N(16, 'Returns the best total, or -1.', 'Every triple has been tried.', 'answer is still -1 when no rising triple exists.', 'Returning the indices would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'Three nested loops look at about n³/6 triples; only a few numbers are stored.' },
  },
  better: {
    name: 'Fix the middle, scan each side',
    idea: 'Treat each item as the middle one. The best left partner is the largest profit among earlier, cheaper items; the best right partner is the largest profit among later, dearer items. Two scans per middle make it n².',
    watch: ['j', 'i', 'k', 'left', 'right', 'answer'],
    listing: `function solve({ prices, profits }) {
  let answer = -1;
  for (let j = 0; j < prices.length; j++) {
    let left = 0;
    let right = 0;
    for (let i = 0; i < j; i++) {
      if (prices[i] < prices[j]) {
        left = Math.max(left, profits[i]);
      }
    }
    for (let k = j + 1; k < prices.length; k++) {
      if (prices[k] > prices[j]) {
        right = Math.max(right, profits[k]);
      }
    }
    if (left > 0 && right > 0) {
      answer = Math.max(answer, left + profits[j] + right);
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts the answer at -1.', 'If no middle item has partners on both sides, -1 is returned.', 'Every real total is at least 3.', 'A found flag plus a number does the same.', 'A running maximum whose start is the "none" answer.'),
      N(3, 'Picks the middle item j.', 'Every valid triple has exactly one middle item, so trying each covers them all.', 'j runs over every index.', 'Fixing the first item instead leaves two choices still coupled.', 'Splitting a triple search at its middle.'),
      N(4, 'Resets the best left profit to 0.', '0 means "no cheaper item before j yet"; real profits are at least 1.', 'A fresh 0 for each middle.', 'Using -Infinity would need a separate "found" test later.', 'A sentinel that doubles as "none found".'),
      N(5, 'Resets the best right profit to 0.', '0 means "no dearer item after j yet".', 'A fresh 0 for each middle.', 'Using -Infinity would need a separate "found" test later.', 'A sentinel that doubles as "none found".'),
      N(6, 'Scans every item i before j.', 'Any earlier, cheaper item can be the first of the triple.', 'i runs from 0 to j - 1.', 'A structure keyed by price answers this faster (the optimal approach).', 'Scanning a prefix.'),
      N(7, 'Checks that item i is cheaper than the middle.', 'Prices must rise strictly from first to middle.', 'A single < comparison.', 'Using <= would allow equal prices.', 'Filtering by a strict comparison.'),
      N(8, 'Keeps the largest profit among the cheaper earlier items.', 'The two sides are independent, so the best left partner is simply the most profitable one.', 'Math.max with the running value.', 'Storing all candidates and taking the max later uses more memory.', 'Running maximum over a filtered prefix.'),
      N(11, 'Scans every item k after j.', 'Any later, dearer item can be the third of the triple.', 'k runs from j + 1 to the end.', 'A structure keyed by price answers this faster.', 'Scanning a suffix.'),
      N(12, 'Checks that item k is dearer than the middle.', 'Prices must rise strictly from middle to last.', 'A single > comparison.', 'Using >= would allow equal prices.', 'Filtering by a strict comparison.'),
      N(13, 'Keeps the largest profit among the dearer later items.', 'The best third partner is the most profitable valid one.', 'Math.max with the running value.', 'Nothing simpler keeps it.', 'Running maximum over a filtered suffix.'),
      N(16, 'Checks that j has a partner on both sides.', 'A 0 on either side means no valid first or third item exists.', 'Profits are at least 1, so > 0 means "found".', 'Skipping the test would count a pair as if it were a triple.', 'Using a sentinel as a found flag.'),
      N(17, 'Keeps the larger of the answer and this middle\'s best triple.', 'left + profits[j] + right is the best triple with j in the middle.', 'Math.max with the running answer.', 'An if (total > answer) does the same.', 'Updating a running maximum.'),
      N(20, 'Returns the best total, or -1.', 'Every middle item has been tried.', 'answer stays -1 if no middle had both partners.', 'Returning the triple would answer a different question.', 'The end of a split search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n middle items scans the other n - 1 items once; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Fenwick trees of best profit by price',
    idea: 'Fix the middle item again, but answer "best profit among earlier items with a lower price" with a Fenwick tree indexed by price that keeps prefix maxima. A second tree, filled from the right with prices mirrored (m + 1 - price), turns "higher price" into a prefix as well.',
    watch: ['i', 'j', 'q', 'got', 'answer', 'bestLeft', 'bestRight', 'leftTree', 'rightTree'],
    pic(v, input, line) {
      const key = [14, 15, 18, 19].includes(line) ? 'leftTree' : [25, 26, 29, 30].includes(line) ? 'rightTree' : null;
      const tree = key === null ? null : v[key];
      if (Array.isArray(tree)) {
        const marks: Record<string, number> = {};
        const j = v['j'];
        if (typeof j === 'number' && j >= 1 && j < tree.length) marks['j'] = j;
        return arrayViz(tree as number[], { marks, highlight: Object.values(marks), settled: [0] });
      }
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < input.prices.length) marks['i'] = v['i'];
      return arrayViz(input.prices, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ prices, profits }) {
  const n = prices.length;
  const m = Math.max(...prices);
  const leftTree = new Array(m + 1).fill(0);
  const rightTree = new Array(m + 1).fill(0);
  const bestLeft = new Array(n).fill(0);
  const bestRight = new Array(n).fill(0);
  let j = 0;
  let q = 0;
  let got = 0;
  let answer = -1;
  for (let i = 0; i < n; i++) {
    got = 0;
    for (j = prices[i] - 1; j > 0; j -= j & -j) {
      got = Math.max(got, leftTree[j]);
    }
    bestLeft[i] = got;
    for (j = prices[i]; j <= m; j += j & -j) {
      leftTree[j] = Math.max(leftTree[j], profits[i]);
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    q = m + 1 - prices[i];
    got = 0;
    for (j = q - 1; j > 0; j -= j & -j) {
      got = Math.max(got, rightTree[j]);
    }
    bestRight[i] = got;
    for (j = q; j <= m; j += j & -j) {
      rightTree[j] = Math.max(rightTree[j], profits[i]);
    }
  }
  for (let i = 0; i < n; i++) {
    if (bestLeft[i] > 0 && bestRight[i] > 0) {
      answer = Math.max(answer, bestLeft[i] + profits[i] + bestRight[i]);
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Reads the number of items n.', 'The sweeps and the result arrays use it.', 'prices.length, read once.', 'Reading it in every loop works the same.', 'Caching a length used often.'),
      N(3, 'Finds the highest price m.', 'The Fenwick trees are indexed by price, so they need m + 1 slots.', 'Math.max over the spread prices.', 'Using the original cap of 5,000 always works but wastes room here.', 'Sizing a tree indexed by value.'),
      N(4, 'Creates the left tree of best profits by price, all 0.', 'It will hold the best profit among items already passed, grouped by price.', 'Index 0 is unused; 0 also means "no item yet".', 'A segment tree for range maximum works too, with more code.', 'Prefix-maximum Fenwick tree.'),
      N(5, 'Creates the right tree, all 0.', 'It will hold the best profit among later items, by mirrored price.', 'Same size and layout as the left tree.', 'A suffix-maximum query on the left-style tree needs a different walk.', 'Prefix-maximum Fenwick tree on mirrored keys.'),
      N(6, 'Creates bestLeft: per item, the best cheaper earlier profit.', 'The first sweep fills it; the last loop combines it.', 'n zeros; 0 means no cheaper earlier item.', 'Combining during the second sweep saves this array but mixes two steps.', 'Storing per-item results of a sweep.'),
      N(7, 'Creates bestRight: per item, the best dearer later profit.', 'The second sweep fills it.', 'n zeros; 0 means no dearer later item.', 'Same as bestLeft.', 'Storing per-item results of a sweep.'),
      N(8, 'Declares the Fenwick index j once.', 'All four Fenwick loops reuse it, and the panel shows it throughout.', 'Set to 0; each loop sets its own start.', 'A new let in every loop also works.', 'Loop variables declared up front.'),
      N(9, 'Declares q, the mirrored price.', 'The right sweep needs "price above p" as a prefix, which mirroring gives.', 'Set to 0; overwritten for each item.', 'A suffix walk on the unmirrored tree is possible but less standard.', 'Turning a suffix question into a prefix one.'),
      N(10, 'Declares got, the result of a tree query.', 'Each query\'s maximum is collected here.', 'Set to 0; reset before each query.', 'Returning it from a helper function also works.', 'Accumulating a Fenwick query.'),
      N(11, 'Starts the answer at -1.', 'If no item has partners on both sides, -1 is returned.', 'Every real total is at least 3.', 'A found flag plus a number does the same.', 'A running maximum whose start is the "none" answer.'),
      N(12, 'Sweeps items left to right, i.', 'At each item the left tree holds exactly the items before it.', 'i runs over every index.', 'Doing both sides in one sweep is not possible: the right side is not built yet.', 'A sweep that collects "what came before".'),
      N(13, 'Resets got before the query.', 'The query takes a maximum, which starts at 0 = none found.', 'Back to 0 before the walk.', 'Reusing the previous result would leak another item\'s answer.', 'Starting a Fenwick query.'),
      N(14, 'Walks j down from prices[i] - 1 in the left tree.', 'Only strictly lower prices count, so the prefix ends one below prices[i].', 'j -= j & -j drops the lowest set bit; the blocks tile 1..prices[i] - 1.', 'Starting at prices[i] would let equal prices pair.', 'The query loop of every Fenwick tree.'),
      N(15, 'Keeps the larger of got and block j\'s best profit.', 'The maximum over the blocks is the maximum over all lower prices.', 'Math.max with the block value.', 'Summing here would give a total, not a best.', 'Fenwick prefix maximum.'),
      N(17, 'Stores the best cheaper earlier profit for item i.', 'The final loop needs it once the right side is known.', 'A plain write into bestLeft.', 'Nothing simpler stores it.', 'Saving a sweep result.'),
      N(18, 'Walks j up from prices[i] in the left tree.', 'Item i is now behind the sweep and must be seen by later items.', 'j += j & -j visits every block that covers prices[i].', 'Updating every price from prices[i] to m would be O(m).', 'The update loop of every Fenwick tree.'),
      N(19, 'Raises block j\'s best profit to profits[i] if larger.', 'Prefix maxima only ever grow as items are added.', 'Math.max keeps the better of old and new.', 'Overwriting would lose a better earlier profit.', 'Fenwick point update for maximum.'),
      N(22, 'Sweeps items right to left, i.', 'At each item the right tree holds exactly the items after it.', 'i runs from n - 1 down to 0.', 'A left-to-right sweep cannot know the later items yet.', 'A sweep that collects "what comes after".'),
      N(23, 'Mirrors the price: q = m + 1 - prices[i].', 'A higher price becomes a lower q, so "price above" becomes "q below", a prefix.', 'Prices 1..m map to q values m..1.', 'Querying a suffix directly needs a differently built tree.', 'Reversing an order to reuse prefix queries.'),
      N(24, 'Resets got before the query.', 'The query takes a maximum, which starts at 0 = none found.', 'Back to 0 before the walk.', 'Reusing the previous result would leak another item\'s answer.', 'Starting a Fenwick query.'),
      N(25, 'Walks j down from q - 1 in the right tree.', 'q values below q are exactly the strictly higher prices.', 'The same query walk as on the left.', 'Starting at q would let equal prices pair.', 'The query loop of every Fenwick tree.'),
      N(26, 'Keeps the larger of got and block j\'s best profit.', 'The maximum over the blocks is the best dearer later item.', 'Math.max with the block value.', 'Summing would give a total, not a best.', 'Fenwick prefix maximum.'),
      N(28, 'Stores the best dearer later profit for item i.', 'The final loop combines it with bestLeft.', 'A plain write into bestRight.', 'Nothing simpler stores it.', 'Saving a sweep result.'),
      N(29, 'Walks j up from q in the right tree.', 'Item i is now passed and must be seen by items to its left.', 'j += j & -j visits every block that covers q.', 'Updating every key from q to m would be O(m).', 'The update loop of every Fenwick tree.'),
      N(30, 'Raises block j\'s best profit to profits[i] if larger.', 'Prefix maxima only grow as items are added.', 'Math.max keeps the better of old and new.', 'Overwriting would lose a better profit.', 'Fenwick point update for maximum.'),
      N(33, 'Tries each item i as the middle.', 'Both sides are now known for every item.', 'i runs over every index.', 'This could be merged into the second sweep.', 'Combining two sweeps.'),
      N(34, 'Checks that item i has a partner on both sides.', 'A 0 means no cheaper earlier or no dearer later item exists.', 'Profits are at least 1, so > 0 means found.', 'Skipping the test would count incomplete triples.', 'Using a sentinel as a found flag.'),
      N(35, 'Keeps the larger of the answer and the best triple around i.', 'bestLeft + profit + bestRight is the best triple with i in the middle.', 'Math.max with the running answer.', 'An if (total > answer) does the same.', 'Updating a running maximum.'),
      N(38, 'Returns the best total, or -1.', 'Every middle has been tried.', 'answer stays -1 when no rising triple exists.', 'Returning the triple would answer a different question.', 'The end of a sweep.'),
    ],
    complexity: { time: 'O(n log M)', space: 'O(n + M)', reason: 'Each item does one Fenwick query and one update per sweep, each O(log M) with M the highest price; the trees take O(M) and the per-item arrays O(n).' },
  },
  teaching: {
    statement: 'Items stand in a row, each with a price and a profit. Choose three items in left-to-right order whose prices strictly increase, so that the sum of their profits is as large as possible. Return that sum, or -1 if no three items have rising prices.',
    inputFormat: 'prices: the price of each item, in order. profits: the profit of each item, the same length as prices.',
    outputFormat: 'One number: the largest profit total of a valid triple, or -1 when none exists.',
    intuition: 'Fix the middle item. Its best left partner and best right partner do not affect each other, so each is a separate "best profit among cheaper earlier / dearer later items" question — a prefix maximum by price, which a Fenwick tree answers in O(log M).',
    bruteForce: 'Three nested loops over all triples: O(n³). Fixing the middle and scanning both sides: O(n²).',
    optimal: 'Two Fenwick trees of prefix maxima indexed by price (the right one with mirrored prices) give each middle\'s best partners: O(n log M).',
    edgeCases: ['Prices that never rise (all falling or all equal) → -1.', 'Exactly three items: either they rise or the answer is -1.', 'Equal prices cannot be in the same triple.', 'The most profitable item may be unusable because nothing cheaper comes before it.'],
    mistakes: ['Allowing equal prices (querying up to prices[i] instead of prices[i] - 1).', 'Using sums in the Fenwick tree instead of maxima.', 'Forgetting to mirror the prices for the right side, which turns "higher" into "lower".'],
    hints: ['Fix the middle item: are its best left and best right partners independent?', 'How do you get the best profit among items with a price below p, while items keep being added?'],
    interview: 'Start from n³, show the n² middle-item split, then replace each scan with a Fenwick tree of prefix maxima over prices. Mention coordinate compression if prices were large, and that a segment tree works equally well.',
  },
  examples: [
    { name: 'Best middle is not the best item', raw: { prices: '5, 2, 7, 3, 9, 6, 11', profits: '4, 10, 3, 8, 6, 20, 5' }, why: 'Several rising triples exist; the best one goes 2 → 3 → 6 in price.' },
    { name: 'No rising triple', raw: { prices: '9, 7, 7, 4', profits: '5, 6, 7, 8' }, why: 'Prices never rise strictly, so the answer is -1.' },
    { name: 'Exactly three items', raw: { prices: '1, 4, 8', profits: '2, 3, 4' }, why: 'The smallest input: the only triple rises, total 9.' },
    { name: 'Equal prices block a pair', raw: { prices: '3, 3, 5, 1, 6', profits: '9, 1, 4, 30, 2' }, why: 'The two 3s cannot be together, and the 1 with profit 30 has nothing cheaper before it.' },
  ],
  generate(rand) {
    const n = randInt(rand, 3, 8);
    const top = rand() < 0.4 ? 4 : 12;
    const prices = Array.from({ length: n }, () => randInt(rand, 1, top));
    const profits = Array.from({ length: n }, () => randInt(rand, 1, 50));
    return { prices: prices.join(', '), profits: profits.join(', ') };
  },
});
