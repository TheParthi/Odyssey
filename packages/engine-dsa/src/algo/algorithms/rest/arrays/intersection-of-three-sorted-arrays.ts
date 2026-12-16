import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly arr1: number[];
  readonly arr2: number[];
  readonly arr3: number[];
}

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

const MAX_LEN = 8;
const MAX_VAL = 30;

const header = solveNote(
  'returns, in increasing order, the values that appear in all three sorted arrays',
  'arr1, arr2 and arr3',
  'A plain function fits: three arrays go in, one list comes out.',
  'Finding the items common to several sorted lists: shared tags, users in three groups, common dates.',
);

function parseSorted(raw: string | undefined, field: string): Parsed<number[]> {
  const a = intList(raw, field, { min: 1, max: MAX_LEN, lo: 1, hi: MAX_VAL });
  if (!a.ok) return a;
  for (let k = 1; k < a.input.length; k++) {
    if ((a.input[k] ?? 0) <= (a.input[k - 1] ?? 0)) return err(field, `${field} must be strictly increasing; ${S(a.input[k])} comes after ${S(a.input[k - 1])}.`);
  }
  return a;
}

/** The three arrays as rows; pointer cells (or cells equal to the value being looked at) are on, answers are done. */
function rows(v: Vars, input: In): Viz {
  const arrays = [input.arr1, input.arr2, input.arr3];
  const width = Math.max(...arrays.map((a) => a.length));
  const ptr = [v['i'], v['j'], v['k']];
  const val = [v['x'], v['y'], v['z']];
  const out = Array.isArray(v['out']) ? (v['out'] as number[]) : [];
  const cells = arrays.map((a) => Array.from({ length: width }, (_, c) => (c < a.length ? S(a[c]) : '')));
  const tones = arrays.map((a, r) =>
    Array.from({ length: width }, (_, c): Tone => {
      if (c >= a.length) return 'muted';
      if (ptr[r] === c || val[r] === a[c]) return 'on';
      if (out.includes(a[c] ?? -1)) return 'done';
      return 'plain';
    }),
  );
  return gridViz(cells, { tones, rowLabels: ['arr1', 'arr2', 'arr3'], depsLabel: 'values found in all three' });
}

