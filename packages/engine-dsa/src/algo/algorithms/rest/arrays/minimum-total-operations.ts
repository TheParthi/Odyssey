import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the fewest prefix additions that make every number in the list equal',
  'nums',
  'A plain function is enough: the answer is a count read off the list.',
  'Levelling values when each adjustment must start from the front of the list.',
);

export const minimumTotalOperations = problem<In, number>({
  id: 'minimum-total-operations',
  title: 'Minimum Total Operations',
  source: restCredit(994, 'Minimum Total Operations', [
    tufPage('minimum-total-operations', 'Minimum Total Operations'),
    doocs(3353, 'Minimum Total Operations'),
    leetcode('minimum-total-operations', 3353, 'Minimum Total Operations'),
  ]),
  family: 'array',
  catalogueIds: ['t0994'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -1000 to 1000, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each from -1000 to 1000. (The original allows up to 100,000 numbers from -10^9 to 10^9.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -1000, hi: 1000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const runs = nums.filter((x, k) => k === 0 || x !== nums[k - 1]);
    return runs.length - 1;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['a'])) {
      const a = v['a'] as number[];
      const marks: Record<string, number> = {};
      if (typeof v['j'] === 'number' && v['j'] >= 0) marks['j'] = v['j'];
      if (typeof v['p'] === 'number' && v['p'] < a.length) marks['p'] = v['p'];
      const j = typeof v['j'] === 'number' ? v['j'] : -1;
      return arrayViz(a, { marks, highlight: Object.values(marks), range: j >= 0 ? [0, j] : null, best: j + 1 < a.length ? [j + 1, a.length - 1] : null });
    }
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) {
      marks['i'] = v['i'];
      marks['i-1'] = v['i'] - 1;
    }
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Simulate the operations from the right',
    idea: 'Work from the right end: whenever a[j] differs from the already-levelled part after it, really add the difference to the whole prefix 0..j and count one operation. The simulation is honest but rewrites up to n values per operation, so it costs O(n²).',
    watch: ['a', 'ops', 'j', 'add', 'p'],
    listing: `function solve({ nums }) {
  const a = nums.slice();
  let ops = 0;
  let j = a.length - 2;
  while (j >= 0) {
    if (a[j] !== a[j + 1]) {
      const add = a[j + 1] - a[j];
      for (let p = 0; p <= j; p++) {
        a[p] += add;
      }
      ops++;
    }
    j--;
  }
  return ops;
}`,
    notes: [
      header,
      N(2, 'Makes a working copy a of the numbers.', 'The simulation really changes values, and the input must stay untouched.', 'slice copies the whole list.', 'Changing nums in place would alter the caller\'s data.', 'Simulating changes on a scratch copy.'),
      N(3, 'Starts the operation count at 0.', 'Each prefix addition performed adds one.', 'ops grows inside the loop.', 'Nothing simpler counts the operations.', 'Counting actions in a simulation.'),
      N(4, 'Starts j at the second-to-last index.', 'The last value is never inside a shorter prefix, so the right end decides the final value.', 'j = n - 2; j is -1 for a single number, so the loop never runs.', 'Working left to right would need a different rule for what to add.', 'Processing from the end that cannot change.'),
      N(5, 'Keeps going while there is a value left of the levelled part.', 'Everything after j already equals the last value.', 'j moves left by one per pass and stops below 0.', 'A for loop counting j down does the same.', 'A right-to-left sweep.'),
      N(6, 'Checks whether a[j] differs from its right neighbour.', 'If it already matches, the levelled part grows for free.', 'a[j + 1] already holds the final value.', 'Comparing with the last value a[n - 1] is the same test here.', 'Detecting where work is needed.'),
      N(7, 'Works out how much to add to the prefix ending at j.', 'Adding exactly this makes a[j] equal to its neighbour.', 'add = a[j + 1] - a[j]; it can be negative.', 'Any other amount would leave a[j] different from the right side.', 'Computing the size of a correction.'),
      N(8, 'Visits every index p in the prefix 0..j.', 'The operation adds the same amount to the whole prefix.', 'p runs from 0 up to and including j.', 'Skipping the real update is the optimal idea; here it is done literally.', 'Applying a prefix update by hand.'),
      N(9, 'Adds the amount to a[p].', 'This is the operation itself, applied to one value.', 'a[p] grows (or shrinks) by add.', 'A difference array would apply it in O(1), which the optimal idea exploits.', 'Updating one cell of a range.'),
      N(11, 'Counts this operation.', 'One prefix addition was just performed.', 'ops grows by one, after the whole prefix moved.', 'Counting before the update gives the same total.', 'Counting actions in a simulation.'),
      N(13, 'Moves j one place left.', 'a[j] now matches the right side, so the levelled part grew.', 'j shrinks by one.', 'Nothing simpler steps the sweep.', 'Advancing a right-to-left sweep.'),
      N(15, 'Returns the number of operations used.', 'Every value now equals the last one.', 'ops is 0 when the list was already level.', 'Returning the final value as well is a different question.', 'The end of a simulation.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to n - 1 operations each rewrite up to n values; the working copy takes O(n) memory.' },
  },
  optimal: {
    name: 'Count the places where neighbours differ',
    idea: 'An operation on a prefix changes the gap between two neighbours only at the prefix\'s end, and it can close at most one gap. Every neighbouring pair that differs must be closed, so the answer is just the number of such pairs. One pass, no updates.',
    watch: ['ops', 'i'],
    listing: `function solve({ nums }) {
  let ops = 0;
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] !== nums[i - 1]) {
      ops++;
    }
  }
  return ops;
}`,
    notes: [
      header,
      N(2, 'Starts the count of unequal neighbours at 0.', 'Each unequal pair needs exactly one operation.', 'ops grows inside the loop.', 'Counting runs of equal values and subtracting one gives the same.', 'Counting with a single pass.'),
      N(3, 'Visits every index i that has a left neighbour.', 'Each pair (i - 1, i) is a gap that may need closing.', 'i runs from 1 to the last index.', 'Starting at 0 would read nums[-1], which does not exist.', 'Comparing adjacent pairs.'),
      N(4, 'Checks whether nums[i] differs from its left neighbour.', 'Only a prefix ending at i - 1 can change this gap, and it closes it in one go.', 'A plain inequality of two neighbours.', 'Using the difference nums[i] - nums[i - 1] !== 0 is the same test.', 'Detecting a change point.'),
      N(5, 'Counts one operation for this gap.', 'The prefix ending at i - 1 must be shifted once to close it.', 'ops grows by one.', 'Nothing simpler counts the change.', 'Counting change points.'),
      N(8, 'Returns the number of gaps, the fewest operations.', 'Each gap needs one operation and one operation closes at most one gap.', 'ops is 0 when every value is already equal.', 'Simulating the updates gives the same number at O(n²).', 'The end of a single-pass count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each of the n - 1 neighbouring pairs is compared once; only the counter is kept.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers. In one operation you choose a prefix of the list (the first element and any number of elements right after it) and add the same whole number, possibly negative, to every element of that prefix. Return the fewest operations needed to make all the numbers equal.',
    inputFormat: 'nums: a list of 1 or more whole numbers (they may be negative).',
    outputFormat: 'One number: the fewest operations.',
    intuition: 'Look at the gaps between neighbours. Adding to the prefix 0..k only changes the gap between k and k + 1. All gaps must become zero, each nonzero gap needs its own operation, and one operation closes exactly one gap.',
    bruteForce: 'Sweep from the right and really add the needed amount to each prefix: O(n²) time, O(n) memory for the copy.',
    optimal: 'Count the neighbouring pairs that differ: O(n) time, O(1) memory.',
    edgeCases: ['A single number → it is already level: 0.', 'All values equal → 0.', 'All values distinct → every gap needs work: n - 1.', 'Negative values and negative additions are allowed, so the size of a gap never matters, only whether it exists.'],
    mistakes: ['Counting distinct values instead of changes between neighbours (1, 2, 1 needs 2 operations, not 1).', 'Thinking a big gap needs several operations: one addition of any size closes it.', 'Off-by-one: there are n - 1 neighbouring pairs, not n.'],
    hints: ['Which neighbouring gaps does adding to the prefix 0..k change?', 'Can one operation fix two gaps at once?'],
    interview: 'Reframe the operation through adjacent differences, prove the lower bound (one gap per operation) and that it is reachable from the right, then count change points in O(n).',
  },
  examples: [
    { name: 'Two gaps', raw: { nums: '1, 4, 2' }, why: '1→4 and 4→2 both differ, so two operations are needed.' },
    { name: 'Runs of equal values', raw: { nums: '7, 7, 1, 1, 9, 2' }, why: 'Only three neighbouring pairs differ (7→1, 1→9, 9→2): answer 3.' },
    { name: 'Already level', raw: { nums: '5, 5, 5' }, why: 'No gap to close: 0 operations.' },
    { name: 'Single number', raw: { nums: '3' }, why: 'The smallest case: nothing to compare, 0 operations.' },
    { name: 'All distinct', raw: { nums: '-3, 8, 0, 5' }, why: 'Every one of the 3 pairs differs: answer 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.6 ? 2 : 1000;
    return { nums: Array.from({ length: n }, () => randInt(rand, -hi, hi)).join(', ') };
  },
});
