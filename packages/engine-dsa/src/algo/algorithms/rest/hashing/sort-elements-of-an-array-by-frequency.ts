import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly arr: number[];
}

const MAX_LEN = 10;
const LO = -100;
const HI = 100;

const header = solveNote(
  'returns the numbers of arr reordered so the most frequent value comes first, ties going to the smaller value',
  'arr, the list of numbers to reorder',
  'A plain function fits: one list goes in and one reordered list comes out.',
  'Ranking by popularity: most-ordered dishes, most frequent errors, top tags.',
);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const freq = v['freq'] instanceof Map ? (v['freq'] as Map<number, number>) : new Map<number, number>();
  const out = Array.isArray(v['out']) ? (v['out'] as number[]) : null;
  const values = out !== null && out.length > 0 ? out : input.arr;
  const focus = typeof v['key'] === 'number' ? v['key'] : typeof v['x'] === 'number' ? v['x'] : null;
  const at = out !== null && out.length > 0 ? out.length - 1 : null;
  return hashViz(values, freq, at, focus === null ? null : S(focus), focus === null ? null : freq.has(focus));
}

export const sortElementsOfAnArrayByFrequency = problem<In, number[]>({
  id: 'sort-elements-of-an-array-by-frequency',
  title: 'Sort Elements of an Array by Frequency',
  source: restCredit(795, 'Sort Elements of an Array by Frequency', [tufPage('sort-elements-of-an-array-by-frequency', 'Sort Elements of an Array by Frequency')]),
  family: 'hashing',
  catalogueIds: ['t0795'],
  fields: [{ name: 'arr', label: 'Numbers arr', hint: `1 to ${S(MAX_LEN)} whole numbers from ${S(LO)} to ${S(HI)}, separated by commas. Negatives allowed.` }],
  limits: `1–${S(MAX_LEN)} numbers, each from ${S(LO)} to ${S(HI)}. (The original allows 100,000 numbers from -100,000 to 100,000; ten keeps the count table readable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: MAX_LEN, lo: LO, hi: HI });
    if (!a.ok) return a;
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    const groups: number[][] = [];
    for (let v = LO; v <= HI; v++) {
      const same = arr.filter((x) => x === v);
      if (same.length > 0) groups.push(same);
    }
    const ordered: number[][] = [];
    for (let size = arr.length; size >= 1; size--) for (const g of groups) if (g.length === size) ordered.push(g);
    return ordered.flat();
  },
  format: (o) => `[${o.join(', ')}]`,
  pic,
  brute: {
    name: 'Count, then sort the whole array with a two-key rule',
    idea: 'Count every value in a map, then sort a copy of the whole array: a value with a larger count goes first, and equal counts fall back to the smaller value. The sort compares all n entries, so it costs O(n log n) even when only a few distinct values exist.',
    watch: ['freq', 'x', 'out'],
    listing: `function solve({ arr }) {
  const freq = new Map();
  for (const x of arr) {
    freq.set(x, (freq.get(x) || 0) + 1);
  }
  const out = arr.slice();
  out.sort((a, b) => freq.get(b) - freq.get(a) || a - b);
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates an empty map from value to how often it occurs.', 'The order depends on counts, so they must be known before sorting.', 'new Map() keyed by the numbers themselves, negatives included.', 'A plain object would turn keys into strings; a Map keeps them as numbers.', 'Building a frequency table.'),
      N(3, 'Takes each number of arr in turn.', 'Every occurrence has to be counted once.', 'for...of walks the array from the front.', 'An index loop works the same; the index is not needed here.', 'The counting pass of any frequency problem.'),
      N(4, 'Adds one to this value\'s count.', 'The map must end up holding the full count of each value.', 'get returns undefined for a new value, so || 0 starts it at zero before adding one.', 'Checking has first and branching does the same in more lines.', 'Incrementing a counter in a map.'),
      N(6, 'Copies arr so it can be sorted without changing the input.', 'The answer keeps every repeated entry, so the whole array is sorted.', 'slice with no arguments makes a shallow copy.', 'Sorting arr itself would change the caller\'s data.', 'Sorting a copy rather than the original.'),
      N(7, 'Sorts the copy by count (high first), then by value (low first).', 'This two-key rule is exactly the order the problem asks for.', 'b\'s count minus a\'s count puts bigger counts first; when that is 0, || falls back to a - b.', 'Sorting by value first and then stably by count gives the same result.', 'Sorting with a primary and a tie-breaking key.'),
      N(8, 'Returns the reordered array.', 'Every entry is in place, repeats kept together.', 'out holds all n numbers in the required order.', 'Returning only distinct values would drop the repeats the problem keeps.', 'The end of a custom sort.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n + k)', reason: 'Counting is one pass; sorting all n entries with a comparator costs O(n log n). The map holds k distinct values and the copy holds n.' },
  },
  optimal: {
    name: 'Count, sort only the distinct values, then expand',
    idea: 'Count every value in a map, then sort just the k distinct values by the same two-key rule, and finally write each value out as many times as it was counted. Only k values are sorted, so the cost is O(n + k log k), a real saving when values repeat a lot.',
    watch: ['freq', 'x', 'keys', 'out', 'key', 'c'],
    listing: `function solve({ arr }) {
  const freq = new Map();
  for (const x of arr) {
    freq.set(x, (freq.get(x) || 0) + 1);
  }
  const keys = [...freq.keys()];
  keys.sort((a, b) => freq.get(b) - freq.get(a) || a - b);
  const out = [];
  for (const key of keys) {
    for (let c = 0; c < freq.get(key); c++) {
      out.push(key);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates an empty map from value to how often it occurs.', 'Counts decide the order, so they are gathered first.', 'new Map() keyed by the numbers themselves.', 'A plain object would turn negative keys into strings.', 'Building a frequency table.'),
      N(3, 'Takes each number of arr in turn.', 'Each occurrence must be counted once.', 'for...of walks the array from the front.', 'An index loop is equivalent; the index is unused.', 'The counting pass of any frequency problem.'),
      N(4, 'Adds one to this value\'s count.', 'After the loop every value maps to its full count.', 'get gives undefined for a new value; || 0 turns it into a zero to add to.', 'freq.has plus an if/else does the same in more lines.', 'Incrementing a counter in a map.'),
      N(6, 'Lists the distinct values once each.', 'Only distinct values need ordering; repeats are written out later.', 'The spread of freq.keys() gives the keys in first-seen order.', 'Array.from(freq.keys()) produces the same array.', 'Reducing a problem to its distinct items before sorting.'),
      N(7, 'Sorts the distinct values by count (high first), then by value (low first).', 'This is the required order, applied to k values instead of n entries.', 'Bigger count first via b minus a; equal counts fall through || to a - b.', 'Bucketing values by count would avoid the sort altogether, at O(n) extra space.', 'Sorting with a primary and a tie-breaking key.'),
      N(8, 'Starts the answer as an empty list.', 'Values are appended in their final order.', 'An empty array literal.', 'Pre-sizing an array of length n and writing by index also works.', 'Collecting output in order.'),
      N(9, 'Takes the next value in sorted order.', 'Each value contributes a block of copies to the answer.', 'for...of over the sorted keys.', 'Iterating the map instead would lose the sorted order.', 'Expanding sorted groups back into a list.'),
      N(10, 'Repeats once per occurrence of this value.', 'The answer keeps every repeated entry.', 'c counts from 0 up to the value\'s count.', 'out.push(...Array(n).fill(key)) does the same in one line.', 'Writing a value out as many times as it was counted.'),
      N(11, 'Appends one copy of the value.', 'Copies of one value sit next to each other in the answer.', 'push adds to the end of out.', 'Writing at a running index into a pre-sized array is equivalent.', 'Building output in order.'),
      N(14, 'Returns the reordered array.', 'Every value has been written out with all its copies.', 'out has exactly n entries.', 'Returning keys alone would drop the repeats.', 'The end of a count-sort-expand pass.'),
    ],
    complexity: { time: 'O(n + k log k)', space: 'O(n + k)', reason: 'Counting and expanding each touch n entries once; only the k distinct values are sorted. The map and key list hold k items and the answer holds n.' },
  },
  teaching: {
    statement: 'Reorder a list of integers so that values that occur more often come earlier. Every copy of a value stays in the result, and all copies of one value sit together. When two values occur equally often, the smaller value goes first.',
    inputFormat: 'arr: a list of whole numbers, negatives allowed, repeats allowed.',
    outputFormat: 'A list holding the same numbers as arr, ordered by count from high to low, ties by value from low to high.',
    intuition: 'The order depends on two facts per value: how often it occurs and how big it is. Count first; once counts are known it is an ordinary sort with a two-part comparison. Sorting only the distinct values and then expanding saves work when values repeat.',
    bruteForce: 'Count with a map, then sort a copy of all n entries with the two-key comparator: O(n log n).',
    optimal: 'Count with a map, sort only the k distinct values with the same comparator, then write each value out count times: O(n + k log k).',
    edgeCases: ['A single number → it is the whole answer.', 'All values distinct → every count is 1, so the result is simply sorted ascending.', 'Negative numbers sort below positive ones when counts tie.', 'All values equal → the array comes back unchanged.'],
    mistakes: ['Forgetting the tie-break, so equal-count values come out in input order.', 'Breaking ties by larger value first.', 'Returning only the distinct values instead of every copy.', 'Using a default sort, which compares numbers as text.'],
    hints: ['What two facts about a value decide where it goes?', 'Do you need to sort all n entries, or would sorting each distinct value once be enough?'],
    interview: 'Pin down the tie rule (smaller value first) and that repeats are kept. Give the map + full sort first, then sort only the distinct keys; bucket sort by count is a further O(n) option worth naming.',
  },
  examples: [
    { name: 'Clear winner', raw: { arr: '5, -2, 5, 7, -2, 5' }, why: '5 occurs three times, -2 twice and 7 once, so the blocks come out in that order.' },
    { name: 'Tie broken by smaller value', raw: { arr: '9, 4, 9, 4, 1' }, why: '9 and 4 both occur twice; 4 is smaller, so its pair comes first, then 9, then 1.' },
    { name: 'Single number', raw: { arr: '-3' }, why: 'The smallest input: one negative value, returned as it is.' },
    { name: 'All distinct', raw: { arr: '12, -40, 0, 3' }, why: 'Every count is 1, so the tie rule alone decides: plain ascending order.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const span = rand() < 0.5 ? 4 : HI;
    return { arr: Array.from({ length: n }, () => randInt(rand, -span, span)).join(', ') };
  },
});
