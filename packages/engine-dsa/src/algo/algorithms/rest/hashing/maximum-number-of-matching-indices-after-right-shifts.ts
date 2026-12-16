import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums1: number[];
  readonly nums2: number[];
}

const MAX_LEN = 8;
const HI = 1000000000;

const header = solveNote(
  'returns the largest number of positions where nums1 and nums2 agree, over every way of rotating nums1 to the right',
  'nums1 and nums2, two lists of the same length',
  'A plain function fits: two lists go in and one count comes out.',
  'Aligning two circular sequences: matching a rotated schedule, a circular buffer, or a shifted signal.',
);

/** The rotated copy (or nums1) above nums2, the compared column lit. */
function rows(top: number[], input: In, i: number | null, label: string): Viz {
  const n = input.nums2.length;
  const tone = (k: number): 'on' | 'done' | 'plain' => (i !== null && k === i ? 'on' : top[k] === input.nums2[k] ? 'done' : 'plain');
  return gridViz([top.map(S), input.nums2.map(S)], {
    tones: [top.map((_, k) => tone(k)), input.nums2.map((_, k) => tone(k))],
    rowLabels: [label, 'nums2'],
    colLabels: Array.from({ length: n }, (_, k) => S(k)),
    depsLabel: 'lit: the column being compared; shaded: columns that already match',
  });
}

