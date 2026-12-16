import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns how many values are always found by a binary search that picks its middle at random',
  'nums',
  'A plain function; the list is only read.',
  'Judging which items a search over unsorted data can be trusted to find, whatever choices it makes.',
);

/**
 * Whether the random-pivot search is guaranteed to find nums[t]: every pivot it might choose in
 * [lo, hi] must lead to a range where it is still guaranteed. Memoised over (lo, hi).
 */
function alwaysFound(nums: ReadonlyArray<number>, t: number): boolean {
  const target = nums[t] ?? 0;
  const memo = new Map<string, boolean>();
  const go = (lo: number, hi: number): boolean => {
    if (lo > hi) return false;
    const key = `${String(lo)},${String(hi)}`;
    const seen = memo.get(key);
    if (seen !== undefined) return seen;
    let ok = true;
    for (let p = lo; p <= hi && ok; p++) {
      const x = nums[p] ?? 0;
      if (x === target) continue;
      ok = x < target ? go(p + 1, hi) : go(lo, p - 1);
    }
    memo.set(key, ok);
    return ok;
  };
  return go(0, nums.length - 1);
}

export const binarySearchableNumbers = problem<In, number>({
  id: 'binary-searchable-numbers-in-an-unsorted-array',
  title: 'Binary Searchable Numbers in an Unsorted Array',
  source: restCredit(460, 'Binary Searchable Numbers in an Unsorted Array', [
    page('TakeUForward practice page: "Binary Searchable Numbers in an Unsorted Array"', 'https://takeuforward.org/practice/dsa/binary-searchable-numbers-in-an-unsorted-array'),
    doocs(1966, 'Binary Searchable Numbers in an Unsorted Array'),
    leetcode('binary-searchable-numbers-in-an-unsorted-array', 1966, 'Binary Searchable Numbers in an Unsorted Array'),
  ]),
  family: 'array',
  catalogueIds: ['t0460'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Distinct whole numbers from -100000 to 100000, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 distinct values, each from -100,000 to 100,000. (The original allows up to 100,000 values; ten keeps every comparison visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -100000, hi: 100000 });
    if (!a.ok) return a;
    const dup = a.input.find((x, i) => a.input.indexOf(x) !== i);
    if (dup !== undefined) return err('nums', `${S(dup)} appears more than once; the values must all be different.`);
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    return nums.filter((_, t) => alwaysFound(nums, t)).length;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    const okArr = Array.isArray(v['ok']) ? (v['ok'] as unknown[]) : null;
    const settled = okArr === null ? [] : okArr.flatMap((x, k) => (x === false ? [] : [k])).filter((k) => typeof v['minRight'] === 'number' && typeof v['i'] === 'number' && k > v['i']);
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Check every value against all the others',
    idea: 'A value is always found exactly when everything to its left is smaller and everything to its right is larger: then every pivot sends the search towards it and never throws it away. Check that rule for each value by looking at all the other values — about n² comparisons.',
    watch: ['i', 'j', 'ok', 'count'],
    listing: `function solve({ nums }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    let ok = true;
    for (let j = 0; j < nums.length; j++) {
      if ((j < i && nums[j] > nums[i]) || (j > i && nums[j] < nums[i])) {
        ok = false;
      }
    }
    if (ok) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of always-found values at 0.', 'Nothing has been checked yet.', 'A counter that grows by one per good value.', 'Collecting the good values in a list would also show which ones they are.', 'Counting items that pass a test.'),
      N(3, 'Picks the value at position i to test.', 'Every value has to be judged on its own.', 'i runs over every index.', 'There is no shortcut in this version; the optimal one shares work between values.', 'The outer loop of a per-item check.'),
      N(4, 'Assumes this value is always found until proven otherwise.', 'One bad neighbour is enough to rule it out.', 'A flag set to true, cleared by any violation.', 'Breaking out on the first violation saves time but not big-O.', 'A "for all" test with a flag.'),
      N(5, 'Compares it with every other position j.', 'The rule talks about all values to the left and all to the right.', 'j runs over every index; j = i is skipped by the test below.', 'Two loops, one left and one right, are the same work split in two.', 'The inner loop of a per-item check.'),
      N(6, 'Checks for a larger value on the left or a smaller one on the right.', 'Such a value, if picked as the pivot, would send the search away from position i.', 'The two cases are joined with ||; j = i matches neither.', 'Checking sortedness of the whole list misses that only the order around i matters.', 'Testing one violation of a "for all" rule.'),
      N(7, 'Marks the value as not always found.', 'A pivot exists that throws it out of the search range.', 'Clears the flag; later comparisons cannot set it back.', 'A break here would stop early with the same result.', 'Recording a failed test.'),
      N(10, 'Checks whether the value passed every comparison.', 'Only values with no violation count.', 'Reads the flag after the inner loop.', 'Counting violations and testing for 0 is equivalent.', 'Acting on a "for all" result.'),
      N(11, 'Counts this value as always found.', 'Everything left of it is smaller and everything right of it is larger.', 'The counter grows by one.', 'Pushing i into a list would record which values count.', 'Counting a passing item.'),
      N(14, 'Returns the number of always-found values.', 'Every value has been judged.', 'count holds the answer.', 'Returning the values themselves answers a different question.', 'The end of a per-item check.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n values is compared with all n positions; only a flag and a counter are kept.' },
  },
  optimal: {
    name: 'Prefix maximum and suffix minimum',
    idea: '"Everything to the left is smaller" means the value beats the largest value before it; "everything to the right is larger" means it is below the smallest value after it. A left-to-right pass carries the running maximum, a right-to-left pass carries the running minimum, and a value that survives both counts.',
    watch: ['i', 'maxLeft', 'minRight', 'ok', 'count'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const ok = new Array(n).fill(true);
  let maxLeft = -Infinity;
  for (let i = 0; i < n; i++) {
    if (nums[i] < maxLeft) {
      ok[i] = false;
    }
    maxLeft = Math.max(maxLeft, nums[i]);
  }
  let minRight = Infinity;
  let count = 0;
  for (let i = n - 1; i >= 0; i--) {
    if (nums[i] > minRight) {
      ok[i] = false;
    }
    minRight = Math.min(minRight, nums[i]);
    if (ok[i]) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Stores the number of values, n.', 'Both passes run over all n positions.', 'A constant read once.', 'Writing nums.length everywhere works the same.', 'Naming a size used several times.'),
      N(3, 'Creates one flag per value, all true for now.', 'The left pass and the right pass may each rule a value out; a value counts only if neither does.', 'new Array(n).fill(true).', 'Storing the whole prefix-max and suffix-min arrays also works, with two arrays instead of one.', 'Combining two passes through shared flags.'),
      N(4, 'Starts the largest value seen on the left at minus infinity.', 'Before index 0 there is nothing on the left, so no value is blocked.', '-Infinity is smaller than every number.', 'Starting at nums[0] needs index 0 handled separately.', 'Seeding a running maximum.'),
      N(5, 'Walks from left to right.', 'The running maximum must hold everything before i, so the walk goes forwards.', 'i runs from 0 to n - 1.', 'A single pass cannot also know what lies to the right; that is the second loop\'s job.', 'A prefix pass over the list.'),
      N(6, 'Checks whether something on the left is larger than this value.', 'If the largest value on the left beats it, picking that value as the pivot drops it and everything to its right, position i included.', 'Compares with maxLeft, the largest of nums[0..i-1].', 'Comparing with every left value is the brute force; the maximum stands for all of them.', 'Testing against a prefix maximum.'),
      N(7, 'Rules this value out.', 'A larger value sits to its left, so some pivot choice loses it.', 'Clears its flag.', 'Counting here directly is impossible, because the right side is not checked yet.', 'Recording a failed test.'),
      N(9, 'Adds this value to the running maximum.', 'Later positions must be compared with it too.', 'Math.max keeps the larger.', 'Updating before the check would compare the value with itself.', 'Extending a prefix maximum.'),
      N(11, 'Starts the smallest value seen on the right at infinity.', 'After the last index there is nothing on the right.', 'Infinity is larger than every number.', 'Starting at nums[n - 1] needs the last index handled separately.', 'Seeding a running minimum.'),
      N(12, 'Starts the count at 0.', 'Values are counted during the second pass, once both checks are known.', 'A plain counter.', 'A third pass over ok would also work.', 'Counting items that pass.'),
      N(13, 'Walks from right to left.', 'The running minimum must hold everything after i.', 'i runs from n - 1 down to 0.', 'Going forwards would need a precomputed suffix array.', 'A suffix pass over the list.'),
      N(14, 'Checks whether something on the right is smaller than this value.', 'Picking that smaller value as the pivot would discard everything left of it, including position i.', 'Compares with minRight, the smallest of nums[i+1..n-1].', 'Comparing with every right value is the brute force.', 'Testing against a suffix minimum.'),
      N(15, 'Rules this value out.', 'A smaller value sits to its right.', 'Clears its flag.', 'The flag may already be false from the left pass; clearing it again is harmless.', 'Recording a failed test.'),
      N(17, 'Adds this value to the running minimum.', 'Positions further left must be compared with it.', 'Math.min keeps the smaller.', 'Updating before the check would compare the value with itself.', 'Extending a suffix minimum.'),
      N(18, 'Checks whether the value passed both tests.', 'Both sides of position i are now known.', 'Reads the flag ok[i] set by both passes.', 'Testing nums[i] against both bounds here would need the prefix maximum stored per index.', 'Combining two checks.'),
      N(19, 'Counts this value as always found.', 'Everything left of it is smaller and everything right of it is larger.', 'The counter grows by one.', 'Collecting i instead would list the values.', 'Counting a passing item.'),
      N(22, 'Returns the number of always-found values.', 'Every position has been through both passes.', 'count holds the answer.', 'Returning ok would show which ones, not how many.', 'The end of a two-pass scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes over n values with O(1) work each; the array of n flags is the only extra memory.' },
  },
  teaching: {
    statement: 'Imagine a binary search on a list that may not be sorted, where the pivot is chosen at random from the current range instead of the middle. If the pivot equals the target, it stops. If the pivot is smaller than the target, everything from the pivot leftwards is dropped; if larger, everything from the pivot rightwards is dropped. Given a list of distinct numbers, count how many of them this search is guaranteed to find whatever pivots it picks.',
    inputFormat: 'nums: a non-empty list of distinct whole numbers.',
    outputFormat: 'One number: how many values are always found.',
    intuition: 'A value at position i is lost if the search ever picks a pivot on its left that is larger than it (the search then drops the right side, including i) or a pivot on its right that is smaller. It survives every choice exactly when it is larger than everything before it and smaller than everything after it — a prefix maximum and suffix minimum check.',
    bruteForce: 'For each value, compare it with every other value: O(n²) time, O(1) memory.',
    optimal: 'One pass for the running maximum from the left, one for the running minimum from the right: O(n) time, O(n) memory for the flags.',
    edgeCases: ['A single value → it is always found: 1.', 'A sorted list → every value is found: n.', 'A reversed list of two or more → 0, since each value has a smaller one on its right or a larger one on its left.', 'Negative values work like any others; values are distinct by the rules.', 'With 100,000 values the n² comparison is too slow.'],
    mistakes: ['Checking only the immediate neighbours instead of everything on each side.', 'Counting values that sit at their sorted position (in [3, 2, 1] the 2 is in place but still lost).', 'Updating the running maximum before comparing, so every value "beats" itself.'],
    hints: ['Which pivot choices can make the search lose the value at position i?', 'Instead of every value on the left, which single value on the left matters?', 'Can two passes, one from each end, share all this work?'],
    interview: 'Start by turning "guaranteed for every pivot" into a concrete rule (all smaller on the left, all larger on the right), and say why both directions are needed. Then show the two-pass prefix-max / suffix-min idea; a monotonic stack also works in one pass.',
  },
  examples: [
    { name: 'One out of three', raw: { nums: '-1, 5, 2' }, why: '-1 is smaller than everything after it; 5 has a smaller 2 on its right, and 2 has a larger 5 on its left. Answer 1.' },
    { name: 'Single value', raw: { nums: '7' }, why: 'The smallest input: the only pivot is the target itself, so it is always found.' },
    { name: 'Sorted list', raw: { nums: '-3, 0, 4, 9' }, why: 'An ordinary sorted list: every value is found, 4.' },
    { name: 'Mixed order', raw: { nums: '1, 3, 2, 4, 6, 5, 8' }, why: '1, 4 and 8 pass both tests; 3/2 and 6/5 are out of order with each other. Answer 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const span = rand() < 0.3 ? 100000 : 20;
    const seen = new Set<number>();
    while (seen.size < n) seen.add(randInt(rand, -span, span));
    const values = [...seen];
    if (rand() < 0.4) values.sort((a, b) => a - b);
    for (let k = 0; k < values.length && rand() < 0.6; k++) {
      const a = randInt(rand, 0, values.length - 1);
      const b = randInt(rand, 0, values.length - 1);
      const t = values[a] ?? 0;
      values[a] = values[b] ?? 0;
      values[b] = t;
    }
    return { nums: values.join(', ') };
  },
});
