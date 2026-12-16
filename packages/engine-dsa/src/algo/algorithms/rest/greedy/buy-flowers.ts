import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly cost: number[];
  readonly discount: number[][];
  readonly k: number;
}

const MAXN = 7;
const MAXK = 4;
const MAXC = 50;

const header = solveNote(
  'returns the least money needed to buy exactly k flowers when offers may make one flower of a group free',
  'cost, discount (the offers [x, y]) and k',
  'A plain function returning one number; the prices are copied before sorting.',
  'Shopping with "buy x, one is free" deals: deciding what to buy and how to bundle it.',
);

/** Cheapest way to pay for a chosen set of flowers, trying every way to split it into groups. */
function bestSplit(items: number[], offers: number[][]): number {
  if (items.length === 0) return 0;
  const [first = 0, ...rest] = items;
  let best = Number.POSITIVE_INFINITY;
  const m = rest.length;
  for (let pick = 0; pick < 1 << m; pick++) {
    const group = [first];
    const others: number[] = [];
    rest.forEach((c, t) => ((pick >> t) & 1 ? group.push(c) : others.push(c)));
    const sum = group.reduce((a, c) => a + c, 0);
    let pay = sum;
    const up = [...group].sort((p, q) => p - q);
    for (const [x = 0, y = 0] of offers) if (x === group.length) pay = Math.min(pay, sum - (up[y - 1] ?? 0));
    best = Math.min(best, pay + bestSplit(others, offers));
  }
  return best;
}

function cheapestPurchase(cost: number[], offers: number[][], k: number): number {
  const n = cost.length;
  let best = Number.POSITIVE_INFINITY;
  for (let mask = 0; mask < 1 << n; mask++) {
    const chosen = cost.filter((_, t) => (mask >> t) & 1);
    if (chosen.length !== k) continue;
    best = Math.min(best, bestSplit(chosen, offers));
  }
  return best;
}