export const intersectionOfThreeSortedArrays = problem<In, number[]>({
  id: 'intersection-of-three-sorted-arrays',
  title: 'Intersection of Three Sorted Arrays',
  source: restCredit(451, 'Intersection of Three Sorted Arrays', [
    tufPage('intersection-of-three-sorted-arrays', 'Intersection of Three Sorted Arrays'),
    doocs(1213, 'Intersection of Three Sorted Arrays'),
    leetcode('intersection-of-three-sorted-arrays', 1213, 'Intersection of Three Sorted Arrays'),
  ]),
  family: 'two-pointer',
  catalogueIds: ['t0451'],
  fields: [
    { name: 'arr1', label: 'arr1', hint: '1 to 8 whole numbers from 1 to 30, strictly increasing, separated by commas.' },
    { name: 'arr2', label: 'arr2', hint: '1 to 8 whole numbers from 1 to 30, strictly increasing, separated by commas.' },
    { name: 'arr3', label: 'arr3', hint: '1 to 8 whole numbers from 1 to 30, strictly increasing, separated by commas.' },
  ],
  limits: 'Each array has 1–8 values from 1 to 30, strictly increasing. (The original allows 1000 values each, up to 2000; eight keep every pointer move visible.)',
  parse(raw): Parsed<In> {
    const a = parseSorted(raw['arr1'], 'arr1');
    if (!a.ok) return a;
    const b = parseSorted(raw['arr2'], 'arr2');
    if (!b.ok) return b;
    const c = parseSorted(raw['arr3'], 'arr3');
    if (!c.ok) return c;
    return { ok: true, input: { arr1: a.input, arr2: b.input, arr3: c.input } };
  },
  oracle({ arr1, arr2, arr3 }) {
    const two = new Set(arr2);
    const three = new Set(arr3);
    return arr1.filter((x) => two.has(x) && three.has(x));
  },
  format: (o) => (o.length === 0 ? '[] (nothing in common)' : `[${o.join(', ')}]`),
  pic: rows,
  brute: {
    name: 'Look up every value of arr1 in the other two',
    idea: 'For each value of arr1, scan all of arr2 and all of arr3 to see whether it appears in both. Keep it if it does. Easy to trust, but every value costs a full scan of the other arrays.',
    watch: ['x', 'y', 'in2', 'z', 'in3', 'out'],
    listing: `function solve({ arr1, arr2, arr3 }) {
  const out = [];
  for (const x of arr1) {
    let in2 = false;
    for (const y of arr2) {
      if (y === x) {
        in2 = true;
      }
    }
    let in3 = false;
    for (const z of arr3) {
      if (z === x) {
        in3 = true;
      }
    }
    if (in2 && in3) {
      out.push(x);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the empty answer list, out.', 'Common values are added here as they are confirmed.', 'Values are pushed in arr1\'s order, which is already increasing.', 'A Set would also work but the answer must be an ordered list.', 'Collecting the items that pass a test.'),
      N(3, 'Takes each value x of arr1 as a candidate.', 'A common value must be in arr1, so arr1 lists every candidate.', 'for…of visits the values left to right.', 'Picking the shortest array as the source of candidates would save work.', 'Testing every candidate from one list.'),
      N(4, 'Assumes x is not in arr2 until it is found there.', 'The scan below flips this flag only on a match.', 'A fresh false for every candidate.', 'arr2.includes(x) would do the scan in one call, hiding it.', 'A found-flag for a linear search.'),
      N(5, 'Walks through every value y of arr2.', 'x may sit anywhere in arr2, so every value is compared.', 'for…of from the first to the last value.', 'Sorted order would allow stopping early or a binary search; this scan ignores it.', 'A plain linear search.'),
      N(6, 'Checks whether y equals the candidate x.', 'A match means x is in arr2.', 'A strict equality test on two numbers.', 'Testing y >= x would allow stopping early in a sorted array.', 'The comparison step of a linear search.'),
      N(7, 'Marks x as present in arr2.', 'One match is enough; the flag records it.', 'in2 becomes true.', 'Adding a break here would skip the rest of the scan.', 'Recording a search hit.'),
      N(10, 'Assumes x is not in arr3 until it is found there.', 'The second scan needs its own flag.', 'A fresh false for every candidate.', 'Sharing one counter for both arrays would hide which array was missing.', 'A found-flag for a linear search.'),
      N(11, 'Walks through every value z of arr3.', 'x must also appear in the third array.', 'for…of from the first to the last value.', 'A Set built once from arr3 would answer each lookup in O(1).', 'A plain linear search.'),
      N(12, 'Checks whether z equals the candidate x.', 'A match means x is in arr3.', 'A strict equality test on two numbers.', 'Comparing only up to the first z >= x would also be correct here.', 'The comparison step of a linear search.'),
      N(13, 'Marks x as present in arr3.', 'One match is enough; the flag records it.', 'in3 becomes true.', 'Adding a break here would skip the rest of the scan.', 'Recording a search hit.'),
      N(16, 'Checks whether x was found in both other arrays.', 'Only values present in all three belong in the answer.', 'Both flags must be true, joined with &&.', 'Counting matches and testing for 2 would say the same.', 'Combining two membership tests.'),
      N(17, 'Adds x to the answer.', 'It appears in arr1, arr2 and arr3.', 'push keeps arr1\'s increasing order.', 'Sorting at the end is not needed because arr1 is already sorted.', 'Collecting the items that pass a test.'),
      N(20, 'Returns the common values in increasing order.', 'Every candidate from arr1 has been checked.', 'out may be empty when nothing is shared.', 'Returning a count would answer a different question.', 'The end of an exhaustive check.'),
    ],
    complexity: { time: 'O(n1·(n2 + n3))', space: 'O(1)', reason: 'Each of the n1 values of arr1 scans all of arr2 and arr3; only two flags are kept besides the answer.' },
  },
  better: {
    name: 'Count every value in a map',
    idea: 'Each array has no repeats, so a value common to all three is seen exactly three times across them. Count every value in a map, then keep the values of arr1 whose count is 3. This ignores the sorting and pays for it with a map.',
    watch: ['x', 'seen', 'out'],
    pic(v, input) {
      const seen = v['seen'] instanceof Map ? (v['seen'] as Map<number, number>) : new Map<number, number>();
      const hot = typeof v['x'] === 'number' ? S(v['x']) : null;
      return hashViz(input.arr1, seen, null, hot);
    },
    listing: `function solve({ arr1, arr2, arr3 }) {
  const seen = new Map();
  for (const x of [...arr1, ...arr2, ...arr3]) {
    seen.set(x, (seen.get(x) ?? 0) + 1);
  }
  const out = [];
  for (const x of arr1) {
    if (seen.get(x) === 3) {
      out.push(x);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Makes an empty map from value to how many arrays hold it.', 'Counting replaces the repeated scans of the brute force.', 'A Map keeps number keys as numbers.', 'An array of 2001 counters indexed by value works too, since values are small.', 'Counting occurrences with a hash map.'),
      N(3, 'Visits every value of all three arrays, one after another.', 'Each array adds one to the count of each value it holds.', 'The spread joins the three arrays into one list for the loop.', 'Three separate loops would do the same without the joined copy.', 'Counting across several lists.'),
      N(4, 'Adds one to the count of x.', 'Because no array repeats a value, the count is the number of arrays holding x.', 'get returns undefined for a new value, and ?? 0 turns that into 0.', 'Checking has(x) first is the longer way to write the same.', 'The update step of a frequency map.'),
      N(6, 'Starts the empty answer list, out.', 'Values with a count of 3 are added here.', 'Filled in arr1\'s order, which is increasing.', 'Walking the map instead would lose the sorted order.', 'Collecting the items that pass a test.'),
      N(7, 'Takes each value x of arr1 again.', 'Every common value is in arr1, and arr1 is already sorted.', 'for…of left to right.', 'Iterating over the map keys and sorting them gives the same list with more work.', 'Reading results back in a known order.'),
      N(8, 'Checks whether x was counted three times.', 'Three counts means x is in all three arrays.', 'A strict comparison of the map value with 3.', 'Testing >= 3 would hide a bug if an array had repeats.', 'Reading a frequency map.'),
      N(9, 'Adds x to the answer.', 'It appears in arr1, arr2 and arr3.', 'push keeps arr1\'s increasing order.', 'Nothing simpler builds the ordered list.', 'Collecting the items that pass a test.'),
      N(12, 'Returns the common values in increasing order.', 'Every value of arr1 has been checked against the counts.', 'out may be empty when nothing is shared.', 'Returning the map would leave the filtering to the caller.', 'The end of a counting pass.'),
    ],
    complexity: { time: 'O(n1 + n2 + n3)', space: 'O(n1 + n2 + n3)', reason: 'Every value is counted once and arr1 is read once more; the map can hold every distinct value.' },
  },
  optimal: {
    name: 'Three pointers moving forward',
    idea: 'Keep one pointer in each array. If the three values are equal, it is a common value: record it and move all three. Otherwise the smallest value cannot be common (the others have passed it already), so move every pointer that sits on that smallest value.',
    watch: ['i', 'j', 'k', 'a', 'b', 'c', 'low', 'out'],
    listing: `function solve({ arr1, arr2, arr3 }) {
  const out = [];
  let i = 0;
  let j = 0;
  let k = 0;
  while (i < arr1.length && j < arr2.length && k < arr3.length) {
    const a = arr1[i];
    const b = arr2[j];
    const c = arr3[k];
    if (a === b && b === c) {
      out.push(a);
      i++;
      j++;
      k++;
    } else {
      const low = Math.min(a, b, c);
      if (a === low) i++;
      if (b === low) j++;
      if (c === low) k++;
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the empty answer list, out.', 'Common values are added as the pointers meet them.', 'They arrive in increasing order because every pointer only moves forward.', 'A Set would lose the order the answer needs.', 'Collecting the items that pass a test.'),
      N(3, 'Puts pointer i at the start of arr1.', 'Each array is read from its smallest value upward.', 'i is an index into arr1.', 'Starting from the ends and moving backwards works equally well.', 'Opening a multi-pointer merge.'),
      N(4, 'Puts pointer j at the start of arr2.', 'arr2 is read from its smallest value upward.', 'j is an index into arr2.', 'Binary searching arr2 for each value of arr1 costs O(n log n).', 'Opening a multi-pointer merge.'),
      N(5, 'Puts pointer k at the start of arr3.', 'arr3 is read from its smallest value upward.', 'k is an index into arr3.', 'Intersecting two arrays first and then the third also works, with a temporary list.', 'Opening a multi-pointer merge.'),
      N(6, 'Keeps going while every pointer is still inside its array.', 'Once any array is used up, nothing further can be common to all three.', 'Three bounds joined with &&.', 'Looping only over arr1 would need extra checks for the other two ends.', 'The loop of a sorted merge.'),
      N(7, 'Reads the value under pointer i, a.', 'The three current values decide which pointers move.', 'A plain array read.', 'Indexing arr1[i] in every comparison works but reads worse.', 'Naming the current heads of sorted lists.'),
      N(8, 'Reads the value under pointer j, b.', 'b is arr2\'s current smallest unchecked value.', 'A plain array read.', 'Indexing arr2[j] in every comparison works but reads worse.', 'Naming the current heads of sorted lists.'),
      N(9, 'Reads the value under pointer k, c.', 'c is arr3\'s current smallest unchecked value.', 'A plain array read.', 'Indexing arr3[k] in every comparison works but reads worse.', 'Naming the current heads of sorted lists.'),
      N(10, 'Checks whether all three current values are equal.', 'Equal heads mean this value is in every array.', 'a === b and b === c together imply a === c.', 'Comparing against Math.max would mix the two cases.', 'Spotting a match in a multi-way merge.'),
      N(11, 'Adds the shared value to the answer.', 'It has been found in all three arrays.', 'push keeps increasing order.', 'Nothing simpler builds the ordered list.', 'Recording a match in a merge.'),
      N(12, 'Moves i past the matched value.', 'Values are strictly increasing, so it cannot match again.', 'i grows by one, to the next value.', 'Moving only one pointer would make the next pass compare unequal values needlessly.', 'Advancing after a match.'),
      N(13, 'Moves j past the matched value.', 'arr2 holds no repeat of it either.', 'j grows by one, to the next value.', 'Leaving j would be harmless but costs an extra pass.', 'Advancing after a match.'),
      N(14, 'Moves k past the matched value.', 'arr3 holds no repeat of it either.', 'k grows by one, to the next value.', 'Leaving k would be harmless but costs an extra pass.', 'Advancing after a match.'),
      N(16, 'Finds the smallest of the three current values, low.', 'The smallest value is missing from at least one array, because that array\'s pointer is already past it.', 'Math.min takes all three numbers.', 'Comparing the values pairwise in nested ifs says the same at greater length.', 'Choosing which heads to drop in a multi-way merge.'),
      N(17, 'Moves i forward if arr1 sits on the smallest value.', 'That value cannot be common, so arr1 should look at its next one.', 'A one-line if: i grows when a equals low.', 'Moving only one pointer per pass also works, sometimes with more passes.', 'Dropping a head that cannot match.'),
      N(18, 'Moves j forward if arr2 sits on the smallest value.', 'The same reasoning holds for arr2\'s current value.', 'A one-line if: j grows when b equals low.', 'Using else if would move only one of two tied pointers per pass.', 'Dropping a head that cannot match.'),
      N(19, 'Moves k forward if arr3 sits on the smallest value.', 'The same reasoning holds for arr3\'s current value.', 'A one-line if: k grows when c equals low.', 'Using else if would move only one of two tied pointers per pass.', 'Dropping a head that cannot match.'),
      N(22, 'Returns the common values in increasing order.', 'An array ran out, so no further value can be in all three.', 'out may be empty when nothing is shared.', 'Returning a count would answer a different question.', 'The end of a sorted merge.'),
    ],
    complexity: { time: 'O(n1 + n2 + n3)', space: 'O(1)', reason: 'Every pass moves at least one pointer forward, so there are at most n1 + n2 + n3 passes; only three indices are kept besides the answer.' },
  },
  teaching: {
    statement: 'You get three arrays of whole numbers. Each is sorted in strictly increasing order, so no array repeats a value. Return, in increasing order, every value that appears in all three arrays. If none does, return an empty list.',
    inputFormat: 'arr1, arr2, arr3: three lists of positive whole numbers, each strictly increasing.',
    outputFormat: 'The list of shared values, in increasing order (an empty list if there are none).',
    intuition: 'Look at the smallest unchecked value of each array. If all three agree, that value is shared. If not, the smallest of them cannot be shared, because some array has already moved past it, so skip it. The arrays are sorted, so nothing skipped is ever needed again.',
    bruteForce: 'For each value of arr1, scan arr2 and arr3 for it: O(n1·(n2 + n3)) time, O(1) extra memory.',
    optimal: 'Three pointers: record and advance all three on a match, otherwise advance every pointer on the smallest value: O(n1 + n2 + n3) time, O(1) extra memory.',
    edgeCases: ['Each array has a single value → the answer is that value if all three agree, otherwise empty.', 'Nothing in common → an empty list.', 'Two arrays share a value that the third lacks → it must not appear.', 'One array is much shorter → the loop ends as soon as it runs out.'],
    mistakes: ['Advancing only one pointer on a match, so the same value is compared again with mismatched neighbours.', 'Advancing the pointer on the largest value instead of the smallest, which skips real matches.', 'Stopping when arr1 ends but not when arr2 or arr3 ends, reading past an array.'],
    hints: ['If the three current values differ, which one can you be sure is not in all three arrays?', 'How does sorting let you drop that value forever?'],
    interview: 'Mention the counting-map solution (works without sorting) and then use the sorting for the three-pointer version with O(1) extra memory. Ask whether arrays can repeat values; with repeats, a match must skip duplicates.',
  },
  examples: [
    { name: 'Two shared values', raw: { arr1: '1, 2, 3, 4, 5', arr2: '1, 2, 5, 7, 9', arr3: '1, 3, 4, 5, 8' }, why: 'Only 1 and 5 are in all three; 2 is missing from arr3 and 3, 4 from arr2.' },
    { name: 'Nothing in common', raw: { arr1: '2, 6, 10', arr2: '2, 5, 10', arr3: '3, 6, 9' }, why: 'Each pair shares something, but no value is in all three: the answer is empty.' },
    { name: 'Single values', raw: { arr1: '7', arr2: '7', arr3: '7' }, why: 'The smallest case: one value each, and it is shared.' },
    { name: 'One array runs out early', raw: { arr1: '4, 8, 12, 16, 20', arr2: '8, 20', arr3: '1, 8, 9, 20, 25' }, why: 'The answer is [8, 20]; several pointers sit on the same smallest value at once.' },
  ],
  generate(rand) {
    const make = (): string => {
      const n = randInt(rand, 1, MAX_LEN);
      const hi = rand() < 0.5 ? 12 : MAX_VAL;
      const set = new Set<number>();
      while (set.size < Math.min(n, hi)) set.add(randInt(rand, 1, hi));
      return [...set].sort((p, q) => p - q).join(', ');
    };
    return { arr1: make(), arr2: make(), arr3: make() };
  },
});
