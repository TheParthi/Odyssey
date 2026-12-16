import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, page, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly arr: number[];
  readonly k: number;
}

const header = solveNote(
  'returns true when some value repeats at two positions no more than k apart',
  'arr and k',
  'A plain function is enough: the array is read once and a yes/no comes back.',
  'Spotting a repeat inside a short window: the same card swiped twice within k transactions.',
);

export const nearbyDuplicate = problem<In, boolean>({
  id: 'nearby-duplicate',
  title: 'Nearby Duplicate',
  source: restCredit(1459, 'Nearby Duplicate', [tufPage('nearby-duplicate', 'Nearby Duplicate'), page('TakeUForward article: "Contains Duplicate II" (the same problem, LeetCode 219; answers true/false)', 'https://takeuforward.org/blogs/data-structure-and-algorithm/contains-duplicate-ii')]),
  family: 'hashing',
  catalogueIds: ['t1459', 'x004'],
  fields: [
    { name: 'arr', label: 'Array', hint: 'Whole numbers from -1000 to 1000, separated by commas. 1 to 10 of them.' },
    { name: 'k', label: 'Distance k', hint: 'A whole number from 0 to 12: the largest gap between the two positions that still counts.' },
  ],
  limits: '1–10 numbers, each -1000 to 1000; k from 0 to 12. (The original allows up to 100,000 numbers from -10^9 to 10^9 and k up to 100,000; ten values keep every pair visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: 10, lo: -1000, hi: 1000 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 0, 12);
    if (!k.ok) return k;
    return { ok: true, input: { arr: a.input, k: k.input } };
  },
  oracle({ arr, k }) {
    return arr.some((x, i) => arr.slice(i + 1, i + 1 + k).includes(x));
  },
  format: (o) => (o ? 'YES' : 'NO'),
  pic(v, input) {
    const i = typeof v['i'] === 'number' && v['i'] < input.arr.length ? v['i'] : null;
    if (v['last'] instanceof Map) {
      const last = v['last'] as Map<number, number>;
      const key = i === null ? null : (input.arr[i] ?? null);
      return hashViz(input.arr, last, i, key === null ? null : S(key), key === null ? null : last.has(key));
    }
    const marks: Record<string, number> = {};
    if (i !== null) marks['i'] = i;
    if (typeof v['j'] === 'number' && v['j'] < input.arr.length) marks['j'] = v['j'];
    return arrayViz(input.arr, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Check every pair of positions',
    idea: 'Look at every pair of positions i < j. If they hold the same value and j - i is at most k, the answer is yes. Simple to trust, but n values make about n²/2 pairs to look at.',
    watch: ['i', 'j'],
    listing: `function solve({ arr, k }) {
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[i] === arr[j] && j - i <= k) {
        return true;
      }
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Picks the earlier position of a pair, i.', 'Any position could be the first half of a close repeat.', 'i runs over every index from 0 to the last one.', 'Limiting i would need knowing where repeats are, which is the question.', 'The outer loop of an all-pairs search.'),
      N(3, 'Picks the later position of the pair, j, after i.', 'Starting after i looks at each pair once and never pairs a position with itself.', 'j runs from i + 1 up to the last index.', 'Stopping j at i + k would skip far pairs early; this plain version checks them all.', 'Enumerating unordered pairs of positions.'),
      N(4, 'Checks that both positions hold the same value and are at most k apart.', 'Both conditions are needed: equal values, and a gap that is small enough.', 'The values are compared first; && skips the gap test when they differ.', 'Using j - i < k would wrongly refuse a gap of exactly k.', 'Filtering pairs by two conditions at once.'),
      N(5, 'Answers yes as soon as one close repeat is found.', 'One pair is enough; the question is whether any exists.', 'return leaves both loops immediately with true.', 'Counting all close pairs would answer a different question.', 'Early exit from an existence search.'),
      N(9, 'Answers no after every pair failed.', 'No pair of equal values sat within k positions of each other.', 'Reached only when the loops finish without returning.', 'Returning a flag variable set inside the loop does the same with more code.', 'The fallback of an existence search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'The two loops look at up to n(n - 1)/2 pairs; nothing but two indices is stored.' },
  },
  optimal: {
    name: 'Remember the latest position of each value',
    idea: 'Walk left to right with a map from value to the last index it was seen at. When the current value is already in the map, the nearest earlier copy is that stored index; if it is within k, answer yes. Otherwise overwrite it with the current index, since a later copy can only be closer to this one.',
    watch: ['i', 'last'],
    listing: `function solve({ arr, k }) {
  const last = new Map();
  for (let i = 0; i < arr.length; i++) {
    if (last.has(arr[i]) && i - last.get(arr[i]) <= k) {
      return true;
    }
    last.set(arr[i], i);
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Creates an empty map from value to the latest index it appeared at.', 'Only the nearest earlier copy of a value can make the closest pair with the current one.', 'A Map gives constant-time lookups by value, negatives included.', 'A plain object would turn the numbers into string keys; a Set of the last k values also works.', 'Remembering the last occurrence of each key.'),
      N(3, 'Visits each position i from left to right.', 'Every pair is checked when its later position is reached.', 'i runs from 0 to the last index.', 'A second pass is not needed, because earlier copies are already in the map.', 'A single scan with remembered state.'),
      N(4, 'Checks whether this value was seen before and its latest copy is within k.', 'The latest copy is the closest earlier one, so if it is too far, all older copies are too.', 'has() runs first so get() is only read when the value exists.', 'Storing every index of each value and searching them would cost more for no gain.', 'Looking up a remembered position and testing the gap.'),
      N(5, 'Answers yes because a close repeat was found.', 'One close pair settles the question.', 'return stops the scan at once with true.', 'Carrying on to the end would only waste time.', 'Early exit from an existence search.'),
      N(7, 'Records i as the latest position of this value.', 'A later copy will be closer to i than to any older copy.', 'set() overwrites the old index for this value.', 'Keeping the oldest index instead would miss pairs like 1, 0, 1, 1 with k = 1.', 'Updating remembered state after using it.'),
      N(9, 'Answers no once the scan ends without a close repeat.', 'Every position was compared with the nearest earlier copy of its value.', 'Reached only when the loop finishes.', 'A flag variable would do the same with an extra line.', 'The fallback of an existence search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each of the n values costs one map lookup and one write; the map can hold up to n different values.' },
  },
  teaching: {
    statement: 'Given an array of whole numbers and a number k, decide whether the same value appears at two different positions whose distance (the difference of their indices) is k or less. Answer YES or NO.',
    inputFormat: 'arr: a list of whole numbers (may be negative). k: a whole number, 0 or more.',
    outputFormat: 'YES if such a pair exists, otherwise NO.',
    intuition: 'For the value at position i, the only earlier copy worth checking is the most recent one: it is the closest. So remember, for each value, the last index it was seen at, and compare with that.',
    bruteForce: 'Check every pair i < j for equal values with j - i ≤ k: O(n²) time, O(1) memory.',
    optimal: 'One pass with a map from value to its latest index: O(n) time, O(n) memory.',
    edgeCases: ['A single value → no pair exists: NO.', 'k = 0 → two different positions are always at least 1 apart, so the answer is always NO.', 'A gap of exactly k counts (YES).', 'Negative values are ordinary map keys.', 'With n and k up to 100,000 the pair check is too slow.'],
    mistakes: ['Using < k instead of ≤ k.', 'Keeping the first index of a value instead of the latest one, which misses closer later pairs.', 'Writing the current index into the map before checking, so the value always finds itself at gap 0.'],
    hints: ['When you reach a value, which earlier copy of it is the closest?', 'What do you need to remember for each value to answer that in one step?'],
    interview: 'Confirm whether the gap limit is inclusive and what k = 0 means. Give the pair check, then the last-seen map; mention the variant that keeps a set of only the last k values, which bounds memory by k.',
  },
  examples: [
    { name: 'Repeat exactly k apart', raw: { arr: '5, 8, 2, 5, 9', k: '3' }, why: 'The two 5s sit at positions 0 and 3, a gap of exactly k, which counts: YES.' },
    { name: 'Repeat too far away', raw: { arr: '5, 8, 2, 5, 9', k: '2' }, why: 'The only repeat is 3 apart, more than k: NO.' },
    { name: 'Latest copy matters', raw: { arr: '-4, 6, -4, -4', k: '1' }, why: 'The second -4 is 2 from the first (too far), but it becomes the latest copy and the third -4 is 1 from it: YES.' },
    { name: 'k = 0', raw: { arr: '7, 7', k: '0' }, why: 'Different positions are at least 1 apart, so even adjacent equal values fail: NO.' },
    { name: 'Single value', raw: { arr: '3', k: '4' }, why: 'The smallest input: there is no pair at all: NO.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.6 ? 4 : 1000;
    const arr = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { arr: arr.join(', '), k: S(randInt(rand, 0, rand() < 0.7 ? 4 : 12)) };
  },
});
