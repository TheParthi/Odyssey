import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly arrays: number[][];
}

const MAX_ROWS = 5;
const MAX_LEN = 8;

const header = solveNote(
  'returns, in increasing order, the numbers that appear in every one of the sorted lists',
  'arrays, a list of strictly increasing lists',
  'A plain function fits: the lists are read and one sorted list comes back.',
  'Finding what several sorted sources share: common tags, shared free time slots, items in every warehouse.',
);

function parseArrays(raw: string | undefined): Parsed<In> {
  const rows = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (rows.length < 2) return err('arrays', 'Enter at least two lists, one per line (or separated by ;).');
  if (rows.length > MAX_ROWS) return err('arrays', `${S(rows.length)} lists is over the limit of ${S(MAX_ROWS)}.`);
  const arrays: number[][] = [];
  for (const row of rows) {
    const a = intList(row, 'arrays', { min: 1, max: MAX_LEN, lo: 1, hi: 100 });
    if (!a.ok) return a;
    for (let k = 1; k < a.input.length; k++) {
      if ((a.input[k] ?? 0) <= (a.input[k - 1] ?? 0)) return err('arrays', `"${row}" must be strictly increasing: ${S(a.input[k] ?? 0)} does not come after a smaller number.`);
    }
    arrays.push(a.input);
  }
  return { ok: true, input: { arrays } };
}

