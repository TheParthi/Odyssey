import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the largest sum of two different entries that stays below k, or -1 if no pair does',
  'nums and k',
  'A plain function keeps the idea visible; nothing here needs a class.',
  'Budget questions: the most you can spend on two items without reaching a limit.',
);

export const twoSumLessThanK = problem<In, number>({
  id: 'two-sum-less-than-k',
  title: 'Two Sum Less Than K',
  source: restCredit(615, 'Two Sum Less Than K', [
    page('TakeUForward practice page: "Two Sum Less Than K"', 'https://takeuforward.org/practice/dsa/two-sum-less-than-k'),
    doocs(1099, 'Two Sum Less Than K'),
    leetcode('two-sum-less-than-k', 1099, 'Two Sum Less Than K'),
  ]),
  family: 'two-pointer',
  catalogueIds: ['t0615'],
  fields: [
    { name: 'nums', label: 'Prices', hint: 'Whole numbers from 1 to 1000, separated by commas. 1 to 10 of them.' },
    { name: 'k', label: 'Limit k', hint: 'A whole number from 1 to 2000. The pair must add up to less than this.' },
  ],
  limits: '1–10 numbers, each 1–1000; k from 1 to 2000. (The original allows up to 100 numbers; ten keeps every pair visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 1000 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, 2000);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const sums = nums.flatMap((x, i) => nums.slice(i + 1).map((y) => x + y)).filter((s) => s < k);
    return sums.length === 0 ? -1 : Math.max(...sums);
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['a'])) {
      const marks: Record<string, number> = {};
      if (typeof v['lo'] === 'number') marks['lo'] = v['lo'];
      if (typeof v['hi'] === 'number') marks['hi'] = v['hi'];
      return arrayViz(v['a'] as number[], { marks, highlight: Object.values(marks) });
    }
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number') marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every pair',
    idea: 'Add up every pair of entries and keep the largest sum that is still below k. Easy to trust, but n numbers make about n²/2 pairs, so the work grows with the square of the input.',
    watch: ['i', 'j', 'sum', 'best'],
    listing: `function solve({ nums, k }) {
  let best = -1;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      const sum = nums[i] + nums[j];
      if (sum < k && sum > best) {
        best = sum;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at -1, the answer when no pair fits.', 'The problem asks for -1 when every pair reaches k, so that is the starting answer.', 'Any real pair sum is at least 2, so the first fitting pair replaces it.', 'Starting at 0 would also lose to any pair, but -1 is already the "none" answer.', 'Keeping a running maximum with a sentinel value.'),
      N(3, 'Picks the first entry of the pair, i.', 'Every entry may be the smaller-index half of the best pair.', 'i runs over every index from 0 up to the last.', 'Sorting first would let a smarter scan skip pairs; this version does not.', 'The outer loop of any all-pairs search.'),
      N(4, 'Picks the second entry, j, always after i.', 'Starting j after i visits each unordered pair once and never pairs an entry with itself.', 'j runs from i + 1 to the last index.', 'Starting j at 0 would test every pair twice and also pair i with itself.', 'Enumerating unordered pairs.'),
      N(5, 'Adds the two chosen entries.', 'The pair\'s total is what gets compared with k and with the best so far.', 'A plain addition of nums[i] and nums[j].', 'Recomputing it inside the condition would repeat the addition.', 'Scoring a candidate before judging it.'),
      N(6, 'Checks that the sum is below k and beats the best so far.', 'Only sums under the limit count, and only a larger one improves the answer.', 'Both conditions must hold; && stops at the first false one.', 'Math.max inside an if (sum < k) does the same in two steps.', 'Filtering candidates and keeping the best in one test.'),
      N(7, 'Records this sum as the new best.', 'It is the largest fitting sum seen so far.', 'A plain assignment over the old best.', 'Storing the pair\'s indices too would allow printing the pair.', 'Updating a running maximum.'),
      N(11, 'Returns the best sum, or -1 if no pair fitted.', 'Every pair has been tried, so best is the answer.', 'best still holds -1 when every pair reached k.', 'Returning the pair instead of the sum is a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'The two nested loops visit n(n - 1)/2 pairs; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Sort, then close in with two pointers',
    idea: 'Sort a copy; put lo at the smallest value and hi at the largest. If their sum is below k, it is the best sum using lo, so record it and move lo up; otherwise hi is too big for any partner, so move hi down.',
    watch: ['a', 'lo', 'hi', 'sum', 'best'],
    listing: `function solve({ nums, k }) {
  const a = nums.slice().sort((x, y) => x - y);
  let lo = 0;
  let hi = a.length - 1;
  let best = -1;
  while (lo < hi) {
    const sum = a[lo] + a[hi];
    if (sum < k) {
      best = Math.max(best, sum);
      lo++;
    } else {
      hi--;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Makes a sorted copy of the numbers, a.', 'In sorted order, moving a pointer changes the sum in a known direction.', 'slice copies the array; sort with x - y orders numbers by value, not as text.', 'Sorting nums itself would change the caller\'s data.', 'Any two-pointer search over values.'),
      N(3, 'Puts lo on the smallest value.', 'lo is the smaller half of the pair being tried.', 'Index 0 of the sorted copy.', 'Starting both pointers on the left needs a different rule for moving them.', 'Opening a squeeze from both ends.'),
      N(4, 'Puts hi on the largest value.', 'hi is the larger half of the pair being tried.', 'The last index of the sorted copy.', 'Binary searching for each lo\'s best partner also works, at O(n log n) per pass of searches.', 'Opening a squeeze from both ends.'),
      N(5, 'Starts best at -1, the answer when no pair fits.', 'If no pair ever goes below k, -1 is returned unchanged.', 'Any fitting sum is at least 2, so it replaces -1.', 'A flag "found" plus a number does the same with more code.', 'A running maximum with a sentinel.'),
      N(6, 'Keeps going while the two pointers have not met.', 'When lo reaches hi there is no pair left between them.', 'Each pass moves exactly one pointer inward, so the loop runs at most n - 1 times.', 'A for loop over lo with an inner search costs more.', 'The squeeze loop of a two-pointer search.'),
      N(7, 'Adds the values under the two pointers.', 'This pair is the current candidate.', 'a[lo] + a[hi] from the sorted copy.', 'Nothing simpler scores the pair.', 'Scoring the current pair in a squeeze.'),
      N(8, 'Checks whether the pair fits under k.', 'The answer only counts sums below k; the result decides which pointer moves.', 'A single comparison.', 'Checking sum <= k would allow sums equal to k, which the problem forbids.', 'The branch of every two-pointer squeeze.'),
      N(9, 'Keeps the larger of best and this sum.', 'With lo fixed, hi is the largest partner that fits, so this is lo\'s best pair.', 'Math.max returns the bigger of the two.', 'An if (sum > best) best = sum does the same.', 'Updating a running maximum.'),
      N(10, 'Moves lo up to a larger value.', 'lo has found its best partner; a bigger lo may allow a bigger fitting sum.', 'lo grows by one.', 'Moving hi instead could skip a better pair for this lo.', 'Advancing the left pointer of a squeeze.'),
      N(12, 'Moves hi down to a smaller value.', 'The sum reached k even with the smallest remaining lo, so hi fits with nobody.', 'hi shrinks by one.', 'Moving lo up would only make the sum bigger.', 'Advancing the right pointer of a squeeze.'),
      N(15, 'Returns the best sum, or -1 if no pair fitted.', 'The pointers met, so every useful pair was considered.', 'best is still -1 when nothing fitted.', 'Returning the indices would need them tracked in the sorted copy\'s original positions.', 'The end of a two-pointer search.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the copy costs O(n log n); the squeeze then moves one pointer per pass, at most n - 1 passes. The sorted copy takes O(n) memory (O(log n) if sorting in place).' },
  },
  teaching: {
    statement: 'You have a list of item prices and a spending limit k. Pick two different items so that their total is as large as possible while staying strictly below k. Return that total, or -1 if every pair of items costs k or more.',
    inputFormat: 'nums: a list of positive whole numbers (prices). k: a positive whole number (the limit).',
    outputFormat: 'One number: the largest pair total below k, or -1.',
    intuition: 'Sorted, the cheapest and the dearest items bound every pair. If cheapest + dearest is under k, the cheapest has found its best partner. If it is k or more, the dearest item is too expensive for anyone left. Either way one item is settled.',
    bruteForce: 'Try all n(n - 1)/2 pairs and keep the largest total under k: O(n²) time, O(1) memory.',
    optimal: 'Sort, then squeeze two pointers inward, settling one item per step: O(n log n) for the sort plus O(n) for the squeeze.',
    edgeCases: ['A single price → there is no pair, so the answer is -1.', 'k = 1 → no pair of positive prices can be below it: -1.', 'A pair adding up to exactly k does not count; it must be strictly less.', 'Repeated prices are different items and can be paired.'],
    mistakes: ['Using <= k instead of < k.', 'Pairing an item with itself (j starting at i instead of i + 1, or lo == hi).', 'Sorting with the default sort, which orders numbers as text (10 before 9).'],
    hints: ['If the cheapest item plus the dearest item is already k or more, can the dearest item be in any fitting pair?', 'If it is below k, is there a better partner for the cheapest item?'],
    interview: 'Confirm "strictly less than k" and whether the two items must be different. Mention the O(n²) baseline, then the sort + two-pointer squeeze; the binary-search variant is a fine middle step.',
  },
  examples: [
    { name: 'Best pair is not the two largest', raw: { nums: '34, 23, 1, 24, 75, 33, 54, 8', k: '60' }, why: 'Several pairs fit; the largest fitting total (58 = 34 + 24) has to be found among them.' },
    { name: 'Nothing fits', raw: { nums: '10, 20, 30', k: '15' }, why: 'Every pair reaches k, so the answer is -1.' },
    { name: 'Single price, k = 1', raw: { nums: '5', k: '1' }, why: 'The smallest input: no pair exists at all.' },
    { name: 'Pair equal to k is refused', raw: { nums: '4, 6, 3', k: '10' }, why: '4 + 6 = 10 is not below 10; the answer is 9 = 6 + 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 30 : 1000;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    const k = randInt(rand, 1, Math.min(2000, hi * 2));
    return { nums: nums.join(', '), k: S(k) };
  },
});

