import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly arr: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the first index where k appears in the list, or -1 if it does not appear',
  'arr and k',
  'A plain function is enough: the list is only read and one index comes back.',
  'Looking something up in an unsorted list, such as an id in a log.',
);

export const searchAnElementInAnArray = problem<In, number>({
  id: 'search-an-element-in-an-array',
  title: 'Search an Element in an Array',
  source: restCredit(1029, 'Search an Element in an Array', [tufPage('search-an-element-in-an-array', 'Search an Element in an Array')]),
  family: 'search-sort',
  catalogueIds: ['t1029'],
  fields: [
    { name: 'arr', label: 'Numbers', hint: 'Whole numbers from -100000 to 100000, separated by commas. 1 to 10 of them.' },
    { name: 'k', label: 'Value to find, k', hint: 'One whole number from -100000 to 100000.' },
  ],
  limits: '1–10 numbers, each from -10^5 to 10^5; k in the same range. (The original allows up to 10^6 numbers.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: 10, lo: -100_000, hi: 100_000 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', -100_000, 100_000);
    if (!k.ok) return k;
    return { ok: true, input: { arr: a.input, k: k.input } };
  },
  oracle({ arr, k }) {
    return arr.indexOf(k);
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.arr.length) marks['i'] = v['i'];
    const f = typeof v['found'] === 'number' ? v['found'] : -1;
    return arrayViz(input.arr, { marks, highlight: Object.values(marks), settled: f >= 0 ? [f] : [] });
  },
  brute: {
    name: 'Scan everything, remember the first match',
    idea: 'Look at every position, and the first time the value equals k, remember that index. The scan never stops early, so it always reads all n values. The optimal version only differs by stopping at the first match: same O(n) worst case, so the gain is small.',
    watch: ['found', 'i'],
    listing: `function solve({ arr, k }) {
  let found = -1;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === k && found === -1) {
      found = i;
    }
  }
  return found;
}`,
    notes: [
      header,
      N(2, 'Starts found at -1, the answer when k is missing.', 'If no position matches, -1 is returned unchanged.', 'Any real index is 0 or more, so -1 cannot be confused with one.', 'Using null would need the caller to check for a different type.', 'A "not found yet" sentinel.'),
      N(3, 'Visits every index i from left to right.', 'k could be anywhere in an unsorted list.', 'i runs from 0 to the last index with no early exit.', 'Stopping at the first match is the optimal version.', 'A full linear scan.'),
      N(4, 'Checks for a match that is the first one seen.', 'Only the leftmost index is wanted, so later matches are ignored.', 'arr[i] must equal k and found must still be -1.', 'Without the found test, the last match would win instead.', 'Keeping the first hit of a scan.'),
      N(5, 'Remembers i as the first index holding k.', 'It is the leftmost match, because the scan goes left to right.', 'A plain assignment; the condition above blocks any later overwrite.', 'Returning here at once is exactly the optimal version.', 'Recording a search hit.'),
      N(8, 'Returns the first matching index, or -1.', 'The whole list has been read, so found is final.', 'found is still -1 when k never appeared.', 'Returning a true/false flag would lose the position.', 'The end of a full scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Every one of the n values is read exactly once, even after a match; only one index is kept.' },
  },
  optimal: {
    name: 'Stop at the first match',
    idea: 'Read the values from the left and return the index as soon as one equals k; return -1 only after reading them all. Still O(n) in the worst case (k missing or last), but it stops as early as possible, so a match near the front costs almost nothing.',
    watch: ['i'],
    listing: `function solve({ arr, k }) {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === k) {
      return i;
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Visits each index i from left to right.', 'The list is unsorted, so any position may hold k.', 'i runs from 0 to the last index.', 'Binary search needs a sorted list, which this one is not.', 'A linear search.'),
      N(3, 'Checks whether this value is k.', 'A match here is the leftmost, since earlier values were already checked.', 'A strict equality of two whole numbers.', 'Nothing simpler tests the value.', 'Testing one candidate of a search.'),
      N(4, 'Returns i, the first index holding k.', 'No later index can be more to the left.', 'return stops the scan at once.', 'Carrying on would only find later copies.', 'Early exit from a search.'),
      N(7, 'Returns -1 because k is not in the list.', 'Every value was compared and none matched.', 'Reached only when the loop finishes.', 'Throwing an error would be wrong: a missing value is a normal answer.', 'The "not found" answer of a search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'In the worst case all n values are read once; a match stops the scan early. Only the index is kept.' },
  },
  teaching: {
    statement: 'Given a list of whole numbers and a value k, return the index (counting from 0) where k first appears. If k does not appear, return -1. The list is not sorted.',
    inputFormat: 'arr: a list of 1 or more whole numbers (may be negative). k: the value to look for.',
    outputFormat: 'One number: the first index of k, or -1.',
    intuition: 'Without any order in the list, every value is a possible match, so read them from the left and stop at the first one that equals k.',
    bruteForce: 'Read the whole list and remember the first match: always n reads, O(n) time, O(1) memory.',
    optimal: 'Return at the first match: O(n) in the worst case, O(1) memory. The gain over the brute force is only the early stop.',
    edgeCases: ['A single value → index 0 if it equals k, otherwise -1.', 'k appears several times → return the leftmost index.', 'k is negative or missing → -1 when absent.', 'With 10^6 values, a single pass is fine; anything quadratic is far too slow.'],
    mistakes: ['Returning the last match by overwriting the answer on every hit.', 'Returning 0 or false instead of -1 when k is missing.', 'Using binary search on an unsorted list.'],
    hints: ['Does the list have any order you could use?', 'When can you stop reading?'],
    interview: 'Ask which index to return when k repeats and what to return when it is missing. Give the linear scan with early return, and mention binary search only if the list were sorted.',
  },
  examples: [
    { name: 'Repeated value, leftmost wins', raw: { arr: '6, -2, 9, -2, 4', k: '-2' }, why: '-2 is at indices 1 and 3; the answer is 1.' },
    { name: 'Not present', raw: { arr: '3, 8, 1', k: '5' }, why: 'No value equals 5, so the answer is -1.' },
    { name: 'Single value that matches', raw: { arr: '100000', k: '100000' }, why: 'The smallest list, holding k at index 0.' },
    { name: 'Found at the end', raw: { arr: '1, 2, 3, 4', k: '4' }, why: 'The scan reads every value before finding k at index 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.6 ? 6 : 100_000;
    const arr = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    const k = rand() < 0.6 ? (arr[randInt(rand, 0, n - 1)] ?? 0) : randInt(rand, -hi, hi);
    return { arr: arr.join(', '), k: S(k) };
  },
});
