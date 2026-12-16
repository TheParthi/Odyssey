import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_LEN = 10;
const LO = -100000;
const HI = 100000;

const header = solveNote(
  'returns every value that occurs exactly once in nums, in the order those values appear',
  'nums',
  'A plain function fits: one list goes in and one list comes out.',
  'Spotting one-off entries: a reading taken only once, an id that has no partner record.',
);

export const findAllNonRepeatingElementsInArray = problem<In, number[]>({
  id: 'find-all-non-repeating-elements-in-array',
  title: 'Find All Non-Repeating Elements in Array',
  source: restCredit(753, 'Find All Non-Repeating Elements in Array', [tufPage('find-all-non-repeating-elements', 'Find All Non-Repeating Elements')]),
  family: 'hashing',
  catalogueIds: ['t0753'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `0 to ${S(MAX_LEN)} whole numbers from ${S(LO)} to ${S(HI)}, separated by commas. Leave it empty for an empty list.` }],
  limits: `0–${S(MAX_LEN)} numbers, each from ${S(LO)} to ${S(HI)}. (The original allows up to 10⁶ numbers; ten keeps every comparison visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 0, max: MAX_LEN, lo: LO, hi: HI });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    return nums.filter((x) => nums.indexOf(x) === nums.lastIndexOf(x));
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const i = typeof v['i'] === 'number' && v['i'] < input.nums.length ? v['i'] : null;
    if (v['freq'] instanceof Map) {
      const freq = v['freq'] as Map<number, number>;
      const hot = i === null ? null : S(input.nums[i]);
      return hashViz(input.nums, freq, i, hot, i === null ? null : freq.has(input.nums[i] ?? 0));
    }
    const marks: Record<string, number> = {};
    if (i !== null) marks['i'] = i;
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Count each value by rescanning',
    idea: 'For every position, walk the whole list again and count how many entries equal it. A count of exactly one means the value never repeats, so it goes into the answer. Simple, but every entry costs a full pass.',
    watch: ['i', 'j', 'count', 'out'],
    listing: `function solve({ nums }) {
  const out = [];
  for (let i = 0; i < nums.length; i++) {
    let count = 0;
    for (let j = 0; j < nums.length; j++) {
      if (nums[j] === nums[i]) {
        count++;
      }
    }
    if (count === 1) {
      out.push(nums[i]);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the answer list out empty.', 'Values are added one by one as they prove to be single.', 'An empty array literal, filled with push later.', 'Filtering nums in one call hides the counting this version is about.', 'Collecting results from a scan.'),
      N(3, 'Picks the entry at position i to test.', 'Every entry might be a single value, so each one gets checked.', 'i runs over every index from 0 to the last.', 'Testing distinct values only would need a record of which were tested.', 'The outer loop of a compare-with-everyone search.'),
      N(4, 'Resets the counter for the value at i.', 'Each tested value needs its own fresh count.', 'count starts at 0 and the inner loop raises it.', 'Stopping at the second match would be faster; this keeps the full count for clarity.', 'Counting matches inside a nested loop.'),
      N(5, 'Walks over the whole list with j.', 'A copy can sit before or after i, so every position must be looked at.', 'j runs from 0 to the last index, including i itself.', 'Starting j at i + 1 would miss copies that came earlier.', 'The inner loop of an all-pairs comparison.'),
      N(6, 'Checks whether the entry at j equals the value at i.', 'Only equal entries add to the count.', 'A strict equality test between two numbers.', 'Loose == would also work for numbers, but === is the safe habit.', 'Testing a candidate match.'),
      N(7, 'Adds one to the count of this value.', 'Another copy (or the entry itself) was found.', 'The ++ operator raises count by one.', 'Building a full frequency table would remember counts across entries.', 'Tallying matches.'),
      N(10, 'Checks whether the value occurred exactly once.', 'The count includes the entry itself, so 1 means no other copy exists.', 'A single comparison with 1.', 'Checking count < 2 says the same thing.', 'Deciding membership from a tally.'),
      N(11, 'Adds the single value to the answer.', 'It has no copy anywhere in the list.', 'push appends it, keeping the order of the original list.', 'Pushing the index instead would answer a different question.', 'Recording a confirmed result.'),
      N(14, 'Returns the list of single values.', 'Every position has been tested.', 'The values come out in the order they sit in nums.', 'Sorting here would give another valid order; this one keeps the list order.', 'The end of an exhaustive scan.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n entries triggers a full pass of n steps; only a counter is kept besides the answer.' },
  },
  optimal: {
    name: 'Count once in a hash map, then pick the ones',
    idea: 'First pass: count every value in a map from value to how many times it appears. Second pass: walk the list again and keep each value whose count is 1. Two linear passes replace the nested loops.',
    watch: ['i', 'freq', 'out'],
    listing: `function solve({ nums }) {
  const freq = new Map();
  for (let i = 0; i < nums.length; i++) {
    freq.set(nums[i], (freq.get(nums[i]) ?? 0) + 1);
  }
  const out = [];
  for (let i = 0; i < nums.length; i++) {
    if (freq.get(nums[i]) === 1) {
      out.push(nums[i]);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates an empty map from value to count.', 'Looking up a value in a map takes about constant time, unlike rescanning the list.', 'A JavaScript Map keeps any number, negative ones too, as a key.', 'An array indexed by value would need an offset for negatives and space for the whole range.', 'Any counting problem over arbitrary values.'),
      N(3, 'Walks over every position once to count.', 'All counts must be complete before any value can be judged.', 'i runs from 0 to the last index.', 'A for...of loop over the values would do the same counting.', 'The counting pass of a two-pass method.'),
      N(4, 'Raises the count stored for this value by one.', 'After the pass, each key holds how often its value appears.', 'get returns undefined for a new key, so ?? 0 starts it at zero before adding one.', 'Checking has first and then setting is the same in two lines.', 'Building a frequency table.'),
      N(6, 'Starts the answer list out empty.', 'Single values will be added in list order.', 'An empty array literal.', 'Reading the map\'s keys instead would also list each value once, in first-seen order.', 'Collecting results after a counting pass.'),
      N(7, 'Walks over the list a second time.', 'Going through nums again keeps the answer in the original order.', 'i runs from 0 to the last index.', 'Looping over the map entries gives the same order here, since a Map keeps insertion order.', 'The reporting pass of a two-pass method.'),
      N(8, 'Checks whether this value was counted exactly once.', 'Count 1 means no other copy exists anywhere in the list.', 'A map lookup and one comparison.', 'Comparing with < 2 says the same thing.', 'Filtering by a precomputed tally.'),
      N(9, 'Adds the single value to the answer.', 'Its count shows it never repeats.', 'push appends it at the end.', 'Collecting indices instead would answer "where", not "which".', 'Recording a confirmed result.'),
      N(12, 'Returns the single values.', 'Both passes are done.', 'The values come out in the order they appear in nums.', 'Returning the map would leave the filtering to the caller.', 'The end of a counting solution.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes of n steps each, with constant-time map work per step; the map can hold up to n distinct keys.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers, possibly empty and possibly with negative values. Return every value that appears in the list exactly once. Values that show up two or more times are left out completely. In Odyssey the answer keeps the order in which those values appear in the list.',
    inputFormat: 'nums: a list of whole numbers from -100000 to 100000; it may be empty.',
    outputFormat: 'A list of the values that occur exactly once, in list order; an empty list when there are none.',
    intuition: 'Whether a value repeats depends on the whole list, not on its neighbours. Counting every value first turns that global question into a quick lookup per entry.',
    bruteForce: 'For each entry, rescan the whole list and count its copies; keep it if the count is 1. O(n²) time, O(1) extra memory.',
    optimal: 'Count all values in a hash map in one pass, then walk the list again and keep the values whose count is 1. O(n) time, O(n) memory.',
    edgeCases: ['An empty list → the answer is an empty list.', 'Every value repeats → the answer is empty.', 'A value that appears three times is still a repeat and is left out.', 'Negative values work as map keys just like positive ones.'],
    mistakes: ['Starting the inner scan at i + 1, which misses copies that came earlier.', 'Keeping a value the first time it is seen, before knowing whether a later copy exists.', 'Using an array indexed by value without handling negative numbers.'],
    hints: ['Can you decide that a value is single by looking only at the entries before it?', 'What if you knew how many times each value appears before deciding anything?'],
    interview: 'Ask whether order matters and whether the list may be empty. Give the O(n²) rescan, then the two-pass hash count. If memory is tight, sorting a copy and checking neighbours gives O(n log n) time with little extra space, but loses the original order.',
  },
  examples: [
    { name: 'Mixed singles and repeats', raw: { nums: '7, -3, 7, 12, 5, -3, 9' }, why: '7 and -3 repeat, so only 12, 5 and 9 remain, in list order.' },
    { name: 'Empty list', raw: { nums: '' }, why: 'The constraints allow length 0; the answer is an empty list.' },
    { name: 'Everything repeats', raw: { nums: '4, 4, 8, 8, 8' }, why: 'No value is single, so the answer is empty even though 8 appears an odd number of times.' },
    { name: 'Both ends of the range', raw: { nums: '-100000, 100000' }, why: 'The range limits, each appearing once, are both kept.' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, MAX_LEN);
    const span = rand() < 0.7 ? 6 : HI;
    const nums = Array.from({ length: n }, () => randInt(rand, -span, span));
    return { nums: nums.join(', ') };
  },
});
