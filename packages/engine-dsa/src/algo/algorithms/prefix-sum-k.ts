import { intList, intValue, randInt } from '../inputs.js';
import type { AlgorithmDef, Viz } from '../types.js';
import { rangeApproach } from './arrays/hashing-sums.js';
import { doocs, leetcode, tufCredit, tufPage } from './sources.js';
import { xArticle } from './rest-a/x-articles.js';

/**
 * Two prefix-sum + hash-map problems: count the subarrays that sum to k, and find the longest
 * one. Both rest on the same fact — a subarray (j, i] sums to k exactly when
 * prefix[i] − prefix[j] = k — and differ in what the map remembers about each prefix sum:
 * how many times it occurred, or where it first occurred.
 */

interface In {
  readonly nums: number[];
  readonly k: number;
}

function parse(raw: Readonly<Record<string, string>>): { ok: true; input: In } | { ok: false; errors: Array<{ field: string; message: string }> } {
  const nums = intList(raw['nums'], 'nums', { min: 1, max: 14, lo: -20, hi: 20 });
  if (!nums.ok) return { ok: false, errors: [...nums.errors] };
  const k = intValue(raw['k'], 'k', -99, 99);
  if (!k.ok) return { ok: false, errors: [...k.errors] };
  return { ok: true, input: { nums: nums.input, k: k.input } };
}

function generate(rand: () => number): Readonly<Record<string, string>> {
  const n = randInt(rand, 1, 12);
  const vals = Array.from({ length: n }, () => randInt(rand, -4, 6));
  const a = randInt(rand, 0, n - 1);
  const b = randInt(rand, a, n - 1);
  const k = rand() < 0.7 ? vals.slice(a, b + 1).reduce((s, x) => s + x, 0) : randInt(rand, -5, 10);
  return { nums: vals.join(', '), k: String(k) };
}

const FIELDS = [
  { name: 'nums', label: 'Numbers', hint: 'Whole numbers from -20 to 20, negatives welcome. Up to 14.' },
  { name: 'k', label: 'k', hint: 'The target sum, -99 to 99.' },
];

const read = (x: In) => ({ nums: x.nums, target: x.k });
const countFn = 'Declares solve, which counts the subarrays whose values add up to exactly k.';
const longestFn = 'Declares solve, which finds the length of the longest subarray adding up to exactly k.';

const countListing = `function solve({ nums, k }) {
  const seen = new Map([[0, 1]]);
  let sum = 0;
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    sum += nums[i];
    count += seen.get(sum - k) ?? 0;
    seen.set(sum, (seen.get(sum) ?? 0) + 1);
  }
  return count;
}`;