export const maximumNumberOfMatchingIndicesAfterRightShifts = problem<In, number>({
  id: 'maximum-number-of-matching-indices-after-right-shifts',
  title: 'Maximum Number of Matching Indices After Right Shifts',
  source: restCredit(783, 'Maximum Number of Matching Indices After Right Shifts', [
    tufPage('maximum-number-of-matching-indices-after-right-shifts', 'Maximum Number of Matching Indices After Right Shifts'),
    doocs(3400, 'Maximum Number of Matching Indices After Right Shifts'),
    leetcode('maximum-number-of-matching-indices-after-right-shifts', 3400, 'Maximum Number of Matching Indices After Right Shifts'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0783'],
  fields: [
    { name: 'nums1', label: 'List to rotate (nums1)', hint: `1 to ${S(MAX_LEN)} whole numbers from 1 to 10⁹, separated by commas.` },
    { name: 'nums2', label: 'Fixed list (nums2)', hint: `Same length as nums1; whole numbers from 1 to 10⁹, separated by commas.` },
  ],
  limits: `Both lists 1–${S(MAX_LEN)} numbers long (equal lengths), each value from 1 to 10⁹. (The original allows 3000 numbers; eight keeps every shift and comparison visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums1'], 'nums1', { min: 1, max: MAX_LEN, lo: 1, hi: HI });
    if (!a.ok) return a;
    const b = intList(raw['nums2'], 'nums2', { min: 1, max: MAX_LEN, lo: 1, hi: HI });
    if (!b.ok) return b;
    if (a.input.length !== b.input.length) return err('nums2', `nums2 has ${S(b.input.length)} numbers but nums1 has ${S(a.input.length)}; they must be the same length.`);
    return { ok: true, input: { nums1: a.input, nums2: b.input } };
  },
  oracle({ nums1, nums2 }) {
    const n = nums1.length;
    let best = 0;
    for (let s = 0; s < n; s++) {
      const m = nums2.filter((x, k) => nums1[(k - s + n) % n] === x).length;
      if (m > best) best = m;
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' && v['i'] < input.nums1.length ? v['i'] : null;
    if (Array.isArray(v['cur'])) {
      return rows(v['cur'] as number[], input, i, 'nums1 shifted');
    }
    if (v['votes'] instanceof Map) {
      const votes = v['votes'] as Map<number, number>;
      const table = [...votes].map(([k, c]) => [`shift ${S(k)}`, `${S(c)} match${c === 1 ? '' : 'es'}`] as const);
      const hot = typeof v['shift'] === 'number' ? `shift ${S(v['shift'])}` : null;
      return hashViz(input.nums1, table, i, hot, hot === null ? null : votes.has(v['shift'] as number));
    }
    if (v['where'] instanceof Map) {
      const where = v['where'] as Map<number, number[]>;
      const table = [...where].map(([k, js]) => [S(k), `at ${js.join(', ')} in nums2`] as const);
      const j = typeof v['j'] === 'number' && v['j'] < input.nums2.length ? v['j'] : null;
      const hot = j === null ? null : S(input.nums2[j]);
      return hashViz(input.nums2, table, j, hot, j === null ? null : where.has(input.nums2[j] ?? 0));
    }
    return rows(input.nums1, input, null, 'nums1');
  },
  brute: {
    name: 'Rotate a copy, count matches each time',
    idea: 'There are only n different rotations. Start with a copy of nums1, count the positions where it agrees with nums2, then rotate the copy one step right and count again, n times in all. Keep the best count.',
    watch: ['shift', 'cur', 'i', 'match', 'best'],
    listing: `function solve({ nums1, nums2 }) {
  const n = nums1.length;
  let cur = nums1.slice();
  let best = 0;
  for (let shift = 0; shift < n; shift++) {
    let match = 0;
    for (let i = 0; i < n; i++) {
      if (cur[i] === nums2[i]) {
        match++;
      }
    }
    best = Math.max(best, match);
    cur = [cur[n - 1], ...cur.slice(0, n - 1)];
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the common length of the lists.', 'The number of rotations and the loop bounds both equal n.', 'Read once from nums1.length; nums2 has the same length.', 'Writing nums1.length everywhere works but is longer.', 'Naming a size used in several places.'),
      N(3, 'Makes a working copy of nums1.', 'The copy is rotated step by step; the input must stay unchanged.', 'slice with no arguments copies the whole array.', 'Computing rotated positions with % avoids the copy entirely.', 'Simulating a process on a scratch copy.'),
      N(4, 'Starts the best count at zero.', 'If no rotation matches anywhere, zero is the answer.', 'A plain number variable.', 'Starting at the count for shift 0 would save one comparison.', 'A running maximum.'),
      N(5, 'Tries each of the n rotations, shift = 0 to n - 1.', 'After n right shifts the list is back where it started, so n rotations cover everything.', 'shift counts how many single right shifts cur has had.', 'Looping more than n times would only repeat rotations already tried.', 'Enumerating the rotations of a circular array.'),
      N(6, 'Resets the match counter for this rotation.', 'Each rotation is scored on its own.', 'match starts at 0 and the inner loop raises it.', 'Counting with filter(...).length does the same in one call.', 'Scoring one candidate.'),
      N(7, 'Walks over every position i.', 'Every column could be a matching index.', 'i runs from 0 to n - 1.', 'Stopping early is not possible: every column counts.', 'Comparing two arrays position by position.'),
      N(8, 'Checks whether the rotated copy agrees with nums2 at i.', 'A matching index is a position where both lists hold the same value.', 'A strict equality test between two numbers.', 'Values up to 10⁹ fit exactly in a JavaScript number, so === is safe.', 'Testing one column.'),
      N(9, 'Adds one to this rotation\'s matches.', 'Column i agrees.', 'The ++ operator raises match by one.', 'Keeping the list of matching columns would show where, not just how many.', 'Tallying matches.'),
      N(12, 'Keeps the larger of best and this rotation\'s count.', 'The answer is the best count over all rotations.', 'Math.max returns the bigger number.', 'An if (match > best) best = match; does the same.', 'Updating a running maximum.'),
      N(13, 'Rotates the copy one step to the right.', 'The next pass must score the next rotation.', 'The last value moves to the front and the rest shift one place right.', 'cur.unshift(cur.pop()) rotates in place with the same effect.', 'Simulating one right shift of a circular array.'),
      N(15, 'Returns the largest number of matches.', 'All n rotations have been scored.', 'best holds the maximum seen.', 'Returning the shift too would say which rotation wins.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'n rotations, each scored in n steps and rebuilt in n steps; the rotated copy takes n memory.' },
  },
  optimal: {
    name: 'Let every matching pair vote for its shift',
    idea: 'A value at position i of nums1 lands on position j of nums2 after exactly (j - i + n) % n right shifts. Index nums2 by value, then for each nums1[i] look up the positions j holding the same value and add a vote to that shift. The shift with the most votes is the answer.',
    watch: ['j', 'where', 'i', 'shift', 'votes', 'best'],
    listing: `function solve({ nums1, nums2 }) {
  const n = nums1.length;
  const where = new Map();
  for (let j = 0; j < n; j++) {
    if (!where.has(nums2[j])) {
      where.set(nums2[j], []);
    }
    where.get(nums2[j]).push(j);
  }
  const votes = new Map();
  let best = 0;
  for (let i = 0; i < n; i++) {
    for (const j of where.get(nums1[i]) ?? []) {
      const shift = (j - i + n) % n;
      votes.set(shift, (votes.get(shift) ?? 0) + 1);
      best = Math.max(best, votes.get(shift));
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the common length of the lists.', 'Shifts are counted modulo n.', 'Read once from nums1.length.', 'Using nums2.length would be the same number.', 'Naming a size used in several places.'),
      N(3, 'Creates a map from value to its positions in nums2.', 'Each nums1 value then finds every matching spot in nums2 without a scan.', 'A Map whose keys are values and whose entries are lists of indices.', 'Scanning nums2 for every nums1 value would bring back the O(n²) comparison.', 'Indexing one list by value before probing it.'),
      N(4, 'Walks over nums2 once to fill the index.', 'Every position of nums2 must be recorded under its value.', 'j runs from 0 to n - 1.', 'A for...of with entries() does the same.', 'Building a lookup table in one pass.'),
      N(5, 'Checks whether this value has no list yet.', 'The first time a value is seen it needs an empty list.', 'has tests for the key without reading it.', 'get(...) ?? [] plus set every time does the same with more writes.', 'Creating a bucket on first use.'),
      N(6, 'Creates an empty position list for this value.', 'Positions of this value will be appended to it.', 'set stores a new empty array under the value.', 'Storing only the first position would lose repeated values.', 'Creating a bucket on first use.'),
      N(8, 'Appends position j to the value\'s list.', 'A value may appear several times in nums2, and each spot is a possible match.', 'get returns the stored array; push adds j to it in place.', 'Building the lists with a reduce is the same work in one expression.', 'Grouping indices by value.'),
      N(10, 'Creates the vote counter, from shift to number of matches.', 'Each matching pair of positions supports exactly one shift.', 'A Map from shift amount to its count of votes.', 'An array of n zeros also works, since shifts are 0 to n - 1.', 'Counting how many pieces of evidence point to each candidate.'),
      N(11, 'Starts the best count at zero.', 'If no value of nums1 occurs in nums2, nothing ever matches.', 'A plain number variable.', 'Scanning the votes at the end for the maximum also works.', 'A running maximum.'),
      N(12, 'Takes each position i of nums1.', 'Every value of nums1 may match some spots in nums2.', 'i runs from 0 to n - 1.', 'Looping over nums2 and indexing nums1 instead is symmetric.', 'Probing a lookup table with each item.'),
      N(13, 'Visits every position j of nums2 holding the same value.', 'Each such pair (i, j) is a match under exactly one shift.', 'The map gives the position list; ?? [] gives no positions for an absent value.', 'A value absent from nums2 contributes no votes, so it is skipped for free.', 'Visiting only the pairs that can matter.'),
      N(14, 'Works out the shift that moves position i onto position j.', 'After s right shifts, the value from position i sits at (i + s) % n.', 'Solving (i + s) % n = j gives s = (j - i + n) % n; adding n keeps it non-negative.', 'Without + n a negative remainder would appear in JavaScript.', 'Converting a pair of positions into a rotation amount.'),
      N(15, 'Adds one vote to that shift.', 'Under this shift, the pair (i, j) is one matching index.', 'get returns undefined for a new shift, so ?? 0 starts it at zero.', 'An array indexed by shift would avoid the map lookups.', 'Building a frequency table of candidates.'),
      N(16, 'Keeps the larger of best and this shift\'s votes.', 'The shift with the most votes gives the most matching indices.', 'Math.max with the updated count.', 'Taking the maximum of all votes once at the end does the same.', 'Updating a running maximum as counts grow.'),
      N(19, 'Returns the largest number of matches.', 'Every matching pair has voted.', 'best equals the highest vote count, or 0 if nothing matched.', 'Returning the winning shift as well would say how far to rotate.', 'The end of a voting solution.'),
    ],
    complexity: { time: 'O(n + P)', space: 'O(n)', reason: 'Building the index takes n steps; then each of the P pairs of equal values votes once. P is at most n² (all values equal), so the worst case is O(n²), like the brute force, but distinct values make it linear.' },
  },
  teaching: {
    statement: 'You are given two lists of positive whole numbers, nums1 and nums2, of the same length. A right shift moves every value of nums1 one place to the right, and the last value wraps around to the front. You may shift nums1 as many times as you like. An index matches when nums1 and nums2 hold the same value there. Return the largest possible number of matching indices.',
    inputFormat: 'nums1 and nums2: two lists of the same length, 1 or more numbers, each from 1 to 10⁹.',
    outputFormat: 'One whole number: the most matching indices any number of right shifts can achieve.',
    intuition: 'Only n rotations exist, so trying each one works. Better, a matching pair of equal values at i in nums1 and j in nums2 fixes the rotation: (j - i + n) % n. Counting how many pairs agree on each rotation answers the question directly.',
    bruteForce: 'Rotate a copy n times and count matching positions each time: O(n²) time, O(n) memory. Reading the rotated value as nums1[(i - s + n) % n] removes the copy and gives O(1) extra memory.',
    optimal: 'Index nums2 by value, let every equal pair vote for the shift that lines it up, and return the top vote: O(n + P) time where P is the number of equal-value pairs, O(n) memory.',
    edgeCases: ['Length 1 → the answer is 1 if the two values are equal, else 0.', 'No value in common → the answer is 0.', 'Values near 10⁹ are compared exactly; nothing is added or multiplied, so nothing overflows.', 'All values equal → every shift matches everywhere and the answer is n.'],
    mistakes: ['Getting the shift direction backwards; it does not change the maximum here, but it breaks any answer that must name the shift.', 'Computing (j - i) % n without adding n, which can be negative in JavaScript and many other languages.', 'Trying more than n shifts, which only repeats rotations.'],
    hints: ['How many different rotations of a list of length n are there?', 'If nums1[i] equals nums2[j], how many right shifts would put them in the same column?'],
    interview: 'Ask about the length and whether shifting nums2 is also allowed. The O(n²) rotation scan is acceptable for n ≤ 3000; mention the modular index trick to avoid copies, then the shift-voting hash map as the improvement when values are mostly distinct.',
  },
  examples: [
    { name: 'One shift lines up most values', raw: { nums1: '4, 9, 7, 2, 5', nums2: '5, 4, 9, 7, 6' }, why: 'One right shift wraps 5 to the front and puts 4, 9 and 7 in place too: 4 matches; only the last column (2 against 6) differs.' },
    { name: 'Single values', raw: { nums1: '8', nums2: '8' }, why: 'Length 1: no shift changes anything, and the values agree, so the answer is 1.' },
    { name: 'Nothing in common', raw: { nums1: '1, 2, 3', nums2: '4, 5, 6' }, why: 'No value of nums1 appears in nums2, so every shift gives 0.' },
    { name: 'Repeated values and huge numbers', raw: { nums1: '1000000000, 3, 1000000000, 3', nums2: '3, 1000000000, 3, 1000000000' }, why: 'Repeated values give several positions per value; shifts 1 and 3 both line up all four.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const hi = rand() < 0.75 ? 3 : HI;
    const a = Array.from({ length: n }, () => randInt(rand, 1, hi));
    const b = rand() < 0.4 ? a.map((_, k) => a[(k + n - (randInt(rand, 0, n - 1) % n)) % n] ?? 1) : Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums1: a.join(', '), nums2: b.join(', ') };
  },
});
