import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, err, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums1: number[];
  readonly nums2: number[];
}

const header = solveNote(
  'returns the smallest i + j with nums1[i] equal to nums2[j], or -1 when the arrays share no value',
  'nums1 and nums2',
  'A plain function is enough; the answer is one number.',
  'Matching two ranked lists: the item both sides rank highest overall.',
);

const MAXN = 10;
const LIM = 100000;

const num = (v: unknown): number | null => (typeof v === 'number' ? v : null);

export const minimumIndexSumOfCommonElements = problem<In, number>({
  id: 'minimum-index-sum-of-common-elements',
  title: 'Minimum Index Sum of Common Elements',
  source: restCredit(1074, 'Minimum Index Sum of Common Elements', [tufPage('minimum-index-sum-of-common-elements', 'Minimum Index Sum of Common Elements')]),
  family: 'hashing',
  catalogueIds: ['t1074'],
  fields: [
    { name: 'nums1', label: 'First array (nums1)', hint: `1 to ${String(MAXN)} whole numbers from -${String(LIM)} to ${String(LIM)}, separated by commas.` },
    { name: 'nums2', label: 'Second array (nums2)', hint: 'The same count of whole numbers as nums1, same range.' },
  ],
  limits: `Both arrays hold the same count n of numbers, 1 ≤ n ≤ ${String(MAXN)}, each from -${String(LIM)} to ${String(LIM)}. (The original allows n up to 100,000; ${String(MAXN)} keeps every pair visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums1'], 'nums1', { min: 1, max: MAXN, lo: -LIM, hi: LIM });
    if (!a.ok) return a;
    const b = intList(raw['nums2'], 'nums2', { min: 1, max: MAXN, lo: -LIM, hi: LIM });
    if (!b.ok) return b;
    if (a.input.length !== b.input.length) return err('nums2', `nums2 has ${String(b.input.length)} numbers but nums1 has ${String(a.input.length)}; they must be the same length.`);
    return { ok: true, input: { nums1: a.input, nums2: b.input } };
  },
  oracle({ nums1, nums2 }) {
    const sums = nums1.filter((x) => nums2.includes(x)).map((x) => nums1.indexOf(x) + nums2.indexOf(x));
    return sums.length === 0 ? -1 : Math.min(...sums);
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = num(v['i']);
    const j = num(v['j']);
    const rows = input.nums2.map((x, k) => [`nums2[${String(k)}]`, S(x)] as const);
    const match = i !== null && j !== null && j < input.nums2.length ? input.nums1[i] === input.nums2[j] : null;
    return hashViz(input.nums1, rows, i !== null && i < input.nums1.length ? i : null, j !== null && j < input.nums2.length ? `nums2[${String(j)}]` : null, match);
  },
  brute: {
    name: 'Compare every pair of positions',
    idea: 'For every index i of nums1 and every index j of nums2, check whether the values are equal, and keep the smallest i + j among equal pairs. n² comparisons in all.',
    watch: ['i', 'j', 'best'],
    listing: `function solve({ nums1, nums2 }) {
  let best = -1;
  for (let i = 0; i < nums1.length; i++) {
    for (let j = 0; j < nums2.length; j++) {
      if (nums1[i] === nums2[j] && (best === -1 || i + j < best)) {
        best = i + j;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at -1, meaning "no common value found yet".', '-1 is also the required answer when nothing is shared.', 'Any real index sum is 0 or more, so -1 cannot be confused with one.', 'Infinity would also work but then needs converting to -1 at the end.', 'A running minimum with a "none" sentinel.'),
      N(3, 'Picks a position i in nums1.', 'Every position may be part of the best pair.', 'i runs over all indices of nums1.', 'Sorting would lose the original positions the answer depends on.', 'The outer loop of an all-pairs search.'),
      N(4, 'Picks a position j in nums2.', 'Each i must be compared with every position of the other array.', 'j runs over all indices of nums2.', 'A hash map lookup would replace this whole loop.', 'The inner loop of an all-pairs search.'),
      N(5, 'Checks for equal values with a smaller index sum than the best.', 'Only equal values count, and only a smaller sum improves the answer.', 'best === -1 accepts the first match; otherwise i + j must beat best.', 'Splitting into two ifs is equally correct, just longer.', 'Filtering and minimising in one test.'),
      N(6, 'Records i + j as the new best.', 'It is the smallest sum of a matching pair seen so far.', 'A plain assignment.', 'Storing the value too would let you report which element it was.', 'Updating a running minimum.'),
      N(10, 'Returns the smallest index sum, or -1.', 'Every pair has been checked.', 'best is still -1 only if no value was shared.', 'Returning the shared value itself answers a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Two nested loops over n positions each make n² comparisons; only the best sum is stored.' },
  },
  optimal: {
    name: 'Remember each value\'s first index in nums2',
    idea: 'For a given value, the best partner in nums2 is its first occurrence. Store that first index in a hash map in one pass over nums2, then pass over nums1 once and look each value up, keeping the smallest i + first index.',
    watch: ['first', 'j', 'best', 'i', 'sum'],
    pic(v, input) {
      const first = v['first'] instanceof Map ? (v['first'] as Map<number, number>) : new Map<number, number>();
      const i = num(v['i']);
      const j = num(v['j']);
      if (i === null) {
        const jj = j !== null && j < input.nums2.length ? j : null;
        return hashViz(input.nums2, first, jj, jj === null ? null : S(input.nums2[jj]), null);
      }
      const ii = i < input.nums1.length ? i : null;
      const key = ii === null ? null : input.nums1[ii];
      return hashViz(input.nums1, first, ii, key === undefined || key === null ? null : S(key), key === undefined || key === null ? null : first.has(key));
    },
    listing: `function solve({ nums1, nums2 }) {
  const first = new Map();
  for (let j = 0; j < nums2.length; j++) {
    if (!first.has(nums2[j])) {
      first.set(nums2[j], j);
    }
  }
  let best = -1;
  for (let i = 0; i < nums1.length; i++) {
    if (first.has(nums1[i])) {
      const sum = i + first.get(nums1[i]);
      if (best === -1 || sum < best) {
        best = sum;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates first, a map from value to its first index in nums2.', 'Looking a value up in a map takes O(1) on average instead of scanning nums2.', 'A Map keeps negative numbers as real number keys.', 'A plain object would turn keys into strings; that works but is less clean.', 'Indexing one array before searching it.'),
      N(3, 'Walks through nums2, position j.', 'Every value of nums2 must be recorded.', 'j runs from the first index to the last.', 'Walking from the right and always overwriting also leaves the first index.', 'Building a lookup table in one pass.'),
      N(4, 'Checks whether this value is new to the map.', 'Only the first, smallest index of a value is useful.', 'has() is true if the value was seen at an earlier j.', 'Overwriting would keep the last index, which gives larger sums.', 'Keeping the first occurrence of a key.'),
      N(5, 'Stores j as this value\'s first index.', 'Later lookups from nums1 pair with this position.', 'set(value, j) adds the entry.', 'Storing a list of all indices is unnecessary: the smallest one always wins.', 'Recording a first occurrence.'),
      N(8, 'Starts best at -1, meaning "no common value yet".', '-1 is the required answer when nothing is shared.', 'Any real sum is 0 or more.', 'Infinity plus a final conversion would also work.', 'A running minimum with a sentinel.'),
      N(9, 'Walks through nums1, position i.', 'Every position of nums1 can be part of the best pair.', 'i runs over all indices.', 'Stopping once i exceeds best would save time but is not needed.', 'Probing a lookup table.'),
      N(10, 'Checks whether nums1[i] also occurs in nums2.', 'Only shared values form a valid pair.', 'One O(1) average map lookup.', 'Scanning nums2 here is the brute force again.', 'Testing membership with a hash map.'),
      N(11, 'Computes sum, this position plus the value\'s first index in nums2.', 'That is the best pair this i can make.', 'get() returns the stored first index.', 'Reading every index of the value in nums2 cannot do better than the first.', 'Scoring a candidate.'),
      N(12, 'Checks whether sum beats the best so far.', 'The answer is the smallest sum over all shared values.', 'best === -1 accepts the first match.', 'Math.min with a sentinel of Infinity does the same.', 'Updating a running minimum.'),
      N(13, 'Records sum as the new best.', 'It is the smallest index sum seen so far.', 'A plain assignment.', 'Also storing nums1[i] would let you report the value.', 'Updating a running minimum.'),
      N(17, 'Returns the smallest index sum, or -1.', 'Every position of nums1 has been checked against the map.', 'best is -1 only if no value was shared.', 'Returning the value instead would answer a different question.', 'The end of a hash-map search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass over nums2 to fill the map and one over nums1 to probe it, each lookup O(1) on average; the map holds up to n entries.' },
  },
  teaching: {
    statement: 'You get two integer arrays of the same length. Look for a value that appears in both: if it sits at index i in the first array and index j in the second, its cost is i + j. Return the smallest cost over all such pairs, or -1 if the arrays have no value in common.',
    inputFormat: 'nums1, nums2: two lists of integers (possibly negative) of the same length.',
    outputFormat: 'One integer: the smallest i + j with nums1[i] = nums2[j], or -1.',
    intuition: 'Fix a position i in nums1. Among the matching positions in nums2, the earliest one gives the smallest sum. So all you need to know about nums2 is, for each value, where it first appears; a hash map answers that instantly.',
    bruteForce: 'Compare every pair of positions and keep the smallest i + j of equal pairs: O(n²) time, O(1) memory.',
    optimal: 'Map each value of nums2 to its first index, then scan nums1 and look each value up: O(n) time, O(n) memory.',
    edgeCases: ['n = 1 → either the two numbers are equal (answer 0) or not (answer -1).', 'No shared value → -1.', 'Negative numbers are ordinary keys.', 'A value repeated in nums2 → only its first index matters.', 'With n up to 100,000 the n² pair check is too slow.'],
    mistakes: ['Overwriting the map entry on duplicates so it keeps the last index, giving sums that are too large.', 'Starting best at 0, which no real pair can beat.', 'Using a plain object and comparing string keys with numbers.'],
    hints: ['For one fixed position in nums1, which matching position in nums2 is best?', 'What single fact about each value of nums2 do you need, and what structure gives it in O(1)?'],
    interview: 'State the brute force, then point out that only the first occurrence per value matters, which leads to the hash map. Mention that stopping the scan once i alone exceeds the best sum is a small extra speed-up.',
  },
  examples: [
    { name: 'Several shared values', raw: { nums1: '8, -3, 5, 0', nums2: '0, 5, 7, -3' }, why: '-3 costs 1 + 3 = 4, 5 costs 2 + 1 = 3, 0 costs 3 + 0 = 3: the answer is 3, and the later match does not beat it.' },
    { name: 'Nothing shared', raw: { nums1: '1, 2', nums2: '3, 4' }, why: 'No value appears in both arrays, so the answer is -1.' },
    { name: 'One number each', raw: { nums1: '-7', nums2: '-7' }, why: 'The smallest case: the only values match at index 0 + 0 = 0.' },
    { name: 'Repeats', raw: { nums1: '4, 4, 9', nums2: '9, 4, 4' }, why: 'The map keeps 4 at its first index 1, so 4 costs 0 + 1 = 1, better than 9 at 2 + 0 = 2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAXN);
    const span = rand() < 0.7 ? 6 : LIM;
    const a = Array.from({ length: n }, () => randInt(rand, -span, span));
    const b = Array.from({ length: n }, () => randInt(rand, -span, span));
    return { nums1: a.join(', '), nums2: b.join(', ') };
  },
});
