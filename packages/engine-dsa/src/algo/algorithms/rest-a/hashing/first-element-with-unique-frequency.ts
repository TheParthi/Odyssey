import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const MAX = 10;

const header = solveNote(
  'returns the leftmost value whose number of copies no other distinct value shares, or -1',
  'nums',
  'A plain function over one array; the counting tables live inside it.',
  'Spotting the one item whose popularity is unlike any other, such as a product sold a unique number of times.',
);

export const firstElementWithUniqueFrequency = problem<In, number>({
  id: 'first-element-with-unique-frequency',
  title: 'First Element with Unique Frequency',
  source: restCredit(1289, 'First Element with Unique Frequency', [
    tufPage('first-element-with-unique-frequency', 'First Element with Unique Frequency'),
  ]),
  family: 'hashing',
  catalogueIds: ['t1289'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from 1 to 99, separated by commas. 1 to ${S(MAX)} of them.` }],
  limits: `1–${S(MAX)} numbers, each 1–99. (The original allows 100,000 numbers up to 100,000; ten keeps every count readable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: 1, hi: 99 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const sorted = [...nums].sort((x, y) => x - y);
    const runs: Array<[number, number]> = [];
    for (const x of sorted) {
      const lastRun = runs[runs.length - 1];
      if (lastRun !== undefined && lastRun[0] === x) lastRun[1] += 1;
      else runs.push([x, 1]);
    }
    const lengths = runs.map((r) => r[1]);
    const good = new Set(runs.filter((r) => lengths.indexOf(r[1]) === lengths.lastIndexOf(r[1])).map((r) => r[0]));
    const hit = nums.find((x) => good.has(x));
    return hit === undefined ? -1 : hit;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (v['freq'] instanceof Map) {
      const table = v['howMany'] instanceof Map ? [...(v['howMany'] as Map<number, number>)].map(([f, c]): readonly [string, string] => [`${S(f)} copies`, `${S(c)} value(s)`]) : (v['freq'] as Map<number, number>);
      const x = typeof v['x'] === 'number' ? v['x'] : null;
      const at = x === null ? null : input.nums.indexOf(x);
      return hashViz(input.nums, table, at === null || at < 0 ? null : at, x === null ? null : S(x));
    }
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Recount for every pair of positions',
    idea: 'For each position from the left, count its value\'s copies by scanning, then scan every other position and recount that value too. If no different value has the same count, this is the answer. Scans inside scans make it O(n³).',
    watch: ['i', 'f', 'unique', 'j', 'g'],
    listing: `function solve({ nums }) {
  for (let i = 0; i < nums.length; i++) {
    const f = nums.filter((x) => x === nums[i]).length;
    let unique = true;
    for (let j = 0; j < nums.length; j++) {
      const g = nums.filter((x) => x === nums[j]).length;
      if (nums[j] !== nums[i] && g === f) {
        unique = false;
      }
    }
    if (unique) {
      return nums[i];
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Tries each position i from the left as the answer.', 'The first qualifying position wins, so scanning left to right lets the first hit return at once.', 'i runs from 0 to n - 1.', 'Checking distinct values first would lose the left-to-right order.', 'Searching for the first element that passes a test.'),
      N(3, 'Counts the copies of nums[i], f.', 'Its frequency is what must differ from every other value\'s frequency.', 'filter keeps equal values; length counts them.', 'A count map built once would answer this in O(1).', 'Counting occurrences by scanning.'),
      N(4, 'Assumes the frequency is unique until a clash is found.', 'One clash is enough to rule the value out; no clash means it qualifies.', 'A boolean flag set to true.', 'Breaking out of the inner loop on the first clash would save scans.', 'The "innocent until proven guilty" flag pattern.'),
      N(5, 'Visits every position j to compare against.', 'Any other value could share the same count.', 'j runs over every index, including repeats of the same value.', 'Visiting only distinct values needs a Set first.', 'Comparing one candidate against all others.'),
      N(6, 'Counts the copies of nums[j], g.', 'This is the other value\'s frequency to compare with f.', 'The same filter-and-length count.', 'Caching counts would stop the same value being recounted.', 'Recounting by scanning in a brute force.'),
      N(7, 'Checks for a different value with the same count.', 'Copies of the same value obviously share its count and must not count as a clash.', 'Both tests: the values differ and the counts match.', 'Comparing indices (j !== i) would wrongly flag a value\'s own other copies.', 'Detecting a collision between distinct keys.'),
      N(8, 'Marks the frequency as shared.', 'Another distinct value has exactly f copies, so nums[i] fails.', 'Sets the flag to false; later passes cannot set it back.', 'Returning early from a helper function would be cleaner but needs a second function.', 'Recording that a rule was broken.'),
      N(11, 'Checks whether no clash was found for nums[i].', 'If its count is unique, it is the leftmost such value.', 'Reads the flag after the inner scan.', 'Testing inside the inner loop would decide too early.', 'Deciding after a full comparison pass.'),
      N(12, 'Returns nums[i], the first value with a unique count.', 'Positions are tried left to right, so this is the earliest one.', 'Returns the value, not its index.', 'Returning i would answer a different question.', 'Early return from a first-match search.'),
      N(15, 'Returns -1: every value shares its count with another.', 'Every position was tried and none qualified.', 'A fixed sentinel the problem asks for.', 'Returning null would break the number format.', 'The "not found" result of a search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'For each of n positions, n inner positions each recount with an O(n) filter; only a few counters are stored.' },
  },
  optimal: {
    name: 'Count values, then count the counts',
    idea: 'Build value → frequency in one pass, then frequency → how many distinct values have it. A value qualifies when its frequency is held by exactly one value. Scan the array from the left and return the first value that qualifies.',
    watch: ['freq', 'howMany', 'x', 'f'],
    listing: `function solve({ nums }) {
  const freq = new Map();
  for (const x of nums) {
    freq.set(x, (freq.get(x) ?? 0) + 1);
  }
  const howMany = new Map();
  for (const f of freq.values()) {
    howMany.set(f, (howMany.get(f) ?? 0) + 1);
  }
  for (const x of nums) {
    if (howMany.get(freq.get(x)) === 1) {
      return x;
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Creates freq: value → number of copies.', 'Every frequency is needed many times, so it is counted once and stored.', 'A Map with number keys; missing keys read as 0 below.', 'An array of size 100,001 works for the original limits but wastes memory on small inputs.', 'Building a frequency table.'),
      N(3, 'Walks every value x once.', 'Each copy adds one to its value\'s count.', 'for…of over the array.', 'An index loop works the same; the index is not needed here.', 'A single counting pass.'),
      N(4, 'Adds one to the count of x.', 'After the pass, freq holds each value\'s total copies.', 'get with ?? 0 reads a missing key as 0, then set stores the new count.', 'freq.has then two branches does the same in more lines.', 'Incrementing a hash-map counter.'),
      N(6, 'Creates howMany: frequency → number of distinct values with it.', 'A frequency is unique exactly when one distinct value has it.', 'A second Map, keyed by frequency.', 'Comparing each frequency with all others is the O(k²) way this avoids.', 'Counting counts: a histogram of a histogram.'),
      N(7, 'Visits each distinct value\'s frequency f.', 'Each distinct value contributes once, however many copies it has.', 'freq.values() yields one count per distinct value.', 'Looping over nums here would count each value once per copy, which is wrong.', 'Iterating the values side of a map.'),
      N(8, 'Adds one to the number of values holding frequency f.', 'After this loop, howMany.get(f) === 1 means f is unique.', 'The same get/?? 0/set pattern.', 'A Set of seen frequencies plus a Set of repeated ones would also work.', 'Second-level counting.'),
      N(10, 'Scans the array from the left again, x.', 'The answer is the first qualifying value by position, not by value or by count.', 'for…of in the original order.', 'Scanning freq\'s keys would follow first-appearance order, which happens to match, but the array states the rule directly.', 'Finding the first element that passes a test after preprocessing.'),
      N(11, 'Checks whether x\'s frequency is held by exactly one value.', 'Exactly one means no other distinct value shares it, which is the definition of unique.', 'Two map lookups: x → its count → how many values have that count.', 'Comparing with 0 is impossible here: x itself holds the frequency, so the lowest is 1.', 'Constant-time membership tests after counting.'),
      N(12, 'Returns x, the first value with a unique frequency.', 'The scan is left to right, so this is the earliest qualifying value.', 'Ends the function at once.', 'Collecting all qualifying values first is wasted work.', 'Early return from a first-match scan.'),
      N(15, 'Returns -1: every frequency is shared.', 'No value passed the test.', 'The sentinel the problem asks for.', 'Throwing would not match the expected output.', 'The "not found" result of a search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Three linear passes with constant-time map operations; the two maps hold at most n entries each.' },
  },
  teaching: {
    statement: 'Given a list of whole numbers, find the leftmost number whose count of copies in the list is not matched by any other distinct number. Return that number, or -1 if every number shares its count with some other number.',
    inputFormat: 'nums: a list of positive whole numbers.',
    outputFormat: 'One number: the first value with a unique frequency, or -1.',
    intuition: 'First learn how often each value appears. Then learn how many values appear that often. A value qualifies exactly when its "how often" is held by one value only. The left-to-right rule just decides which qualifying value to report.',
    bruteForce: 'For each position, count its value by scanning, then compare against every other value\'s count by scanning again: O(n³) time, O(1) memory.',
    optimal: 'Two hash maps: value → count and count → number of values. One more left-to-right scan returns the first value whose count maps to 1. O(n) time and memory.',
    edgeCases: ['A single number → it is the only value, so its count is unique and it is the answer.', 'All values appear the same number of times (for example all distinct) → -1.', 'The qualifying value may not be at index 0: an earlier value can share its count with a later one.', 'Copies of the same value share a count with each other; that is not a clash.'],
    mistakes: ['Counting a value\'s own other copies as a clash.', 'Returning the first value with count 1 (a "first unique element" problem) instead of a unique count.', 'Building howMany from the array instead of from the distinct values, which counts each value several times.'],
    hints: ['What do you need to know about each value first?', 'Once you know every count, how can you tell quickly whether a count is shared?', 'Which order decides the answer when several values qualify?'],
    interview: 'Clarify "unique frequency" with an example where every value is distinct (answer -1). Then present the two-map idea and the final left-to-right scan, all O(n). Mention that an array of counts works instead of a map when values are bounded.',
  },
  examples: [
    { name: 'Counts 1, 2 and 3', raw: { nums: '5, 6, 6, 7, 7, 7' }, why: 'Every count is different, so the leftmost value, 5, wins.' },
    { name: 'All counts shared', raw: { nums: '3, 1, 4, 2' }, why: 'Every value appears once, so no count is unique: -1.' },
    { name: 'Answer is not first', raw: { nums: '8, 2, 9, 2, 2, 8, 9' }, why: '8 and 9 both appear twice and rule each other out; 2 appears three times alone.' },
    { name: 'Single number', raw: { nums: '42' }, why: 'The smallest input: the only value has a count nobody else shares.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const hi = rand() < 0.6 ? 4 : 30;
    const nums = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    return { nums: nums.join(', ') };
  },
});
