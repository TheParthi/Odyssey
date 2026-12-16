import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the smallest threshold x for which at least k pairs i < j have 0 < nums[i] - nums[j] <= x, or -1 if no threshold is enough',
  'nums and k',
  'A plain function with small helpers keeps each part (search, count, tree walk) readable on its own.',
  'Choosing the tightest tolerance that still lets enough "drops" through, such as alert thresholds.',
);

export const minimumIntegerForInversionPairCounts = problem<In, number>({
  id: 'minimum-integer-for-inversion-pair-counts',
  title: 'Minimum Integer For Inversion Pair Counts',
  source: restCredit(818, 'Minimum Integer For Inversion Pair Counts', [
    page('TakeUForward practice page: "Minimum Integer For Inversion Pair Counts"', 'https://takeuforward.org/practice/dsa/minimum-integer-for-inversion-pair-counts'),
  ]),
  family: 'range-tree',
  catalogueIds: ['t0818'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: '1 to 7 whole numbers from 1 to 100, separated by commas.' },
    { name: 'k', label: 'Pairs needed k', hint: 'A whole number from 1 to 50.' },
  ],
  limits: '1–7 numbers from 1 to 100; k from 1 to 50. (The original allows 10,000 numbers up to 10^9 and k up to 10^9; small values keep the binary search to a handful of rounds.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 7, lo: 1, hi: 100 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, 50);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const countFor = (x: number): number => nums.reduce((acc, a, i) => acc + nums.slice(i + 1).filter((b) => a > b && a - b <= x).length, 0);
    for (let x = 1; x <= 100; x++) if (countFor(x) >= k) return x;
    return -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'List every inversion gap, sort, take the k-th',
    idea: 'Every inversion pair (i < j, nums[i] > nums[j]) has a gap nums[i] - nums[j]. A threshold x lets through exactly the gaps <= x, so the smallest x that lets k through is the k-th smallest gap. List all gaps, sort them, read position k - 1 (or -1 if there are fewer than k).',
    watch: ['i', 'j', 'diffs'],
    listing: `function solve({ nums, k }) {
  const diffs = [];
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] > nums[j]) {
        diffs.push(nums[i] - nums[j]);
      }
    }
  }
  if (diffs.length < k) {
    return -1;
  }
  diffs.sort((a, b) => a - b);
  return diffs[k - 1];
}`,
    notes: [
      header,
      N(2, 'Starts an empty list of inversion gaps.', 'Each inversion pair contributes one gap, and the answer is one of these gaps.', 'An array that grows by one entry per inversion.', 'Counting pairs per threshold instead would repeat the pair scan many times.', 'Collecting candidates before choosing among them.'),
      N(3, 'Picks the earlier position of the pair, i.', 'An inversion needs i before j.', 'i runs over every index.', 'Fixing j first and looking left works the same.', 'The outer loop of an all-pairs scan.'),
      N(4, 'Picks the later position, j, after i.', 'Only pairs with i < j are inversions.', 'j runs from i + 1 to the end.', 'Letting j start at 0 would count each pair twice.', 'Enumerating ordered pairs.'),
      N(5, 'Checks that the earlier number is strictly larger.', 'Only a strict drop is an inversion; equal numbers never form one.', 'One comparison of the two values.', 'Using >= would count equal numbers with gap 0.', 'Detecting inversions.'),
      N(6, 'Records the gap nums[i] - nums[j].', 'This pair is counted by every threshold at least this large.', 'The gap is always at least 1 here.', 'Storing the pair itself is not needed; only its gap matters.', 'Reducing pairs to the one number that matters.'),
      N(10, 'Checks whether there are fewer than k inversions in total.', 'Even the largest threshold counts every inversion, so fewer than k means no x works.', 'Compares the number of gaps with k.', 'Reading diffs[k - 1] without the check would give undefined.', 'Handling the "impossible" answer first.'),
      N(11, 'Returns -1: no threshold reaches k pairs.', 'The problem asks for -1 in that case.', 'Leaves before sorting, which is no longer needed.', 'Returning the largest gap would be wrong; it still counts fewer than k.', 'Early exit for an impossible target.'),
      N(13, 'Sorts the gaps from small to large.', 'Then the gaps a threshold x lets through form a prefix of the list.', 'sort with a - b orders numbers by value.', 'The default sort compares as text and puts 10 before 9.', 'Order statistics by sorting.'),
      N(14, 'Returns the k-th smallest gap.', 'With x equal to it, at least k gaps are <= x; any smaller x lets fewer than k through.', 'Position k - 1 because arrays start at 0.', 'Returning diffs[k] is an off-by-one error.', 'Reading an order statistic.'),
    ],
    complexity: { time: 'O(n² log n)', space: 'O(n²)', reason: 'There are up to n(n - 1)/2 inversion pairs; listing them is O(n²) and sorting them O(n² log n); the list holds them all.' },
  },
  optimal: {
    name: 'Binary search on x, count pairs with a Fenwick tree',
    idea: 'The number of pairs a threshold lets through only grows with x, so binary search for the smallest x reaching k. To count for one x, sweep left to right: a later value v pairs with earlier values in (v, v + x], which a Fenwick tree over compressed values counts in O(log n).',
    watch: ['lo', 'hi', 'mid', 'found', 'answer', 'v', 'pairs', 't', 'a', 'b', 's', 'total', 'tree'],
    pic(v, input) {
      const tree = v['tree'];
      if (Array.isArray(tree)) {
        const marks: Record<string, number> = {};
        if (typeof v['t'] === 'number' && v['t'] > 0 && v['t'] < tree.length) marks['t'] = v['t'];
        if (typeof v['s'] === 'number' && v['s'] > 0 && v['s'] < tree.length) marks['s'] = v['s'];
        return arrayViz(tree as number[], { marks, highlight: Object.values(marks) });
      }
      return arrayViz(input.nums);
    },
    listing: `function solve({ nums, k }) {
  const sorted = [...new Set(nums)].sort((p, q) => p - q);
  const rank = new Map(sorted.map((p, q) => [p, q + 1]));
  let lo = 1;
  let hi = sorted[sorted.length - 1] - sorted[0];
  let answer = -1;
  let mid = 0;
  let found = 0;
  while (lo <= hi) {
    mid = Math.floor((lo + hi) / 2);
    found = countPairs(nums, sorted, rank, mid);
    if (found >= k) {
      answer = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  return answer;
}
function countPairs(nums, sorted, rank, x) {
  const tree = new Array(sorted.length + 1).fill(0);
  let pairs = 0;
  let t = 0;
  for (const v of nums) {
    pairs += prefixCount(tree, atMost(sorted, v + x)) - prefixCount(tree, rank.get(v));
    for (t = rank.get(v); t < tree.length; t += t & -t) {
      tree[t] += 1;
    }
  }
  return pairs;
}
function atMost(sorted, value) {
  let a = 0;
  let b = sorted.length;
  let c = 0;
  while (a < b) {
    c = Math.floor((a + b) / 2);
    if (sorted[c] <= value) {
      a = c + 1;
    } else {
      b = c;
    }
  }
  return a;
}
function prefixCount(tree, upto) {
  let total = 0;
  for (let s = upto; s > 0; s -= s & -s) {
    total += tree[s];
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Lists the distinct values in increasing order.', 'Values reach 10^9, so the tree is indexed by a value\'s rank instead of the value.', 'A Set drops repeats; sort with p - q orders numbers by value.', 'A tree indexed by raw value would need a billion slots.', 'Coordinate compression before a Fenwick tree.'),
      N(3, 'Maps each value to its rank, 1 for the smallest.', 'Fenwick trees are 1-based, and equal values must share one slot.', 'A Map from value to position + 1 in sorted.', 'Searching sorted for every lookup would add a log factor each time.', 'Turning values into tree indices.'),
      N(4, 'Sets the lowest threshold worth trying, lo = 1.', 'Every inversion gap is at least 1, so x = 0 counts nothing.', 'The binary search range starts here.', 'Starting at 0 adds one useless round.', 'Choosing the bounds of a binary search on the answer.'),
      N(5, 'Sets the highest threshold worth trying: largest value minus smallest.', 'No gap can exceed it, so this x already counts every inversion.', 'The last sorted value minus the first; 0 when all values are equal.', 'Using 10^9 always works but costs extra rounds.', 'Bounding the answer space.'),
      N(6, 'Starts answer at -1, the result when no x is enough.', 'If even the largest x counts fewer than k pairs, -1 is returned unchanged.', 'Overwritten each time a working x is found.', 'A separate flag would carry the same information.', 'A binary search that may find nothing.'),
      N(7, 'Declares mid, the threshold being tested.', 'Declared once so its value stays visible between rounds.', 'Set at the top of every round.', 'A const inside the loop works but hides the value outside it.', 'Holding the probe of a binary search.'),
      N(8, 'Declares found, the pair count for mid.', 'Counting once and storing it keeps the if condition free of side effects.', 'Set each round by countPairs.', 'Calling countPairs inside the if would run the count again for the record.', 'Separating a costly computation from the test that uses it.'),
      N(9, 'Keeps searching while the range lo..hi is not empty.', 'The count only grows with x, so the smallest good x lies in this range.', 'The loop ends when lo passes hi.', 'Trying every x from 1 upwards could take a billion rounds.', 'Binary search on a monotone yes/no question.'),
      N(10, 'Picks the middle threshold, mid.', 'Testing the middle halves the range whatever the result.', 'Floor of the average of lo and hi.', 'lo + (hi - lo) / 2 avoids overflow in fixed-width languages.', 'The probe step of a binary search.'),
      N(11, 'Counts the pairs that threshold mid lets through.', 'This decides whether mid is large enough.', 'countPairs sweeps the numbers once with a Fenwick tree.', 'The O(n²) pair scan would also work, but slowly for 10,000 numbers.', 'Evaluating a monotone predicate.'),
      N(12, 'Checks whether mid lets at least k pairs through.', 'If it does, mid works and a smaller x may too; if not, x must grow.', 'Compares the stored count with k.', 'Using > k would miss thresholds that hit k exactly.', 'The decision of a binary search on the answer.'),
      N(13, 'Records mid as the best working threshold so far.', 'Every working x found later is smaller, so the last one recorded is the smallest.', 'A plain assignment.', 'Returning at once would skip smaller working values.', 'Remembering the best candidate in a search.'),
      N(14, 'Moves hi below mid.', 'mid works, so look for a smaller one.', 'hi becomes mid - 1.', 'Setting hi = mid needs a different loop condition (lo < hi).', 'Shrinking a binary search range from the right.'),
      N(16, 'Moves lo above mid.', 'mid lets too few pairs through, and so does every smaller x.', 'lo becomes mid + 1.', 'Setting lo = mid could loop forever.', 'Shrinking a binary search range from the left.'),
      N(19, 'Returns the smallest working threshold, or -1.', 'The range is empty, so every candidate has been settled.', 'answer is still -1 when no mid ever worked.', 'Returning lo would give a value even when nothing works.', 'The end of a binary search on the answer.'),
      N(21, 'Enters countPairs for threshold x.', 'It counts pairs i < j with 0 < nums[i] - nums[j] <= x.', 'Receives the numbers, the sorted distinct values, the rank map and x.', 'Rebuilding the rank map here would repeat work every round.', 'Counting for one probe of a binary search.'),
      N(22, 'Makes an empty Fenwick tree, one slot per distinct value.', 'It will count how many earlier numbers fall at or below a given rank.', 'sorted.length + 1 slots; index 0 is unused.', 'A plain count array would make each count O(n).', 'A counting Fenwick tree.'),
      N(23, 'Starts the pair count at 0.', 'Each number adds the pairs it closes as the later element.', 'A plain number that only grows.', 'Counting each pair from the earlier element\'s side needs a right-to-left sweep instead.', 'Accumulating during a sweep.'),
      N(24, 'Declares the tree index t for the update walk.', 'Declared once so the watched value stays readable.', 'Set at the start of each update walk.', 'A let in the for header would hide t between walks.', 'Reusing a loop variable.'),
      N(25, 'Takes the next number, v, as the later element of a pair.', 'When v is reached, the tree holds exactly the numbers before it.', 'A for…of loop over nums in order.', 'Sorting first would lose the "earlier" order the pairs need.', 'A left-to-right sweep.'),
      N(26, 'Adds the earlier numbers that lie in (v, v + x].', 'Those are exactly the earlier numbers that drop to v by at most x.', 'Count of ranks <= the rank of v + x, minus count of ranks <= the rank of v.', 'Counting up to v - 1 instead of v would let equal numbers in.', 'Range counting as a difference of two prefix counts.'),
      N(27, 'Walks up the tree from v\'s rank.', 'v now becomes an earlier number for everything after it.', 't grows by its lowest set bit until it leaves the tree.', 'Writing only one slot would make the prefix counts O(n).', 'A Fenwick point update.'),
      N(28, 'Adds one to tree slot t.', 'Slot t covers a block of ranks that includes v\'s rank.', 'A += 1 on one slot.', 'Adding v itself would turn the tree into a sum of values, not a count.', 'Recording one occurrence.'),
      N(31, 'Returns the number of pairs threshold x lets through.', 'Every pair was counted once, at its later element.', 'pairs is a plain count.', 'Returning early once pairs reaches k is a fine speed-up.', 'The end of a counting sweep.'),
      N(33, 'Enters atMost: how many distinct values are <= value.', 'That count is the rank of the largest value not above v + x.', 'A binary search over sorted.', 'A linear scan would cost O(n) per call.', 'Upper-bound search in a sorted array.'),
      N(34, 'Sets the left edge a = 0.', 'The answer lies between 0 and sorted.length.', 'a only moves right.', 'Starting at 1 would miss the case where nothing is <= value.', 'Bounds of an upper-bound search.'),
      N(35, 'Sets the right edge b = sorted.length.', 'If every value is <= value, the answer is the full length.', 'b only moves left.', 'Using length - 1 would make the "all values fit" answer unreachable.', 'Bounds of an upper-bound search.'),
      N(36, 'Declares the probe index c.', 'Declared before the loop so it is never read before it exists.', 'Set at the top of every pass.', 'A const inside the loop works too.', 'Holding a binary search probe.'),
      N(37, 'Keeps searching while a and b differ.', 'When they meet, a counts the values <= value.', 'The gap halves every pass.', 'Using a <= b here needs other updates.', 'A half-open binary search.'),
      N(38, 'Probes the middle position, c.', 'Halving the gap gives O(log n) passes.', 'Floor of the average of a and b.', 'Rounding up would need different moves.', 'The probe step of a binary search.'),
      N(39, 'Checks whether sorted[c] fits under value.', 'If it fits, every position up to c fits too.', 'One comparison with the target value.', 'Using < would find the count strictly below value instead.', 'The decision of an upper-bound search.'),
      N(40, 'Moves the left edge a past c.', 'Position c fits, so the count is at least c + 1.', 'a becomes c + 1 after the probe.', 'a = c could loop forever.', 'Shrinking from the left.'),
      N(42, 'Moves b down to c.', 'sorted[c] is too big, so the count is at most c.', 'b becomes c, the probe itself.', 'b = c - 1 would skip position c - 1\'s check in a half-open search.', 'Shrinking from the right.'),
      N(45, 'Returns the number of values <= value.', 'a and b have met at the boundary.', 'Equal to the rank of the largest value not above value.', 'Returning c would be off by one when the last probe fitted.', 'The end of an upper-bound search.'),
      N(47, 'Enters prefixCount: how many recorded numbers have rank <= upto.', 'Range counts are differences of two such prefixes.', 'Receives the tree and a rank (0 means nothing).', 'Walking ranks one by one would be O(n).', 'A Fenwick prefix query.'),
      N(48, 'Starts the total at 0.', 'Disjoint tree blocks are added up.', 'A plain number, new for each call.', 'Reusing a total across calls would mix queries.', 'Accumulating block counts.'),
      N(49, 'Walks down the tree from upto, s.', 'Dropping the lowest set bit each step splits 1..upto into disjoint blocks.', 's ends at 0; upto = 0 skips the loop.', 'Adding the lowest bit instead would walk the update path.', 'The downward walk of a Fenwick query.'),
      N(50, 'Adds block s\'s count to the total.', 'The visited blocks cover ranks 1..upto exactly once.', 'Reads one tree slot.', 'Reading every rank separately would be O(n).', 'Summing disjoint Fenwick blocks.'),
      N(52, 'Returns how many recorded numbers have rank <= upto.', 'All covering blocks have been added.', 'total is 0 when upto is 0.', 'Returning the block count instead would be meaningless.', 'The end of a Fenwick prefix query.'),
    ],
    complexity: { time: 'O(n log n · log V)', space: 'O(n)', reason: 'The binary search over x in 1..V (V = largest minus smallest value) runs O(log V) rounds; each round sweeps n values with O(log n) tree walks and searches. The tree and rank map take O(n).' },
  },
  teaching: {
    statement: 'You are given a list of positive whole numbers and a target k. Call a pair of positions i < j an inversion when nums[i] > nums[j]; its gap is nums[i] - nums[j]. A threshold x counts the inversions whose gap is at most x. Find the smallest x that counts at least k inversions, or -1 if even counting every inversion gives fewer than k.',
    inputFormat: 'nums: a list of positive whole numbers. k: how many inversion pairs the threshold must reach.',
    outputFormat: 'One number: the smallest threshold x that counts at least k inversion pairs, or -1 when no threshold can.',
    intuition: 'Raising x never removes a pair, so "does x count at least k pairs?" is no for small x and yes from some point on — binary search finds that point. Counting for one x is a sweep: each new number pairs with earlier numbers that are larger by at most x, a range count a Fenwick tree answers quickly.',
    bruteForce: 'List the gap of every inversion pair, sort the gaps, and return the k-th smallest (or -1 if there are fewer than k): O(n² log n) time and O(n²) memory.',
    optimal: 'Binary search x between 1 and (max - min); count pairs for each probe with one left-to-right sweep and a Fenwick tree over compressed values: O(n log n · log V) time, O(n) memory.',
    edgeCases: ['A single number has no pairs at all → -1.', 'A list that never drops (non-decreasing) has no inversions → -1.', 'Equal numbers never form an inversion, so repeats add nothing.', 'k larger than the total number of inversions → -1.', 'Values near 10^9: gaps stay below 10^9, which still fits a 32-bit int, but sums of two values do not.'],
    mistakes: ['Counting equal numbers as an inversion with gap 0.', 'Searching x from 0, or returning lo after the search without checking that some x worked.', 'Answering with the largest inversion gap when there are fewer than k inversions, instead of -1.'],
    hints: ['If threshold x counts at least k pairs, does x + 1 also count at least k?', 'For a fixed later element v, which earlier values pair with it under threshold x? Can a range count find them?'],
    interview: 'Point out the monotonicity first: that is what allows binary search on the answer. Mention the simpler "k-th smallest gap" view (sort all inversion gaps) as the O(n²) baseline, then the Fenwick sweep for counting. Merge sort with a two-pointer count is an equally good counter.',
  },
  examples: [
    { name: 'Mixed drops', raw: { nums: '5, 1, 4, 2, 8, 3', k: '4' }, why: 'Inversions have gaps from 1 to 5; the search must land on the gap that first reaches four pairs.' },
    { name: 'Repeated values', raw: { nums: '6, 6, 6, 2', k: '3' }, why: 'The three 6s each drop to 2 by 4, while 6-to-6 pairs do not count, so the answer is 4.' },
    { name: 'Never drops', raw: { nums: '2, 4, 7', k: '1' }, why: 'There are no inversions, so even one pair is out of reach: -1.' },
    { name: 'Single number', raw: { nums: '9', k: '1' }, why: 'The smallest input: no pairs exist and the search range is empty, so -1.' },
    { name: 'k too large', raw: { nums: '3, 1, 2', k: '5' }, why: 'Only two inversions exist, so no threshold reaches five pairs: -1 after a full search.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.7 ? 6 : 7);
    const hi = rand() < 0.85 ? 10 : 100;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums: nums.join(', '), k: S(randInt(rand, 1, rand() < 0.8 ? 12 : 50)) };
  },
});
