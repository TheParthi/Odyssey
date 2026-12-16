import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
  readonly t: string;
  readonly flipCost: number;
  readonly swapCost: number;
  readonly crossCost: number;
}

const MAX_LEN = 6;
const MAX_COST = 1_000_000_000;

const header = solveNote(
  'returns the cheapest total cost of flips, swaps and cross-swaps that makes the two bit strings equal',
  's, t (the two bit strings) and the three operation prices',
  'A plain function; only two counters matter, so no class or table is needed.',
  'Repair planning: several fixes with different prices, each fixing one or two faults at a time.',
);

function bits(raw: string | undefined, field: string): Parsed<string> {
  const text = (raw ?? '').replace(/\s+/g, '');
  if (text === '') return err(field, 'Enter a string of 0s and 1s.');
  if (!/^[01]+$/.test(text)) return err(field, 'Only the characters 0 and 1 are allowed.');
  if (text.length > MAX_LEN) return err(field, `${S(text.length)} characters is over the limit of ${S(MAX_LEN)}.`);
  return { ok: true, input: text };
}

/** Shortest path (Dijkstra) over every pair of strings, each pair packed into one bit mask. */
function cheapest(input: In): number {
  const n = input.s.length;
  const toMask = (x: string): number => [...x].reduce((m, c, k): number => (c === '1' ? m | (1 << k) : m), 0);
  const full = (1 << n) - 1;
  const first = toMask(input.s) | (toMask(input.t) << n);
  const dist = new Map<number, number>([[first, 0]]);
  const heap: Array<[number, number]> = [];
  const push = (item: [number, number]): void => {
    let k = heap.length;
    heap.push(item);
    while (k > 0) {
      const up = (k - 1) >> 1;
      const parent = heap[up];
      if (parent === undefined || parent[0] <= item[0]) break;
      heap[k] = parent;
      k = up;
    }
    heap[k] = item;
  };
  const pop = (): [number, number] | undefined => {
    const top = heap[0];
    const last = heap.pop();
    if (last === undefined || heap.length === 0) return top;
    let k = 0;
    for (;;) {
      const l = 2 * k + 1;
      let m = -1;
      let best = last[0];
      for (const c of [l, l + 1]) {
        const h = heap[c];
        if (c < heap.length && h !== undefined && h[0] < best) {
          m = c;
          best = h[0];
        }
      }
      if (m < 0) break;
      heap[k] = heap[m] ?? last;
      k = m;
    }
    heap[k] = last;
    return top;
  };
  push([0, first]);
  for (;;) {
    const item = pop();
    if (item === undefined) return -1;
    const [d, state] = item;
    if (d !== dist.get(state)) continue;
    const a = state & full;
    const b = state >> n;
    if (a === b) return d;
    const moves: Array<[number, number]> = [];
    for (let i = 0; i < n; i++) {
      moves.push([state ^ (1 << i), input.flipCost]);
      moves.push([state ^ (1 << (n + i)), input.flipCost]);
      moves.push([state ^ (1 << i) ^ (1 << (n + i)), (((a >> i) ^ (b >> i)) & 1) === 1 ? input.crossCost : Infinity]);
      for (let j = i + 1; j < n; j++) {
        moves.push([state ^ (1 << i) ^ (1 << j), (((a >> i) ^ (a >> j)) & 1) === 1 ? input.swapCost : Infinity]);
        moves.push([state ^ (1 << (n + i)) ^ (1 << (n + j)), (((b >> i) ^ (b >> j)) & 1) === 1 ? input.swapCost : Infinity]);
      }
    }
    for (const [next, c] of moves) {
      const nd = d + c;
      if (nd < (dist.get(next) ?? Infinity)) {
        dist.set(next, nd);
        push([nd, next]);
      }
    }
  }
}

