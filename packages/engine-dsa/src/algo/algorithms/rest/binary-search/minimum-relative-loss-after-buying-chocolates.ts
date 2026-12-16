import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly prices: number[];
  readonly queries: Array<[number, number]>;
}

const MAX_N = 8;
const MAX_P = 30;
const MAX_Q = 4;
const MAX_K = 40;

const header = solveNote(
  'answers each query [k, m] with the smallest relative loss Bob can get by buying exactly m chocolates when he pays at most k for each',
  'prices and queries',
  'A plain function fits: a price list and a list of queries go in, one number per query comes out.',
  'Choosing which items to take under a cost-sharing rule, where each item\'s cost first rises and then falls with its price.',
);

const numOr = (x: unknown): number | null => (typeof x === 'number' ? x : null);
const numList = (x: unknown): number[] | null => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : null);

/** Brute force: the losses of the current query (or the prices before they exist). */
function brutePic(v: Vars, input: In): Viz {
  const loss = numList(v['loss']);
  const i = numOr(v['i']);
  if (loss !== null && loss.length > 0) {
    const marks: Record<string, number> = {};
    if (i !== null && i < loss.length) marks['i'] = i;
    const m = numOr(v['m']);
    const settled = m !== null && v['total'] !== undefined ? Array.from({ length: Math.min(m, loss.length) }, (_, k) => k) : [];
    return arrayViz(loss, { marks, highlight: Object.values(marks), settled });
  }
  return arrayViz(input.prices);
}

/** Optimal: the sorted prices, the binary-search pointers, and the window of prices left unbought. */
function searchPic(v: Vars, input: In, line: number): Viz {
  const a = input.prices.slice().sort((x, y) => x - y);
  const n = a.length;
  const marks: Record<string, number> = {};
  const w = numOr(v['w']);
  const first = line >= 15 && line <= 24;
  const second = line >= 26 && line <= 35;
  for (const key of ['lo', 'mid', 'hi', 'i']) {
    const at = numOr(v[key]);
    if ((first || second || key === 'i') && at !== null && at >= 0 && at < n) marks[key] = at;
  }
  const mid = numOr(v['mid']);
  if (first && mid !== null && w !== null && mid + w < n) marks['mid+w'] = mid + w;
  const startAt = first ? numOr(v['lo']) : numOr(v['start']);
  const range: readonly [number, number] | null = line >= 15 && startAt !== null && w !== null && w > 0 && startAt + w - 1 < n ? [startAt, startAt + w - 1] : null;
  return arrayViz(a, { marks, highlight: Object.values(marks), range });
}

/** Parses "k m; k m; …" (semicolons or new lines between queries). */
function parseQueries(raw: string | undefined, n: number): Parsed<Array<[number, number]>> {
  const text = (raw ?? '').trim();
  if (text === '') return err('queries', 'Enter at least one query as "k m", e.g. "10 2".');
  const parts = text.split(/[;\n]+/).map((q) => q.trim()).filter((q) => q.length > 0);
  if (parts.length > MAX_Q) return err('queries', `${S(parts.length)} queries is over the limit of ${S(MAX_Q)}.`);
  const out: Array<[number, number]> = [];
  for (const [idx, q] of parts.entries()) {
    const nums = q.split(/[\s,]+/).filter((x) => x.length > 0);
    if (nums.length !== 2 || !nums.every((x) => /^-?\d+$/.test(x))) return err('queries', `Query ${S(idx + 1)} ("${q}") should be two whole numbers "k m".`);
    const k = Number(nums[0]);
    const m = Number(nums[1]);
    if (k < 1 || k > MAX_K) return err('queries', `Query ${S(idx + 1)}: k = ${S(k)} is outside 1 to ${S(MAX_K)}.`);
    if (m < 1 || m > n) return err('queries', `Query ${S(idx + 1)}: m = ${S(m)} must be from 1 to the number of prices (${S(n)}).`);
    out.push([k, m]);
  }
  return { ok: true, input: out };
}