export const buyFlowers = problem<In, number>({
  id: 'buy-flowers',
  title: 'Buy Flowers',
  source: restCredit(860, 'Buy Flowers', [tufPage('buy-flowers', 'Buy Flowers')]),
  family: 'greedy',
  catalogueIds: ['t0860'],
  fields: [
    { name: 'cost', label: 'Flower prices', hint: `Whole numbers from 0 to ${String(MAXC)}, separated by commas. 1 to ${String(MAXN)} flowers.` },
    { name: 'discount', label: 'Offers "x y"', hint: 'One offer per line (or separated by ;) as "x y": in a group of x flowers, the y-th cheapest is free. 1 ≤ y ≤ x ≤ number of flowers; 1 to 3 offers, no more offers than flowers.' },
    { name: 'k', label: 'Flowers to buy, k', hint: `A whole number from 0 to ${String(MAXK)}, at most the number of flowers.` },
  ],
  limits: `1–${String(MAXN)} flowers priced 0–${String(MAXC)}, 1–3 offers, k from 0 to ${String(MAXK)}. (The original allows 2·10^5 flowers and offers, prices up to 10^9 and k up to 2000.)`,
  parse(raw): Parsed<In> {
    const c = intList(raw['cost'], 'cost', { min: 1, max: MAXN, lo: 0, hi: MAXC });
    if (!c.ok) return c;
    const n = c.input.length;
    const parts = (raw['discount'] ?? '')
      .split(/[\n;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (parts.length === 0) return err('discount', 'Enter at least one offer as "x y", separated by ; or new lines.');
    if (parts.length > Math.min(3, n)) return err('discount', `${String(parts.length)} offers is over the limit of ${String(Math.min(3, n))} (at most 3, and no more offers than flowers).`);
    const discount: number[][] = [];
    for (const part of parts) {
      const t = part.split(/[\s,]+/).filter((s) => s.length > 0);
      if (t.length !== 2 || !t.every((s) => /^\d+$/.test(s))) return err('discount', `"${part}" should be two whole numbers: x and y.`);
      const x = Number(t[0]);
      const y = Number(t[1]);
      if (y < 1 || y > x || x > n) return err('discount', `"${part}": need 1 ≤ y ≤ x ≤ ${String(n)} (the number of flowers).`);
      discount.push([x, y]);
    }
    const k = intValue(raw['k'], 'k', 0, Math.min(MAXK, n));
    if (!k.ok) return k;
    return { ok: true, input: { cost: c.input, discount, k: k.input } };
  },
  oracle({ cost, discount, k }) {
    return cheapestPurchase(cost, discount, k);
  },
  format: (o) => S(o),
  pic(v, input) {
    const b = Array.isArray(v['b']) ? (v['b'] as number[]) : input.cost;
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < b.length) marks['i'] = v['i'];
    if (typeof v['low'] === 'number' && v['low'] < b.length) marks['low'] = v['low'];
    const sub = typeof v['sub'] === 'number' ? v['sub'] : 0;
    const inSub = b.flatMap((_, t) => ((sub >> t) & 1 ? [t] : []));
    return arrayViz(b, { marks, highlight: inSub.length > 0 ? inSub : Object.values(marks) });
  },
  brute: {
    name: 'Try every way to split the k cheapest into groups',
    idea: 'Only the k cheapest flowers are worth buying. For every subset (bitmask) of them, compute the most money offers can save: the lowest flower is either paid alone or sits in a group sub; a group of size x with offer [x, y] saves its y-th cheapest price. The answer is the total minus the best saving.',
    watch: ['b', 'full', 'save', 'mask', 'low', 'sub', 'idx', 't', 'x', 'y'],
    listing: `function solve({ cost, discount, k }) {
  const b = cost.slice().sort((p, q) => p - q).slice(0, k);
  const full = 1 << k;
  const save = new Array(full).fill(0);
  let low = 0;
  let sub = 0;
  let idx = [];
  for (let mask = 1; mask < full; mask++) {
    low = Math.log2(mask & -mask);
    save[mask] = save[mask ^ (1 << low)];
    for (sub = mask; sub > 0; sub = (sub - 1) & mask) {
      if (((sub >> low) & 1) === 0) continue;
      idx = [];
      for (let t = 0; t < k; t++) {
        if ((sub >> t) & 1) idx.push(t);
      }
      for (const [x, y] of discount) {
        if (x === idx.length) save[mask] = Math.max(save[mask], save[mask ^ sub] + b[idx[y - 1]]);
      }
    }
  }
  let total = 0;
  for (const c of b) {
    total += c;
  }
  return total - save[full - 1];
}`,
    notes: [
      header,
      N(2, 'Keeps the k cheapest prices, sorted from low to high, as b.', 'Swapping a bought flower for a cheaper unbought one never costs more, so the k cheapest are always enough.', 'Sort a copy by value, then slice the first k.', 'Trying every k-subset of all flowers is what the checker does; it gives the same answer.', 'Reducing the choice of items before searching.'),
      N(3, 'Counts the subsets of the k flowers, full = 2^k.', 'Each bitmask from 0 to full - 1 names one subset of b.', 'A left shift computes the power of two.', 'Math.pow(2, k) is the same number.', 'Bitmask enumeration over a small set.'),
      N(4, 'Makes save[mask], the most money offers can save on subset mask, all 0.', 'Paying every flower in full saves nothing, which is always possible.', 'One entry per subset, filled in increasing mask order.', 'A recursive search with a memo table is the same idea top-down.', 'DP over subsets.'),
      N(5, 'Declares low, the lowest flower index in the current subset.', 'Fixing which group holds this flower avoids counting the same split twice.', 'Declared before the loops so the trace can show it.', 'Any fixed member would do; the lowest bit is the cheapest to find.', 'Canonical choice in partition DP.'),
      N(6, 'Declares sub, the group being tried.', 'Every group containing low is a candidate.', 'Declared before the loops so it can be watched.', 'Enumerating groups by size first is another order.', 'Submask enumeration.'),
      N(7, 'Declares idx, the flower indices inside sub, in price order.', 'The y-th cheapest member of the group is idx[y - 1], because b is sorted.', 'Rebuilt for every group.', 'Counting bits and scanning again for the y-th one would also work.', 'Listing the members of a bitmask.'),
      N(8, 'Takes every non-empty subset mask in increasing order.', 'A subset\'s saving depends only on smaller subsets, which come earlier.', 'mask runs from 1 to full - 1.', 'Top-down recursion visits them in a different order with the same result.', 'Filling a subset DP bottom-up.'),
      N(9, 'Finds the lowest set bit of mask, low.', 'That flower must be either alone or in exactly one group.', 'mask & -mask isolates the lowest bit; log2 turns it into an index.', 'A small while loop over the bits gives the same index.', 'Lowest-set-bit trick.'),
      N(10, 'Tries paying flower low alone.', 'Then the saving is whatever the rest of the subset can save.', 'Copies save of mask without bit low.', 'Treating "alone" as a group of size 1 with no offer is the same.', 'The "skip" option in partition DP.'),
      N(11, 'Walks every submask sub of mask, largest first.', 'Each submask is a possible group for flower low.', '(sub - 1) & mask jumps to the next smaller submask.', 'Looping over all numbers below mask and testing (sub & mask) === sub is slower.', 'Standard submask enumeration.'),
      N(12, 'Skips groups that do not contain flower low.', 'Only groups with the lowest flower are tried, so each split is counted once.', 'Tests bit low of sub; continue moves to the next submask.', 'Allowing any group would still be correct but repeat work.', 'Canonical partition enumeration.'),
      N(13, 'Clears the list of group members.', 'A new group is being examined.', 'A fresh empty array.', 'Reusing the old one would mix in members of the last group.', 'Resetting a per-candidate list.'),
      N(14, 'Looks at every flower index t of b.', 'Each may or may not be in the group.', 't runs from 0 to k - 1.', 'Peeling bits off sub one at a time also works.', 'Scanning the bits of a mask.'),
      N(15, 'Adds t to the members if its bit is set in sub.', 'Members are collected cheapest first because b is sorted.', 'Bit test, then push.', 'A popcount alone would not tell which member is the y-th cheapest.', 'Decoding a bitmask.'),
      N(17, 'Tries every offer [x, y] on this group.', 'Several offers may fit the same group size.', 'for…of with destructuring names the two numbers.', 'Keeping, for each x, only the best y needs a precomputation.', 'Trying each rule.'),
      N(18, 'If the group size is x, saves its y-th cheapest price plus the best for the rest.', 'The offer makes exactly that flower free; the other flowers of mask are split independently.', 'b[idx[y - 1]] is the y-th cheapest member; Math.max keeps the better saving.', 'An offer whose x differs from the group size cannot be used on this group.', 'The transition of a partition DP.'),
      N(22, 'Starts the full price of the k flowers at 0.', 'The answer is the full price minus the best saving.', 'A plain accumulator.', 'reduce would hide the loop the trace shows.', 'Summing a list of prices.'),
      N(23, 'Takes each bought price c.', 'Every one of the k cheapest flowers is bought.', 'for…of walks the sorted prices b.', 'An index loop works the same.', 'A simple pass over a list.'),
      N(24, 'Adds c to the full price.', 'Without offers every flower is paid.', 'One addition per flower.', 'Nothing simpler sums the list.', 'Accumulating a sum.'),
      N(26, 'Returns the full price minus the best saving on all k flowers.', 'save[full - 1] is the most the offers can save on the whole purchase.', 'full - 1 is the mask with every bit set.', 'Storing cost instead of saving works the same with min in place of max.', 'Reading the answer from a subset DP.'),
    ],
    complexity: { time: 'O(n log n + 3^k · (k + m))', space: 'O(2^k)', reason: 'Sorting the prices, then each pair (mask, submask) is one of 3^k, with O(k) work to list members and O(m) to try offers. The saving table has 2^k entries.' },
  },
  optimal: {
    name: 'Scan from the dearest flower with a (spare, owed) state',
    idea: 'Walk the k cheapest flowers from dearest to cheapest. A group under offer [x, y] needs x - y dearer members above its free flower and y - 1 cheaper ones below. The state counts s, earlier flowers still unassigned (usable as dearer members), and p, cheaper members still owed to groups. Each flower stays spare, pays off a debt, or becomes a free flower; the best saving with no debt left is the answer.',
    watch: ['b', 'total', 'dp', 'i', 'next', 'key', 'val', 's', 'p', 'moves', 'x', 'y', 'ns', 'np', 'nv', 'nk', 'best'],
    listing: `function solve({ cost, discount, k }) {
  const b = cost.slice().sort((q, r) => q - r).slice(0, k);
  let total = 0;
  for (const c of b) {
    total += c;
  }
  let dp = new Map([['0,0', 0]]);
  let next = null;
  let s = 0;
  let p = 0;
  let moves = [];
  let nk = '';
  for (let i = k - 1; i >= 0; i--) {
    next = new Map();
    for (const [key, val] of dp) {
      [s, p] = key.split(',').map(Number);
      moves = [[s + 1, p, val]];
      if (p > 0) moves.push([s, p - 1, val]);
      for (const [x, y] of discount) {
        if (s >= x - y) moves.push([s - (x - y), p + y - 1, val + b[i]]);
      }
      for (const [ns, np, nv] of moves) {
        nk = ns + ',' + np;
        if (!next.has(nk) || next.get(nk) < nv) next.set(nk, nv);
      }
    }
    dp = next;
  }
  let best = 0;
  for (const [key, val] of dp) {
    if (key.endsWith(',0') && val > best) best = val;
  }
  return total - best;
}`,
    notes: [
      header,
      N(2, 'Keeps the k cheapest prices, sorted from low to high, as b.', 'Swapping a bought flower for a cheaper unbought one never costs more, so the k cheapest are always enough.', 'Sort a copy by value, then slice the first k.', 'A selection algorithm could find them in O(n) on average.', 'Reducing the choice of items before searching.'),
      N(3, 'Starts the full price of the k flowers at 0.', 'The answer is the full price minus the best saving.', 'A plain accumulator.', 'reduce would hide the loop the trace shows.', 'Summing a list of prices.'),
      N(4, 'Takes each bought price c.', 'Every one of the k cheapest flowers is bought.', 'for…of walks the sorted prices b.', 'An index loop works the same.', 'A simple pass over a list.'),
      N(5, 'Adds c to the full price.', 'Without offers every flower is paid.', 'One addition per flower.', 'Nothing simpler sums the list.', 'Accumulating a sum.'),
      N(7, 'Starts the table of states: nothing seen, saving 0.', 'Key "s,p" means s spare flowers and p owed cheaper members; the value is the best saving so far.', 'A Map from the state text to a number.', 'A 2-D array indexed by s and p is the same with fixed bounds.', 'A DP whose state is a small tuple.'),
      N(8, 'Declares next, the table for after the current flower.', 'Each flower turns every state into up to m + 2 new ones.', 'Declared before the loops so the trace can show it.', 'Updating dp in place would mix old and new states.', 'Double-buffered DP layers.'),
      N(9, 'Declares s, the spare flowers in the current state.', 'Spare flowers are dearer and can still join a later group as its dearer members.', 'Declared before the loops so it can be watched.', 'Unpacking it fresh each time hides it at the loop heads.', 'Hoisting loop variables.'),
      N(10, 'Declares p, the cheaper members still owed.', 'A free flower with offer [x, y] needs y - 1 cheaper members, which come later in the scan.', 'Declared before the loops so it can be watched.', 'Tracking each group separately would explode the state.', 'Hoisting loop variables.'),
      N(11, 'Declares moves, the states reachable from one state.', 'Each move is [new s, new p, new saving].', 'Declared before the loops so it can be watched.', 'Writing to next directly from each branch repeats the max logic.', 'Collecting transitions before applying them.'),
      N(12, 'Declares nk, the key of a reachable state.', 'Map keys are the text "s,p".', 'Declared before the loops so it can be watched.', 'A number like s * 1000 + p would also work as a key.', 'Encoding a tuple as a key.'),
      N(13, 'Walks the flowers from dearest to cheapest, index i.', 'A free flower\'s dearer members must already be seen and its cheaper members still to come.', 'i runs from k - 1 down to 0 in the sorted list.', 'Scanning cheapest first works with the roles of s and p swapped.', 'Ordering items so constraints point one way.'),
      N(14, 'Starts an empty table for after flower i.', 'Every state is rebuilt from the previous table.', 'A new, empty Map for this layer.', 'Clearing and reusing one Map would lose the old states.', 'A fresh DP layer.'),
      N(15, 'Takes each state key with its saving val.', 'Every way of handling the dearer flowers so far is extended by flower i.', 'for…of over the Map entries.', 'Iterating a 2-D array would visit empty cells.', 'Expanding a DP layer.'),
      N(16, 'Reads s and p out of the key.', 'The moves depend on how many spares and debts there are.', 'split and map(Number) turn "2,1" into 2 and 1.', 'Storing the numbers in the value avoids parsing.', 'Decoding a tuple key.'),
      N(17, 'First move: flower i stays spare for now.', 'It may later join a group as a dearer member, or end up paid alone.', 's grows by one; p and the saving stay.', 'Splitting "spare" and "alone" into two moves would only add states.', 'The default transition.'),
      N(18, 'If a cheaper member is owed, flower i can pay off one debt.', 'It joins a group whose free flower is dearer, as one of its y - 1 cheaper members.', 'p shrinks by one; the saving stays.', 'Forcing every debt to be paid at once is not possible: cheaper flowers come one at a time.', 'Matching a demand with a later supply.'),
      N(19, 'Tries every offer [x, y] with flower i as the free one.', 'Any offer might give the best use of this flower.', 'for…of with destructuring names the two numbers.', 'Keeping only the best y per x is a possible pruning.', 'Trying each rule.'),
      N(20, 'Makes flower i free under [x, y] if enough spares are above it.', 'The group needs x - y dearer members (taken from the spares) and owes y - 1 cheaper ones.', 's drops by x - y, p grows by y - 1, and b[i] is saved.', 'Without the s check a group would claim dearer members that do not exist.', 'The key transition: a flower becomes free.'),
      N(22, 'Takes each move [ns, np, nv].', 'Each move is a candidate state after flower i.', 'for…of with destructuring.', 'Inlining three copies of the update is longer.', 'Applying transitions.'),
      N(23, 'Builds the key of the new state.', 'Moves that reach the same (s, p) should be merged.', 'Joins ns and np with a comma.', 'A template string would give the same text.', 'Encoding a tuple as a key.'),
      N(24, 'Keeps the larger saving for that state.', 'Only the best way to reach a state matters for the future.', 'Sets it if absent or if nv beats the stored value.', 'Keeping all paths would grow exponentially.', 'The max-merge of a DP.'),
      N(27, 'Moves on to the new table.', 'Flower i has been handled in every state.', 'dp now points at next.', 'Copying the entries is unnecessary.', 'Advancing a DP layer.'),
      N(29, 'Starts the best saving at 0.', 'Paying every flower alone is always possible and saves nothing.', 'A running maximum.', 'Starting at -Infinity would need the all-alone state to exist, which it always does.', 'A running maximum with a safe start.'),
      N(30, 'Takes each final state key with its saving val.', 'Only states with no debt left are real purchases.', 'for…of over the last table.', 'Reading dp.get for each s would need a loop over s anyway.', 'Reading the answer from the last DP layer.'),
      N(31, 'Keeps val if the state owes nothing and saves more.', 'A group still owed cheaper members was never completed, so it does not count.', 'The key ends in ",0" exactly when p is 0.', 'Parsing the key again works too.', 'Filtering final states.'),
      N(33, 'Returns the full price minus the best saving.', 'That is the least money for exactly k flowers.', 'The subtraction total - best.', 'Tracking cost directly would use min instead of max.', 'Turning a saving into a price.'),
    ],
    complexity: { time: 'O(n log n + k³ · m)', space: 'O(k²)', reason: 'Sorting the prices, then for each of the k flowers every (s, p) state, at most k² of them, tries m + 2 moves. Each table holds at most k² states.' },
  },
  teaching: {
    statement: 'A shop sells n flowers; flower i costs cost[i]. You must buy exactly k of them. Each offer [x, y] says: put any x of the flowers you buy into one group, and the y-th cheapest flower of that group is free (you pay for the other x - 1). An offer may be used for as many separate groups as you like, each flower belongs to at most one group, and flowers outside every group are paid in full. Return the least total you can pay.',
    inputFormat: 'cost: the flower prices. discount: offers "x y" with 1 ≤ y ≤ x ≤ n. k: how many flowers to buy (0 ≤ k ≤ n).',
    outputFormat: 'One number: the smallest total price for exactly k flowers.',
    intuition: 'First, only the k cheapest flowers matter: replacing a bought flower by a cheaper one never raises any group\'s bill. Then the question is how to group them so the free flowers are as dear as possible. A free flower under [x, y] needs x - y dearer group-mates and y - 1 cheaper ones; groups need not be neighbours in price order, so a scan from the dearest flower keeps count of spare dearer flowers and of cheaper members still owed.',
    bruteForce: 'Try every split of the k cheapest into groups with a subset DP (each subset either pays its lowest flower alone or puts it in a group): O(3^k · (k + m)).',
    optimal: 'Scan the k cheapest from dearest to cheapest with state (spare flowers, owed members): O(n log n + k³ · m) in this version.',
    edgeCases: ['k = 0 → nothing is bought and the answer is 0.', 'An offer [1, 1] makes any single flower free, so the answer becomes 0.', 'An offer with x larger than k can never be used.', 'The best groups are not always neighbours in price order: with offer [2, 2] (the dearer of two is free) and prices 3, 4, 5, 7, pairing 3 with 5 and 4 with 7 frees 5 + 7.', 'Prices may be 0, and real totals (up to 2000 flowers at 10^9) need 64-bit integers.'],
    mistakes: ['Buying flowers that are not among the k cheapest.', 'Reading the offer as "the y cheapest are free" instead of "the y-th cheapest is free".', 'Only grouping neighbouring flowers in sorted order, which misses better splits when y > 1.', 'Using each offer only once, although it may be repeated.'],
    hints: ['Can it ever help to buy a dearer flower when a cheaper one is left on the shelf?', 'For a free flower under [x, y], how many of its group-mates are dearer and how many are cheaper?', 'Scanning from the dearest flower, what do you need to remember about the flowers already seen?'],
    interview: 'Say the reading of the offer out loud ("the y-th cheapest of the group is free, offers repeat") and check it on a tiny case. Justify taking the k cheapest by exchange, then show the grouping DP; mention that with k ≤ 2000 the intended solutions use a DP over the sorted prices.',
  },
  examples: [
    { name: 'Non-neighbour pairs win', raw: { cost: '7, 3, 5, 9, 4', discount: '2 2', k: '4' }, why: 'The dearer of each pair is free. Pairing 3 with 5 and 4 with 7 frees 12, so the bill is 19 - 12 = 7; neighbour pairs would only free 11.' },
    { name: 'Buy nothing', raw: { cost: '6, 2', discount: '2 1', k: '0' }, why: 'k = 0: the answer is 0 whatever the prices and offers.' },
    { name: 'Middle flower free', raw: { cost: '4, 4, 9, 1', discount: '3 2', k: '3' }, why: 'The three cheapest are 1, 4, 4; one group of three makes a 4 free, so the bill is 5. It needs a dearer and a cheaper group-mate.' },
    { name: 'Offer too large to use', raw: { cost: '5, 3, 8, 6', discount: '4 1', k: '2' }, why: 'Only two flowers are bought, so a group of four is impossible: pay 3 + 5 = 8.' },
    { name: 'Two offers to choose from', raw: { cost: '2, 9, 4, 4, 7, 1, 3', discount: '2 1; 3 3', k: '4' }, why: 'The four cheapest are 1, 2, 3, 4. Two pairs free 1 and 3, or a triple frees 4 with 3 paid: both cost 6.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAXN);
    const hi = rand() < 0.5 ? 9 : MAXC;
    const cost = Array.from({ length: n }, () => randInt(rand, 0, hi));
    const m = randInt(rand, 1, Math.min(3, n));
    const offers: string[] = [];
    for (let t = 0; t < m; t++) {
      const x = randInt(rand, 1, Math.min(n, 4));
      const y = randInt(rand, 1, x);
      offers.push(`${String(x)} ${String(y)}`);
    }
    const k = randInt(rand, 0, Math.min(MAXK, n));
    return { cost: cost.join(', '), discount: offers.join('; '), k: S(k) };
  },
});
