import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const TITLE = 'Count Elements Having At Least K Greater Elements';

const header = solveNote(
  'returns how many entries have at least k entries that are strictly larger than them',
  'nums and k',
  'A plain function is enough: the answer is a single count built from local values.',
  'Ranking questions: how many players are outside the top k, how many bids are beaten k times.',
);

/** The array (sorted copy once it exists) with the pointers the step uses. */
function picture(v: Vars, input: In): Viz {
  if (Array.isArray(v['a'])) {
    const a = v['a'] as number[];
    const marks: Record<string, number> = {};
    const count = v['count'];
    if (typeof count === 'number' && count < a.length) marks['count'] = count;
    if (input.k > 0) marks['limit'] = a.length - input.k;
    const done = typeof count === 'number' && count > 0 ? ([0, count - 1] as const) : null;
    return arrayViz(a, { marks, highlight: Object.values(marks), range: done });
  }
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
  if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
  return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
}

export const countElementsHavingAtLeastKGreaterElements = problem<In, number>({
  id: 'count-elements-having-at-least-k-greater-elements',
  title: TITLE,
  source: restCredit(1314, TITLE, [tufPage('count-elements-having-at-least-k-greater-elements', TITLE)]),
  family: 'search-sort',
  catalogueIds: ['t1314'],
  fields: [
    { name: 'nums', label: 'nums', hint: 'Whole numbers from 1 to 1000, separated by commas. 1 to 10 of them.' },
    { name: 'k', label: 'k', hint: 'A whole number from 0 up to one less than the number of entries.' },
  ],
  limits: '1–10 numbers, each 1–1000; 0 ≤ k < number of entries. (The original allows up to 10^5 numbers up to 10^9; ten small values keep every comparison visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 1000 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 0, 9);
    if (!k.ok) return k;
    if (k.input >= a.input.length) return err('k', `k (${S(k.input)}) must be smaller than the number of entries (${S(a.input.length)}).`);
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const freq = new Map<number, number>();
    for (const x of nums) freq.set(x, (freq.get(x) ?? 0) + 1);
    const values = [...freq.keys()].sort((p, q) => q - p);
    let above = 0;
    let total = 0;
    for (const value of values) {
      const c = freq.get(value) ?? 0;
      if (above >= k) total += c;
      above += c;
    }
    return total;
  },
  format: (o) => S(o),
  pic: (v, input) => picture(v, input),
  brute: {
    name: 'Count the larger entries for each one',
    idea: 'For every entry, walk the whole array and count the entries strictly bigger than it; if that count reaches k, the entry is valid. Simple and safe, but it compares every pair, so n entries cost about n² comparisons.',
    watch: ['count', 'i', 'greater', 'j'],
    listing: `function solve({ nums, k }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    let greater = 0;
    for (let j = 0; j < nums.length; j++) {
      if (nums[j] > nums[i]) {
        greater++;
      }
    }
    if (greater >= k) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the number of valid entries at zero.', 'Nothing has been checked yet, so no entry has qualified.', 'A plain counter that grows by one per valid entry.', 'A list of valid entries would also work but only the count is asked for.', 'Counting how many items pass a test.'),
      N(3, 'Picks the entry being judged, at index i.', 'Each position is judged on its own, even when values repeat.', 'i walks every index from 0 to the last one.', 'Looping over distinct values would need their multiplicities as well.', 'The outer loop of a per-item comparison against everyone.'),
      N(4, 'Resets the count of larger entries for this i.', 'The tally belongs to one entry and must not carry over to the next.', 'Set to 0 at the top of each outer pass.', 'Declaring it outside the loop would need a manual reset anyway.', 'Per-item tallies inside an outer loop.'),
      N(5, 'Visits every entry j to compare with entry i.', 'Any entry, before or after i, might be larger than it.', 'j walks all indices, including i itself, which never counts.', 'Starting j at i + 1 would miss larger entries that come earlier.', 'Comparing one item against the whole collection.'),
      N(6, 'Asks whether entry j is strictly larger than entry i.', 'Only strictly greater values count; equal ones do not.', 'A single > comparison of the two values.', 'Using >= would count equal entries and the entry itself, which is wrong.', 'Strict comparisons in ranking problems.'),
      N(7, 'Adds one to the larger-entry tally.', 'Entry j is one more value that beats entry i.', 'greater++ increases the tally by one.', 'Stopping once greater reaches k would save work but hide the full count.', 'Tallying matches in an inner loop.'),
      N(10, 'Checks whether entry i has at least k larger entries.', 'That is exactly the rule for a valid entry.', 'Compares the finished tally with k using >=.', 'Using > k would demand one more larger entry than the rule asks.', 'Turning a tally into a pass or fail decision.'),
      N(11, 'Counts entry i as valid.', 'Its tally met the rule, so it adds to the answer.', 'count++ adds one to the running total.', 'Pushing i to a list would also remember which entries qualified.', 'Counting items that pass a test.'),
      N(14, 'Returns the number of valid entries.', 'Every entry has been judged, so the count is final.', 'count is returned unchanged.', 'Returning the list of valid values would answer a different question.', 'The end of a full scan.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n entries is compared with all n entries; only a few counters are stored.' },
  },
  optimal: {
    name: 'Sort, then everything below the k-th largest value counts',
    idea: 'Sort a copy ascending. The k-th largest value sits at index n - k. An entry has at least k strictly larger entries exactly when it is smaller than that value, so count the entries in front of it that are strictly smaller.',
    watch: ['a', 'limit', 'count'],
    listing: `function solve({ nums, k }) {
  if (k === 0) {
    return nums.length;
  }
  const a = nums.slice().sort((x, y) => x - y);
  const limit = a[a.length - k];
  let count = 0;
  while (count < a.length && a[count] < limit) {
    count++;
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Checks for k equal to zero.', 'Every entry has at least zero larger entries, so all of them are valid.', 'One comparison of k with 0 before any sorting work.', 'Without it, index n - 0 would read past the end of the array.', 'Guarding the case a formula cannot handle.'),
      N(3, 'Returns the full length when k is zero.', 'No entry can fail a requirement of zero larger values.', 'nums.length is the number of entries.', 'Running the scan would need a fake limit above every value.', 'Returning early on a trivial case.'),
      N(5, 'Makes a sorted copy of the entries, a.', 'In ascending order, the larger entries of any value all sit to its right.', 'slice copies; sort with x - y orders numbers by value.', 'Sorting nums itself would change the caller\'s data.', 'Ranking questions where order decides the answer.'),
      N(6, 'Reads the k-th largest value as the limit.', 'An entry has k strictly larger entries exactly when it is below this value.', 'Index a.length - k holds the k-th value from the right.', 'Counting distinct values above each entry would need extra grouping work.', 'Finding a threshold from a sorted array.'),
      N(7, 'Starts the count of valid entries at zero.', 'The scan below moves count forward over the valid prefix.', 'count doubles as the index of the next entry to test.', 'A separate index plus a counter would hold the same value twice.', 'Measuring the length of a sorted prefix.'),
      N(8, 'Keeps going while the next entry is strictly below the limit.', 'In sorted order, all valid entries form a prefix ending before the first value equal to the limit.', 'Stops at the end of the array or at the first entry that is not smaller.', 'A binary search for the first entry >= limit would make this step O(log n).', 'Scanning a sorted prefix that satisfies a condition.'),
      N(9, 'Counts one more valid entry.', 'a[count] is smaller than the limit, so at least k entries beat it.', 'count++ also moves to the next entry.', 'Adding all of them at once needs the boundary index first.', 'Growing a prefix one element at a time.'),
      N(11, 'Returns the number of valid entries.', 'The prefix of values below the limit is exactly the set of valid entries.', 'count is the length of that prefix.', 'Returning a.length - count would count the invalid entries instead.', 'Answering from a sorted boundary.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the copy costs O(n log n) and the scan is at most n steps; the copy uses O(n) memory.' },
  },
  teaching: {
    statement: 'You get a list of positive whole numbers and a number k. Call an entry valid when at least k entries of the list are strictly larger than it (equal values do not count). Every position is judged separately, even if values repeat. Return how many entries are valid.',
    inputFormat: 'nums: a list of positive whole numbers. k: a whole number from 0 up to one less than the length of nums.',
    outputFormat: 'One number: how many entries are valid.',
    intuition: 'Line the numbers up from small to large. The entries that are beaten at least k times are the ones smaller than the k-th largest value, because that value and everything after it make k entries that are at least as big, and only strictly smaller entries get beaten by all of them.',
    bruteForce: 'For each entry count the strictly larger entries by scanning the whole list, then check the count against k: O(n²) time, O(1) memory.',
    optimal: 'Sort a copy, read the value at index n - k (the k-th largest), and count the entries strictly smaller than it: O(n log n) time, O(n) memory.',
    edgeCases: ['k = 0 → every entry is valid, so the answer is the length.', 'A single entry (k must be 0) → the answer is 1.', 'All entries equal → nothing is strictly larger than anything, so with k ≥ 1 the answer is 0.', 'Ties at the k-th largest value → entries equal to the limit are not valid, even if they are not the largest.'],
    mistakes: ['Counting equal values as larger (using >= instead of >).', 'Reading the limit at index k or n - k - 1 instead of n - k.', 'Forgetting k = 0, where index n - 0 is past the end of the array.'],
    hints: ['After sorting, where do all the values larger than a given entry sit?', 'Which single value decides whether an entry has k larger entries?'],
    interview: 'Ask whether "greater" is strict and whether duplicates count separately. Give the O(n²) count first, then the sort with the k-th largest value as a threshold; mention that a quickselect for the k-th largest would make it O(n) on average.',
  },
  examples: [
    { name: 'Mixed values with a repeated maximum', raw: { nums: '5, 9, 2, 9, 4, 7', k: '2' }, why: 'The two 9s are the top two values; 5, 2, 4 and 7 are each beaten at least twice, so the answer is 4.' },
    { name: 'k = 0 accepts everyone', raw: { nums: '3, 3, 1', k: '0' }, why: 'No entry needs any larger entry, so all 3 are valid and the sort is skipped.' },
    { name: 'All equal', raw: { nums: '6, 6, 6, 6', k: '1' }, why: 'Nothing is strictly larger than anything else, so no entry is valid: 0.' },
    { name: 'Single entry', raw: { nums: '8', k: '0' }, why: 'The smallest input: k must be 0, and the lone entry is valid.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.4 ? 4 : 10);
    const hi = rand() < 0.5 ? 5 : 1000;
    const nums: number[] = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    const k = randInt(rand, 0, n - 1);
    return { nums: nums.join(', '), k: S(k) };
  },
});
