import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, gridViz, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums1: number[];
  readonly nums2: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the largest total of k products, pairing entries of nums1 and nums2 in increasing index order on both sides',
  'nums1, nums2 and k',
  'A plain function (with one inner helper for the search) is enough here.',
  'Matching two ordered sequences where crossing matches are forbidden, as in sequence alignment.',
);

/** All index lists of size k from 0 … len - 1, in increasing order. */
function choose(len: number, k: number): number[][] {
  if (k === 0) return [[]];
  const out: number[][] = [];
  for (let first = 0; first <= len - k; first++) {
    for (const rest of choose(len - first - 1, k - 1)) out.push([first, ...rest.map((x) => x + first + 1)]);
  }
  return out;
}

function tablePic(v: Record<string, unknown>, input: In): Viz {
  const cur = Array.isArray(v['cur']) ? (v['cur'] as unknown[]) : Array.isArray(v['prev']) ? (v['prev'] as unknown[]) : [];
  const n = input.nums1.length;
  const m = input.nums2.length;
  const cells: string[][] = [];
  for (let i = 0; i <= n; i++) {
    const row = Array.isArray(cur[i]) ? (cur[i] as unknown[]) : [];
    cells.push(Array.from({ length: m + 1 }, (_, j): string => (typeof row[j] === 'number' ? S(row[j]) : '')));
  }
  const i = v['i'];
  const j = v['j'];
  const current: [number, number] | null = typeof i === 'number' && typeof j === 'number' && i <= n && j <= m ? [i, j] : null;
  const deps: Array<[number, number]> = current === null ? [] : [[current[0] - 1, current[1]], [current[0], current[1] - 1]];
  return gridViz(cells, {
    rowLabels: ['-', ...input.nums1.map((x) => S(x))],
    colLabels: ['-', ...input.nums2.map((x) => S(x))],
    current,
    deps: deps.filter(([a, b]) => a >= 0 && b >= 0),
    depsLabel: 'skip-one-side cells read for this pair count',
  });
}