export const minimumRelativeLossAfterBuyingChocolates = problem<In, number[]>({
  id: 'minimum-relative-loss-after-buying-chocolates',
  title: 'Minimum Relative Loss After Buying Chocolates',
  source: restCredit(883, 'Minimum Relative Loss After Buying Chocolates', [
    tufPage('minimum-relative-loss-after-buying-chocolates', 'Minimum Relative Loss After Buying Chocolates'),
    doocs(2819, 'Minimum Relative Loss After Buying Chocolates'),
    leetcode('minimum-relative-loss-after-buying-chocolates', 2819, 'Minimum Relative Loss After Buying Chocolates'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0883'],
  fields: [
    { name: 'prices', label: 'Chocolate prices', hint: '1 to 8 whole numbers from 1 to 30, separated by commas.' },
    { name: 'queries', label: 'Queries "k m"', hint: '1 to 4 queries separated by semicolons, each "k m": k from 1 to 40, m from 1 to the number of prices.' },
  ],
  limits: '1–8 prices from 1 to 30; 1–4 queries with k from 1 to 40 and m from 1 to n. (The original allows 100,000 prices and queries, prices up to 100,000 and k up to 10^9.)',
  parse(raw): Parsed<In> {
    const p = intList(raw['prices'], 'prices', { min: 1, max: MAX_N, lo: 1, hi: MAX_P });
    if (!p.ok) return p;
    const q = parseQueries(raw['queries'], p.input.length);
    if (!q.ok) return q;
    return { ok: true, input: { prices: p.input, queries: q.input } };
  },
  oracle({ prices, queries }) {
    const n = prices.length;
    return queries.map(([k, m]) => {
      let best = Infinity;
      for (let mask = 0; mask < 1 << n; mask++) {
        const chosen = prices.filter((_, b) => (mask >> b) & 1);
        if (chosen.length !== m) continue;
        const bob = chosen.reduce((t, p) => t + Math.min(p, k), 0);
        const alice = chosen.reduce((t, p) => t + Math.max(0, p - k), 0);
        best = Math.min(best, bob - alice);
      }
      return best;
    });
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: searchPic,
  brute: {
    name: 'Price every chocolate, sort, take the m cheapest',
    idea: 'For one query, work out what each chocolate costs Bob in relative loss: its price if it is at most k, otherwise k minus Alice\'s share (price - k), which is 2k - price. Sort those losses and add up the m smallest. Correct, but every query re-prices and re-sorts all n chocolates: O(q · n log n).',
    watch: ['out', 'k', 'm', 'p', 'loss', 'i', 'total'],
    pic: brutePic,
    listing: `function solve({ prices, queries }) {
  const out = [];
  for (const [k, m] of queries) {
    const loss = [];
    for (const p of prices) {
      if (p <= k) {
        loss.push(p);
      } else {
        loss.push(2 * k - p);
      }
    }
    loss.sort((a, b) => a - b);
    let total = 0;
    for (let i = 0; i < m; i++) {
      total += loss[i];
    }
    out.push(total);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the list of answers, out.', 'Each query gets its own answer, in query order.', 'An empty array that grows by one per query.', 'Printing answers one by one would leave nothing to return.', 'Collecting one result per query.'),
      N(3, 'Takes the next query: the cap k and the count m.', 'Queries are independent, so each one is answered from scratch.', 'Array destructuring splits [k, m].', 'q[0] and q[1] work but read worse.', 'Answering a list of queries one at a time.'),
      N(4, 'Starts an empty list of losses for this query.', 'Each chocolate\'s loss depends on k, so it is recomputed per query.', 'A fresh array per query.', 'Reusing one array would need clearing it each time.', 'Building per-query scores.'),
      N(5, 'Takes each chocolate price p.', 'Every chocolate could be one of the m bought.', 'for…of over prices.', 'Only the cheapest and dearest matter, but this version does not know that yet.', 'Scoring every candidate.'),
      N(6, 'Checks whether Bob pays the full price.', 'At or below k Bob pays p and Alice pays nothing.', 'p <= k compares the price with the cap.', 'Writing min(p, 2k - p) in one line gives the same loss.', 'Splitting a cost rule into its two cases.'),
      N(7, 'Records a loss of p.', 'Bob pays p, Alice pays 0, so the difference is p.', 'push appends p to the list.', 'Storing the pair (Bob, Alice) would only defer the subtraction.', 'Scoring the cheap case.'),
      N(9, 'Records a loss of 2k - p.', 'Bob pays k and Alice pays p - k, so the difference is k - (p - k).', 'push appends 2 * k - p, which can be negative.', 'Writing k - (p - k) is the same number.', 'Scoring the expensive case.'),
      N(12, 'Sorts the losses from smallest to largest.', 'Bob wants the m smallest losses.', 'sort with a - b sorts numbers by value.', 'A selection algorithm could find the m smallest in O(n), but sorting is simpler.', 'Taking the m best scores.'),
      N(13, 'Starts the total loss at 0.', 'The answer is a sum of m losses.', 'A plain running sum.', 'reduce over a slice would do the same.', 'Starting a running total.'),
      N(14, 'Takes the first m losses, i from 0 to m - 1.', 'After sorting they are the m smallest.', 'i counts the chocolates bought.', 'Summing all n would buy too many.', 'Summing a prefix of a sorted list.'),
      N(15, 'Adds loss i to the total.', 'Each bought chocolate adds its own loss.', 'total grows by loss[i].', 'Nothing simpler adds up a list.', 'Accumulating a sum.'),
      N(17, 'Saves this query\'s answer.', 'It is the smallest relative loss for this k and m.', 'push appends total to out.', 'Returning early would skip the remaining queries.', 'Storing a per-query result.'),
      N(19, 'Returns the answers, one per query.', 'Every query has been answered in order.', 'out holds q numbers.', 'Returning only the last answer would drop the others.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(q · n log n)', space: 'O(n)', reason: 'Each of the q queries prices all n chocolates and sorts the n losses; the loss list takes O(n) memory.' },
  },
  optimal: {
    name: 'Sort once, prefix sums, binary search the split',
    idea: 'A chocolate\'s loss is k - |price - k|, so Bob should buy the m prices farthest from k. In sorted order those are some cheapest ones plus some dearest ones, and the n - m he skips form one window of prices closest to k. Binary search finds where that window starts (as in "find the closest elements"); a second binary search counts prices at most k; prefix sums then add up both ends in O(1).',
    watch: ['a', 'n', 'pre', 'i', 'out', 'k', 'm', 'w', 'lo', 'hi', 'mid', 'start', 'split'],
    listing: `function solve({ prices, queries }) {
  const a = prices.slice().sort((x, y) => x - y);
  const n = a.length;
  const pre = [0];
  for (let i = 0; i < n; i++) {
    pre.push(pre[i] + a[i]);
  }
  const out = [];
  let lo = 0;
  let hi = 0;
  let mid = 0;
  let start = 0;
  for (const [k, m] of queries) {
    const w = n - m;
    lo = 0;
    hi = m;
    while (lo < hi) {
      mid = Math.floor((lo + hi) / 2);
      if (k - a[mid] > a[mid + w] - k) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    start = lo;
    lo = 0;
    hi = n;
    while (lo < hi) {
      mid = Math.floor((lo + hi) / 2);
      if (a[mid] <= k) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    out.push(cost(0, start, k, lo) + cost(start + w, n, k, lo));
  }
  return out;
  function cost(from, to, k, c) {
    const split = Math.min(Math.max(c, from), to);
    return pre[split] - pre[from] + 2 * k * (to - split) - (pre[to] - pre[split]);
  }
}`,
    notes: [
      header,
      N(2, 'Makes a sorted copy of the prices, a.', 'Sorted, the cheapest and dearest chocolates sit at the two ends, and every query can binary search the same array.', 'slice copies, sort with x - y orders by value.', 'Sorting prices itself would change the caller\'s data.', 'Paying a one-time sort to answer many queries fast.'),
      N(3, 'Stores the number of chocolates, n.', 'The window and the prefix sums are measured against it.', 'n is read once from a.length.', 'Reading a.length each time works but is noisier.', 'Naming a size once.'),
      N(4, 'Starts the prefix sums with pre[0] = 0.', 'pre[i] will be the sum of the i cheapest prices, so any run of sorted prices sums in O(1).', 'A one-element array; the loop adds the rest.', 'Summing a range with a loop per query would cost O(n) each.', 'The first entry of a prefix-sum array.'),
      N(5, 'Walks the sorted prices once, i from 0 to n - 1.', 'Each price extends the prefix sums by one entry.', 'i indexes a; pre has i + 1 entries before the push.', 'reduce could build it too, but a loop shows each step.', 'Building a prefix-sum array.'),
      N(6, 'Appends pre[i + 1] = pre[i] + a[i].', 'The sum of the first i + 1 prices is the previous sum plus the next price.', 'push adds the new running total.', 'Writing pre[i + 1] = ... on a pre-sized array is the same.', 'One step of a running total.'),
      N(8, 'Starts the list of answers, out.', 'Each query gets its own answer, in order.', 'An empty array that grows by one per query.', 'A pre-sized array filled by index would also work.', 'Collecting one result per query.'),
      N(9, 'Declares lo, the low end of the current binary search.', 'Both searches of every query reuse it, so it is declared once.', 'It is reset before each search.', 'Declaring it inside each loop works, at the cost of a fresh variable per search.', 'Sharing search variables between several searches.'),
      N(10, 'Declares hi, the high end of the current binary search.', 'Both searches reuse it, like lo.', 'It is reset before each search.', 'Separate names per search would be clearer in a longer program.', 'Sharing search variables between several searches.'),
      N(11, 'Declares mid, the index being tested.', 'Both searches pick a middle index on every pass.', 'It is overwritten on every pass.', 'A const inside each loop body is the other common style.', 'Sharing search variables between several searches.'),
      N(12, 'Declares start, where the skipped window begins.', 'The first search finds it and the sum at the end needs it after lo is reused.', 'It is set once per query.', 'Keeping it in lo would be lost when the second search resets lo.', 'Saving one search\'s result before the next search.'),
      N(13, 'Takes the next query: the cap k and the count m.', 'The sorted array and prefix sums are shared; only k and m change.', 'Array destructuring splits [k, m].', 'q[0] and q[1] work but read worse.', 'Answering a list of queries one at a time.'),
      N(14, 'Computes w = n - m, how many chocolates Bob skips.', 'The skipped ones are the w prices closest to k, one window in sorted order.', 'w is n minus the number bought.', 'Searching directly for how many to take from the left is the same search in other words.', 'Turning "choose m" into "skip a window of w".'),
      N(15, 'Sets lo to 0: the window may start at the very first price.', 'lo is the smallest window start still possible.', 'Window starts run from 0 to m.', 'Starting at 1 would forbid skipping the cheapest chocolate.', 'The low bound of a binary search.'),
      N(16, 'Sets hi to m: the window may start as late as index m.', 'A window of w ending at the last price starts at n - w = m.', 'hi is the largest start still possible.', 'hi = n would let the window run past the end.', 'The high bound of a binary search.'),
      N(17, 'Keeps halving while more than one window start is possible.', 'When lo meets hi, lo is the best start.', 'Each pass halves [lo, hi].', 'Trying every start costs O(m) per query.', 'The loop of a binary search.'),
      N(18, 'Picks the middle start, mid.', 'Comparing the two ends of a window at mid tells which way to move.', 'Math.floor keeps mid < hi, so a[mid + w] stays inside the array.', 'Rounding up could read past the end.', 'The midpoint of a binary search.'),
      N(19, 'Checks whether a[mid] is farther below k than a[mid + w] is above it.', 'If so, a[mid] is a better buy than a[mid + w], so the skipped window must start later.', 'Signed differences work even when both prices are on the same side of k.', 'Using Math.abs on both sides breaks ties in the wrong places.', 'The comparison of the "k closest elements" search.'),
      N(20, 'Moves lo past mid.', 'The window cannot start at mid or before it.', 'lo becomes mid + 1.', 'lo = mid could loop forever.', 'Shrinking a binary search from the left.'),
      N(22, 'Moves hi down to mid.', 'Starting at mid or earlier is at least as good.', 'hi = mid keeps mid as a candidate.', 'hi = mid - 1 could lose the best start.', 'Shrinking a binary search from the right.'),
      N(25, 'Saves the window start in start.', 'lo is about to be reused by the second search.', 'A plain copy of lo.', 'Using a second set of search variables would avoid the copy.', 'Keeping a result before reusing its variable.'),
      N(26, 'Resets lo to 0 for the count of prices at most k.', 'Prices at most k cost their price; above k they cost 2k - price, so the sums must be split there.', 'This search finds the first index whose price is above k.', 'A linear count would cost O(n) per query.', 'The low bound of an upper-bound search.'),
      N(27, 'Sets hi to n, one past the last price.', 'If every price is at most k, the answer is n.', 'Half-open range [lo, hi).', 'hi = n - 1 would need a different update rule.', 'The high bound of an upper-bound search.'),
      N(28, 'Keeps halving while the range is not empty.', 'When lo meets hi, lo counts the prices at most k.', 'Each pass halves [lo, hi).', 'A library upper-bound call does the same.', 'The loop of an upper-bound search.'),
      N(29, 'Picks the middle index, mid.', 'Its price decides which half to keep.', 'Math.floor keeps mid < hi.', 'Any index in range is correct, but the middle halves the work.', 'The midpoint of a binary search.'),
      N(30, 'Checks whether a[mid] is at most k.', 'Then the first price above k lies to its right.', 'Compares the price a[mid] with the cap k.', 'Using < k would count only prices strictly below k; a price equal to k costs k either way.', 'The decision of an upper-bound search.'),
      N(31, 'Moves lo past mid.', 'a[mid] and everything before it are at most k.', 'lo becomes mid + 1.', 'lo = mid could loop forever.', 'Shrinking an upper-bound search from the left.'),
      N(33, 'Moves hi down to mid.', 'a[mid] is above k, so the boundary is at mid or before it.', 'hi = mid keeps mid as a candidate.', 'hi = mid - 1 could skip the boundary.', 'Shrinking an upper-bound search from the right.'),
      N(36, 'Adds the loss of the cheap end [0, start) and the dear end [start + w, n) and saves it.', 'Those are exactly the m chocolates Bob buys; lo now counts the prices at most k.', 'cost(from, to, k, c) sums the losses of a[from..to - 1] with prefix sums.', 'Looping over the m bought prices would cost O(m) per query.', 'Answering a query in O(1) after the searches.'),
      N(38, 'Returns the answers, one per query.', 'Every query has been answered in order.', 'out holds q numbers.', 'Returning only the last answer would drop the others.', 'The end of a batch of queries.'),
      N(39, 'Defines cost(from, to, k, c): the total loss of the sorted prices a[from..to - 1].', 'Both ends Bob buys are runs of the sorted array, so one helper sums either.', 'The run is split at c, the count of prices at most k.', 'Two separate formulas for the two ends would repeat the same arithmetic.', 'A range-sum helper over a prefix-sum array.'),
      N(40, 'Finds split, where the run [from, to) crosses from "at most k" to "above k".', 'The two parts use different loss rules.', 'c is clamped into [from, to].', 'Branching on whether c lies before, inside or after the run takes three cases.', 'Clamping a boundary into a range.'),
      N(41, 'Returns the low part\'s price sum plus 2k per high chocolate minus the high part\'s price sum.', 'Cheap chocolates lose their price; dear ones lose 2k - price each.', 'pre[split] - pre[from] is the low sum, pre[to] - pre[split] the high sum, to - split the high count.', 'Summing min(p, 2k - p) one by one is the O(m) version.', 'Combining prefix sums into a piecewise total.'),
    ],
    complexity: { time: 'O((n + q) log n)', space: 'O(n)', reason: 'One sort and one prefix-sum pass over the n prices, then two O(log n) binary searches and O(1) arithmetic per query; the sorted copy and prefix sums take O(n).' },
  },
  teaching: {
    statement: 'Chocolates have prices. Bob and Alice share costs with a rule set by each query [k, m]: for a chocolate priced p, Bob pays p if p is at most k; otherwise Bob pays k and Alice pays the rest, p - k. Bob must buy exactly m different chocolates, and his relative loss is what he paid minus what Alice paid. For every query, return the smallest relative loss Bob can reach.',
    inputFormat: 'prices: the chocolate prices. queries: a list of pairs "k m"; k is the cap on Bob\'s share and m how many chocolates he must buy (at most the number of chocolates).',
    outputFormat: 'A list with one number per query, in query order: Bob\'s smallest possible relative loss (it can be negative).',
    intuition: 'One chocolate costs Bob p when p ≤ k and 2k - p when p > k; both cases are k - |p - k|. So the loss shrinks the farther the price is from k, and Bob should buy the m prices farthest from k. In sorted order those are a few of the cheapest plus a few of the dearest; the skipped ones form a single window around k.',
    bruteForce: 'Per query, compute every chocolate\'s loss, sort, and add the m smallest: O(q · n log n).',
    optimal: 'Sort once and build prefix sums. Per query, binary search the start of the skipped window of n - m prices closest to k, binary search how many prices are at most k, and sum both bought ends with prefix sums: O((n + q) log n).',
    edgeCases: ['A single chocolate → Bob must buy it; the loss is p or 2k - p.', 'm = n → every chocolate is bought and the window is empty.', 'k at least every price → Bob pays everything himself and buys the m cheapest.', 'k below every price → every loss is 2k - p, and Bob buys the m dearest (the answer can be negative).', 'In the original, sums over 10^5 prices with k up to 10^9 overflow 32-bit integers.'],
    mistakes: ['Treating it as "buy the m cheapest": very expensive chocolates are good for Bob because Alice pays most of them.', 'Using Bob\'s payment alone instead of Bob minus Alice.', 'Reading a[mid + w] with mid allowed to reach m, which runs past the end.', 'Re-sorting the prices for every query.'],
    hints: ['Write the loss for one chocolate as a single expression in p and k. What shape does it have?', 'Which chocolates does Bob never want? Where are they in sorted order?', 'Once you know how many to take from each end, how do you add them up in O(1)?'],
    interview: 'Derive the per-chocolate loss k - |p - k| first; the rest follows. Mention that this turns into "skip the n - m prices closest to k", the same binary search as LeetCode\'s "find k closest elements", and that prefix sums answer each query in O(log n). Point out overflow with large inputs.',
  },
  examples: [
    { name: 'Both ends bought', raw: { prices: '3, 14, 7, 22, 9, 1', queries: '10 3; 6 2' }, why: 'With k = 10 the best buys mix cheap and very dear chocolates; with k = 6 a dear chocolate gives a negative loss.' },
    { name: 'One chocolate', raw: { prices: '8', queries: '5 1; 8 1' }, why: 'Bob must buy it: above the cap the loss is 2·5 - 8 = 2, at the cap it is 8.' },
    { name: 'Cap above every price', raw: { prices: '4, 4, 2, 9', queries: '30 2; 3 4' }, why: 'With k = 30 Bob pays everything, so he takes the two cheapest (2 + 4 = 6); m = 4 buys every chocolate.' },
    { name: 'Cap below every price', raw: { prices: '12, 15, 20', queries: '3 2' }, why: 'Every loss is 6 - p, so Bob buys the two dearest and the answer is negative: -14 + -9 = -23.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const top = rand() < 0.5 ? 12 : MAX_P;
    const prices = Array.from({ length: n }, () => randInt(rand, 1, top));
    const q = randInt(rand, 1, MAX_Q - 1);
    const queries = Array.from({ length: q }, () => `${S(randInt(rand, 1, MAX_K))} ${S(randInt(rand, 1, n))}`);
    return { prices: prices.join(', '), queries: queries.join('; ') };
  },
});
