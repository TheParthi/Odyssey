import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly target: number[];
}

const MAX_N = 8;
const MAX_V = 20;

const header = solveNote(
  'returns the fewest "pick a value x, rewrite every run of x to the target" operations that turn nums into target',
  'nums (the starting array) and target (the array to reach)',
  'A plain function over two arrays; no class or extra structure is needed for the input.',
  'Batch-editing records that share a status: one command rewrites every record with that status at once.',
);

export const minimumOperationsToReachTargetArray = problem<In, number>({
  id: 'minimum-operations-to-reach-target-array',
  title: 'Minimum Operations to Reach Target Array',
  source: restCredit(1287, 'Minimum Operations to Reach Target Array', [tufPage('minimum-operations-to-reach-target-array', 'Minimum Operations to Reach Target Array')]),
  family: 'hashing',
  catalogueIds: ['t1287'],
  fields: [
    { name: 'nums', label: 'Start nums', hint: `Whole numbers from 1 to ${S(MAX_V)}, separated by commas. 1 to ${S(MAX_N)} of them.` },
    { name: 'target', label: 'Target', hint: `Whole numbers from 1 to ${S(MAX_V)}, exactly as many as in nums.` },
  ],
  limits: `1–${S(MAX_N)} positions, each value 1–${S(MAX_V)}; both arrays the same length. (The original allows 100,000 positions and values up to 100,000; eight keep every position on screen.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!a.ok) return a;
    const b = intList(raw['target'], 'target', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!b.ok) return b;
    if (a.input.length !== b.input.length) return err('target', `target has ${S(b.input.length)} numbers but nums has ${S(a.input.length)}; they must be the same length.`);
    return { ok: true, input: { nums: a.input, target: b.input } };
  },
  oracle({ nums, target }) {
    const goal = target.join(',');
    const seen = new Set<string>([nums.join(',')]);
    let layer: number[][] = [nums.slice()];
    for (let depth = 0; depth <= nums.length + 1; depth++) {
      if (layer.some((s) => s.join(',') === goal)) return depth;
      const next: number[][] = [];
      for (const s of layer) {
        for (const x of new Set(s)) {
          const t = s.map((v, k): number => (v === x ? (target[k] ?? v) : v));
          const key = t.join(',');
          if (!seen.has(key)) {
            seen.add(key);
            next.push(t);
          }
        }
      }
      layer = next;
    }
    return -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    const wrong = input.nums.flatMap((x, k) => (x !== input.target[k] ? [k] : []));
    const right = input.nums.flatMap((x, k) => (x === input.target[k] ? [k] : []));
    return arrayViz(input.nums, { marks, highlight: wrong, settled: right });
  },
  brute: {
    name: 'Check each wrong position against the earlier ones',
    idea: 'An operation on value x fixes every position that currently holds x, so each distinct starting value among the wrong positions costs exactly one operation. Count them without a set: for each wrong position, scan all earlier positions to see whether a wrong position with the same value was already counted.',
    watch: ['ops', 'i', 'seen', 'j'],
    listing: `function solve({ nums, target }) {
  let ops = 0;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === target[i]) continue;
    let seen = false;
    for (let j = 0; j < i; j++) {
      if (nums[j] !== target[j] && nums[j] === nums[i]) seen = true;
    }
    if (!seen) ops++;
  }
  return ops;
}`,
    notes: [
      header,
      N(2, 'Starts the operation count ops at 0.', 'If nums already equals target, no operation is needed and 0 is the answer.', 'A plain counter that grows by one per new value found.', 'Building a list of values and taking its length at the end works too.', 'Counting distinct items with a running counter.'),
      N(3, 'Visits each position i from left to right.', 'Every position may need fixing, so every one is examined.', 'i runs over the indices 0 to n - 1 of the two equal-length arrays.', 'Looping over the distinct values instead would need them collected first.', 'The outer loop of a pairwise duplicate check.'),
      N(4, 'Skips position i when it already matches the target.', 'A matching position needs no operation, and any operation that touches it rewrites it to the same value.', 'continue jumps to the next i without counting anything.', 'Filtering the wrong positions into a list first would cost extra memory.', 'Ignoring items that are already in their final state.'),
      N(5, 'Starts seen as false for this wrong position.', 'seen records whether an earlier wrong position already has the same value.', 'A boolean reset for every new i.', 'Breaking out of the inner loop early would save steps but changes nothing.', 'A flag for "already counted" in an O(n²) duplicate check.'),
      N(6, 'Scans every earlier position j before i.', 'Only earlier wrong positions could already have counted this value.', 'j runs from 0 up to i - 1.', 'A Set lookup replaces this whole scan with one O(1) check.', 'The inner loop of a quadratic duplicate check.'),
      N(7, 'Marks seen when an earlier wrong position holds the same value.', 'That value is already being fixed by one operation, which covers position i too.', 'Both tests must hold: j is wrong and nums[j] equals nums[i].', 'Testing only the value would wrongly count positions that were already correct.', 'Detecting a repeat among the items that matter.'),
      N(9, 'Counts a new operation when this value was not seen before.', 'The first wrong position with a value pays for the one operation on that value.', 'ops grows by one only when seen stayed false.', 'Counting every wrong position would charge the same value several times.', 'Counting distinct values by their first occurrence.'),
      N(11, 'Returns the number of operations.', 'Each distinct value among wrong positions needed exactly one operation.', 'ops holds that count after the last position.', 'Returning the values themselves would also show which x to pick.', 'The end of a counting scan.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n positions scans up to n earlier positions; only a counter and a flag are stored.' },
  },
  optimal: {
    name: 'Collect the wrong values in a set',
    idea: 'Each operation on value x fixes every position currently holding x, and a fixed position never breaks again. So the answer is the number of distinct starting values at the wrong positions. Put each wrong position\'s value in a set and return its size.',
    watch: ['values', 'i'],
    listing: `function solve({ nums, target }) {
  const values = new Set();
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] !== target[i]) values.add(nums[i]);
  }
  return values.size;
}`,
    notes: [
      header,
      N(2, 'Creates an empty set, values.', 'It will hold each starting value that sits at a wrong position, once.', 'A Set ignores repeated adds, so duplicates cost nothing.', 'A plain object or a boolean array indexed by value (up to 100,000) also works.', 'Counting distinct values in one pass.'),
      N(3, 'Visits each position i once.', 'Every wrong position must be covered by an operation on its value.', 'i runs over the indices 0 to n - 1.', 'Zipping the two arrays first would allocate an extra array.', 'A single linear pass over paired arrays.'),
      N(4, 'Adds nums[i] to the set when position i is wrong.', 'Fixing position i needs an operation on its current value, which is its starting value.', 'The test compares nums[i] with target[i]; the add only runs when they differ.', 'Adding every value would also count operations that are never needed.', 'Collecting the keys that need work.'),
      N(6, 'Returns how many distinct values were collected.', 'One operation per distinct value is both enough and necessary.', 'values.size is the number of distinct entries in the set.', 'Sorting the wrong values and counting changes gives the same number in O(n log n).', 'Reading a distinct count from a set.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass over n positions with O(1) set operations; the set holds at most n distinct values.' },
  },
  teaching: {
    statement: 'You have two arrays of the same length, nums and target. One operation works like this: choose a value x; every maximal run of consecutive positions in nums that hold x is rewritten so that each of those positions takes the value target has there. Find the fewest operations that make nums exactly equal to target.',
    inputFormat: 'nums: a list of positive whole numbers. target: a list of positive whole numbers with the same length.',
    outputFormat: 'One number: the smallest number of operations.',
    intuition: 'All runs of x together are just "every position holding x". After an operation a position equals its target, and any later operation that touches it writes the same target value again, so it stays fixed. A wrong position can only be touched first by an operation on its starting value. So each distinct starting value among the wrong positions needs one operation, and one each is enough.',
    bruteForce: 'For each wrong position, scan the earlier positions for a wrong one with the same value and count only first occurrences: O(n²) time, O(1) extra memory. (Searching over all orders of operations is far slower still.)',
    optimal: 'Add the starting value of every wrong position to a set and return the set\'s size: O(n) time and O(n) memory.',
    edgeCases: ['nums already equals target → 0 operations.', 'A single position that differs → 1 operation.', 'Positions that already match but share a value with wrong ones are rewritten to themselves; they never cost extra.', 'Up to 100,000 positions: the quadratic scan is too slow there, the set is not.'],
    mistakes: ['Counting wrong positions instead of distinct values at wrong positions.', 'Counting the target values instead of the starting values.', 'Counting runs separately, forgetting that one operation fixes every run of x at once.'],
    hints: ['Once a position equals its target, can any later operation break it?', 'Which value must the first operation that touches a wrong position use?'],
    interview: 'State the two facts (fixed positions stay fixed; a wrong position is first touched by its starting value), conclude the answer is a distinct count, then give the set solution. Mention the O(n²) check as the no-extra-memory baseline.',
  },
  examples: [
    { name: 'Repeated wrong value', raw: { nums: '4, 7, 4, 2, 7', target: '1, 7, 5, 2, 3' }, why: 'Positions 0, 2 and 4 are wrong; they hold 4, 4 and 7, so two operations (x = 4, then x = 7) are enough.' },
    { name: 'Already equal', raw: { nums: '6, 6, 6', target: '6, 6, 6' }, why: 'Nothing is wrong, so the answer is 0.' },
    { name: 'One position', raw: { nums: '3', target: '8' }, why: 'The smallest input: one wrong position, one operation.' },
    { name: 'All different', raw: { nums: '1, 2, 3, 4', target: '4, 3, 2, 1' }, why: 'Every wrong position holds a different value, so each needs its own operation: 4.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? 1 : randInt(rand, 2, MAX_N);
    const hi = rand() < 0.5 ? 3 : MAX_V;
    const nums = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    const target = nums.map((x): number => (rand() < 0.5 ? x : randInt(rand, 1, hi)));
    return { nums: nums.join(', '), target: target.join(', ') };
  },
});