export const longestCommonSubsequenceBetweenSortedArrays = problem<In, number[]>({
  id: 'longest-common-subsequence-between-sorted-arrays',
  title: 'Longest Common Subsequence Between Sorted Arrays',
  source: restCredit(646, 'Longest Common Subsequence Between Sorted Arrays', [
    tufPage('longest-common-subsequence-between-sorted-arrays', 'Longest Common Subsequence Between Sorted Arrays'),
    doocs(1940, 'Longest Common Subsequence Between Sorted Arrays'),
    leetcode('longest-common-subsequence-between-sorted-arrays', 1940, 'Longest Common Subsequence Between Sorted Arrays'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0646'],
  fields: [
    {
      name: 'arrays',
      label: 'Sorted lists',
      hint: `One list per line (or separated by ;), numbers separated by commas or spaces, each list strictly increasing. 2 to ${S(MAX_ROWS)} lists of 1 to ${S(MAX_LEN)} numbers from 1 to 100.`,
      multiline: true,
    },
  ],
  limits: `2–${S(MAX_ROWS)} lists, each 1–${S(MAX_LEN)} numbers from 1 to 100, strictly increasing. (The original allows 100 lists of up to 100 numbers; fewer keep the table readable.)`,
  parse: (raw) => parseArrays(raw['arrays']),
  oracle({ arrays }) {
    let common = new Set(arrays[0] ?? []);
    for (const row of arrays.slice(1)) common = new Set(row.filter((x) => common.has(x)));
    return [...common].sort((a, b) => a - b);
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const first = input.arrays[0] ?? [];
    const row = Array.isArray(v['row']) ? (v['row'] as number[]) : first;
    const x = typeof v['x'] === 'number' ? v['x'] : null;
    const at = x === null ? -1 : row.indexOf(x);
    const seen = v['seen'] instanceof Map ? (v['seen'] as Map<number, number>) : new Map<number, number>();
    const found = x !== null && !Array.isArray(v['row']) ? seen.get(x) === input.arrays.length : null;
    return hashViz(row, seen, at < 0 ? null : at, x === null ? null : S(x), found);
  },
  brute: {
    name: 'Look up each first-list number in every other list',
    idea: 'Every common number is in the first list, so take its numbers one by one and search for each in all the other lists. Keep the ones found everywhere. Each search walks a whole list, so the work is about (length of the first list) × (total length of the others).',
    watch: ['x', 'inAll', 'r', 'result'],
    listing: `function solve({ arrays }) {
  const result = [];
  for (const x of arrays[0]) {
    let inAll = true;
    for (let r = 1; r < arrays.length; r++) {
      if (!arrays[r].includes(x)) {
        inAll = false;
        break;
      }
    }
    if (inAll) {
      result.push(x);
    }
  }
  return result;
}`,
    pic(v, input) {
      const r = typeof v['r'] === 'number' && v['r'] < input.arrays.length ? v['r'] : 0;
      const row = input.arrays[r] ?? [];
      const x = typeof v['x'] === 'number' ? v['x'] : null;
      const at = x === null ? -1 : row.indexOf(x);
      return arrayViz(row, { marks: at < 0 ? {} : { x: at }, highlight: at < 0 ? [] : [at] });
    },
    notes: [
      header,
      N(2, 'Creates the empty answer list.', 'Common numbers are added as they are confirmed.', 'A plain array; numbers are pushed in the first list\'s order.', 'A Set would also work, but the first list has no repeats, so an array is enough.', 'Building an answer list during a scan.'),
      N(3, 'Takes the next number x of the first list.', 'A number missing from the first list cannot be common, so only its numbers are candidates.', 'for…of walks the first list in increasing order.', 'Starting from the shortest list would test fewer candidates.', 'Choosing candidates from one source and checking the rest.'),
      N(4, 'Assumes x is in every list until shown otherwise.', 'One missing list is enough to rule x out.', 'A boolean flag that only ever turns false.', 'A helper function returning early would avoid the flag.', 'An "all of them" check with a flag.'),
      N(5, 'Moves to the next other list, r.', 'x must be found in each of the remaining lists.', 'r runs from 1, since x came from list 0, to the last list.', 'arrays.slice(1).every(...) says the same in one line but hides the steps.', 'Checking one candidate against every source.'),
      N(6, 'Checks whether list r is missing x.', 'If even one list lacks x, x is not common.', 'includes walks list r from the start until it finds x or reaches the end.', 'A binary search would use the sorted order and take O(log m) per list.', 'Membership test in an unsorted-style scan.'),
      N(7, 'Marks x as not common.', 'List r does not contain x.', 'The flag turns false and stays false.', 'Returning straight from a helper would skip the flag.', 'Recording that an "all" check failed.'),
      N(8, 'Stops checking the remaining lists for x.', 'The answer for x is already no; more searching cannot change it.', 'break leaves only the inner loop.', 'continue would keep searching lists for nothing.', 'Early exit from an "all of them" check.'),
      N(11, 'Checks whether x was found in every list.', 'Only numbers present everywhere belong in the answer.', 'Reads the flag, which is still true if no list was missing x.', 'Comparing a found-count with arrays.length - 1 does the same.', 'Acting on the result of an "all" check.'),
      N(12, 'Adds x to the answer.', 'x is in every list.', 'push appends it; the first list is increasing, so the answer stays increasing.', 'Sorting at the end would be needed if candidates came in another order.', 'Collecting the items that pass a test.'),
      N(15, 'Returns the common numbers in increasing order.', 'Every candidate from the first list has been checked.', 'result lists them in the first list\'s order, which is increasing.', 'Returning only the count would be a different question.', 'The end of a candidate-checking scan.'),
    ],
    complexity: { time: 'O(n · M)', space: 'O(1)', reason: 'Each of the n numbers of the first list may search all the other lists, M numbers in total; besides the answer nothing grows.' },
  },
  optimal: {
    name: 'Count every number across all lists',
    idea: 'No list repeats a number, so a number is common exactly when it appears arrays.length times in total. Count every number of every list in a map, then walk the first list and keep the numbers whose count equals the number of lists; they come out in increasing order.',
    watch: ['row', 'x', 'seen', 'result'],
    listing: `function solve({ arrays }) {
  const seen = new Map();
  for (const row of arrays) {
    for (const x of row) {
      seen.set(x, (seen.get(x) ?? 0) + 1);
    }
  }
  const result = [];
  for (const x of arrays[0]) {
    if (seen.get(x) === arrays.length) {
      result.push(x);
    }
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Creates the map from each number to how many lists contain it.', 'A number is common exactly when every list contributed to its count.', 'A Map keyed by number; a missing key means count 0.', 'Values are at most 100, so an array of 101 counters works just as well.', 'Counting occurrences with a hash map.'),
      N(3, 'Takes the next list, row.', 'Every list must add its numbers to the counts.', 'for…of over the list of lists.', 'Indexing arrays[r] with a counter works but reads worse.', 'Walking a list of lists.'),
      N(4, 'Takes the next number x of this list.', 'Each number is counted once per list it appears in.', 'for…of over the numbers of row.', 'Nothing simpler visits them all.', 'Visiting every element of a nested structure.'),
      N(5, 'Adds one to the count of x.', 'One more list contains x; the list has no repeats, so it adds exactly one.', 'get with ?? 0 reads a missing key as 0, then set writes count + 1.', 'If lists could repeat numbers, a per-list Set would be needed to count each list once.', 'Building a frequency map.'),
      N(8, 'Creates the empty answer list.', 'Common numbers are added in increasing order.', 'A plain array, filled by push in the second loop.', 'Collecting from the map and sorting would cost O(k log k) more.', 'Building an answer list during a scan.'),
      N(9, 'Takes the next number x of the first list.', 'Every common number is in the first list, which is already increasing.', 'for…of walks the first list in order.', 'Walking the map keys would need a sort afterwards.', 'Reading results back in a known order.'),
      N(10, 'Checks whether every list contained x.', 'A count equal to the number of lists means no list was missing x.', 'Compares the stored count with arrays.length.', 'Comparing with >= would only matter if lists could repeat numbers.', 'Turning counts into an "in all of them" test.'),
      N(11, 'Adds x to the answer.', 'x is in every list.', 'push appends it, keeping increasing order.', 'Sorting the answer afterwards would be needed with any other walk order.', 'Collecting the items that pass a test.'),
      N(14, 'Returns the common numbers in increasing order.', 'Every candidate has been checked against its count.', 'result follows the first list\'s order.', 'Returning the count map would leave the work to the caller.', 'The end of a counting solution.'),
    ],
    complexity: { time: 'O(M + n)', space: 'O(M)', reason: 'Every one of the M numbers is counted once in O(1), then the n numbers of the first list are checked in O(1) each; the map can hold up to M distinct numbers.' },
  },
  teaching: {
    statement: 'You get several lists of positive whole numbers. Each list is strictly increasing, so it has no repeats. Return the longest list of numbers that is a subsequence of every list — which, because the lists are sorted, is simply every number that appears in all of them, in increasing order. If nothing is shared, return an empty list.',
    inputFormat: 'arrays: two or more lists, each non-empty and strictly increasing.',
    outputFormat: 'A list of numbers in increasing order (possibly empty).',
    intuition: 'In sorted lists, any set of shared numbers appears in the same order in every list, so all of them together form a common subsequence. The question reduces to "which numbers are in every list". Since no list repeats a number, counting how many lists hold each number answers it.',
    bruteForce: 'For each number of the first list, search all other lists for it: O(n · M) time with linear searches.',
    optimal: 'Count each number across all lists in a map and keep the first list\'s numbers whose count equals the number of lists: O(M + n) time, O(M) memory.',
    edgeCases: ['Lists of one number each: the answer is that number if all agree, otherwise empty.', 'Nothing in common: return an empty list, not an error.', 'Because each list is sorted with no repeats, a count equal to the number of lists cannot come from one list twice.'],
    mistakes: ['Running the general two-string LCS dynamic programme, which is far slower and unnecessary for sorted lists.', 'Counting a number once per occurrence when lists may repeat values (not the case here, but worth saying).', 'Returning the common numbers in map order instead of increasing order.'],
    hints: ['If two lists are both sorted, can the shared numbers ever appear in a different order in them?', 'Since no list repeats a number, how many times in total does a number that is in every list appear?'],
    interview: 'Say why sortedness turns LCS into intersection. Offer the counting map (or a 101-slot array since values are at most 100), or intersecting the lists pairwise with two pointers, which uses O(1) extra memory beyond the answer.',
  },
  examples: [
    { name: 'Two lists', raw: { arrays: '1, 3, 4\n1, 4, 7, 9' }, why: '3 is missing from the second list; 1 and 4 are in both.' },
    { name: 'Three lists', raw: { arrays: '2, 3, 6, 8\n1, 2, 3, 5, 6, 7, 10\n2, 3, 4, 6, 9' }, why: '8 is found only in the first list; 2, 3 and 6 are in all three.' },
    { name: 'Nothing shared', raw: { arrays: '1, 2, 3\n4, 5' }, why: 'No number is in both lists, so the answer is an empty list.' },
    { name: 'One number each', raw: { arrays: '5\n5' }, why: 'The smallest lists: both hold only 5, so the answer is [5].' },
  ],
  generate(rand) {
    const rows = randInt(rand, 2, MAX_ROWS);
    const top = rand() < 0.6 ? 10 : 100;
    const lines: string[] = [];
    for (let k = 0; k < rows; k++) {
      const len = randInt(rand, 1, Math.min(MAX_LEN, top));
      const picked = new Set<number>();
      while (picked.size < len) picked.add(randInt(rand, 1, top));
      lines.push([...picked].sort((a, b) => a - b).join(', '));
    }
    return { arrays: lines.join('\n') };
  },
});
