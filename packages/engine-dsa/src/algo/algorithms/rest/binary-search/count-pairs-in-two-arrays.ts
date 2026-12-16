import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly nums1: number[];
  readonly nums2: number[];
}

const MAX_N = 8;
const MAX_V = 20;

const header = solveNote(
  'returns how many index pairs i < j have nums1[i] + nums1[j] greater than nums2[i] + nums2[j]',
  'nums1 and nums2',
  'A plain function fits: two lists go in, one count comes out.',
  'Comparing two scores per item, such as two teams\' points per round, over every pair of rounds.',
);

function picture(v: Vars, input: In): Viz {
  const values = Array.isArray(v['d']) ? v['d'].filter((x): x is number => typeof x === 'number') : input.nums1;
  const marks: Record<string, number> = {};
  for (const key of ['i', 'j', 'lo', 'mid', 'hi']) {
    const at = v[key];
    if (typeof at === 'number' && at >= 0 && at < values.length) marks[key] = at;
  }
  return arrayViz(values, { marks, highlight: Object.values(marks) });
}

export const countPairsInTwoArrays = problem<In, number>({
  id: 'count-pairs-in-two-arrays',
  title: 'Count Pairs in Two Arrays',
  source: restCredit(424, 'Count Pairs in Two Arrays', [
    tufPage('count-pairs-in-two-arrays', 'Count Pairs in Two Arrays'),
    doocs(1885, 'Count Pairs in Two Arrays'),
    leetcode('count-pairs-in-two-arrays', 1885, 'Count Pairs in Two Arrays'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0424'],
  fields: [
    { name: 'nums1', label: 'nums1', hint: '1 to 8 whole numbers from 1 to 20, separated by commas.' },
    { name: 'nums2', label: 'nums2', hint: 'The same count of whole numbers from 1 to 20.' },
  ],
  limits: 'Both lists have the same length, 1–8 numbers, each 1–20. (The original allows 100,000 numbers up to 100,000, so the O(n²) pair check is too slow there.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums1'], 'nums1', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!a.ok) return a;
    const b = intList(raw['nums2'], 'nums2', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!b.ok) return b;
    if (a.input.length !== b.input.length) return err('nums2', `nums2 must have as many numbers as nums1 (${String(a.input.length)}), not ${String(b.input.length)}.`);
    return { ok: true, input: { nums1: a.input, nums2: b.input } };
  },
  oracle({ nums1, nums2 }) {
    const idx = nums1.map((_, i) => i);
    return idx.flatMap((i) => idx.filter((j) => j > i).map((j) => [i, j] as const)).filter(([i, j]) => (nums1[i] ?? 0) + (nums1[j] ?? 0) > (nums2[i] ?? 0) + (nums2[j] ?? 0)).length;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Check every pair of indices',
    idea: 'Try every pair i < j and compare the two sums directly, counting the pairs where the nums1 side wins. Clear and correct, but n numbers make about n²/2 pairs, far too many for 100,000.',
    watch: ['i', 'j', 'count'],
    listing: `function solve({ nums1, nums2 }) {
  let count = 0;
  for (let i = 0; i < nums1.length; i++) {
    for (let j = i + 1; j < nums1.length; j++) {
      if (nums1[i] + nums1[j] > nums2[i] + nums2[j]) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the pair count at 0.', 'No pair has been checked yet, so none has been counted.', 'It grows by one per winning pair.', 'Collecting the pairs in a list would let you show them, at extra memory.', 'A running count over an all-pairs search.'),
      N(3, 'Picks the first index of the pair, i.', 'Every index can be the smaller half of a pair.', 'i runs over every index.', 'Precomputing differences first is the optimal version\'s move.', 'The outer loop of an all-pairs search.'),
      N(4, 'Picks the second index, j, always after i.', 'The problem counts pairs with i < j, each once.', 'j runs from i + 1 to the last index.', 'Starting j at 0 would count each pair twice and pair i with itself.', 'Enumerating unordered pairs.'),
      N(5, 'Checks whether the nums1 pair sum beats the nums2 pair sum.', 'That is exactly what makes a pair count; ties do not count.', 'A strict > between the two sums.', 'Comparing (nums1[i] - nums2[i]) + (nums1[j] - nums2[j]) > 0 is the same test, rearranged.', 'Testing a pair condition directly.'),
      N(6, 'Counts this pair.', 'Its nums1 sum is larger.', 'count grows by one.', 'Nothing simpler records the hit.', 'Counting a hit in a search.'),
      N(10, 'Returns the number of winning pairs.', 'Every pair i < j has been checked.', 'count is the total.', 'Returning the list of pairs is a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'The nested loops visit n(n - 1)/2 pairs with O(1) work each; only the counters are stored.' },
  },
  optimal: {
    name: 'Sort the differences, then binary search each partner',
    idea: 'Rearranged, the test is d[i] + d[j] > 0 with d = nums1 - nums2 per index. The pair order no longer matters, so sort d. For each i, binary search the first j after i with d[i] + d[j] > 0; every index from there to the end pairs with i. O(n log n).',
    watch: ['d', 'i', 'lo', 'hi', 'mid', 'count'],
    listing: `function solve({ nums1, nums2 }) {
  const d = nums1.map((x, i) => x - nums2[i]).sort((a, b) => a - b);
  let count = 0;
  for (let i = 0; i < d.length; i++) {
    let lo = i + 1;
    let hi = d.length;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (d[i] + d[mid] > 0) {
        hi = mid;
      } else {
        lo = mid + 1;
      }
    }
    count += d.length - lo;
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Builds the sorted list of differences, d.', 'nums1[i] + nums1[j] > nums2[i] + nums2[j] is the same as d[i] + d[j] > 0, which only needs one number per index.', 'map takes nums1[i] - nums2[i] for each index, and sort orders them by value.', 'Sorting changes positions, which is fine: a pair is counted once whichever order its two indices come in.', 'Reducing a two-array condition to one array, then sorting it.'),
      N(3, 'Starts the pair count at 0.', 'Each i adds the number of partners after it.', 'It grows by a block at a time.', 'Counting one pair at a time would bring back O(n²).', 'A running count of blocks.'),
      N(4, 'Takes each index i of d as the smaller-index half of a pair.', 'Pairing i only with later indices counts each pair exactly once.', 'i runs over every index of the sorted d.', 'Two pointers from both ends do the same count in one O(n) sweep after sorting.', 'The outer loop of a sort-and-search count.'),
      N(5, 'Opens the search range at i + 1.', 'Partners must come after i in the sorted order.', 'lo is the first index still possible.', 'Searching the whole list and correcting afterwards is error-prone.', 'Opening a lower-bound binary search.'),
      N(6, 'Closes the search range at d.length.', 'If no partner works, the search ends at d.length and adds zero.', 'hi is exclusive: one past the last index.', 'An inclusive hi needs a separate "not found" check.', 'A half-open binary search range.'),
      N(7, 'Searches while the range is not empty.', 'When lo meets hi, it is the first index whose value works with d[i].', 'Each pass halves the range.', 'lo <= hi with an answer variable is the other common style.', 'The loop of a lower-bound binary search.'),
      N(8, 'Picks the middle index of the range, mid.', 'Testing the middle rules out half of the range at once.', 'Math.floor((lo + hi) / 2) rounds down, which suits hi = mid.', 'Rounding up here could loop forever when hi = lo + 1.', 'Choosing a midpoint.'),
      N(9, 'Checks whether d[mid] makes a winning pair with d[i].', 'd is sorted, so once d[i] + d[mid] > 0 every later index works too.', 'A strict > 0; a total of 0 means the sums tie, which does not count.', 'Comparing d[mid] > -d[i] is the same test.', 'The monotone test of a lower-bound search.'),
      N(10, 'Moves hi down to mid.', 'mid works, so the first working index is mid or earlier.', 'hi becomes mid, keeping mid in the answer.', 'hi = mid - 1 would lose mid when it is the first one.', 'Keeping a passing midpoint in a lower-bound search.'),
      N(12, 'Moves lo past mid.', 'mid does not work, and neither does anything before it.', 'lo becomes mid + 1.', 'lo = mid would keep a failing index and could stall.', 'Dropping a failing midpoint.'),
      N(15, 'Adds the number of partners for i.', 'Every index from lo to the end makes a winning pair with i.', 'There are d.length - lo of them, zero when lo reached the end.', 'Looping over them one by one gives the same number more slowly.', 'Counting a suffix of a sorted list in one step.'),
      N(17, 'Returns the number of winning pairs.', 'Every i has added all of its later partners.', 'count is the total.', 'For huge n the total can pass 2³¹, hence a 64-bit long in typed languages.', 'The end of a sort-and-search count.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting d costs O(n log n) and each of the n binary searches costs O(log n); the difference list takes O(n) memory.' },
  },
  teaching: {
    statement: 'Two lists of the same length hold two scores for each index. Count the pairs of indices i < j for which the nums1 scores of the pair add up to strictly more than the nums2 scores of the same pair.',
    inputFormat: 'nums1 and nums2: two lists of positive whole numbers with the same length.',
    outputFormat: 'One whole number: how many pairs i < j have nums1[i] + nums1[j] > nums2[i] + nums2[j].',
    intuition: 'Move the nums2 terms across: the test becomes (nums1[i] - nums2[i]) + (nums1[j] - nums2[j]) > 0. Each index is now one number d, and the question is how many pairs of d values have a positive sum, which sorting answers quickly.',
    bruteForce: 'Check all n(n - 1)/2 pairs directly: O(n²) time, O(1) memory.',
    optimal: 'Sort the differences, then for each i binary search the first later index that gives a positive sum: O(n log n) time, O(n) memory. Two pointers after sorting count the same pairs in O(n) after the sort.',
    edgeCases: ['A single index → no pair exists: 0.', 'Identical lists → every pair ties, and ties do not count: 0.', 'nums1 larger everywhere → every one of the n(n - 1)/2 pairs counts.', 'With 100,000 numbers the O(n²) check is too slow and the count needs 64 bits.'],
    mistakes: ['Counting ties (>= instead of >).', 'Worrying that sorting breaks the i < j rule: a pair is the same pair in either order, so counting each unordered pair once is all that matters.', 'Searching the whole sorted list instead of only after i, which counts pairs twice and pairs an index with itself.'],
    hints: ['Can you rewrite the condition so each index contributes a single number?', 'Once the numbers are sorted, if d[i] + d[j] > 0, what about d[i] + d[j + 1]?'],
    interview: 'Show the algebra that turns two arrays into one difference array, then argue why sorting is allowed (pairs are unordered). Offer binary search per element, then the two-pointer sweep as a follow-up.',
  },
  examples: [
    { name: 'Mixed differences', raw: { nums1: '4, 1, 6, 2, 5', nums2: '3, 4, 2, 2, 6' }, why: 'The differences are 1, -3, 4, 0, -1: some pairs win, some tie, some lose, so both search branches run.' },
    { name: 'One index', raw: { nums1: '9', nums2: '3' }, why: 'The smallest input: there is no pair at all, so the answer is 0.' },
    { name: 'Identical lists', raw: { nums1: '5, 7, 2', nums2: '5, 7, 2' }, why: 'Every difference is 0, so every pair ties and nothing counts.' },
    { name: 'nums1 always ahead', raw: { nums1: '12, 9, 8, 15', nums2: '1, 2, 1, 3' }, why: 'Every difference is positive, so all 6 pairs count.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? 6 : MAX_V;
    const nums1 = Array.from({ length: n }, () => randInt(rand, 1, hi));
    const nums2 = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums1: nums1.join(', '), nums2: nums2.join(', ') };
  },
});