export const kPairsMultiplication = problem<In, number>({
  id: 'k-pairs-multiplication',
  title: 'K Pairs Multiplication',
  source: restCredit(1353, 'K Pairs Multiplication', [
    page('TakeUForward practice page: "K Pairs Multiplication"', 'https://takeuforward.org/practice/dsa/k-pairs-multiplication'),
  ]),
  family: 'dp',
  catalogueIds: ['t1353'],
  fields: [
    { name: 'nums1', label: 'First list nums1', hint: '1 to 5 whole numbers from -1000000 to 1000000, separated by commas.' },
    { name: 'nums2', label: 'Second list nums2', hint: '1 to 5 whole numbers from -1000000 to 1000000, separated by commas.' },
    { name: 'k', label: 'Pairs k', hint: 'A whole number from 1 to the length of the shorter list.' },
  ],
  limits: 'Each list 1–5 numbers from -1000000 to 1000000; 1 ≤ k ≤ the shorter length. (The original allows 100 numbers per list; five keep the pair search readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums1'], 'nums1', { min: 1, max: 5, lo: -1000000, hi: 1000000 });
    if (!a.ok) return a;
    const b = intList(raw['nums2'], 'nums2', { min: 1, max: 5, lo: -1000000, hi: 1000000 });
    if (!b.ok) return b;
    const k = intValue(raw['k'], 'k', 1, Math.min(a.input.length, b.input.length));
    if (!k.ok) return k;
    return { ok: true, input: { nums1: a.input, nums2: b.input, k: k.input } };
  },
  oracle({ nums1, nums2, k }) {
    let best: number | null = null;
    for (const left of choose(nums1.length, k)) {
      for (const right of choose(nums2.length, k)) {
        const total = left.reduce((s, x, t) => s + (nums1[x] ?? 0) * (nums2[right[t] ?? 0] ?? 0), 0);
        if (best === null || total > best) best = total;
      }
    }
    return best ?? 0;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums1.length) marks['i'] = v['i'];
    return arrayViz(input.nums1, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Search every next pair',
    idea: 'pick(a, b, left) chooses the next pair (i, j) with i ≥ a and j ≥ b, adds its product to the best way of picking the remaining left - 1 pairs after it, and keeps the maximum. It only tries positions that still leave room for the pairs to come.',
    watch: ['a', 'b', 'left', 'best', 'i', 'j', 'here'],
    listing: `function solve({ nums1, nums2, k }) {
  function pick(a, b, left) {
    if (left === 0) {
      return 0;
    }
    let best = null;
    for (let i = a; nums1.length - i >= left; i++) {
      for (let j = b; nums2.length - j >= left; j++) {
        const here = nums1[i] * nums2[j] + pick(i + 1, j + 1, left - 1);
        if (best === null || here > best) {
          best = here;
        }
      }
    }
    return best;
  }
  return pick(0, 0, k);
}`,
    notes: [
      header,
      N(2, 'Defines pick(a, b, left): the best total for left more pairs using nums1 from a and nums2 from b.', 'Each choice of pair leaves a smaller problem of the same shape.', 'a and b are the first indices still allowed; left counts pairs still owed.', 'Enumerating whole index sets for both lists works but repeats the same tails.', 'Recursive search over ordered choices.'),
      N(3, 'Checks whether no more pairs are owed.', 'With nothing left to pick, the remaining total is simply 0.', 'left === 0 is the base case.', 'Checking a ≥ n would be wrong: owing pairs with no room is never reached here.', 'The base case of a counted recursion.'),
      N(4, 'Returns 0 for "no more pairs".', 'Adding nothing keeps the caller\'s product as its whole contribution.', 'A plain return of zero.', 'Returning null would force every caller to test for it.', 'Ending a recursion branch.'),
      N(6, 'Starts this call\'s best total as null, meaning "nothing tried yet".', 'Totals can be negative, so 0 is not a safe starting value.', 'The first candidate always replaces null.', '-Infinity also works but prints as null in the panel anyway.', 'A running maximum over values that may be negative.'),
      N(7, 'Tries each index i in nums1 for the next pair, leaving room for the rest.', 'Stopping when fewer than left entries remain avoids dead branches.', 'The loop runs while nums1.length - i ≥ left.', 'Running to the end and checking later wastes calls.', 'Choosing the next item with a feasibility bound.'),
      N(8, 'Tries each index j in nums2 for the same pair.', 'Any partner after b keeps the indices increasing on that side too.', 'The same room-left bound applies to nums2.', 'Pairing i only with j = i would forbid skipping in nums2.', 'Nested choice of two coordinates.'),
      N(9, 'Prices pair (i, j) plus the best way to finish after it.', 'The total is this product plus the best of the remaining left - 1 pairs.', 'The recursive call moves both starts past i and j.', 'Memoising pick by (a, b, left) would turn this into a DP.', 'The "choose then recurse" step of a search.'),
      N(10, 'Checks whether this total is the first or a new maximum.', 'Only a strictly bigger total should replace best.', 'best === null handles the first try.', 'Math.max would need a numeric starting value.', 'Updating a running maximum with an unset marker.'),
      N(11, 'Stores this total as the best so far.', 'It is the largest total found for this (a, b, left).', 'A plain assignment.', 'Storing the chosen pairs would allow printing the plan.', 'Updating a running maximum.'),
      N(15, 'Returns the best total for this subproblem.', 'The caller adds its own product to this value.', 'The room-left bound guarantees at least one try, so best is a number.', 'Returning the pair list as well would need more memory.', 'Returning a subproblem\'s answer from a search.'),
      N(17, 'Starts the search with no pairs chosen and k pairs owed.', 'The whole of both lists is available at the start.', 'pick(0, 0, k) is the full problem.', 'Looping over the first pair here would duplicate pick\'s own loop.', 'Kicking off a recursive search.'),
    ],
    complexity: { time: 'O(C(n,k)·C(m,k))', space: 'O(k)', reason: 'The search visits every way to choose k increasing indices on both sides; the recursion depth is k.' },
  },
  optimal: {
    name: 'Table of best totals by prefix and pair count',
    idea: 'cur[i][j] is the best total of exactly t pairs using the first i entries of nums1 and the first j of nums2. Either the last two entries form a pair (add their product to the t - 1 table at [i - 1][j - 1]), or one of them is unused (take cur[i - 1][j] or cur[i][j - 1]). Build t = 1 … k, keeping only the previous layer.',
    watch: ['n', 'm', 'prev', 't', 'cur', 'i', 'j', 'best'],
    pic: (v, input) => tablePic(v, input),
    listing: `function solve({ nums1, nums2, k }) {
  const n = nums1.length;
  const m = nums2.length;
  let prev = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let t = 1; t <= k; t++) {
    const cur = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null));
    for (let i = t; i <= n; i++) {
      for (let j = t; j <= m; j++) {
        let best = prev[i - 1][j - 1] + nums1[i - 1] * nums2[j - 1];
        if (cur[i - 1][j] !== null && cur[i - 1][j] > best) {
          best = cur[i - 1][j];
        }
        if (cur[i][j - 1] !== null && cur[i][j - 1] > best) {
          best = cur[i][j - 1];
        }
        cur[i][j] = best;
      }
    }
    prev = cur;
  }
  return prev[n][m];
}`,
    notes: [
      header,
      N(2, 'Stores the length of nums1 as n.', 'The table has n + 1 rows, one per prefix length of nums1.', 'nums1.length read once.', 'Reading the length inside each loop works the same.', 'Sizing a prefix-based table.'),
      N(3, 'Stores the length of nums2 as m.', 'The table has m + 1 columns, one per prefix length of nums2.', 'nums2.length read once.', 'Reading the length inside each loop works the same.', 'Sizing a prefix-based table.'),
      N(4, 'Builds the zero-pair layer: every prefix scores 0 with no pairs.', 'Choosing zero pairs is always possible and adds nothing.', 'Array.from builds n + 1 separate rows of m + 1 zeros.', 'A full 3-D table for every t would use k times the memory.', 'The base layer of a layered dynamic program.'),
      N(5, 'Builds the layers t = 1, 2, … k one at a time.', 'Layer t only reads layer t - 1 and itself.', 't counts how many pairs are required in this layer.', 'Looping t innermost would need the whole 3-D table.', 'Adding one pair at a time in a counted DP.'),
      N(6, 'Creates layer t with every cell marked impossible (null).', 'Prefixes shorter than t cannot hold t pairs and must stay impossible.', 'Rows and columns below t are never filled, so they keep null.', '-Infinity would also work but prints poorly in the panel.', 'Marking infeasible states before filling a table.'),
      N(7, 'Walks prefix lengths i of nums1 starting at t.', 'Fewer than t entries cannot supply t pairs.', 'i runs from t to n.', 'Starting at 1 would only fill cells that must stay impossible.', 'Skipping provably infeasible rows.'),
      N(8, 'Walks prefix lengths j of nums2 starting at t.', 'The same room argument applies to nums2.', 'j runs from t to m.', 'Starting at 1 would only fill cells that must stay impossible.', 'Skipping provably infeasible columns.'),
      N(9, 'Prices pairing the last entries nums1[i - 1] and nums2[j - 1].', 'The other t - 1 pairs then come from the shorter prefixes in layer t - 1.', 'prev[i - 1][j - 1] is always a number here because i - 1 and j - 1 are at least t - 1.', 'Considering only this option would forbid skipping entries.', 'The "take" branch of a two-sequence DP.'),
      N(10, 'Checks whether leaving nums1[i - 1] unused does better.', 'Then all t pairs come from the first i - 1 entries of nums1.', 'cur[i - 1][j] is null when that prefix is too short.', 'Skipping the null test would compare against null as 0.', 'The "skip from the first list" branch.'),
      N(11, 'Takes the total that leaves nums1[i - 1] unused.', 'It beat the current best for this cell.', 'A plain assignment.', 'Math.max after a null check does the same.', 'Updating a cell\'s running maximum.'),
      N(13, 'Checks whether leaving nums2[j - 1] unused does better.', 'Then all t pairs come from the first j - 1 entries of nums2.', 'cur[i][j - 1] is null when that prefix is too short.', 'Skipping the null test would mix "impossible" with real totals.', 'The "skip from the second list" branch.'),
      N(14, 'Takes the total that leaves nums2[j - 1] unused.', 'It beat the best of the other options.', 'A plain assignment.', 'Math.max after a null check does the same.', 'Updating a cell\'s running maximum.'),
      N(16, 'Stores the best of the three options in cur[i][j].', 'Later cells in this layer and the next layer build on it.', 'A plain write into the table.', 'Storing the choice too would allow rebuilding the pairs.', 'Committing a DP cell.'),
      N(19, 'Makes layer t the previous layer for t + 1.', 'Only one earlier layer is ever needed.', 'The variable now points at the finished layer.', 'Copying the layer would cost time for nothing.', 'Rolling layers to save memory.'),
      N(21, 'Returns the best total of k pairs using both full lists.', 'prev is layer k after the loop, and [n][m] allows every entry.', 'k ≤ min(n, m) makes this cell a real number.', 'Taking the maximum over the whole layer gives the same value here.', 'Reading the answer from the final DP layer.'),
    ],
    complexity: { time: 'O(n·m·k)', space: 'O(n·m)', reason: 'Each of the k layers fills at most n·m cells with three constant-time options; only two layers are kept.' },
  },
  teaching: {
    statement: 'Two lists of whole numbers, nums1 and nums2, and a count k are given. Form exactly k pairs, each pairing one entry of nums1 with one entry of nums2. The chosen positions must increase on both sides: if a pair uses positions (i, j) and a later pair uses (i\', j\'), then i < i\' and j < j\'. Entries may be skipped. Maximise the sum of the products of the pairs.',
    inputFormat: 'nums1, nums2: lists of whole numbers (may be negative). k: how many pairs to form.',
    outputFormat: 'One number: the largest possible sum of the k products.',
    intuition: 'Look at the last entries of both prefixes. Either they are paired with each other, or at least one of them is not used at all. That gives three options for every pair of prefix lengths, with one extra count — how many pairs are still required.',
    bruteForce: 'Recursively choose the next pair after the previous one, trying every position that still leaves room: exponential, roughly C(n,k)·C(m,k) combinations.',
    optimal: 'DP over (pairs t, prefix i, prefix j) with take / skip-left / skip-right options, rolling the t dimension: O(n·m·k) time, O(n·m) memory.',
    edgeCases: ['k equal to both lengths → every entry is paired with the one at the same position.', 'Both lists of length 1 → the single product, even if negative.', 'Negative × negative gives a positive product worth taking.', 'All products negative → the answer is negative; it must not be clamped to 0.'],
    mistakes: ['Starting the best total at 0, which wrongly beats forced negative totals.', 'Allowing a pair count larger than a prefix (cells that should be impossible).', 'Forgetting that exactly k pairs are required, not at most k.'],
    hints: ['What can happen to the last entry of each list in an optimal answer?', 'Add a third index for how many pairs are still needed.'],
    interview: 'Clarify "exactly k" versus "at most k" and that indices must increase on both sides. Give the take/skip/skip recurrence, then roll the pair-count dimension to save memory.',
  },
  examples: [
    { name: 'Skip to match signs', raw: { nums1: '3, -2, 4', nums2: '-1, 5, -3, 2', k: '2' }, why: 'The best plan (3 × 5 and 4 × 2) skips entries on both sides; tempting pairs such as -2 × -3 lose.' },
    { name: 'Single entries', raw: { nums1: '-4', nums2: '6', k: '1' }, why: 'The smallest input: one forced pair with a negative product.' },
    { name: 'Every entry paired', raw: { nums1: '-1, -2, -3', nums2: '4, -5, 6', k: '3' }, why: 'k equals both lengths, so there is no choice and the total is negative.' },
    { name: 'One pair from many', raw: { nums1: '2, -7, 1, 5', nums2: '-3, 4, 9', k: '1' }, why: 'With one pair the answer is the largest single product, found by skipping.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const m = randInt(rand, 1, 5);
    const hi = rand() < 0.8 ? 9 : 1000000;
    const a = Array.from({ length: n }, (): number => randInt(rand, -hi, hi));
    const b = Array.from({ length: m }, (): number => randInt(rand, -hi, hi));
    const k = randInt(rand, 1, Math.min(n, m));
    return { nums1: a.join(', '), nums2: b.join(', '), k: S(k) };
  },
});
