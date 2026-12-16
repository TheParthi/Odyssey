import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, err, gridViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums1: number[];
  readonly nums2: number[];
}

const MAX_LEN = 8;
const LO = -50;
const HI = 50;

const header = solveNote(
  'returns, in increasing order and without repeats, every value found in exactly one of the two sorted lists',
  'nums1 and nums2, two lists sorted from small to large',
  'A plain function fits: two lists go in and one sorted list comes out.',
  'Comparing two sorted sources and keeping what only one of them has: changed records, added or removed ids.',
);

function sortedList(raw: string | undefined, field: string): Parsed<number[]> {
  const a = intList(raw, field, { min: 1, max: MAX_LEN, lo: LO, hi: HI });
  if (!a.ok) return a;
  for (let k = 1; k < a.input.length; k++) {
    if ((a.input[k] ?? 0) < (a.input[k - 1] ?? 0)) return err(field, `${field} must be sorted from small to large: ${S(a.input[k] ?? 0)} comes after ${S(a.input[k - 1] ?? 0)}.`);
  }
  return a;
}

/** Both lists as two rows, the pointer cells (i, j) lit. */
function twoRows(input: In, i: number | null, j: number | null): Viz {
  const width = Math.max(input.nums1.length, input.nums2.length);
  const row = (a: number[]): string[] => Array.from({ length: width }, (_, k) => (k < a.length ? S(a[k]) : ''));
  const tone = (a: number[], at: number | null): Array<'plain' | 'on' | 'done'> =>
    Array.from({ length: width }, (_, k) => (k < a.length && at !== null && k === at ? 'on' : at !== null && k < at ? 'done' : 'plain'));
  return gridViz([row(input.nums1), row(input.nums2)], {
    tones: [tone(input.nums1, i), tone(input.nums2, j)],
    rowLabels: ['nums1', 'nums2'],
    colLabels: Array.from({ length: width }, (_, k) => S(k)),
    depsLabel: 'lit: the value under the pointer; shaded: already passed',
  });
}

