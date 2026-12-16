import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 12;
const LIM = 9;

const header = solveNote(
  'returns true when three cut positions i, j, k split nums into four parts with equal sums, and false otherwise',
  'nums',
  'A plain function fits: one array goes in and one yes/no answer comes out.',
  'Partition questions: cutting a sequence into equal-weight pieces around separators.',
);

export const splitArrayWithEqualSum = problem<In, boolean>({
  id: 'split-array-with-equal-sum',
  title: 'Split Array with Equal Sum',
  source: restCredit(500, 'Split Array with Equal Sum', [
    tufPage('split-array-with-equal-sum', 'Split Array with Equal Sum'),
    doocs(548, 'Split Array with Equal Sum'),
    leetcode('split-array-with-equal-sum', 548, 'Split Array with Equal Sum'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0500'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from -${S(LIM)} to ${S(LIM)}, separated by commas. 1 to ${S(MAX_N)} of them.` }],
  limits: `1–${S(MAX_N)} numbers, each from -${S(LIM)} to ${S(LIM)}. (The original allows 2,000 numbers of size up to 10⁶; twelve keeps every triple of cuts in view.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: -LIM, hi: LIM });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const n = nums.length;
    const total = (from: number, to: number): number => nums.slice(from, to).reduce((s, x) => s + x, 0);
    for (let i = 1; i < n; i++) {
      for (let j = i + 2; j < n; j++) {
        for (let k = j + 2; k < n - 1; k++) {
          const parts = [total(0, i), total(i + 1, j), total(j + 1, k), total(k + 1, n)];
          if (parts.every((p) => p === parts[0])) return true;
        }
      }
    }
    return false;
  },
  format: (o) => (o ? 'true' : 'false'),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const name of ['i', 'j', 'k']) {
      const val = v[name];
      if (typeof val === 'number' && val < input.nums.length) marks[name] = val;
    }
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every triple of cuts with prefix sums',
    idea: 'Build prefix sums so any part\'s sum is one subtraction. Then try every allowed triple of cut positions i < j < k (with at least one number between neighbouring cuts) and compare the four part sums. About n³/6 triples, each checked in O(1).',
    watch: ['pre', 'i', 'j', 'k', 'a', 'b', 'c', 'd'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const pre = [0];
  for (const x of nums) {
    pre.push(pre[pre.length - 1] + x);
  }
  for (let i = 1; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      for (let k = j + 2; k < n - 1; k++) {
        const a = pre[i];
        const b = pre[j] - pre[i + 1];
        const c = pre[k] - pre[j + 1];
        const d = pre[n] - pre[k + 1];
        if (a === b && b === c && c === d) {
          return true;
        }
      }
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Stores the length of nums as n.', 'The cut bounds and the last prefix sum all use it.', 'A plain constant read once.', 'Writing nums.length each time works but is longer.', 'Naming a size used in several bounds.'),
      N(3, 'Starts the prefix-sum list pre with 0.', 'pre[x] will be the sum of the first x numbers, and the empty prefix sums to 0.', 'pre has one more entry than nums when filled.', 'Summing each part with a loop would cost O(n) per check.', 'Prefix sums for O(1) range sums.'),
      N(4, 'Takes the next number x of nums.', 'Each number extends the running total by one step.', 'for…of reads the numbers left to right.', 'An index loop does the same.', 'Building a prefix-sum array.'),
      N(5, 'Appends the running total including x.', 'pre[x + 1] = pre[x] + nums[x] is the prefix-sum rule.', 'Reads the last entry and pushes it plus x.', 'Keeping a separate running variable is equivalent.', 'Building a prefix-sum array.'),
      N(7, 'Tries the first cut i, starting at 1.', 'The first part nums[0..i-1] must hold at least one number.', 'i runs upward; the inner loops stop it from going too far.', 'Bounding i by n - 5 skips passes that cannot succeed.', 'The outer loop of a search over cut positions.'),
      N(8, 'Tries the second cut j, at least two after i.', 'The second part between i and j must hold at least one number.', 'j starts at i + 2.', 'Starting at i + 1 would allow an empty middle part, which is not allowed.', 'Enumerating ordered cut positions with gaps.'),
      N(9, 'Tries the third cut k, at least two after j and before the last index.', 'The third and fourth parts must each hold at least one number.', 'k runs from j + 2 up to n - 2.', 'Letting k reach n - 1 would leave the last part empty.', 'Enumerating ordered cut positions with gaps.'),
      N(10, 'Takes a, the sum of the first part nums[0..i-1].', 'All four parts are compared.', 'pre[i] is exactly that sum.', 'A loop from 0 to i - 1 gives the same, more slowly.', 'Range sum from prefix sums.'),
      N(11, 'Takes b, the sum of the second part nums[i+1..j-1].', 'The cut number nums[i] itself belongs to no part.', 'pre[j] − pre[i + 1] skips everything up to and including the cut.', 'Using pre[i] instead of pre[i + 1] would wrongly include the cut.', 'Range sum from prefix sums.'),
      N(12, 'Takes c, the sum of the third part nums[j+1..k-1].', 'The part between the second and third cuts.', 'pre[k] − pre[j + 1].', 'A running sum per k would also work but is harder to read.', 'Range sum from prefix sums.'),
      N(13, 'Takes d, the sum of the last part nums[k+1..n-1].', 'The part after the third cut.', 'pre[n] is the total; subtracting pre[k + 1] removes all up to the cut.', 'Total − a − b − c − the three cuts gives it too.', 'Range sum from prefix sums.'),
      N(14, 'Checks whether all four sums are equal.', 'That is exactly what a valid split needs.', 'Three equalities chained with &&.', 'Comparing each to a only (a === b && a === c && a === d) is the same.', 'Testing a candidate against the goal.'),
      N(15, 'Answers true: a valid split exists.', 'One valid triple is enough; the rest need not be tried.', 'Returns at once from inside the loops.', 'Collecting every valid triple would answer a different question.', 'Early exit from an existence search.'),
      N(20, 'Answers false: no triple worked.', 'Every allowed set of cuts was tried and failed.', 'Also reached at once when nums is too short (under 7) for three cuts.', 'Throwing an error for short input would be wrong; false is the answer.', 'The end of an exhaustive existence search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n)', reason: 'Three nested loops over cut positions, each check is O(1) thanks to the n + 1 prefix sums.' },
  },
  optimal: {
    name: 'Fix the middle cut, remember the left sums in a set',
    idea: 'Fix the middle cut j. On its left, every first cut i that makes the two left parts equal gives a candidate sum; put these sums in a hash set. On its right, every third cut k that makes the two right parts equal gives a sum; if that sum is in the set, the four parts match. Each j costs O(n), so O(n²) in all.',
    watch: ['pre', 'j', 'seen', 'i', 'k', 'c'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const pre = [0];
  for (const x of nums) {
    pre.push(pre[pre.length - 1] + x);
  }
  for (let j = 3; j < n - 3; j++) {
    const seen = new Set();
    for (let i = 1; i < j - 1; i++) {
      if (pre[i] === pre[j] - pre[i + 1]) {
        seen.add(pre[i]);
      }
    }
    for (let k = j + 2; k < n - 1; k++) {
      const c = pre[k] - pre[j + 1];
      if (c === pre[n] - pre[k + 1] && seen.has(c)) {
        return true;
      }
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Stores the length of nums as n.', 'The cut bounds and the total prefix sum use it.', 'A plain constant read once.', 'Writing nums.length each time works but is longer.', 'Naming a size used in several bounds.'),
      N(3, 'Starts the prefix-sum list pre with 0.', 'pre[x] will be the sum of the first x numbers, so any part sum is one subtraction.', 'pre ends up one longer than nums.', 'Recomputing part sums with loops would add a factor of n.', 'Prefix sums for O(1) range sums.'),
      N(4, 'Takes the next number x of nums.', 'Each number extends the running total.', 'for…of reads the numbers left to right.', 'An index loop does the same.', 'Building a prefix-sum array.'),
      N(5, 'Appends the running total including x.', 'pre[x + 1] = pre[x] + nums[x].', 'Reads the last entry and pushes it plus x.', 'A separate running variable is equivalent.', 'Building a prefix-sum array.'),
      N(7, 'Fixes the middle cut j, from 3 up to n - 4.', 'Two parts and a cut must fit on each side: i ≥ 1 and j ≥ i + 2 give j ≥ 3; k ≤ n - 2 and k ≥ j + 2 give j ≤ n - 4.', 'j runs over every possible middle cut; short arrays skip the loop.', 'Fixing i or k instead leaves two free cuts on one side, which does not split the work.', 'Meet in the middle around a fixed split point.'),
      N(8, 'Starts an empty set seen for this j.', 'It will hold every sum the left half can make with two equal parts.', 'A new Set per j; left sums from another j do not apply.', 'A sorted list with binary search would also work, more slowly.', 'Remembering candidates from one side for O(1) lookup from the other.'),
      N(9, 'Tries each first cut i to the left of j.', 'Each i splits the left side into parts nums[0..i-1] and nums[i+1..j-1].', 'i runs from 1 to j - 2, so both parts are non-empty.', 'Stopping early when a match is found would miss other sums that may be needed.', 'Scanning one side of a fixed split.'),
      N(10, 'Checks whether the two left parts have equal sums.', 'Only then can this i be part of a valid split.', 'pre[i] is the first part; pre[j] − pre[i + 1] is the second.', 'Checking all four sums here is impossible: k is not chosen yet.', 'Filtering one half before matching.'),
      N(11, 'Records that sum in seen.', 'A right half with the same equal sum will complete a valid split.', 'Set.add ignores repeats.', 'A Map counting cuts per sum would also tell which i works.', 'Storing candidates for a later lookup.'),
      N(14, 'Tries each third cut k to the right of j.', 'Each k splits the right side into nums[j+1..k-1] and nums[k+1..n-1].', 'k runs from j + 2 to n - 2.', 'Doing the right side first and the left second works the same.', 'Scanning the other side of a fixed split.'),
      N(15, 'Takes c, the sum of the third part nums[j+1..k-1].', 'It must equal the last part and one of the remembered left sums.', 'pre[k] − pre[j + 1].', 'Inlining it into the condition twice would repeat the subtraction.', 'Range sum from prefix sums.'),
      N(16, 'Checks that the right parts are equal and that a left split had the same sum.', 'Then all four parts share one sum.', 'pre[n] − pre[k + 1] is the last part; seen.has(c) is an O(1) lookup.', 'Comparing against every left i would bring back O(n²) per j.', 'Matching the two halves through a hash set.'),
      N(17, 'Answers true: a valid split exists.', 'One match is enough.', 'Returns at once from inside the loops.', 'Collecting all splits would answer a different question.', 'Early exit from an existence search.'),
      N(21, 'Answers false: no middle cut worked.', 'Every j was tried with all its left and right cuts.', 'Also reached at once when nums is shorter than 7.', 'Throwing for short input would be wrong; false is the answer.', 'The end of an exhaustive existence search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'For each of the O(n) middle cuts, the left and right scans are O(n) each with O(1) set operations; pre and the set hold O(n) numbers.' },
  },
  teaching: {
    statement: 'Given a list of whole numbers, decide whether you can choose three cut positions i < j < k so that the numbers at the cuts are thrown away and the four remaining pieces all have the same sum. Every piece must hold at least one number: the first piece ends just before i, and there is at least one number between neighbouring cuts and after k.',
    inputFormat: 'nums: whole numbers (they may be negative), separated by commas.',
    outputFormat: 'true if such three cuts exist, false if no choice of cuts works.',
    intuition: 'The middle cut j splits the problem into two independent halves. The left half only has to make two equal parts, and the right half too; the split works when both halves agree on the sum. Store the left sums in a set and check each right sum against it.',
    bruteForce: 'Prefix sums, then try every triple (i, j, k) and compare four sums: O(n³) time, O(n) memory.',
    optimal: 'Fix j, collect the left equal-part sums in a set, look up each right equal-part sum: O(n²) time, O(n) memory.',
    edgeCases: ['Fewer than 7 numbers → four parts and three cuts cannot fit, so false.', 'Exactly 7 numbers → every piece is a single number at positions 0, 2, 4 and 6.', 'Negative numbers: equal sums can be zero or negative, so no early stop on "sum too big".', 'All zeros → any valid cut triple works.'],
    mistakes: ['Including the cut numbers in a part (pre[i] − pre[i] style off-by-one).', 'Allowing empty parts (j = i + 1 or k = n - 1).', 'Pruning when a running sum exceeds the target, which breaks with negative numbers.'],
    hints: ['If the middle cut is fixed, do the left half and the right half depend on each other?', 'What single number must the left half and the right half agree on?'],
    interview: 'Confirm that the cut elements are excluded and that parts must be non-empty. Present prefix sums first, then the O(n³) triple loop, then fixing the middle cut with a hash set for O(n²). Point out that negatives rule out two-pointer tricks.',
  },
  examples: [
    { name: 'A split with a negative piece', raw: { nums: '4, 7, 1, 3, -2, 6, -2, 5, 4' }, why: 'Cutting at 7, -2 and 5 leaves [4], [1, 3], [6, -2], [4], all summing to 4.' },
    { name: 'No cuts work', raw: { nums: '2, 1, 2, 3, 2, 1, 2, 5' }, why: 'Some halves balance on their own, but never both with the same sum: false.' },
    { name: 'Too short to cut', raw: { nums: '5, -1, 5' }, why: 'Three numbers cannot hold four parts and three cuts, so the loops never run.' },
    { name: 'Seven zeros', raw: { nums: '0, 0, 0, 0, 0, 0, 0' }, why: 'The smallest length that allows a split; every piece is one zero.' },
  ],
  generate(rand) {
    // Random lists almost never split, so half the time build one that does: four pieces with the
    // same sum, joined by three cut values (any value, since cuts are thrown away).
    if (rand() < 0.5) {
      const piece = (): number[] => {
        const len = randInt(rand, 1, 2);
        return Array.from({ length: len }, () => randInt(rand, -2, 2));
      };
      const first = piece();
      const target = first.reduce((a, b) => a + b, 0);
      const fit = (): number[] => {
        const p = piece();
        const sum = p.reduce((a, b) => a + b, 0);
        p[p.length - 1] = (p[p.length - 1] ?? 0) + target - sum;
        return p;
      };
      const cut = (): number => randInt(rand, -LIM, LIM);
      const nums = [...first, cut(), ...fit(), cut(), ...fit(), cut(), ...fit()];
      if (nums.length <= MAX_N && nums.every((x) => Math.abs(x) <= LIM)) return { nums: nums.join(', ') };
    }
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.6 ? 2 : LIM;
    const nums = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { nums: nums.join(', ') };
  },
});
