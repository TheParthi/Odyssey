import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const MAX_N = 10;

const header = solveNote(
  'counts the pairs of positions i < j where nums[j] is more than k above nums[i] (each such pair is one jump)',
  'nums and k',
  'A plain function is enough: the input is a list and a number, the answer one count.',
  'Counting pairs where a later value clears an earlier one by a margin, like price rises above a threshold.',
);

export const numberOfJumps = problem<In, number>({
  id: 'number-of-jumps',
  title: 'Number of Jumps',
  source: restCredit(712, 'Number of Jumps', [tufPage('number-of-jumps', 'Number of Jumps')]),
  family: 'search-sort',
  catalogueIds: ['t0712'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `1 to ${S(MAX_N)} whole numbers from -50 to 50, separated by commas.` },
    { name: 'k', label: 'Margin k', hint: 'A whole number from 0 to 30. A later value must be more than k above an earlier one.' },
  ],
  limits: `1–${S(MAX_N)} numbers, each -50 to 50; k from 0 to 30. (The original allows 10⁵ numbers from -10⁴ to 10⁴ and k up to 10⁴; ten keeps every pair visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: -50, hi: 50 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 0, 30);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    return nums.flatMap((x, i) => nums.slice(i + 1).filter((y) => x + k < y)).length;
  },
  format: (o) => S(o),
  pic(v, input, line) {
    const arr = Array.isArray(v['arr']) ? (v['arr'] as number[]) : null;
    if (arr !== null && arr.length > 0 && line >= 12) {
      const marks: Record<string, number> = {};
      for (const name of ['lo', 'mid']) {
        const x = v[name];
        if (typeof x === 'number' && x >= 0 && x < arr.length) marks[name] = x;
      }
      return arrayViz(arr, { marks, highlight: Object.values(marks) });
    }
    const marks: Record<string, number> = {};
    for (const name of ['i', 'j']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < input.nums.length) marks[name] = x;
    }
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    const settled = Array.isArray(v['seen']) && i >= 0 ? Array.from({ length: input.nums.length - i - 1 }, (_, t) => i + 1 + t) : [];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Check every pair',
    idea: 'For every earlier position i and every later position j, test whether nums[i] + k < nums[j] and count the pairs that pass. About n²/2 pairs, so the work grows with the square of the length.',
    watch: ['i', 'j', 'count'],
    listing: `function solve({ nums, k }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] + k < nums[j]) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the jump count at 0.', 'Each qualifying pair adds one.', 'A plain counter.', 'Collecting the pairs in a list would use more memory than needed.', 'Counting matches.'),
      N(3, 'Picks the earlier position, i.', 'Every value may be the start of a jump.', 'i runs over every index.', 'Sorting first would lose which value comes first.', 'The outer loop of an all-pairs count.'),
      N(4, 'Picks a later position, j.', 'A jump is only over values to the right.', 'j runs from i + 1 to the end.', 'Starting j at 0 would count backward pairs.', 'Enumerating ordered pairs.'),
      N(5, 'Checks whether nums[j] is more than k above nums[i].', 'That is the rule for a jump.', 'Strict <: a gap of exactly k does not count.', 'Writing nums[j] - nums[i] > k is the same test.', 'Testing a pair against a margin.'),
      N(6, 'Counts this pair as one jump.', 'It passed the test.', 'count goes up by one.', 'Adding to a list then taking its length works too.', 'Counting matches.'),
      N(10, 'Returns the number of jumps.', 'Every pair has been checked.', 'count holds the total.', 'Returning the pairs answers a bigger question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'The two nested loops test n(n - 1)/2 pairs; only a counter is stored.' },
  },
  optimal: {
    name: 'Sweep from the right with an ordered set',
    idea: 'Walk from right to left, keeping every value already passed in an ordered set (here a sorted array with binary-search insert). For nums[i], the jumps starting at i are the stored values greater than nums[i] + k: binary-search the first one and count everything after it. Then add nums[i] to the set.',
    watch: ['i', 'at', 'count', 'seen', 'arr', 'x', 'lo', 'hi', 'mid'],
    listing: `function solve({ nums, k }) {
  const seen = [];
  let count = 0;
  let at = 0;
  for (let i = nums.length - 1; i >= 0; i--) {
    at = upperBound(seen, nums[i] + k);
    count += seen.length - at;
    seen.splice(upperBound(seen, nums[i]), 0, nums[i]);
  }
  return count;
}
function upperBound(arr, x) {
  let lo = 0;
  let hi = arr.length;
  let mid = 0;
  while (lo < hi) {
    mid = (lo + hi) >> 1;
    if (arr[mid] <= x) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}`,
    notes: [
      header,
      N(2, 'Starts seen, the ordered set of values to the right of i.', 'Jumps from i land on values to its right, and only their sizes matter.', 'A sorted array kept in order by binary-search inserts (a balanced tree or Fenwick tree in other languages).', 'An unsorted list would need a full scan for each i.', 'An ordered set for "how many values exceed x".'),
      N(3, 'Starts the jump count at 0.', 'Each i adds the jumps that start there.', 'A plain counter.', 'Counting per i in an array, then summing, uses more memory.', 'Summing counts over positions.'),
      N(4, 'Declares at, the first position in seen above nums[i] + k.', 'Declared before the loop so the panel shows it on every step.', 'Set by a binary search in each pass.', 'A const inside the loop would hide it between passes.', 'Declaring loop working variables up front.'),
      N(5, 'Walks i from the last position to the first.', 'When i is visited, seen holds exactly the values to its right.', 'i counts down from the last index to 0.', 'Walking left to right would need "values below nums[j] - k" instead; also fine.', 'A sweep with a growing ordered set.'),
      N(6, 'Finds where values greater than nums[i] + k start in seen.', 'Every value from that position on is a jump target for i.', 'upperBound returns the first position holding more than its x.', 'A linear scan of seen would bring back O(n²) work.', 'Counting values above a threshold in a sorted list.'),
      N(7, 'Adds the number of values from position at to the end.', 'Those are exactly the later values more than k above nums[i].', 'seen.length - at counts them without looking at each.', 'Counting them one by one would cost their number of steps.', 'Turning a position into a count.'),
      N(8, 'Inserts nums[i] into seen at its sorted place.', 'It is to the right of every position still to be visited.', 'upperBound finds the slot after equal values; splice inserts it.', 'Push then sort costs O(n log n) per insert; a tree inserts in O(log n).', 'Binary-search insert into a sorted array.'),
      N(10, 'Returns the number of jumps.', 'Every start position has been counted.', 'count holds the total.', 'Returning the per-position counts answers a different question.', 'The end of a sweep.'),
      N(12, 'Defines upperBound(arr, x): the first position whose value is greater than x.', 'Both counting and inserting need that position.', 'A binary search over the sorted array.', 'A linear scan would find it in O(n) steps.', 'The core search of a sorted-array ordered set.'),
      N(13, 'Starts the window at the first position.', 'The answer may be any position from 0 to length.', 'lo is the left edge.', 'Starting at -1 is another convention.', 'Initialising a binary search.'),
      N(14, 'Ends the window just past the last position.', 'Every value may be at most x, putting the answer at the end.', 'Half-open window [lo, hi).', 'length - 1 would miss the "after everything" slot.', 'Half-open binary search bounds.'),
      N(15, 'Declares mid, the probe position.', 'Declared before the loop so the panel shows it on every step.', 'Set at the top of each pass.', 'A const inside the loop would hide it between passes.', 'Declaring loop working variables up front.'),
      N(16, 'Halves the window until it is empty.', 'When lo meets hi, lo is the answer.', 'Each pass drops half the window.', 'lo <= hi belongs to the closed-window version.', 'The loop of an upper-bound search.'),
      N(17, 'Picks the middle position.', 'Comparing in the middle drops half the window.', '>> 1 halves and rounds down.', 'Math.floor((lo + hi) / 2) is the same.', 'Choosing the probe of a binary search.'),
      N(18, 'Checks whether arr[mid] is at most x.', 'Values at most x are not jump targets, so the answer lies to the right.', '<= sends equal values left of the answer: a gap of exactly k is no jump.', 'Using < would count a gap of exactly k as a jump.', 'Upper-bound comparison.'),
      N(19, 'Moves the left edge past mid.', 'arr[mid] and everything before it are at most x.', 'lo becomes mid + 1.', 'lo = mid could loop forever.', 'Shrinking a binary-search window from the left.'),
      N(21, 'Moves the right edge to mid.', 'arr[mid] is greater than x, so the answer is at or before mid.', 'hi becomes mid, keeping mid in the window.', 'hi = mid - 1 could skip the answer.', 'Shrinking a binary-search window from the right.'),
      N(24, 'Returns the found position.', 'lo is the first position holding a value greater than x.', 'lo and hi have met.', 'Returning a count directly would tie this helper to one caller.', 'The end of an upper-bound search.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each of the n positions does two O(log n) binary searches; a balanced tree would also insert in O(log n) (this sorted array shifts entries on splice). The ordered set holds up to n values.' },
  },
  teaching: {
    statement: 'You get a list of whole numbers and a margin k. A value at position i jumps over a value at a later position j when nums[j] is more than k above it, that is nums[i] + k < nums[j]. Count all such pairs (i, j) with i < j.',
    inputFormat: 'nums: 1 to 10 whole numbers from -50 to 50. k: a whole number from 0 to 30.',
    outputFormat: 'One whole number: how many pairs i < j satisfy nums[i] + k < nums[j].',
    intuition: 'For a fixed i, only the sizes of the values to its right matter, not their order. Keep those values sorted; then "how many are greater than nums[i] + k" is one binary search. Sweeping from the right builds exactly that sorted set as you go.',
    bruteForce: 'Test every pair i < j against the rule and count the passes: O(n²).',
    optimal: 'Sweep right to left with an ordered set of the values already passed; count values above nums[i] + k by binary search, then insert nums[i]. O(n log n) with a balanced tree or Fenwick tree.',
    edgeCases: ['A single number has no pair: 0 jumps.', 'k = 0: any strictly larger later value is a jump, but an equal one is not.', 'Negative numbers work the same way; only differences matter.', 'A gap of exactly k does not count.', 'With 10⁵ numbers the O(n²) pair test is too slow.'],
    mistakes: ['Counting a gap of exactly k (using <= instead of <).', 'Counting pairs in both directions instead of only i < j.', 'Using lower bound instead of upper bound, which includes values equal to nums[i] + k.'],
    hints: ['For a fixed i, does the order of the values to its right matter, or only their sizes?', 'If those values were sorted, how would you count the ones above nums[i] + k quickly?'],
    interview: 'Restate the rule with a small example and confirm strictness. Give the O(n²) count, then the right-to-left sweep with an ordered structure (Fenwick tree over compressed values or an order-statistic tree). Merge-sort counting is another O(n log n) route.',
  },
  examples: [
    { name: 'Mixed values', raw: { nums: '6, 2, 9, 4, 11, 3', k: '3' }, why: '6 jumps to 11; 2 jumps to 9 and 11 (4 and 3 are too close); 4 jumps to 11. Four jumps in all.' },
    { name: 'k = 0 with negatives and ties', raw: { nums: '-5, 0, -5, 3', k: '0' }, why: 'The first -5 jumps to 0 and 3 but not to the equal -5; 0 jumps to 3; the second -5 jumps to 3. Four jumps.' },
    { name: 'Gap of exactly k', raw: { nums: '1, 4, 5', k: '3' }, why: '1 + 3 = 4 is not below 4, so only 1 → 5 counts: 1 jump.' },
    { name: 'Falling values', raw: { nums: '20, 10, 0', k: '1' }, why: 'Every later value is smaller, so there are no jumps.' },
    { name: 'One number', raw: { nums: '7', k: '2' }, why: 'The smallest input: no pair exists, so the answer is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? 10 : 50;
    const nums = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { nums: nums.join(', '), k: S(randInt(rand, 0, rand() < 0.3 ? 0 : 30)) };
  },
});
