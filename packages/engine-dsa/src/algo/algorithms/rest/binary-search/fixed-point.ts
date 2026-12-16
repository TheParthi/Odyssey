import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly arr: number[];
}

const header = solveNote(
  'returns the smallest index i whose value arr[i] equals i, or -1 when no index matches its value',
  'arr',
  'A plain function is enough: one sorted list goes in, one index comes out.',
  'Self-describing tables, such as finding the slot whose stored label equals its own position.',
);

export const fixedPoint = problem<In, number>({
  id: 'fixed-point',
  title: 'Fixed Point',
  source: restCredit(542, 'Fixed Point', [
    tufPage('fixed-point', 'Fixed Point'),
    doocs(1064, 'Fixed Point'),
    leetcode('fixed-point', 1064, 'Fixed Point'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0542'],
  fields: [{ name: 'arr', label: 'Sorted distinct numbers', hint: 'Whole numbers from -1000 to 1000 in strictly increasing order, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 distinct numbers in strictly increasing order, each from -1000 to 1000. (The original allows up to 10⁴ values from -10⁹ to 10⁹; ten keeps every probe visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: 10, lo: -1000, hi: 1000 });
    if (!a.ok) return a;
    for (let i = 1; i < a.input.length; i++) {
      const prev = a.input[i - 1];
      const cur = a.input[i];
      if (prev !== undefined && cur !== undefined && cur <= prev) return err('arr', `The numbers must be distinct and strictly increasing; ${S(cur)} comes after ${S(prev)}.`);
    }
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    const hits = arr.map((x, i) => (x === i ? i : Infinity));
    const m = Math.min(...hits);
    return m === Infinity ? -1 : m;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const key of ['i', 'lo', 'mid', 'hi', 'ans']) {
      const at = v[key];
      if (typeof at === 'number' && at >= 0 && at < input.arr.length) marks[key] = at;
    }
    const lo = v['lo'];
    const hi = v['hi'];
    const range: readonly [number, number] | null = typeof lo === 'number' && typeof hi === 'number' && lo <= hi ? [lo, hi] : null;
    return arrayViz(input.arr, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Check every index from the left',
    idea: 'Walk the indices in order and stop at the first one whose value equals the index. The first hit is the smallest, but a list with no hit is read to the end: O(n).',
    watch: ['i'],
    listing: `function solve({ arr }) {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === i) {
      return i;
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Visits each index i from 0 upwards.', 'Going left to right means the first match found is the smallest one.', 'i starts at 0 and grows by one until it passes the last index.', 'Walking right to left would have to keep going to find the smallest match.', 'A linear scan that may stop early.'),
      N(3, 'Asks whether the value at i equals i itself.', 'That equality is exactly what a fixed point means.', 'Strict === compares the stored number with the index number.', 'Checking arr[i] - i === 0 says the same thing less directly.', 'Testing one candidate in a linear search.'),
      N(4, 'Returns i, the first index that matches its value.', 'No smaller index matched, because they were all checked before this one.', 'The loop and the function end at once.', 'Collecting every match would need a list and a full pass.', 'Early exit from a scan once the answer is certain.'),
      N(7, 'Returns -1 because no index matched its value.', 'The loop finished without returning, so every index was checked and failed.', 'A fixed value meaning "not found".', 'Returning null would break the number-only output format.', 'The not-found exit of a linear search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'In the worst case every one of the n indices is compared once; only the loop counter is stored.' },
  },
  optimal: {
    name: 'Binary search on arr[i] - i',
    idea: 'Because the values are distinct integers in increasing order, each step right raises the value by at least one, so arr[i] - i never decreases. Search for the first index where arr[i] >= i; remember any exact match and keep looking left for a smaller one.',
    watch: ['lo', 'hi', 'mid', 'ans'],
    listing: `function solve({ arr }) {
  let lo = 0;
  let hi = arr.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (arr[mid] < mid) {
      lo = mid + 1;
    } else {
      if (arr[mid] === mid) {
        ans = mid;
      }
      hi = mid - 1;
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Sets lo to the first index of the search range.', 'At the start every index could hold the answer.', 'lo is the left end of the inclusive range [lo, hi].', 'A half-open range [lo, hi) would also work with slightly different updates.', 'Opening any binary search over indices.'),
      N(3, 'Sets hi to the last index of the search range.', 'The whole list is still possible before any probe.', 'arr.length - 1 is the last valid index.', 'Using arr.length here would need a half-open loop condition.', 'Opening any binary search over indices.'),
      N(4, 'Starts the answer at -1, meaning "no match yet".', 'If the search never sees arr[mid] === mid, -1 is the correct result.', 'Any real match is an index of 0 or more, so it replaces -1.', 'A separate found flag would carry the same information.', 'A binary search that records the best candidate so far.'),
      N(5, 'Keeps probing while the range still holds an index.', 'When lo passes hi the range is empty and the search is done.', 'Each pass removes mid and one side of it, so the range halves.', 'Stopping at the first exact match would miss a smaller match to the left.', 'The loop of an inclusive binary search.'),
      N(6, 'Picks mid, the middle index of the range.', 'Probing the middle discards half the range whatever the answer.', 'Math.floor rounds down so mid is always a whole index.', 'lo + Math.floor((hi - lo) / 2) avoids overflow in languages with fixed-size integers.', 'Every binary search step.'),
      N(7, 'Asks whether the value at mid is still smaller than mid.', 'If so, arr[i] - i is negative here and at every index to the left, so no match is there.', 'A plain comparison of the stored value with its index.', 'Comparing arr[mid] - mid < 0 is the same test written differently.', 'Deciding which half of a monotone condition to keep.'),
      N(8, 'Moves lo just past mid.', 'mid and everything left of it have arr[i] < i, so none can be a fixed point.', 'lo becomes mid + 1, cutting the left half away.', 'Setting lo = mid would loop forever when lo equals mid.', 'Discarding the left half in a binary search.'),
      N(10, 'Asks whether mid is itself a fixed point.', 'arr[mid] >= mid here; only equality makes it an answer.', 'Strict === checks the value and the index are the same number.', 'Returning straight away would give a match, but not always the smallest one.', 'Recording a candidate while the search continues.'),
      N(11, 'Records mid as the best answer so far.', 'Every later match will lie further left, so the last one recorded is the smallest.', 'ans is overwritten with mid.', 'Keeping Math.min(ans, mid) is unnecessary because the range only moves left from here.', 'Lower-bound style searches that remember a hit.'),
      N(13, 'Moves hi just before mid to look for a smaller match.', 'arr[mid] >= mid, so everything right of mid also has arr[i] >= i and only bigger indices; the smallest match, if any, is at mid or left of it.', 'hi becomes mid - 1; mid itself is already recorded if it matched.', 'Searching right would only find larger indices, which are never preferred.', 'Narrowing towards the first index where a condition holds.'),
      N(16, 'Returns the smallest fixed point, or -1.', 'The range is empty, so every index has been ruled in or out.', 'ans holds the leftmost match seen, or still -1.', 'Returning lo and then checking arr[lo] === lo is an equivalent finish.', 'The end of a first-true binary search.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Each pass halves the range [lo, hi], so about log₂ n probes are made; only four numbers are stored.' },
  },
  teaching: {
    statement: 'You are given a list of distinct whole numbers sorted from smallest to largest. An index i is a fixed point when the number stored at position i is exactly i (positions start at 0). Return the smallest fixed point, or -1 if there is none.',
    inputFormat: 'arr: whole numbers in strictly increasing order, no repeats, separated by commas.',
    outputFormat: 'One number: the smallest index i with arr[i] equal to i, or -1 when there is no such index.',
    intuition: 'Moving one step right adds 1 to the index but at least 1 to the value, because values are distinct integers. So arr[i] - i can only stay the same or grow. Fixed points are where this difference is 0, and they form one block; binary search finds where the difference first reaches 0.',
    bruteForce: 'Check every index from the left and return the first one whose value equals the index: O(n) time, O(1) memory.',
    optimal: 'Binary search for the first index where arr[i] >= i, keeping any exact match and moving left: O(log n) time, O(1) memory.',
    edgeCases: ['A single value → it is a fixed point only if it is 0.', 'All values larger than their index → the answer is -1.', 'Several fixed points in a row → return the leftmost one.', 'Negative values at the start can never match, because indices are never negative.'],
    mistakes: ['Returning the first match the binary search happens to hit, which may not be the smallest.', 'Forgetting that the trick needs distinct values; with repeats arr[i] - i can go down.', 'Using lo = mid instead of lo = mid + 1 and looping forever.'],
    hints: ['When you move one index to the right, by how much can arr[i] - i change?', 'Once arr[mid] is at least mid, can any index to the right be a smaller answer?'],
    interview: 'Point out that "distinct integers, sorted" is what makes arr[i] - i non-decreasing, and ask what changes if duplicates are allowed (then the binary search argument fails and a scan is the safe answer).',
  },
  examples: [
    { name: 'Match in the middle', raw: { arr: '-6, -2, 0, 3, 7, 9' }, why: 'Index 3 holds 3. The probes must move right past negative values first.' },
    { name: 'Several matches, smallest wins', raw: { arr: '-3, -1, 2, 3, 4, 8' }, why: 'Indices 2, 3 and 4 all match; the answer is 2, so the search has to keep looking left after a hit.' },
    { name: 'No fixed point', raw: { arr: '1, 4, 6, 9' }, why: 'Every value is larger than its index, so the answer is -1.' },
    { name: 'Match at index 0', raw: { arr: '0, 2, 5' }, why: 'The very first position matches, the left edge case.' },
    { name: 'Single value', raw: { arr: '7' }, why: 'The smallest input: one value that is not 0 gives -1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    let x = randInt(rand, -8, 3);
    const arr: number[] = [];
    for (let i = 0; i < n; i++) {
      arr.push(x);
      x += rand() < 0.5 ? 1 : randInt(rand, 1, 4);
    }
    return { arr: arr.join(', ') };
  },
});
