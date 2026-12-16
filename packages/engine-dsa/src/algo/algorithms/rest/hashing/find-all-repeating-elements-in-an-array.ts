import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_LEN = 10;
const LIMIT = 1000000000;

const header = solveNote(
  'returns each value that occurs more than once in nums, listed once, in the order of its first appearance',
  'nums',
  'A plain function fits: one list goes in and one list comes out.',
  'Finding duplicates: ids entered twice, repeated orders, values that collide.',
);

export const findAllRepeatingElementsInAnArray = problem<In, number[]>({
  id: 'find-all-repeating-elements-in-an-array',
  title: 'Find All Repeating Elements in an Array',
  source: restCredit(760, 'Find All Repeating Elements in an Array', [tufPage('find-all-repeating-elements-in-an-array', 'Find All Repeating Elements in an Array')]),
  family: 'hashing',
  catalogueIds: ['t0760'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `1 to ${S(MAX_LEN)} whole numbers from -${S(LIMIT)} to ${S(LIMIT)}, separated by commas.` }],
  limits: `1–${S(MAX_LEN)} numbers, each from -10⁹ to 10⁹. (The original allows up to 10⁵ numbers; ten keeps every comparison visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_LEN, lo: -LIMIT, hi: LIMIT });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    return nums.filter((x, i) => nums.indexOf(x) === i && nums.lastIndexOf(x) !== i);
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
    idea: 'For every position, walk the whole list and count the entries equal to it. If the count is above one and the value is not in the answer yet, add it. Every entry costs a full pass, so the work grows with the square of the length.',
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
    if (count > 1 && !out.includes(nums[i])) {
      out.push(nums[i]);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the answer list out empty.', 'Repeated values are added one at a time as they are confirmed.', 'An empty array literal, filled with push.', 'A Set would refuse duplicates by itself, but hides the check.', 'Collecting results from a scan.'),
      N(3, 'Picks the entry at position i to test.', 'Any entry might belong to a repeated value.', 'i runs over every index from 0 to the last.', 'Testing distinct values only would need a record of what was tested.', 'The outer loop of a compare-with-everyone search.'),
      N(4, 'Resets the counter for the value at i.', 'Each tested value gets its own fresh count.', 'count starts at 0 and the inner loop raises it.', 'Stopping at the second match would save time; the full count is kept for clarity.', 'Counting matches inside a nested loop.'),
      N(5, 'Walks over the whole list with j.', 'Copies can sit anywhere, before or after i.', 'j runs from 0 to the last index, including i itself.', 'Starting j at i + 1 would still find a repeat, but the counts would differ by position.', 'The inner loop of an all-pairs comparison.'),
      N(6, 'Checks whether the entry at j equals the value at i.', 'Only equal entries add to the count.', 'A strict equality test between two numbers.', 'Loose == would also work for numbers, but === is the safe habit.', 'Testing a candidate match.'),
      N(7, 'Adds one to the count of this value.', 'Another copy (or the entry itself) has been found.', 'The ++ operator raises count by one.', 'A frequency table would remember counts between entries instead.', 'Tallying matches.'),
      N(10, 'Checks for a repeat that is not listed yet.', 'A value seen twice or more belongs in the answer, but only once.', 'count > 1 tests the repeat; includes searches the answer so far.', 'includes is itself a scan; a Set of reported values would make that check constant time.', 'Reporting each duplicate exactly once.'),
      N(11, 'Adds the repeated value to the answer.', 'It occurs more than once and was not reported before.', 'push appends it, so values come out in first-appearance order.', 'Pushing every copy would list a value several times.', 'Recording a confirmed result.'),
      N(14, 'Returns the repeated values.', 'Every position has been tested.', 'Each repeated value appears once, ordered by where it first occurs.', 'Sorting would be another valid order; this keeps list order.', 'The end of an exhaustive scan.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n entries starts a full pass of n steps; apart from the answer only a counter is kept.' },
  },
  optimal: {
    name: 'Count in a hash map, report each repeat once',
    idea: 'First pass: count every value in a map. Second pass: walk the list; when a value\'s count is above one, report it and set its count to 0 so its later copies are skipped. Two linear passes, no nested loop.',
    watch: ['i', 'freq', 'out'],
    listing: `function solve({ nums }) {
  const freq = new Map();
  for (let i = 0; i < nums.length; i++) {
    freq.set(nums[i], (freq.get(nums[i]) ?? 0) + 1);
  }
  const out = [];
  for (let i = 0; i < nums.length; i++) {
    if (freq.get(nums[i]) > 1) {
      out.push(nums[i]);
      freq.set(nums[i], 0);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates an empty map from value to count.', 'A map lookup takes about constant time, so no rescanning is needed.', 'A JavaScript Map accepts any number, including large and negative ones, as a key.', 'An array indexed by value is impossible here: values reach a billion in both directions.', 'Counting over a wide value range.'),
      N(3, 'Walks over every position once to count.', 'All counts must be known before deciding what repeats.', 'i runs from 0 to the last index.', 'A for...of loop over the values would do the same.', 'The counting pass of a two-pass method.'),
      N(4, 'Raises the count stored for this value by one.', 'After the pass each key holds how often its value occurs.', 'get gives undefined for a new key, so ?? 0 starts it at zero before adding one.', 'Checking has before setting does the same in more lines.', 'Building a frequency table.'),
      N(6, 'Starts the answer list out empty.', 'Repeats will be added in first-appearance order.', 'An empty array literal.', 'Walking the map\'s entries would give the same order, since a Map keeps insertion order.', 'Collecting results after counting.'),
      N(7, 'Walks over the list a second time.', 'Visiting values in list order fixes the order of the answer.', 'i runs from 0 to the last index.', 'Iterating over freq directly also works and visits each value once.', 'The reporting pass of a two-pass method.'),
      N(8, 'Checks whether this value still has a count above one.', 'Above one means it repeats and has not been reported yet.', 'A map lookup and one comparison.', 'A separate Set of reported values would avoid changing the counts.', 'Filtering by a precomputed tally.'),
      N(9, 'Adds the repeated value to the answer.', 'This is its first appearance in the second pass.', 'push appends it at the end.', 'Pushing the count too would answer "how often" as well.', 'Recording a confirmed result.'),
      N(10, 'Sets the value\'s count to 0.', 'Its later copies must not be reported again.', 'Overwriting the count makes the check on line 8 false for them.', 'Deleting the key works too, since get then returns undefined, which is not > 1.', 'Marking an item as handled inside a lookup table.'),
      N(13, 'Returns the repeated values.', 'Both passes are done.', 'Each repeated value appears once, ordered by its first position.', 'Returning the map would leave the filtering to the caller.', 'The end of a counting solution.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes of n steps with constant-time map work per step; the map holds up to n distinct values.' },
  },
  teaching: {
    statement: 'You are given a non-empty list of whole numbers, which may be negative or very large. Return every value that occurs at least twice. Each such value is listed only once, however many copies it has. In Odyssey the answer lists the values in the order of their first appearance.',
    inputFormat: 'nums: a list of 1 or more whole numbers, each from -10⁹ to 10⁹.',
    outputFormat: 'A list of the values that occur two or more times, each once, in first-appearance order; empty if nothing repeats.',
    intuition: 'Whether a value repeats is a question about the whole list. Counting every value first makes the answer a lookup per value; the only care needed is to report each repeated value once.',
    bruteForce: 'For each entry, count its copies with a full rescan; add it when the count is above one and it is not listed yet. O(n²) time.',
    optimal: 'Count values in a hash map, then walk the list and report a value whose count is above one, zeroing its count so later copies are skipped. O(n) time, O(n) memory.',
    edgeCases: ['A single number → nothing can repeat: empty answer.', 'A value with three or more copies is listed only once.', 'Negative values and values near ±10⁹ are ordinary map keys.', 'All entries equal → the answer is that one value.'],
    mistakes: ['Listing a value once for every extra copy instead of once in total.', 'Using an array indexed by value, which cannot cover -10⁹ to 10⁹.', 'Summing or multiplying values in a fixed-size integer type, which can overflow near 10⁹.'],
    hints: ['What do you need to know about a value before you can say it repeats?', 'Once a repeated value is reported, how can you stop its later copies from being reported again?'],
    interview: 'Ask whether each duplicate should be listed once and whether order matters. Give the O(n²) rescan, then the hash count. Mention that sorting a copy and comparing neighbours is O(n log n) with little extra memory, and that the in-place index-marking trick only works when values lie in 1..n.',
  },
  examples: [
    { name: 'Repeats scattered through the list', raw: { nums: '15, -2, 8, 15, 3, -2, 15' }, why: '15 has three copies and -2 two; each is listed once, 15 first because it appears first.' },
    { name: 'Single number', raw: { nums: '42' }, why: 'The smallest input: nothing can repeat, so the answer is empty.' },
    { name: 'No repeats at all', raw: { nums: '6, 1, 9, 4' }, why: 'All counts are 1, so the reporting pass adds nothing.' },
    { name: 'Values near the limits', raw: { nums: '-1000000000, 999999999, -1000000000, 999999999' }, why: 'Huge and negative values work as map keys; both repeat.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const span = rand() < 0.75 ? 5 : LIMIT;
    const nums = Array.from({ length: n }, () => randInt(rand, -span, span));
    return { nums: nums.join(', ') };
  },
});
