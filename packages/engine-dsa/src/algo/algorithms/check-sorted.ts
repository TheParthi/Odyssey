import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { tufCredit } from './sources.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] < nums[i - 1]) {
      return false;
    }
  }
  return true;
}`;

const bruteListing = `function solve({ nums }) {
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[j] < nums[i]) {
        return false;
      }
    }
  }
  return true;
}`;

const brute: Approach<In, boolean> = {
  key: 'brute',
  name: 'Compare every pair',
  idea: 'Straight from the definition: the array is sorted when no later element is smaller than an earlier one. Check every pair (i, j) with i < j. Correct, but about n² / 2 comparisons.',
  listing: bruteListing,
  syntaxLines: [6, 7, 8, 10],
  notes: [
    { line: 1, what: 'Declares the function; it answers yes or no about one array.', why: 'The playground and the tests call solve with the list.', how: 'The array is only read, never changed.', choice: 'Returning a boolean is the natural answer here.', when: 'Precondition checks before binary search or merging.' },
    { line: 2, what: 'Picks the earlier element of a pair.', why: 'Every pair must be in order, so every earlier position is tried.', how: 'A counting loop over i.', choice: 'Only neighbouring pairs need checking (the optimal approach).', when: 'Enumerating pairs.' },
    { line: 3, what: 'Picks a later element to compare with it.', why: 'Each pair (i, j) with i < j is checked once.', how: 'j starts at i + 1.', choice: 'Nothing simpler fits the definition.', when: 'Enumerating pairs.' },
    { line: 4, what: 'Checks whether the later element is smaller.', why: 'One such pair proves the array is not sorted.', how: 'Equal values pass: sorted means non-decreasing.', choice: 'Use <= if the task demands strictly increasing.', when: 'Validating order.' },
    { line: 5, what: 'Answers false at the first out-of-order pair.', why: 'Nothing later can repair it.', how: 'An early return ends both loops.', choice: 'Counting all bad pairs does needless work.', when: 'Searching for a counterexample.' },
    { line: 9, what: 'Answers true after every pair passed.', why: 'No later element is smaller than an earlier one.', how: 'A plain return after the loops.', choice: 'Nothing else needs computing.', when: 'The end of an all-pairs check.' },
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'About n² / 2 pair comparisons in the worst case; nothing extra is stored.' },
  run({ nums }, t) {
    for (let i = 0; i < nums.length; i++) {
      t.emit('i', 2, `Earlier element: ${String(nums[i])} at index ${String(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i]]);
      for (let j = i + 1; j < nums.length; j++) {
        t.emit('j', 3, `Compare it with ${String(nums[j])} at index ${String(j)}.`, arrayViz(nums, { marks: { i, j }, highlight: [i, j] }), [['i', i], ['j', j]]);
        const bad = (nums[j] ?? 0) < (nums[i] ?? 0);
        t.emit('test', 4, bad ? `${String(nums[j])} < ${String(nums[i])}: out of order.` : `${String(nums[j])} ≥ ${String(nums[i])}: this pair is fine.`, arrayViz(nums, { marks: { i, j }, highlight: [i, j] }), [['i', i], ['j', j]]);
        if (bad) {
          t.emit('fail', 5, 'Return false: a later element is smaller.', arrayViz(nums, { marks: { i, j }, highlight: [i, j] }), [['answer', false]]);
          return false;
        }
      }
    }
    t.emit('pass', 9, 'Every pair is in order: return true.', arrayViz(nums, { settled: nums.map((_, k) => k) }), [['answer', true]]);
    return true;
  },
};

