import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums1: number[];
  readonly nums2: number[];
}

const header = solveNote(
  'returns the smallest possible sum of nums1[i] * nums2[i] when nums1 may be put in any order',
  'nums1 and nums2',
  'A plain function returning one number; nothing here needs a class.',
  'Pairing two lists so the total cost is lowest: big rates with small amounts.',
);

function permutationsMin(a: number[], b: number[]): number {
  if (a.length === 0) return 0;
  let best = Number.POSITIVE_INFINITY;
  for (let k = 0; k < a.length; k++) {
    const rest = a.filter((_, j) => j !== k);
    const head = (a[k] ?? 0) * (b[0] ?? 0);
    best = Math.min(best, head + permutationsMin(rest, b.slice(1)));
  }
  return best;
}

export const minimizeProductSumOfTwoArrays = problem<In, number>({
  id: 'minimize-product-sum-of-two-arrays',
  title: 'Minimize Product Sum of Two Arrays',
  source: restCredit(758, 'Minimize Product Sum of Two Arrays', [
    tufPage('minimize-product-sum-of-two-arrays', 'Minimize Product Sum of Two Arrays'),
    doocs(1874, 'Minimize Product Sum of Two Arrays'),
    leetcode('minimize-product-sum-of-two-arrays', 1874, 'Minimize Product Sum of Two Arrays'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0758'],
  fields: [
    { name: 'nums1', label: 'nums1 (may be reordered)', hint: 'Whole numbers from 1 to 100, separated by commas. 1 to 4 of them.' },
    { name: 'nums2', label: 'nums2 (stays in place)', hint: 'Whole numbers from 1 to 100, as many as nums1.' },
  ],
  limits: '1–4 numbers in each list, each 1–100, both lists the same length. (The original allows 100,000 numbers; four keeps every ordering of the brute force on screen.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums1'], 'nums1', { min: 1, max: 4, lo: 1, hi: 100 });
    if (!a.ok) return a;
    const b = intList(raw['nums2'], 'nums2', { min: 1, max: 4, lo: 1, hi: 100 });
    if (!b.ok) return b;
    if (a.input.length !== b.input.length) return err('nums2', `nums2 has ${String(b.input.length)} numbers but nums1 has ${String(a.input.length)}; they must be the same length.`);
    return { ok: true, input: { nums1: a.input, nums2: b.input } };
  },
  oracle({ nums1, nums2 }) {
    return permutationsMin(nums1, nums2);
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['a'])) {
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] < input.nums1.length) marks['i'] = v['i'];
      return arrayViz(v['a'] as number[], { marks, highlight: Object.values(marks) });
    }
    const used = Array.isArray(v['used']) ? (v['used'] as boolean[]) : [];
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums1.length) marks['i'] = v['i'];
    return arrayViz(input.nums1, { marks, highlight: used.flatMap((u, k) => (u ? [k] : [])) });
  },
  brute: {
    name: 'Try every order of nums1',
    idea: 'Build every ordering of nums1 one position at a time, adding nums1[i] * nums2[pos] as each number is placed, and keep the smallest finished total. Correct by exhaustion, but n numbers have n! orderings.',
    watch: ['n', 'used', 'best', 'pos', 'sum', 'i'],
    listing: `function solve({ nums1, nums2 }) {
  const n = nums1.length;
  const used = new Array(n).fill(false);
  let best = Infinity;
  function place(pos, sum) {
    if (pos === n) {
      best = Math.min(best, sum);
      return;
    }
    for (let i = 0; i < n; i++) {
      if (used[i]) continue;
      used[i] = true;
      place(pos + 1, sum + nums1[i] * nums2[pos]);
      used[i] = false;
    }
  }
  place(0, 0);
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the length of the lists as n.', 'Both the recursion depth and the loop bound are n, so naming it once keeps the code short.', 'nums1.length; nums2 has the same length by the rules.', 'Reading nums1.length everywhere works too but is noisier.', 'Any search that fills n positions.'),
      N(3, 'Makes a used flag for every entry of nums1, all false.', 'An entry of nums1 may be placed only once in an ordering.', 'new Array(n).fill(false) gives n false flags.', 'Removing entries from a copied list also works but copies on every call.', 'Generating permutations with a "taken" marker.'),
      N(4, 'Starts best at Infinity.', 'Any finished ordering has a finite total, so the first one replaces it.', 'Infinity is larger than every number.', 'Starting at the product sum of the given order would also work.', 'A running minimum with a sentinel.'),
      N(5, 'Declares place, which fills position pos with total sum so far.', 'Each call decides which unused entry of nums1 sits opposite nums2[pos].', 'pos counts filled positions; sum is the product sum of those positions.', 'Passing the sum down avoids recomputing it at every leaf.', 'Backtracking: one call per decision.'),
      N(6, 'Checks whether every position has been filled.', 'A full ordering is a candidate answer; nothing is left to place.', 'pos equals n exactly when all n positions hold an entry.', 'Checking the used flags would cost a loop.', 'The base case of a permutation search.'),
      N(7, 'Keeps the smaller of best and this ordering\'s total.', 'The answer is the minimum over every ordering.', 'Math.min returns the smaller of the two numbers.', 'An if (sum < best) does the same.', 'Updating a running minimum at a leaf.'),
      N(8, 'Ends this call; the ordering is complete.', 'There are no positions left to fill below a leaf.', 'A bare return goes back to the caller\'s loop.', 'Letting the loop run would find no unused entry anyway, but costs steps.', 'Leaving a backtracking leaf.'),
      N(10, 'Tries each entry i of nums1 for position pos.', 'Every unused entry may sit opposite nums2[pos].', 'i runs over every index of nums1.', 'Sorting first would let a smarter method skip the search entirely.', 'The choice loop of a permutation search.'),
      N(11, 'Skips entry i if it is already placed.', 'Each entry of nums1 appears exactly once in an ordering.', 'continue moves on to the next i.', 'A list of the unused entries would avoid the test but needs copying.', 'Filtering choices in backtracking.'),
      N(12, 'Marks entry i as placed.', 'Deeper calls must not use it again.', 'Sets the flag to true before the recursive call.', 'Swapping entries in place is another way to track this.', 'The "choose" step of backtracking.'),
      N(13, 'Places entry i at pos and fills the remaining positions.', 'Its product with nums2[pos] joins the total, then the next position is decided.', 'The call receives pos + 1 and the new total.', 'Building the ordering as a list and scoring it at the end costs more.', 'The "explore" step of backtracking.'),
      N(14, 'Frees entry i again.', 'Other orderings tried later may put i somewhere else.', 'Sets the flag back to false after the call returns.', 'Forgetting this would hide entries from later branches.', 'The "unchoose" step of backtracking.'),
      N(17, 'Starts the search with nothing placed.', 'Position 0 is filled first, with a total of 0.', 'One call explores every ordering below it.', 'An explicit stack of states is possible but harder to read.', 'Starting a recursive search.'),
      N(18, 'Returns the smallest total found.', 'Every ordering has been tried, so best is the answer.', 'best holds the minimum over all n! orderings.', 'Returning the ordering too would need it stored at the leaf.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n · n!)', space: 'O(n)', reason: 'There are n! orderings and each position loops over n entries; memory is the used flags and the recursion depth n.' },
  },
  optimal: {
    name: 'Sort one up, the other down, multiply in pairs',
    idea: 'Put nums1 in increasing order and nums2 in decreasing order, then add the products position by position. Pairing the largest of one list with the smallest of the other is always at least as good (swapping a crossed pair never raises the total).',
    watch: ['a', 'b', 'total', 'i'],
    listing: `function solve({ nums1, nums2 }) {
  const a = nums1.slice().sort((x, y) => x - y);
  const b = nums2.slice().sort((x, y) => y - x);
  let total = 0;
  for (let i = 0; i < a.length; i++) {
    total += a[i] * b[i];
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Makes a copy of nums1 sorted from small to large, a.', 'The smallest values of nums1 should meet the largest of nums2.', 'slice copies; the comparator x - y sorts numbers by value.', 'The default sort compares numbers as text (10 before 9).', 'Any rearrangement-inequality pairing.'),
      N(3, 'Makes a copy of nums2 sorted from large to small, b.', 'Reading b in order gives the partner for each entry of a.', 'The comparator y - x sorts in decreasing order.', 'Sorting nums2 up and reading it backwards is the same thing.', 'Pairing opposite ends of two sorted lists.'),
      N(4, 'Starts the total at 0.', 'Products are added to it one pair at a time.', 'A plain number accumulator.', 'reduce would hide the loop the trace shows.', 'Summing over a loop.'),
      N(5, 'Walks over the pairs, position i.', 'Position i pairs the i-th smallest of nums1 with the i-th largest of nums2.', 'i runs from 0 to n - 1.', 'Two pointers from opposite ends of two ascending lists do the same.', 'A single pass after sorting.'),
      N(6, 'Adds this pair\'s product to the total.', 'The answer is the sum of every pair\'s product.', 'a[i] * b[i] is added in place.', 'Storing the products first would need extra memory.', 'Accumulating a pairwise score.'),
      N(8, 'Returns the smallest product sum.', 'Opposite-order pairing is the best pairing, so this total is the minimum.', 'total holds the full sum.', 'A 64-bit type matters in other languages for large inputs.', 'The end of a greedy pairing.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The two sorts dominate; the pass after them is O(n). The sorted copies take O(n) memory (O(log n) if sorting in place, as the reference solution does).' },
  },
  teaching: {
    statement: 'Two lists of positive whole numbers have the same length n. The product sum is nums1[0]·nums2[0] + nums1[1]·nums2[1] + … + nums1[n-1]·nums2[n-1]. You may put the entries of nums1 in any order you like, but nums2 stays as it is. Return the smallest product sum you can reach.',
    inputFormat: 'nums1: positive whole numbers that may be reordered. nums2: positive whole numbers, the same count, kept in place.',
    outputFormat: 'One number: the smallest product sum over every ordering of nums1.',
    intuition: 'A big number multiplied by a big number costs a lot. Give each large entry of nums2 the smallest entry of nums1 left, and the small entries of nums2 the large ones. If two pairs were "crossed" (bigger with bigger), swapping their partners never raises the total.',
    bruteForce: 'Try all n! orderings of nums1 with backtracking and keep the smallest total: O(n · n!) time.',
    optimal: 'Sort nums1 up and nums2 down (copies), then add the products position by position: O(n log n) time.',
    edgeCases: ['n = 1: there is only one pairing, so the answer is the single product.', 'All entries of nums1 equal: every ordering gives the same total.', 'n up to 100,000 in the original: trying orderings is hopeless, sorting is instant.', 'Large n with values up to 100 makes totals up to 10^9, which needs a 64-bit integer in typed languages.'],
    mistakes: ['Sorting both lists the same way, which gives the largest product sum instead of the smallest.', 'Using the default sort, which orders numbers as text.', 'Forgetting that the answer pairs values, not positions: nums2 does not have to be reordered in the result, only paired.'],
    hints: ['Which entry of nums1 would you like to sit opposite the largest entry of nums2?', 'If a ≤ b and c ≤ d, which is smaller: a·c + b·d or a·d + b·c?'],
    interview: 'State the exchange argument: for a ≤ b and c ≤ d, a·d + b·c ≤ a·c + b·d, so any crossed pair can be uncrossed. Then sort both and pair opposite ends. Mention counting sort when values are capped at 100, which makes it O(n + 100).',
  },
  examples: [
    { name: 'Three of each, mixed order', raw: { nums1: '3, 1, 4', nums2: '2, 7, 1' }, why: 'The 7 must meet the 1, the 2 meets the 3 and the 1 meets the 4: 7 + 6 + 4 = 17.' },
    { name: 'A single pair', raw: { nums1: '5', nums2: '8' }, why: 'The smallest case (n = 1): the only pairing gives 40.' },
    { name: 'All of nums1 equal', raw: { nums1: '2, 2, 2, 2', nums2: '5, 1, 5, 1' }, why: 'Every ordering gives the same total, 2 · 12 = 24, so the minimum is reached many times.' },
    { name: 'Four of each', raw: { nums1: '9, 1, 6, 2', nums2: '1, 8, 2, 7' }, why: 'Sorted pairing: 1·8 + 2·7 + 6·2 + 9·1 = 43; the given order would give 9 + 8 + 12 + 14 = 43 too, but other orders are worse.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 4);
    const hi = rand() < 0.5 ? 9 : 100;
    const a = Array.from({ length: n }, () => randInt(rand, 1, hi));
    const b = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums1: a.join(', '), nums2: b.join(', ') };
  },
});