export const setDifferenceOfTwoArrays = problem<In, number[]>({
  id: 'set-difference-of-two-arrays',
  title: 'Set difference of two arrays',
  source: restCredit(233, 'Set difference of two arrays', [tufPage('set-difference-of-two-arrays', 'Set difference of two arrays')]),
  family: 'hashing',
  catalogueIds: ['t0233'],
  fields: [
    { name: 'nums1', label: 'First sorted list', hint: `1 to ${S(MAX_LEN)} whole numbers from ${S(LO)} to ${S(HI)}, sorted from small to large (repeats allowed), separated by commas.` },
    { name: 'nums2', label: 'Second sorted list', hint: `1 to ${S(MAX_LEN)} whole numbers from ${S(LO)} to ${S(HI)}, sorted from small to large (repeats allowed), separated by commas.` },
  ],
  limits: `Each list 1–${S(MAX_LEN)} numbers from ${S(LO)} to ${S(HI)}, sorted, repeats allowed. (The original allows 10⁵ numbers per list, from -10⁴ to 10⁴; eight keeps both pointers visible.)`,
  parse(raw): Parsed<In> {
    const a = sortedList(raw['nums1'], 'nums1');
    if (!a.ok) return a;
    const b = sortedList(raw['nums2'], 'nums2');
    if (!b.ok) return b;
    return { ok: true, input: { nums1: a.input, nums2: b.input } };
  },
  oracle({ nums1, nums2 }) {
    const out: number[] = [];
    for (let v = LO; v <= HI; v++) {
      if ((nums1.indexOf(v) >= 0) !== (nums2.indexOf(v) >= 0)) out.push(v);
    }
    return out;
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    return twoRows(input, typeof v['i'] === 'number' ? v['i'] : null, typeof v['j'] === 'number' ? v['j'] : null);
  },
  brute: {
    name: 'Search the other list for every value',
    idea: 'Walk the first list; keep a value if the second list does not contain it and it is not already kept. Do the same the other way round, then sort. Every check scans a whole list, so the work is about n · m plus the sort.',
    watch: ['x', 'y', 'result'],
    pic(v, input) {
      const second = typeof v['y'] === 'number';
      const row = second ? input.nums2 : input.nums1;
      const val = second ? v['y'] : v['x'];
      const at = typeof val === 'number' ? row.indexOf(val) : -1;
      return arrayViz(row, { marks: at < 0 ? {} : { [second ? 'y' : 'x']: at }, highlight: at < 0 ? [] : [at] });
    },
    listing: `function solve({ nums1, nums2 }) {
  const result = [];
  for (const x of nums1) {
    if (!nums2.includes(x) && !result.includes(x)) {
      result.push(x);
    }
  }
  for (const y of nums2) {
    if (!nums1.includes(y) && !result.includes(y)) {
      result.push(y);
    }
  }
  result.sort((a, b) => a - b);
  return result;
}`,
    notes: [
      header,
      N(2, 'Creates the empty answer list, result.', 'Values found in only one list are collected here as they are confirmed.', 'A plain array; values are pushed in the order they are met.', 'A Set would drop repeats on its own, but the repeat check is shown here on purpose.', 'Building an answer list during a scan.'),
      N(3, 'Takes the next value x of the first list.', 'Every value that is only in nums1 must be found by walking nums1.', 'for…of visits nums1 from left to right, repeats included.', 'Skipping equal neighbours first would avoid repeated checks of the same value.', 'Choosing candidates from one source and checking the other.'),
      N(4, 'Checks that nums2 lacks x and that x is not already in the answer.', 'A value present in both lists is excluded; a repeat must not be added twice.', 'includes scans each list from the start; && stops at the first false test.', 'A binary search in nums2 would use its sorted order and take O(log m).', 'A membership test done by plain scanning.'),
      N(5, 'Adds x to the answer.', 'x is only in the first list and is not yet recorded.', 'push appends x at the end of result.', 'Inserting in sorted position would avoid the final sort but cost a shift each time.', 'Collecting the items that pass a test.'),
      N(8, 'Takes the next value y of the second list.', 'Values that are only in nums2 belong in the answer too.', 'for…of visits nums2 from left to right, repeats included.', 'A single loop over both lists would need to know which list each value came from.', 'The mirror half of a two-sided difference.'),
      N(9, 'Checks that nums1 lacks y and that y is not already in the answer.', 'A value in both lists is excluded; a repeated y must be added only once.', 'includes scans nums1 and then result from the start.', 'Reusing the first loop with the lists swapped would need a helper function.', 'A membership test done by plain scanning.'),
      N(10, 'Adds y to the answer.', 'y is only in the second list and is not yet recorded.', 'push appends y at the end of result.', 'Keeping two separate answer lists and merging them is another way.', 'Collecting the items that pass a test.'),
      N(13, 'Sorts the answer from small to large.', 'Values from nums1 came first, then values from nums2, so the order is mixed.', 'sort with a - b compares numbers by value, not as text.', 'The default sort would put -2 after 10 because it compares text.', 'Putting a collected answer into the required order.'),
      N(14, 'Returns the values found in exactly one list.', 'Both lists have been checked and the answer is in order.', 'result has no repeats and is sorted.', 'Returning two lists (only-first, only-second) answers a different question.', 'The end of a candidate-checking scan.'),
    ],
    complexity: { time: 'O(n · m + k log k)', space: 'O(1)', reason: 'Each of the n + m values may scan the other list and the answer; the k answer values are then sorted. Beyond the answer, nothing grows.' },
  },
  better: {
    name: 'Put each list in a hash set',
    idea: 'Turn each list into a Set, which drops repeats and answers "is v in it?" in O(1) on average. Keep the values of each set that the other set lacks, then sort them. This ignores that the lists are sorted, so it needs the final sort.',
    watch: ['inA', 'inB', 'x', 'result'],
    pic(v, input) {
      const inA = v['inA'] instanceof Set ? (v['inA'] as Set<number>) : new Set<number>();
      const inB = v['inB'] instanceof Set ? (v['inB'] as Set<number>) : new Set<number>();
      const keys = [...new Set([...inA, ...inB])].sort((a, b) => a - b);
      const table = keys.map((k) => [S(k), inA.has(k) && inB.has(k) ? 'both lists' : inA.has(k) ? 'nums1 only' : 'nums2 only'] as const);
      const x = typeof v['x'] === 'number' ? v['x'] : null;
      const values = [...input.nums1, ...input.nums2];
      const at = x === null ? -1 : values.indexOf(x);
      const found = x === null ? null : inA.has(x) && inB.has(x);
      return hashViz(values, table, at < 0 ? null : at, x === null ? null : S(x), found);
    },
    listing: `function solve({ nums1, nums2 }) {
  const inA = new Set(nums1);
  const inB = new Set(nums2);
  const result = [];
  for (const x of inA) {
    if (!inB.has(x)) {
      result.push(x);
    }
  }
  for (const x of inB) {
    if (!inA.has(x)) {
      result.push(x);
    }
  }
  result.sort((a, b) => a - b);
  return result;
}`,
    notes: [
      header,
      N(2, 'Builds the set inA of the distinct values of nums1.', 'A set answers "is this value in nums1?" without scanning, and drops repeats.', 'new Set adds every value of nums1 once; repeats are ignored.', 'A Map of counts would also work but the counts are never needed.', 'Turning a list into a fast membership test.'),
      N(3, 'Builds the set inB of the distinct values of nums2.', 'The other direction needs the same fast test for nums2.', 'new Set adds every value of nums2 once; repeats are ignored.', 'One shared Map of value → which lists would need only one structure.', 'Turning a list into a fast membership test.'),
      N(4, 'Creates the empty answer list, result.', 'Values found in only one set are collected here.', 'A plain array that is sorted at the end.', 'A third Set is unnecessary: each value is visited once per set.', 'Building an answer list during a scan.'),
      N(5, 'Takes the next distinct value x of nums1.', 'Walking the set instead of the list means each value is tested only once.', 'for…of over a Set visits its values in insertion order.', 'Walking nums1 itself would test repeated values again.', 'Iterating distinct values.'),
      N(6, 'Checks whether nums2 is missing x.', 'Only values absent from the other list belong in the answer.', 'has looks x up in the hash set in O(1) on average.', 'includes on the list would cost a full scan each time.', 'An O(1) membership test with a hash set.'),
      N(7, 'Adds x to the answer.', 'x is in nums1 but not in nums2.', 'push appends x; the set guarantees it is not a repeat.', 'Writing into a sorted structure would skip the final sort.', 'Collecting the items that pass a test.'),
      N(10, 'Takes the next distinct value x of nums2.', 'Values only in nums2 must be found from the nums2 side.', 'for…of over inB, in insertion order.', 'A single loop over the union of both sets works but needs both tests each time.', 'The mirror half of a two-sided difference.'),
      N(11, 'Checks whether nums1 is missing x.', 'Values present in both lists must be left out.', 'has looks x up in inA in O(1) on average.', 'Removing shared values from both sets first is another way to get the same result.', 'An O(1) membership test with a hash set.'),
      N(12, 'Adds x to the answer.', 'x is in nums2 but not in nums1.', 'push appends x at the end.', 'Keeping a second list and concatenating later reads no better.', 'Collecting the items that pass a test.'),
      N(15, 'Sorts the answer from small to large.', 'Sets keep insertion order, so values from the two sides are interleaved wrongly.', 'sort with a - b compares numbers by value.', 'The default sort compares numbers as text and misplaces negatives.', 'Putting a collected answer into the required order.'),
      N(16, 'Returns the values found in exactly one list.', 'Both sets have been walked and the answer is in order.', 'result holds each such value once, sorted.', 'Returning the sets themselves would leave the caller to finish.', 'The end of a hash-set comparison.'),
    ],
    complexity: { time: 'O(n + m + k log k)', space: 'O(n + m)', reason: 'Building both sets and walking them is linear; sorting the k answer values adds k log k. The two sets hold up to n + m values.' },
  },
  optimal: {
    name: 'Merge the two sorted lists with two pointers',
    idea: 'Because both lists are sorted, walk them together like a merge. Take the smaller of the two front values, v. If the fronts differ, v sits in only one list, so it belongs in the answer; if they are equal, v is shared. Then skip every copy of v in both lists. The answer comes out sorted with no extra memory.',
    watch: ['i', 'j', 'a', 'b', 'v', 'result'],
    listing: `function solve({ nums1, nums2 }) {
  const result = [];
  let i = 0;
  let j = 0;
  while (i < nums1.length || j < nums2.length) {
    const a = i < nums1.length ? nums1[i] : Infinity;
    const b = j < nums2.length ? nums2[j] : Infinity;
    const v = Math.min(a, b);
    if (a !== b) {
      result.push(v);
    }
    while (i < nums1.length && nums1[i] === v) {
      i++;
    }
    while (j < nums2.length && nums2[j] === v) {
      j++;
    }
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Creates the empty answer list, result.', 'Values are added in increasing order as the merge meets them.', 'A plain array, filled by push.', 'No sort is needed later, because the merge visits values in order.', 'Building a sorted answer during a merge.'),
      N(3, 'Puts pointer i at the start of nums1.', 'i marks the first value of nums1 not yet handled.', 'Index 0 is the smallest value of the sorted list.', 'Walking nums1 with for…of would lose the ability to pause it.', 'Opening a merge of two sorted lists.'),
      N(4, 'Puts pointer j at the start of nums2.', 'j marks the first value of nums2 not yet handled.', 'Index 0 is the smallest value of the sorted list.', 'A shared index for both lists would break as soon as they differ.', 'Opening a merge of two sorted lists.'),
      N(5, 'Keeps going while either list has values left.', 'Values left in one list after the other ends are all in that list only.', 'The loop stops only when both pointers have passed their list ends.', 'Stopping when one list ends would need extra loops to copy the leftovers.', 'The main loop of a merge.'),
      N(6, 'Reads the front value a of nums1, or Infinity if nums1 is used up.', 'An empty side must never be chosen as the smaller value.', 'The conditional picks nums1[i] while i is inside the list.', 'Separate branches for "one list finished" would repeat the logic below.', 'Using a sentinel so a finished list loses every comparison.'),
      N(7, 'Reads the front value b of nums2, or Infinity if nums2 is used up.', 'Same reason as a: a finished list must always lose.', 'The conditional picks nums2[j] while j is inside the list.', 'Number.MAX_SAFE_INTEGER works as a sentinel too, but Infinity is clearer.', 'Using a sentinel so a finished list loses every comparison.'),
      N(8, 'Takes v, the smaller of the two front values.', 'The smallest unhandled value is decided now, keeping the answer in order.', 'Math.min returns the smaller of a and b.', 'An if/else choosing a pointer to move is the classic merge form.', 'Choosing the next value in a merge.'),
      N(9, 'Checks whether the two front values differ.', 'If they differ, v sits in only one list; if equal, v is shared and excluded.', 'The other list\'s front is larger, and it is sorted, so it cannot hold v further on.', 'Looking v up in a set would ignore the sorted order this check relies on.', 'Deciding membership from the fronts of two sorted lists.'),
      N(10, 'Adds v to the answer.', 'v is in exactly one of the two lists.', 'push appends v; every later v is larger, so the answer stays sorted.', 'A final sort is no longer needed.', 'Emitting the next value of a merge.'),
      N(12, 'Steps i past every copy of v in nums1.', 'Repeats of v must not be handled again.', 'Copies are next to each other in a sorted list, so a short loop skips them.', 'Skipping one value at a time and checking for repeats in result would be messier.', 'Skipping a run of equal values in a sorted list.'),
      N(13, 'Moves i forward by one.', 'nums1[i] still equals v, so it is passed over.', 'i grows by one each pass.', 'Binary searching for the end of the run saves time only on long runs.', 'Advancing a pointer in a merge.'),
      N(15, 'Steps j past every copy of v in nums2.', 'The same value must be skipped in the second list too.', 'Copies are next to each other in a sorted list.', 'Moving only the pointer whose front was smaller misses shared values.', 'Skipping a run of equal values in a sorted list.'),
      N(16, 'Moves j forward by one.', 'nums2[j] still equals v, so it is passed over.', 'j grows by one each pass.', 'Binary searching for the end of the run saves time only on long runs.', 'Advancing a pointer in a merge.'),
      N(19, 'Returns the values found in exactly one list.', 'Both pointers passed their ends, so every value was handled once.', 'result is sorted and has no repeats.', 'Returning the count instead would answer a smaller question.', 'The end of a two-pointer merge.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(1)', reason: 'Each pass moves at least one pointer past at least one value, so there are at most n + m passes. Besides the answer, only a few numbers are stored.' },
  },
  teaching: {
    statement: 'You get two lists of whole numbers, each sorted from small to large; a list may repeat a value. Return every value that occurs in one list but not in the other, each value once, in increasing order. A value present in both lists, even once, is left out. If no value qualifies, return an empty list.',
    inputFormat: 'nums1, nums2: two non-empty lists of whole numbers (possibly negative), each sorted from small to large.',
    outputFormat: 'A list of numbers in increasing order, no repeats (possibly empty).',
    intuition: 'This is the symmetric difference of two sets. Hash sets answer it directly. Because the lists are already sorted, a merge does better: at any moment the smaller front value is either missing from the other list (its front is bigger) or equal to the other front.',
    bruteForce: 'For each value, scan the other list and the answer so far, then sort: O(n · m) time. A middle step uses two hash sets and a final sort: O(n + m + k log k) time, O(n + m) memory.',
    optimal: 'Merge with two pointers, skipping runs of equal values: O(n + m) time, O(1) extra memory, already sorted.',
    edgeCases: ['Both lists hold one value each: equal values give an empty answer, different ones give both.', 'Repeated values (6, 6) appear once in the answer, or not at all if the other list has them.', 'Negative values sort before positive ones.', 'Identical lists give an empty answer.'],
    mistakes: ['Computing only "in nums1 but not nums2" — this problem wants both directions.', 'Adding a repeated value twice.', 'Sorting numbers with the default (text) sort, which misorders negatives and multi-digit values.'],
    hints: ['Look only at the two front values. If they differ, can the smaller one appear later in the other list?', 'After deciding about a value, what must happen to its copies in both lists?'],
    interview: 'Ask whether "set difference" means one-sided or symmetric and whether repeats count; here it is symmetric with distinct values. Mention the hash-set solution, then point out that sorted input allows an O(n + m), O(1)-memory merge.',
  },
  examples: [
    { name: 'Values on both sides', raw: { nums1: '1, 5, 7, 9', nums2: '1, 3, 4, 7' }, why: '1 and 7 are shared and dropped; 5, 9 come from nums1 and 3, 4 from nums2: [3, 4, 5, 9].' },
    { name: 'Repeats and a negative', raw: { nums1: '0, 2, 6, 6', nums2: '-3, 2, 5, 6' }, why: 'The two 6s are shared and vanish; -3 sorts first: [-3, 0, 5].' },
    { name: 'Identical single values', raw: { nums1: '4', nums2: '4' }, why: 'The smallest input, everything shared: the answer is empty.' },
    { name: 'One list runs out first', raw: { nums1: '2, 2', nums2: '1, 8, 9' }, why: 'nums1 ends early, so 8 and 9 are compared against Infinity; the repeat 2 appears once: [1, 2, 8, 9].' },
  ],
  generate(rand) {
    const top = rand() < 0.5 ? 6 : HI;
    const list = (): string => {
      const n = randInt(rand, 1, MAX_LEN);
      return Array.from({ length: n }, () => randInt(rand, -top, top))
        .sort((a, b) => a - b)
        .join(', ');
    };
    return { nums1: list(), nums2: list() };
  },
});