export const checkSorted: AlgorithmDef<In, boolean> = {
  id: 'check-sorted',
  title: 'Check whether an array is sorted',
  source: tufCredit(743, 'Check if the Array is Sorted I', 36),
  family: 'array',
  catalogueIds: ['t0743'],
  optimalName: 'Check neighbouring pairs only',
  approaches: [brute],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers, commas between. Up to 16.' }],
  limits: '1–16 numbers, each from -99 to 99.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 16, lo: -99, hi: 99 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  run({ nums }, t) {
    for (let i = 1; i < nums.length; i++) {
      const ok = Array.from({ length: i }, (_, k) => k);
      t.emit('visit', 2, `i = ${String(i)}: compare the pair at indices ${String(i - 1)} and ${String(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i - 1, i], settled: ok }), [['i', i]]);
      const a = nums[i - 1] ?? 0;
      const b = nums[i] ?? 0;
      t.emit('compare', 3, b < a ? `${String(b)} < ${String(a)}: this pair goes down, so the array is not sorted.` : `${String(b)} ≥ ${String(a)}: this pair is in order.`, arrayViz(nums, { marks: { i }, highlight: [i - 1, i], settled: ok }), [['i', i]]);
      if (b < a) {
        t.emit('fail', 4, `Return false at the first descent — no need to look further.`, arrayViz(nums, { marks: { i }, highlight: [i - 1, i], settled: ok }), [['i', i]]);
        return false;
      }
    }
    t.emit('pass', 7, nums.length === 1 ? 'One number is sorted by definition.' : 'Every neighbouring pair is in order, so the whole array is non-decreasing.', arrayViz(nums, { settled: nums.map((_, k) => k) }), []);
    return true;
  },
  oracle({ nums }) {
    const s = [...nums].sort((a, b) => a - b);
    return s.every((v, i) => v === nums[i]);
  },
  format: (o) => String(o),
  listing,
  syntaxLines: [5, 6, 8],
  notes: [
    { line: 1, what: 'Declares the function; it answers yes or no about one array.', why: 'The playground and the tests call `solve({ nums })`.', how: 'The array is only read.', choice: 'Returning a boolean is the natural answer; returning the first bad index is a useful variant for debugging.', when: 'Precondition checks before binary search or merging.' },
    { line: 2, what: 'Walks every neighbouring pair (i − 1, i).', why: 'An array is sorted exactly when every neighbouring pair is in order — order is transitive.', how: 'Starts at 1 so `i - 1` is always valid.', choice: 'Comparing neighbours is n − 1 checks; comparing every pair would be O(n²) and prove nothing more.', when: 'Any local-implies-global property: sortedness, monotonic runs.' },
    { line: 3, what: 'Looks for a descent: a value smaller than the one before it.', why: 'One descent is enough to prove the array is not sorted.', how: 'Equal neighbours pass: "sorted" here means non-decreasing.', choice: '`<` allows duplicates; use `<=` if the task demands strictly increasing.', when: 'Validating order with duplicates allowed.' },
    { line: 4, what: 'Stops and answers false.', why: 'Nothing after the descent can repair it.', how: 'Early return skips the rest of the loop.', choice: 'Early exit makes the best case O(1); a flag that keeps scanning would always cost O(n).', when: 'Any "does a counterexample exist" scan.' },
    { line: 7, what: 'Answers true after the loop.', why: 'No descent was found among all n − 1 pairs.', how: 'Also covers a single element: the loop never runs.', choice: 'Sorting a copy and comparing is the brute-force check used as the oracle here: O(n log n).', when: 'End of an "all pairs pass" scan.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'At most n − 1 neighbour comparisons, stopping at the first descent; no extra storage.' },
  teaching: {
    statement: 'Given a list of whole numbers, report whether it is sorted in non-decreasing order — each number no smaller than the one before it.',
    inputFormat: 'A non-empty list of whole numbers.',
    outputFormat: '`true` if sorted, otherwise `false`.',
    intuition: 'Order is transitive: if every neighbour is in order, everything is. So only neighbours need checking, and the first bad pair settles it.',
    bruteForce: 'Sort a copy and compare it with the original: O(n log n) time, O(n) memory.',
    optimal: 'Compare each element with the one before it and stop at the first descent: O(n) time, O(1) memory.',
    edgeCases: ['One element → true.', 'Equal neighbours → still sorted.', 'Only the last pair is out of order → must still scan to the end.'],
    mistakes: ['Starting at i = 0 and reading `nums[-1]`.', 'Using `<=` and calling [1, 1, 2] unsorted.', 'Checking only first versus last element.'],
    hints: ['If a ≤ b and b ≤ c, what do you know about a and c?', 'What is the smallest piece of evidence that an array is not sorted?'],
    interview: 'Ask whether duplicates count as sorted (non-decreasing versus strictly increasing) before writing the comparison.',
  },
  examples: [
    { name: 'Sorted with repeats', raw: { nums: '1, 2, 2, 3, 3, 4' }, why: 'Equal neighbours pass; answer true.' },
    { name: 'Descent at the end', raw: { nums: '1, 2, 3, 5, 4' }, why: 'The scan runs almost to the end before failing.' },
    { name: 'Single value', raw: { nums: '42' }, why: 'No pairs to check; true.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const vals = Array.from({ length: n }, () => randInt(rand, -20, 20));
    if (rand() < 0.5) vals.sort((a, b) => a - b);
    return { nums: vals.join(', ') };
  },
};