export const countSubarraysSumK: AlgorithmDef<In, number> = {
  id: 'count-subarrays-sum-k',
  title: 'Count subarrays with sum k',
  source: tufCredit(265, 'Count subarrays with given sum', 127, [tufPage('count-subarrays-with-given-sum', 'Count subarrays with given sum'), xArticle('x005'), leetcode('subarray-sum-equals-k', 560, 'Subarray Sum Equals K')]),
  family: 'hashing',
  catalogueIds: ['t0265', 'x005'],
  optimalName: 'Prefix sums with a count map',
  approaches: [
    rangeApproach<In>('brute', 'triple', { op: 'sum', goal: 'count' }, {
      args: 'nums, k',
      tgt: 'k',
      fnWhat: countFn,
      name: 'Sum every subarray from scratch',
      idea: 'Try every start and every end, and add up the values in between from scratch each time. Obviously correct, but recomputing each subarray makes it O(n³).',
      reason: 'Three nested loops: n(n + 1)/2 subarrays, each added up element by element, about n³/6 steps; only a few numbers are stored.',
      read,
    }),
    rangeApproach<In>('better', 'double', { op: 'sum', goal: 'count' }, {
      args: 'nums, k',
      tgt: 'k',
      fnWhat: countFn,
      name: 'Running sum from every start',
      idea: 'Fix a start and grow the end one step at a time, adding each new value to a running sum. It drops the innermost loop but still checks all n(n + 1)/2 subarrays: O(n²).',
      reason: 'Two nested loops visit every subarray once, and the running sum makes each visit O(1).',
      read,
    }),
  ],
  fields: FIELDS,
  limits: '1–14 numbers from -20 to 20; k from -99 to 99.',
  parse,
  run({ nums, k }, t) {
    const seen = new Map<number, number>([[0, 1]]);
    let sum = 0;
    let count = 0;
    const pic = (i: number | null, hot: number | null, found: boolean | null): Viz => ({
      kind: 'hash',
      values: nums,
      marks: i === null ? {} : { i },
      highlight: i === null ? [] : [i],
      table: [...seen].map(([key, v]) => ({ key: `sum ${String(key)}`, value: `${String(v)}×` })),
      hot: hot === null ? null : `sum ${String(hot)}`,
      found,
    });
    t.emit('seen', 2, 'The map counts how often each prefix sum has occurred. The empty prefix has sum 0, once.', pic(null, null, null), [['k', k]]);
    t.emit('sum', 3, 'sum = 0: the running prefix sum.', pic(null, null, null), [['k', k], ['sum', sum]]);
    t.emit('count', 4, 'count = 0: subarrays found so far.', pic(null, null, null), [['k', k], ['sum', sum], ['count', count]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('visit', 5, `i = ${String(i)}: consider every subarray that ends here.`, pic(i, null, null), [['i', i], ['sum', sum], ['count', count]]);
      sum += nums[i] ?? 0;
      t.emit('add', 6, `sum = ${String(sum)} (prefix through index ${String(i)}).`, pic(i, null, null), [['i', i], ['sum', sum], ['count', count]]);
      const hits = seen.get(sum - k) ?? 0;
      count += hits;
      t.emit('look', 7, hits > 0 ? `A subarray ending here sums to ${String(k)} whenever an earlier prefix had sum ${String(sum)} − ${String(k)} = ${String(sum - k)}. There were ${String(hits)}: count = ${String(count)}.` : `No earlier prefix had sum ${String(sum - k)}, so no subarray ending here sums to ${String(k)}.`, pic(i, sum - k, hits > 0), [['i', i], ['sum', sum], ['count', count]]);
      seen.set(sum, (seen.get(sum) ?? 0) + 1);
      t.emit('record', 8, `Record this prefix: sum ${String(sum)} has now occurred ${String(seen.get(sum))} time(s).`, pic(i, sum, true), [['i', i], ['sum', sum], ['count', count]]);
    }
    t.emit('done', 10, `${String(count)} subarray(s) sum to ${String(k)}.`, pic(null, null, null), [['count', count]]);
    return count;
  },
  oracle({ nums, k }) {
    let c = 0;
    for (let i = 0; i < nums.length; i++) {
      let s = 0;
      for (let j = i; j < nums.length; j++) {
        s += nums[j] ?? 0;
        if (s === k) c++;
      }
    }
    return c;
  },
  format: (o) => String(o),
  listing: countListing,
  syntaxLines: [9, 11],
  notes: [
    { line: 1, what: 'Declares the function; it counts subarrays whose sum is exactly k.', why: 'Negative numbers are allowed, so a sliding window does not work.', how: 'The array is only read.', choice: 'With only positive numbers, a two-pointer window is O(1) memory; with negatives, prefix sums are needed.', when: 'Counting ranges with a target total.' },
    { line: 2, what: 'Creates the map of prefix-sum counts, with sum 0 seen once.', why: 'The empty prefix lets subarrays that start at index 0 be counted.', how: 'Map from sum to how many prefixes had it.', choice: 'Forgetting `[0, 1]` misses every subarray starting at index 0.', when: 'Every prefix-sum + hash map problem.' },
    { line: 3, what: 'Starts the running prefix sum.', why: 'prefix[i] − prefix[j] is the sum of the elements between.', how: 'Grows with each element.', choice: 'One running value instead of a whole prefix array.', when: 'Range sums from differences.' },
    { line: 4, what: 'Starts the answer at zero.', why: 'Nothing has been counted yet.', how: 'Incremented by line 7.', choice: 'It can grow by more than one per step — many earlier prefixes can match.', when: 'Counting matches.' },
    { line: 5, what: 'Makes each index the end of the subarrays being counted.', why: 'Every subarray has exactly one end index.', how: 'n iterations, constant work each.', choice: 'Fixing the end and looking up starts in the map replaces the inner loop of the brute force.', when: 'Two-sum style lookups over prefixes.' },
    { line: 6, what: 'Extends the prefix sum.', why: 'It is now the sum of nums[0 … i].', how: 'One addition per element.', choice: 'Update before the lookup so the current element is included.', when: 'Maintaining a prefix sum.' },
    { line: 7, what: 'Adds how many earlier prefixes had sum − k.', why: 'Each such prefix starts a subarray ending here with sum k.', how: '`?? 0` when none.', choice: 'This is two-sum on prefix sums: look for the complement.', when: 'Complement lookups.' },
    { line: 8, what: 'Records the current prefix sum.', why: 'Later indices may need it as a starting point.', how: 'Increment its count.', choice: 'Recording after the lookup stops an empty subarray from matching when k = 0.', when: 'Insert after query, to avoid self-matches.' },
    { line: 10, what: 'Returns the count.', why: 'Every end index has been processed.', how: 'A whole number, possibly 0.', choice: 'O(n) instead of the O(n²) brute force used as the oracle.', when: 'End of a prefix-sum scan.' },
  ],
  complexity: { time: 'O(n) on average', space: 'O(n)', reason: 'One pass with one map lookup and one map update per element; the map can hold up to n + 1 distinct prefix sums.' },
  teaching: {
    statement: 'Given a list of whole numbers (negatives allowed) and a target k, count how many contiguous non-empty subarrays add up to exactly k.',
    inputFormat: 'A non-empty list of whole numbers and a whole number k.',
    outputFormat: 'One number: how many subarrays sum to k.',
    intuition: 'The sum of a subarray is the difference of two prefix sums. At each index, ask how many earlier prefix sums equal (current sum − k).',
    bruteForce: 'Add up every subarray from scratch: O(n³). Keeping a running sum for each start brings it to O(n²).',
    optimal: 'Running prefix sum plus a map of how often each prefix sum occurred: O(n) average time, O(n) memory.',
    edgeCases: ['k = 0 with zeros in the list.', 'Negative numbers that make sums repeat.', 'The whole list is the only match.'],
    mistakes: ['Forgetting the initial entry {0: 1}.', 'Recording the prefix before looking it up.', 'Using a sliding window, which fails with negatives.'],
    hints: ['Write the sum of nums[j+1 … i] using prefix sums.', 'Which earlier value are you looking for at index i?'],
    interview: 'Say why a sliding window fails with negatives, then present prefix sums with a hash map as two-sum on prefixes.',
  },
  examples: [
    { name: 'Overlapping matches', raw: { nums: '1, 1, 1', k: '2' }, why: 'Two subarrays: [0..1] and [1..2].' },
    { name: 'Negatives', raw: { nums: '3, 4, -7, 1, 3, 3, 1, -4', k: '7' }, why: 'Negative values make prefix sums repeat, so one lookup can find an earlier match; the answer is 4.' },
    { name: 'k = 0 with zeros', raw: { nums: '0, 0, 5', k: '0' }, why: 'Three subarrays of zeros sum to 0.' },
  ],
  generate,
};

const longestListing = `function solve({ nums, k }) {
  const first = new Map([[0, -1]]);
  let sum = 0;
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    sum += nums[i];
    if (first.has(sum - k)) {
      best = Math.max(best, i - first.get(sum - k));
    }
    if (!first.has(sum)) {
      first.set(sum, i);
    }
  }
  return best;
}`;

export const longestSubarraySumK: AlgorithmDef<In, number> = {
  id: 'longest-subarray-sum-k',
  title: 'Longest subarray with sum k',
  source: tufCredit(178, 'Longest subarray with sum K', 125, [tufPage('longest-subarray-with-sum-k', 'Longest subarray with sum K'), leetcode('maximum-size-subarray-sum-equals-k', 325, 'Maximum Size Subarray Sum Equals k'), doocs(325, 'Maximum Size Subarray Sum Equals k')]),
  family: 'hashing',
  catalogueIds: ['t0178'],
  optimalName: 'Prefix sums with a first-seen map',
  approaches: [
    rangeApproach<In>('brute', 'triple', { op: 'sum', goal: 'longest' }, {
      args: 'nums, k',
      tgt: 'k',
      fnWhat: longestFn,
      name: 'Sum every subarray from scratch',
      idea: 'Try every start and every end, add up the values in between from scratch, and keep the longest subarray whose sum is k. Obviously correct, but O(n³).',
      reason: 'Three nested loops: n(n + 1)/2 subarrays, each added up element by element, about n³/6 steps; only a few numbers are stored.',
      read,
    }),
    rangeApproach<In>('better', 'double', { op: 'sum', goal: 'longest' }, {
      args: 'nums, k',
      tgt: 'k',
      fnWhat: longestFn,
      name: 'Running sum from every start',
      idea: 'Fix a start and grow the end one step at a time with a running sum, keeping the longest stretch that reaches k. It drops the innermost loop but is still O(n²).',
      reason: 'Two nested loops visit every subarray once, and the running sum makes each visit O(1).',
      read,
    }),
  ],
  fields: FIELDS,
  limits: '1–14 numbers from -20 to 20; k from -99 to 99.',
  parse,
  run({ nums, k }, t) {
    const first = new Map<number, number>([[0, -1]]);
    let sum = 0;
    let best = 0;
    let span: [number, number] | null = null;
    const pic = (i: number | null, hot: number | null, found: boolean | null): Viz => ({
      kind: 'hash',
      values: nums,
      marks: i === null ? {} : { i },
      highlight: span === null ? (i === null ? [] : [i]) : Array.from({ length: span[1] - span[0] + 1 }, (_, x) => (span?.[0] ?? 0) + x),
      table: [...first].map(([key, v]) => ({ key: `sum ${String(key)}`, value: `first at ${String(v)}` })),
      hot: hot === null ? null : `sum ${String(hot)}`,
      found,
    });
    t.emit('first', 2, 'The map remembers where each prefix sum first occurred. Sum 0 occurs "before index 0", at −1.', pic(null, null, null), [['k', k]]);
    t.emit('sum', 3, 'sum = 0: the running prefix sum.', pic(null, null, null), [['k', k], ['sum', sum]]);
    t.emit('best', 4, 'best = 0: no subarray found yet.', pic(null, null, null), [['k', k], ['sum', sum], ['best', best]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('visit', 5, `i = ${String(i)}: find the longest subarray ending here with sum ${String(k)}.`, pic(i, null, null), [['i', i], ['sum', sum], ['best', best]]);
      sum += nums[i] ?? 0;
      t.emit('add', 6, `sum = ${String(sum)} (prefix through index ${String(i)}).`, pic(i, null, null), [['i', i], ['sum', sum], ['best', best]]);
      const j = first.get(sum - k);
      t.emit('look', 7, j === undefined ? `No prefix with sum ${String(sum - k)} so far: no subarray ending here sums to ${String(k)}.` : `A prefix with sum ${String(sum - k)} first ended at index ${String(j)}, so indices ${String(j + 1)}…${String(i)} sum to ${String(k)}.`, pic(i, sum - k, j !== undefined), [['i', i], ['sum', sum], ['best', best]]);
      if (j !== undefined) {
        if (i - j > best) {
          best = i - j;
          span = [j + 1, i];
        }
        t.emit('measure', 8, `That subarray has length ${String(i - j)}; best = ${String(best)}.`, pic(i, sum - k, true), [['i', i], ['sum', sum], ['best', best]]);
      }
      const isNew = !first.has(sum);
      t.emit('new?', 10, isNew ? `Sum ${String(sum)} has not been seen before.` : `Sum ${String(sum)} was first seen at index ${String(first.get(sum))}; keep that earlier index — it gives longer subarrays.`, pic(i, sum, !isNew), [['i', i], ['sum', sum], ['best', best]]);
      if (isNew) {
        first.set(sum, i);
        t.emit('record', 11, `Record sum ${String(sum)} first at index ${String(i)}.`, pic(i, sum, true), [['i', i], ['sum', sum], ['best', best]]);
      }
    }
    t.emit('done', 14, best === 0 ? `No subarray sums to ${String(k)}: 0.` : `The longest subarray summing to ${String(k)} has length ${String(best)}.`, pic(null, null, null), [['best', best]]);
    return best;
  },
  oracle({ nums, k }) {
    let best = 0;
    for (let i = 0; i < nums.length; i++) {
      let s = 0;
      for (let j = i; j < nums.length; j++) {
        s += nums[j] ?? 0;
        if (s === k) best = Math.max(best, j - i + 1);
      }
    }
    return best;
  },
  format: (o) => String(o),
  listing: longestListing,
  syntaxLines: [9, 12, 13, 15],
  notes: [
    { line: 1, what: 'Declares the function; it finds the longest subarray summing to k.', why: 'Negatives are allowed, so window shrinking cannot be used.', how: 'The array is only read.', choice: 'For non-negative numbers only, a sliding window solves it in O(1) memory.', when: 'Longest range with a target total.' },
    { line: 2, what: 'Map from prefix sum to the first index where it occurred; sum 0 at −1.', why: 'The earliest start gives the longest subarray.', how: '−1 means "before the array", so a prefix that is itself k has length i + 1.', choice: 'Store the first index, not a count — the opposite of the counting problem.', when: 'Longest-range problems over prefix sums.' },
    { line: 3, what: 'Starts the running prefix sum.', why: 'Differences of prefix sums are subarray sums.', how: 'Grows with each element.', choice: 'One value instead of a prefix array.', when: 'Range sums from differences.' },
    { line: 4, what: 'Starts the best length at 0.', why: 'No subarray may sum to k; 0 means none.', how: 'It only ever increases.', choice: 'Return −1 for none if the problem asks for that.', when: 'Maximum length with "none" possible.' },
    { line: 5, what: 'Makes each index the end of the subarray.', why: 'The longest subarray ends somewhere.', how: 'n iterations, constant work each.', choice: 'Fixing the end and looking up the best start in the map.', when: 'Lookups over earlier prefix sums.' },
    { line: 6, what: 'Extends the prefix sum.', why: 'Now the sum of nums[0 … i].', how: 'One addition per element.', choice: 'Before the lookup, so the element is included.', when: 'Maintaining a prefix sum.' },
    { line: 7, what: 'Checks whether an earlier prefix had sum − k.', why: 'Then the elements after it, through i, sum to k.', how: 'One map lookup for sum − k.', choice: 'Complement lookup, as in two-sum.', when: 'Complement lookups.' },
    { line: 8, what: 'Measures that subarray and keeps the longest.', why: 'Its length is i minus the earliest such prefix end.', how: '`i - first.get(sum - k)`.', choice: 'Earliest index → longest subarray for this end.', when: 'Updating a best length.' },
    { line: 10, what: 'Checks whether this prefix sum is new.', why: 'Only the first occurrence is worth keeping.', how: 'A later index would only give shorter subarrays.', choice: 'Overwriting with the latest index is the classic bug that finds shorter answers.', when: 'Keep-the-earliest maps.' },
    { line: 11, what: 'Records where this sum first occurred.', why: 'Later ends may start their subarray right after it.', how: 'One map insert of sum → i.', choice: 'Done after the lookup, so a subarray is never empty.', when: 'Insert after query.' },
    { line: 14, what: 'Returns the best length.', why: 'Every end index has been tried with its earliest matching start.', how: 'A length, 0 if none.', choice: 'Track the start and end too if the subarray is wanted.', when: 'End of a prefix-sum scan.' },
  ],
  complexity: { time: 'O(n) on average', space: 'O(n)', reason: 'One pass with at most two map lookups and one insert per element; the map holds up to n + 1 prefix sums.' },
  teaching: {
    statement: 'Given a list of whole numbers (negatives allowed) and a target k, return the length of the longest contiguous subarray whose elements add up to exactly k, or 0 if there is none.',
    inputFormat: 'A non-empty list of whole numbers and a whole number k.',
    outputFormat: 'One number: the longest length, or 0.',
    intuition: 'A subarray summing to k sits between two prefix sums that differ by k. For the longest one ending at i, use the earliest prefix with sum (current − k).',
    bruteForce: 'Add up every subarray from scratch and keep the longest with sum k: O(n³). A running sum for each start brings it to O(n²).',
    optimal: 'Prefix sums with a map from sum to first index: O(n) average time, O(n) memory.',
    edgeCases: ['No subarray sums to k → 0.', 'The whole list sums to k.', 'Zeros that extend a match.'],
    mistakes: ['Overwriting the map with later indices.', 'Forgetting {0: −1}.', 'Using a sliding window with negatives.'],
    hints: ['Which start index gives the longest subarray ending at i?', 'What should the map remember: the first or the last index of a sum?'],
    interview: 'Contrast with the counting version: same prefix-sum idea, different map contents.',
  },
  examples: [
    { name: 'Negatives', raw: { nums: '10, 5, 2, 7, 1, -10', k: '15' }, why: 'The longest is the whole list: length 6.' },
    { name: 'Prefix itself', raw: { nums: '1, 2, 3', k: '3' }, why: '[1, 2] (length 2) beats [3]; needs the {0: −1} entry.' },
    { name: 'Repeated sums', raw: { nums: '2, 0, 0, 3', k: '3' }, why: 'Zeros make sum 2 repeat; keeping the first index gives [0, 0, 3], length 3.' },
    { name: 'No match', raw: { nums: '4, 4', k: '5' }, why: 'No subarray adds up to 5, so the answer is 0.' },
  ],
  generate,
};