export const makingTwoBinaryStringsEqual = problem<In, number>({
  id: 'making-two-binary-strings-equal',
  title: 'Making Two Binary Strings Equal',
  source: restCredit(1339, 'Making Two Binary Strings Equal', [tufPage('making-two-binary-strings-equal', 'Making Two Binary Strings Equal')]),
  family: 'greedy',
  catalogueIds: ['t1339'],
  fields: [
    { name: 's', label: 'String s', hint: `0s and 1s, 1 to ${S(MAX_LEN)} characters.` },
    { name: 't', label: 'String t', hint: '0s and 1s, the same length as s.' },
    { name: 'flipCost', label: 'Flip cost', hint: 'Price of flipping one bit in either string: 1 to 1000000000.' },
    { name: 'swapCost', label: 'Swap cost', hint: 'Price of swapping two bits inside one string: 1 to 1000000000.' },
    { name: 'crossCost', label: 'Cross-swap cost', hint: 'Price of exchanging s[i] with t[i] at one index: 1 to 1000000000.' },
  ],
  limits: `s and t: 1–${S(MAX_LEN)} bits, the same length; each cost 1 to 10^9. (The original allows strings of 100,000 bits; six keep every count visible and let the check search every string pair.)`,
  parse(raw): Parsed<In> {
    const s = bits(raw['s'], 's');
    if (!s.ok) return s;
    const t = bits(raw['t'], 't');
    if (!t.ok) return t;
    if (t.input.length !== s.input.length) return err('t', `t has ${S(t.input.length)} characters but s has ${S(s.input.length)}; they must be the same length.`);
    const f = intValue(raw['flipCost'], 'flipCost', 1, MAX_COST);
    if (!f.ok) return f;
    const w = intValue(raw['swapCost'], 'swapCost', 1, MAX_COST);
    if (!w.ok) return w;
    const c = intValue(raw['crossCost'], 'crossCost', 1, MAX_COST);
    if (!c.ok) return c;
    return { ok: true, input: { s: s.input, t: t.input, flipCost: f.input, swapCost: w.input, crossCost: c.input } };
  },
  oracle: cheapest,
  format: (o) => S(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' && v['i'] < input.s.length ? v['i'] : null;
    const diff = [...input.s].flatMap((c, k) => (c !== input.t[k] ? [] : [k]));
    const hot = i === null ? [] : [i];
    return textViz(
      [
        { label: 's', text: input.s, hot, off: diff },
        { label: 't', text: input.t, hot, off: diff },
      ],
      'bits by index (muted = already equal)',
    );
  },
  brute: {
    name: 'Try every mix of operations',
    idea: 'Count the two kinds of mismatch (s has 0 where t has 1, and the reverse). Then try every number k of mixed pairs fixed by one swap and every number m of same-kind pairs fixed by a cross-swap plus a swap, flipping whatever is left, and keep the cheapest total.',
    watch: ['a', 'b', 'i', 'best', 'k', 'same', 'm', 'cost'],
    listing: `function solve({ s, t, flipCost, swapCost, crossCost }) {
  let a = 0;
  let b = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '0' && t[i] === '1') {
      a++;
    } else if (s[i] === '1' && t[i] === '0') {
      b++;
    }
  }
  let best = Infinity;
  for (let k = 0; k <= Math.min(a, b); k++) {
    const same = Math.floor((a - k) / 2) + Math.floor((b - k) / 2);
    for (let m = 0; m <= same; m++) {
      const cost = k * swapCost + m * (swapCost + crossCost) + (a + b - 2 * k - 2 * m) * flipCost;
      if (cost < best) {
        best = cost;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts a, the count of indices where s has 0 and t has 1.', 'Only mismatched indices cost anything, and their kind decides which fixes apply.', 'A counter starting at zero, raised once per such index.', 'Storing the index lists works too, but only the counts matter for the price.', 'Reducing a matching problem to counts of each fault type.'),
      N(3, 'Starts b, the count of indices where s has 1 and t has 0.', 'A swap inside s can fix one a-index and one b-index together.', 'A second counter, also starting at zero.', 'One signed counter would lose how many of each kind there are.', 'Counting the second fault type separately.'),
      N(4, 'Walks over every index i of the two strings.', 'Each index is equal, an a-mismatch or a b-mismatch.', 'i runs from 0 to the last index.', 'Comparing the strings as numbers would hide which bits differ.', 'A single scan that classifies each position.'),
      N(5, 'Checks whether s has 0 and t has 1 at i.', 'That is the first kind of mismatch.', 'Two character comparisons joined by &&.', 'Comparing s[i] !== t[i] first and then the bit is the same test.', 'Sorting positions into kinds.'),
      N(6, 'Counts one more a-mismatch.', 'This index needs fixing in one of the a-ways.', 'The counter a goes up by one.', 'Recording the index is unnecessary for the price.', 'Tallying one category.'),
      N(7, 'Otherwise checks whether s has 1 and t has 0 at i.', 'That is the second kind of mismatch; equal bits fall through both tests.', 'Only runs when the first test failed.', 'A plain else would wrongly count equal bits as b-mismatches.', 'The second branch of a three-way split.'),
      N(8, 'Counts one more b-mismatch.', 'This index needs fixing in one of the b-ways.', 'The counter b goes up by one.', 'Again only the count is needed.', 'Tallying the other category.'),
      N(11, 'Starts best at Infinity.', 'Any real plan is cheaper, so the first one tried replaces it.', 'Infinity compares greater than every number.', 'Starting at the all-flip price would also work as an upper bound.', 'A running minimum with a sentinel.'),
      N(12, 'Tries every count k of mixed pairs fixed by one swap.', 'A mixed pair (one a, one b) is fixed by a single swap inside s.', 'k runs from 0 up to the smaller of a and b.', 'Always using the most swaps is the greedy rule the faster version proves.', 'Enumerating how often one operation is used.'),
      N(13, 'Works out same, the most same-kind pairs still available.', 'Two indices of the same kind need a cross-swap to change one of them, then a swap.', 'Floor halves of the leftover a- and b-counts, added.', 'Pairing across kinds here would double count the swap pairs.', 'Bounding the second loop by what is left.'),
      N(14, 'Tries every count m of same-kind pairs fixed by cross-swap plus swap.', 'Whether that beats two flips depends on the prices.', 'm runs from 0 to same.', 'Choosing m = same or 0 directly is what the faster version does.', 'Enumerating the second operation count.'),
      N(15, 'Prices this plan: k swaps, m cross-swap-plus-swap pairs, flips for the rest.', 'Every mismatch not covered by a pair is fixed with one flip.', 'a + b - 2k - 2m indices are left to flip.', 'Cross-swapping without a following swap never fixes an index, so it is not priced alone.', 'Scoring one candidate plan.'),
      N(16, 'Checks whether this plan is the cheapest so far.', 'Only a lower total improves the answer.', 'A strict comparison with best.', 'Math.min would do the same in one line.', 'Keeping a running minimum.'),
      N(17, 'Records the cheaper total.', 'It is the best plan seen so far.', 'A plain assignment.', 'Storing k and m too would let the plan be printed.', 'Updating a running minimum.'),
      N(21, 'Returns the cheapest total found.', 'Every mix of the operations has been priced.', 'best is 0 when the strings already match, since no flips are left.', 'Returning the plan instead is a different question.', 'The end of an exhaustive search over plans.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'The counting scan is O(n); the two nested loops then try up to about n/2 × n/2 plans, a constant amount of work each.' },
  },
  optimal: {
    name: 'Count mismatches, price each pair greedily',
    idea: 'Pair one a-mismatch with one b-mismatch as often as possible: each such pair costs the cheaper of one swap or two flips. Leftover mismatches are all one kind; pair them, each pair costing the cheaper of a cross-swap plus a swap or two flips. An odd one left over must be flipped.',
    watch: ['a', 'b', 'i', 'pairs', 'extra', 'mixed', 'alike', 'lone'],
    listing: `function solve({ s, t, flipCost, swapCost, crossCost }) {
  let a = 0;
  let b = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== t[i] && s[i] === '0') {
      a++;
    } else if (s[i] !== t[i]) {
      b++;
    }
  }
  const pairs = Math.min(a, b);
  const extra = Math.abs(a - b);
  const mixed = pairs * Math.min(swapCost, 2 * flipCost);
  const alike = Math.floor(extra / 2) * Math.min(swapCost + crossCost, 2 * flipCost);
  const lone = (extra % 2) * flipCost;
  return mixed + alike + lone;
}`,
    notes: [
      header,
      N(2, 'Starts a, the count of indices where s has 0 and t has 1.', 'The price depends only on how many mismatches of each kind there are.', 'A counter starting at zero.', 'Keeping index lists is unnecessary; swaps may use any two indices.', 'Reducing positions to counts.'),
      N(3, 'Starts b, the count of indices where s has 1 and t has 0.', 'Mixed pairs (one of each kind) are the cheapest to fix together.', 'A second counter starting at zero.', 'A single difference a - b would lose the number of mixed pairs.', 'Counting the second fault type.'),
      N(4, 'Walks over every index i.', 'Each index is classified once.', 'i runs from 0 to the last index.', 'Nothing faster can see every bit.', 'One linear classification pass.'),
      N(5, 'Checks for a mismatch where s holds 0.', 'That is an a-mismatch.', 'The inequality rules out equal bits; s[i] === "0" picks the kind.', 'Testing t[i] === "1" instead is equivalent once the bits differ.', 'Classifying a position.'),
      N(6, 'Counts one more a-mismatch.', 'This index will be fixed by a swap, a pair fix or a flip.', 'The counter a goes up by one.', 'Only the count is needed.', 'Tallying one category.'),
      N(7, 'Otherwise checks for any remaining mismatch.', 'A mismatch that is not an a-mismatch must be a b-mismatch.', 'Runs only when the first test failed.', 'A plain else would count equal bits.', 'The other branch of the split.'),
      N(8, 'Counts one more b-mismatch.', 'This index is the opposite kind.', 'The counter b goes up by one.', 'Only the count is needed.', 'Tallying the other category.'),
      N(11, 'Sets pairs, the number of mixed pairs.', 'A swap inside s exchanges a 0 and a 1, fixing one index of each kind at once.', 'The smaller count limits how many mixed pairs exist.', 'Using fewer mixed pairs never helps: their price is at most two flips, the cheapest other way to fix two indices.', 'Matching opposite faults first.'),
      N(12, 'Sets extra, the mismatches left after the mixed pairs.', 'They are all of the same kind.', 'The absolute difference of the two counts.', 'Recounting is unnecessary.', 'What remains after a greedy matching.'),
      N(13, 'Prices the mixed pairs.', 'Each costs one swap, or two flips if flips are cheap.', 'pairs times the smaller of swapCost and 2 × flipCost.', 'Flipping both is right when one swap costs more than two flips.', 'Choosing the cheaper of two ways per pair.'),
      N(14, 'Prices the same-kind pairs among the extras.', 'A cross-swap turns one of them into the other kind; then one swap fixes both.', 'Half the extras (rounded down) times the cheaper of swap + cross and two flips.', 'Two cross-swaps on one pair cost more and fix nothing.', 'Converting a fault so a cheap fix applies.'),
      N(15, 'Prices a single leftover mismatch, if any.', 'An odd one out has no partner and can only be flipped.', 'extra % 2 is 1 or 0, times flipCost.', 'A swap or cross-swap needs a partner index to help.', 'Handling the odd element after pairing.'),
      N(16, 'Returns the three parts added together.', 'Every mismatch has been paid for exactly once.', 'JavaScript numbers hold these sums exactly; in Java or C++ use a 64-bit long.', 'A 32-bit int overflows once costs near 10^9 are added.', 'Summing independent costs.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass counts the two kinds of mismatch; the rest is a fixed handful of arithmetic.' },
  },
  teaching: {
    statement: 'Two bit strings s and t have the same length. You may, as often as you like: flip one bit of either string (price flipCost); swap two bits inside one string (price swapCost); or exchange s[i] with t[i] at a single index i (price crossCost). Find the smallest total price that makes s and t identical.',
    inputFormat: 's and t: strings of 0s and 1s of equal length. flipCost, swapCost, crossCost: positive whole numbers.',
    outputFormat: 'One number: the minimum total price (it can exceed the 32-bit range).',
    intuition: 'Equal positions never need touching. A mismatch is either "0 over 1" or "1 over 0". One swap in s fixes one of each kind together. Two of the same kind can be fixed by a cross-swap at one of them (which flips its kind) followed by a swap. Anything left alone gets a flip. Compare each pair fix with two flips and take the cheaper.',
    bruteForce: 'Try every count of swap pairs and every count of cross-swap pairs, flipping the rest, and keep the cheapest: O(n²) plans.',
    optimal: 'Count the two kinds, use as many mixed pairs as possible, pair the leftovers, and flip a last odd one: O(n) time, O(1) memory.',
    edgeCases: ['s already equals t → 0.', 'Costs near 10^9 with many mismatches → the total exceeds a 32-bit int; use 64-bit arithmetic.', 'All mismatches of one kind → only the cross-swap-plus-swap pairs and flips help.', 'Flips cheaper than half a swap → flip everything.'],
    mistakes: ['Pricing a mixed pair at swapCost without comparing it to two flips.', 'Forgetting that a cross-swap alone never fixes a mismatch; it only changes its kind.', 'Adding prices in a 32-bit int.'],
    hints: ['Positions where the bits already agree can be ignored. How many kinds of mismatch are there?', 'What does one swap inside s do to a "0 over 1" index and a "1 over 0" index?', 'What can a cross-swap do to two mismatches of the same kind?'],
    interview: 'Classify mismatches, then argue each greedy choice by exchange: a mixed pair never costs more than two flips, so pairing them first is safe. Mention 64-bit sums and confirm whether swaps may use any two indices (they may here).',
  },
  examples: [
    { name: 'Both kinds, one left over', raw: { s: '010011', t: '101110', flipCost: '7', swapCost: '3', crossCost: '2' }, why: 'Three "0 over 1" and two "1 over 0": two swaps fix four indices and the last is flipped (13).' },
    { name: 'All one kind', raw: { s: '0000', t: '1111', flipCost: '5', swapCost: '1', crossCost: '2' }, why: 'No mixed pairs: each same-kind pair costs a cross-swap plus a swap (3) instead of two flips (10).' },
    { name: 'Flips are cheapest', raw: { s: '0011', t: '1100', flipCost: '1', swapCost: '5', crossCost: '5' }, why: 'Two flips (2) beat one swap (5), so every mismatch is flipped.' },
    { name: 'Already equal', raw: { s: '101', t: '101', flipCost: '4', swapCost: '4', crossCost: '4' }, why: 'Nothing to fix: the answer is 0.' },
    { name: 'Costs at the 10^9 limit', raw: { s: '000', t: '111', flipCost: '1000000000', swapCost: '1000000000', crossCost: '1000000000' }, why: 'The answer is 3,000,000,000, past the 32-bit range.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.7 ? 4 : MAX_LEN);
    const str = (): string => Array.from({ length: n }, (): string => (rand() < 0.5 ? '0' : '1')).join('');
    const hi = rand() < 0.15 ? MAX_COST : 12;
    const cost = (): string => S(randInt(rand, 1, hi));
    return { s: str(), t: str(), flipCost: cost(), swapCost: cost(), crossCost: cost() };
  },
});
