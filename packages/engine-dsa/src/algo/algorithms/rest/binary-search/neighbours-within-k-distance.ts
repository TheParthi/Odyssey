import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns, for every entry, how many entries of the whole list (itself included) have a value within k of it',
  'nums and k',
  'A plain function keeps the idea visible; the counts are collected in one array in input order.',
  'Counting nearby readings: prices within a band, scores within a margin, heights within a tolerance.',
);

export const neighboursWithinKDistance = problem<In, number[]>({
  id: 'neighbours-within-k-distance',
  title: 'Neighbours within k distance',
  source: restCredit(724, 'Neighbours within k distance', [
    page('TakeUForward practice page: "Neighbours within k distance"', 'https://takeuforward.org/practice/dsa/neighbours-within-k-distance'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0724'],
  fields: [
    { name: 'nums', label: 'Values', hint: 'Whole numbers from -1000 to 1000, separated by commas. 1 to 8 of them.' },
    { name: 'k', label: 'Distance k', hint: 'A whole number from 0 to 10000: how far apart two values may be.' },
  ],
  limits: '1–8 values, each from -1000 to 1000; k from 0 to 10,000. (The original allows up to 100,000 values; eight keep every search readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: -1000, hi: 1000 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 0, 10000);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    return nums.map((y) => nums.filter((x) => x >= y - k && x <= y + k).length);
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    if (Array.isArray(v['a'])) {
      const a = (v['a'] as unknown[]).filter((x): x is number => typeof x === 'number');
      const marks: Record<string, number> = {};
      if (typeof v['lo'] === 'number' && v['lo'] < a.length) marks['lo'] = v['lo'];
      if (typeof v['hi'] === 'number' && v['hi'] < a.length) marks['hi'] = v['hi'];
      if (typeof v['mid'] === 'number' && v['mid'] < a.length) marks['mid'] = v['mid'];
      return arrayViz(a, { marks, highlight: Object.values(marks) });
    }
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Compare every entry with every entry',
    idea: 'For each entry, walk the whole list and count the values whose distance from it is at most k. Simple and clearly right, but n entries times n comparisons is O(n²).',
    watch: ['i', 'j', 'count', 'out'],
    listing: `function solve({ nums, k }) {
  const out = [];
  for (let i = 0; i < nums.length; i++) {
    let count = 0;
    for (let j = 0; j < nums.length; j++) {
      if (Math.abs(nums[j] - nums[i]) <= k) {
        count++;
      }
    }
    out.push(count);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates the empty answer list, out.', 'One count per entry is pushed here in input order.', 'An empty array that grows by one each outer pass.', 'Pre-sizing with new Array(n) works too but needs index writes.', 'Collecting one result per input item.'),
      N(3, 'Picks entry i, whose neighbours are counted.', 'Every entry needs its own count.', 'i runs over every index.', 'Grouping equal values first could reuse counts, at the cost of more code.', 'The outer loop of an all-pairs scan.'),
      N(4, 'Resets the neighbour count for entry i.', 'Each entry starts from zero.', 'count is a fresh local for this pass.', 'Reusing one counter without resetting would add up across entries.', 'Starting a fresh tally per item.'),
      N(5, 'Picks every entry j to compare with i.', 'j includes i itself, because an entry counts as its own neighbour.', 'j runs over the whole list.', 'Starting j at i + 1 and counting both sides is faster but easy to get wrong.', 'The inner loop of an all-pairs scan.'),
      N(6, 'Checks whether nums[j] is within k of nums[i].', 'Distance here means the difference in value, not the gap in positions.', 'Math.abs of the difference compared with k, both ends included.', 'Using < k would drop values exactly k away.', 'Testing a value against a closed band.'),
      N(7, 'Counts nums[j] as a neighbour.', 'It passed the distance test.', 'count grows by one.', 'Pushing the neighbours into a list would show them but costs memory.', 'Tallying matches.'),
      N(10, 'Stores entry i\'s count in out.', 'The count for i is complete after the inner loop.', 'push appends it, keeping input order.', 'Writing out[i] = count gives the same result.', 'Recording one result per item.'),
      N(12, 'Returns the list of counts.', 'Every entry has been counted.', 'out holds one count per input position.', 'Returning a map keyed by value would lose duplicates\' positions.', 'The end of a per-item computation.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Every one of n entries is compared with all n entries; apart from the output only two counters are used.' },
  },
  optimal: {
    name: 'Sort once, then two binary searches per entry',
    idea: 'In a sorted copy, the values within k of y form one contiguous block: from the first value ≥ y - k to the last value ≤ y + k. Two binary searches find the block\'s ends, and its length is the count.',
    watch: ['a', 'i', 'lo', 'hi', 'mid', 'left', 'out'],
    listing: `function solve({ nums, k }) {
  const a = nums.slice().sort((x, y) => x - y);
  const out = [];
  let lo = 0;
  let hi = 0;
  let mid = 0;
  let left = 0;
  for (let i = 0; i < nums.length; i++) {
    lo = 0;
    hi = a.length;
    while (lo < hi) {
      mid = Math.floor((lo + hi) / 2);
      if (a[mid] < nums[i] - k) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    left = lo;
    hi = a.length;
    while (lo < hi) {
      mid = Math.floor((lo + hi) / 2);
      if (a[mid] <= nums[i] + k) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    out.push(lo - left);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Makes a sorted copy, a.', 'Sorted, the values near y sit next to each other, so a band of values is a block of positions.', 'slice copies; sort with x - y orders numbers by value.', 'Sorting nums itself would lose the input order the answer needs.', 'Preparing data for binary search.'),
      N(3, 'Creates the empty answer list, out.', 'Counts are pushed in the original input order.', 'A new empty array, filled in input order.', 'Answering in sorted order would mix up which count belongs to which entry.', 'Collecting one result per input item.'),
      N(4, 'Declares lo, the left end of the search range.', 'Declared once so every step can show it.', 'Reset at the start of each search.', 'A let inside the loop would hide it between passes.', 'Search bounds shared by both searches.'),
      N(5, 'Declares hi, the right end (exclusive) of the search range.', 'Declared once so every step can show it.', 'Reset to a.length before each search.', 'An inclusive hi needs different update rules.', 'Search bounds shared by both searches.'),
      N(6, 'Declares mid, the probe position.', 'Declared once so every step can show it.', 'Recomputed on every pass of a search.', 'Nothing simpler fits.', 'The probe of a binary search.'),
      N(7, 'Declares left, where the band starts.', 'The first search\'s result must survive the second search.', 'Set after the first search ends.', 'Running the second search with fresh variables would also work.', 'Keeping one boundary while finding the other.'),
      N(8, 'Picks entry i to answer for.', 'Each entry gets its own band [nums[i] - k, nums[i] + k].', 'i runs over the original order.', 'Answering each distinct value once and reusing it is a small extra saving.', 'Looping over queries against a sorted array.'),
      N(9, 'Starts the first search at the left end.', 'The band\'s start can be anywhere in a.', 'lo is reset to index 0, the left end.', 'Starting at the previous answer only works if queries come in sorted order.', 'Resetting a search.'),
      N(10, 'Sets hi just past the last position.', 'If every value is too small, the band starts at a.length and is empty.', 'hi = a.length (exclusive end).', 'Using a.length - 1 would miss that case.', 'Half-open search ranges.'),
      N(11, 'Searches while the range holds more than one place.', 'When lo meets hi, it is the first value that is not too small.', 'Each pass halves the range.', 'A linear scan from the left would cost O(n) per entry.', 'A lower-bound binary search.'),
      N(12, 'Probes the middle position, mid.', 'Comparing the middle value tells which half holds the boundary.', 'Floor of the average of lo and hi.', 'Rounding up could probe a.length, which does not exist.', 'Choosing the probe.'),
      N(13, 'Checks whether a[mid] is below the band.', 'Values below nums[i] - k are too far on the small side.', 'Compares a[mid] with nums[i] - k.', 'Using <= would also skip values exactly k below, which do count.', 'The test of a lower-bound search.'),
      N(14, 'Moves lo past mid.', 'a[mid] and everything before it are too small.', 'lo jumps to mid + 1, dropping the left half.', 'lo = mid could loop forever.', 'Shrinking from the left.'),
      N(16, 'Moves hi down to mid.', 'a[mid] is inside or above the band, so the band starts at mid or earlier.', 'hi = mid keeps mid in play.', 'hi = mid - 1 could skip the start.', 'Shrinking from the right.'),
      N(19, 'Records where the band starts, left.', 'lo now points at the first value ≥ nums[i] - k.', 'Copies lo into left.', 'Calling a helper function would hide the steps.', 'Saving one boundary.'),
      N(20, 'Resets hi for the second search.', 'The band\'s end can be anywhere from left to the last position.', 'hi = a.length; lo stays at left because the end is never before the start.', 'Restarting lo at 0 also works but wastes a few probes.', 'Reusing a search range.'),
      N(21, 'Searches for the first value beyond the band.', 'Everything from left up to that position is within k.', 'Each pass halves the range.', 'Walking right from left one by one costs O(n) per entry.', 'An upper-bound binary search.'),
      N(22, 'Probes the middle position, mid.', 'The middle value decides which half to keep.', 'Floor of the average of lo and hi.', 'Same probe rule as the first search.', 'Choosing the probe.'),
      N(23, 'Checks whether a[mid] is still within the band\'s top.', 'Values up to nums[i] + k count; the first larger one ends the band.', 'Compares a[mid] with nums[i] + k, end included.', 'Using < would stop before values exactly k above.', 'The test of an upper-bound search.'),
      N(24, 'Moves lo past mid.', 'a[mid] is inside the band, so the band ends later.', 'lo jumps to mid + 1, dropping the left half.', 'lo = mid could loop forever.', 'Shrinking from the left.'),
      N(26, 'Moves hi down to mid.', 'a[mid] is above the band, so the band ends before it.', 'hi moves down to mid, keeping mid in range.', 'hi = mid - 1 could skip the end.', 'Shrinking from the right.'),
      N(29, 'Stores the band\'s length as entry i\'s count.', 'Positions left up to lo - 1 hold exactly the values within k.', 'lo - left, pushed in input order.', 'Counting the block by walking it would cost O(n).', 'Counting a range from two boundaries.'),
      N(31, 'Returns the list of counts.', 'Every entry has been answered.', 'out is in the original input order.', 'Returning sorted counts would not match positions.', 'The end of a batch of range queries.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting costs O(n log n); each of the n entries then runs two O(log n) searches. The sorted copy takes O(n) memory.' },
  },
  teaching: {
    statement: 'You get a list of whole numbers and a distance k. Two values are neighbours when they differ by at most k (positions do not matter, only values). For every entry, report how many entries in the whole list are its neighbours, counting the entry itself. Return the counts in the same order as the input.',
    inputFormat: 'nums: a list of whole numbers (they may be negative). k: a whole number, 0 or more.',
    outputFormat: 'A list of counts, one per entry, in input order; every count is at least 1.',
    intuition: 'After sorting, the values within k of y are a single unbroken run. Finding a run\'s two ends is what lower-bound and upper-bound binary searches do, and the run\'s length is the count.',
    bruteForce: 'Compare each entry with every entry and count those within k: O(n²) time, O(1) extra memory.',
    optimal: 'Sort a copy, then for each entry binary search for the first value ≥ y - k and the first value > y + k; their difference is the count: O(n log n) time, O(n) memory.',
    edgeCases: ['A single value → its count is 1 (itself).', 'k = 0 → each count is the number of copies of that value.', 'Negative values work the same way; only differences matter.', 'A huge k → every count equals n.'],
    mistakes: ['Measuring distance by index instead of by value.', 'Forgetting that an entry counts as its own neighbour.', 'Answering in sorted order instead of the input order.', 'Using < instead of <= at the band\'s ends.'],
    hints: ['Sort a copy: where do the values within k of y end up?', 'How do you find where a run of values starts and where it stops?'],
    interview: 'Clarify "distance by value" and that an entry counts itself. Start from O(n²), then sort and use two binary searches; mention that a sliding window over the sorted copy gives the same counts in O(n) after the sort.',
  },
  examples: [
    { name: 'Mixed signs, k = 2', raw: { nums: '3, -2, 10, 4, 0', k: '2' }, why: 'Some values have neighbours on both sides, 10 has none but itself; both searches move both ways.' },
    { name: 'k = 0 counts copies', raw: { nums: '7, 7, -5, 7', k: '0' }, why: 'With k = 0 only equal values are neighbours, so each 7 counts 3 and -5 counts 1.' },
    { name: 'Single value', raw: { nums: '-40', k: '6' }, why: 'The smallest input: the only neighbour is the value itself.' },
    { name: 'Huge k', raw: { nums: '900, -900, 15', k: '10000' }, why: 'Every value is within k of every other, so every count is 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const span = rand() < 0.5 ? 10 : 1000;
    const nums = Array.from({ length: n }, () => randInt(rand, -span, span));
    const k = rand() < 0.15 ? randInt(rand, 0, 10000) : randInt(rand, 0, span < 100 ? 6 : 400);
    return { nums: nums.join(', '), k: S(k) };
  },
});
