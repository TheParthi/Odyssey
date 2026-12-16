import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly locked: number[];
}

const header = solveNote(
  'returns how many locked positions must be unlocked so the list can be sorted, or -1 if no unlocking helps',
  'nums and locked',
  'A plain function is enough: the answer comes from positions, no swaps are simulated.',
  'Deciding which gates in a pipeline must be opened so items can flow into order.',
);

/** Sorts by the allowed swaps alone, with the given positions usable; true if it ends sorted. */
function sortable(nums: ReadonlyArray<number>, open: ReadonlyArray<boolean>): boolean {
  const a = [...nums];
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i + 1 < a.length; i++) {
      if (open[i] === true && (a[i] ?? 0) - (a[i + 1] ?? 0) === 1) {
        const t = a[i] ?? 0;
        a[i] = a[i + 1] ?? 0;
        a[i + 1] = t;
        changed = true;
      }
    }
  }
  return a.every((x, i) => i === 0 || (a[i - 1] ?? 0) <= x);
}

export const minimumUnlockedIndicesToSortNums = problem<In, number>({
  id: 'minimum-unlocked-indices-to-sort-nums',
  title: 'Minimum Unlocked Indices to Sort Nums',
  source: restCredit(981, 'Minimum Unlocked Indices to Sort Nums', [
    tufPage('minimum-unlocked-indices-to-sort-nums', 'Minimum Unlocked Indices to Sort Nums'),
    doocs(3431, 'Minimum Unlocked Indices to Sort Nums'),
    leetcode('minimum-unlocked-indices-to-sort-nums', 3431, 'Minimum Unlocked Indices to Sort Nums'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0981'],
  fields: [
    { name: 'nums', label: 'Values', hint: 'Each value is 1, 2 or 3, separated by commas. 1 to 10 of them.' },
    { name: 'locked', label: 'Locked flags', hint: 'One 0 or 1 per value (1 = locked), same count as the values.' },
  ],
  limits: '1–10 values, each 1, 2 or 3; one lock flag (0 or 1) per value. (The original allows up to 100,000 values; ten keeps every position visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 3 });
    if (!a.ok) return a;
    const l = intList(raw['locked'], 'locked', { min: 1, max: 10, lo: 0, hi: 1 });
    if (!l.ok) return l;
    if (l.input.length !== a.input.length) return err('locked', `There are ${S(a.input.length)} values but ${S(l.input.length)} lock flags; give exactly one flag per value.`);
    return { ok: true, input: { nums: a.input, locked: l.input } };
  },
  oracle({ nums, locked }) {
    const all = nums.map(() => true);
    if (!sortable(nums, all)) return -1;
    let need = 0;
    for (let i = 0; i < nums.length; i++) {
      if (locked[i] !== 1) continue;
      const open = nums.map((_, j) => j !== i || locked[j] === 0);
      if (!sortable(nums, open)) need++;
    }
    return need;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const k of ['a', 'b', 'i']) if (typeof v[k] === 'number' && (v[k] as number) < input.nums.length) marks[k] = v[k] as number;
    const settled = input.locked.flatMap((x, k) => (x === 1 ? [k] : []));
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Check every gap for a value that must cross it',
    idea: 'First refuse the case where a 3 sits before a 1, since those two can never pass each other. Then, for each gap between positions i and i + 1, scan the left side for its largest value and the right side for its smallest: if the left one is bigger, something must cross this gap, so a locked position i has to be unlocked. Each gap rescans the list, so the work is about n².',
    watch: ['n', 'a', 'b', 'unlocks', 'i', 'leftMax', 'rightMin'],
    listing: `function solve({ nums, locked }) {
  const n = nums.length;
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      if (nums[a] === 3 && nums[b] === 1) {
        return -1;
      }
    }
  }
  let unlocks = 0;
  for (let i = 0; i + 1 < n; i++) {
    let leftMax = 0;
    for (let a = 0; a <= i; a++) {
      leftMax = Math.max(leftMax, nums[a]);
    }
    let rightMin = 4;
    for (let b = i + 1; b < n; b++) {
      rightMin = Math.min(rightMin, nums[b]);
    }
    if (leftMax > rightMin && locked[i] === 1) {
      unlocks++;
    }
  }
  return unlocks;
}`,
    notes: [
      header,
      N(2, 'Counts the values, n.', 'Every loop below runs over positions 0 to n - 1.', 'The length of nums.', 'Reading nums.length each time works too but repeats itself.', 'Naming a size that several loops share.'),
      N(3, 'Picks an earlier position a.', 'Every pair (a, b) with a before b is checked for a 3 sitting before a 1.', 'a runs over every position.', 'Remembering the first 3 and the last 1 makes this one pass; that is the optimal version.', 'The outer loop of an all-pairs check.'),
      N(4, 'Picks a later position b.', 'Only pairs where a comes first can be out of order.', 'b runs from a + 1 to the end.', 'Starting b at 0 would test pairs in the wrong order as well.', 'Enumerating ordered pairs.'),
      N(5, 'Checks for a 3 that sits before a 1.', 'A swap needs the left value to be exactly one more than the right one, so a 3 and a 1 can never trade places, even fully unlocked.', 'Both values are compared directly.', 'Testing nums[a] - nums[b] === 2 says the same thing.', 'Spotting an impossible case before counting.'),
      N(6, 'Returns -1: no set of unlocks can sort this list.', 'The 3 would have to pass the 1, which the swap rule forbids.', 'Stops the whole function immediately.', 'Carrying on would count unlocks that cannot help.', 'An early exit for an impossible input.'),
      N(10, 'Starts the unlock count at 0.', 'Each gap that something must cross and whose left position is locked adds one.', 'A plain counter.', 'Collecting the positions in a list would also let you print them.', 'Counting the positions that need action.'),
      N(11, 'Looks at each gap, between position i and i + 1.', 'A swap at position i is the only way for anything to cross this gap.', 'i stops at n - 2 because the last position has no right neighbour.', 'Looking at positions instead of gaps hides why only the left lock matters.', 'Reasoning gap by gap about what must move.'),
      N(12, 'Starts the left side\'s largest value at 0.', 'Any real value (at least 1) replaces it.', 'A sentinel below every value.', 'Starting from nums[0] needs the loop to begin at 1.', 'A sentinel before a maximum scan.'),
      N(13, 'Walks the left side of the gap, positions 0 to i.', 'Its largest value is the one most likely to need to cross.', 'a runs from 0 to i inclusive.', 'A prefix-maximum array computed once would avoid rescanning.', 'Rescanning a prefix for its maximum.'),
      N(14, 'Keeps the larger of leftMax and this value.', 'After the loop it holds the largest value left of the gap.', 'Math.max of the two.', 'An if with an assignment does the same.', 'Updating a running maximum.'),
      N(16, 'Starts the right side\'s smallest value at 4.', 'Any real value (at most 3) replaces it.', 'A sentinel above every value.', 'Infinity works too; 4 is enough for values 1 to 3.', 'A sentinel before a minimum scan.'),
      N(17, 'Walks the right side of the gap, positions i + 1 to the end.', 'Its smallest value is the one most likely to need to move left past the gap.', 'b runs from i + 1 to n - 1.', 'A suffix-minimum array computed once would avoid rescanning.', 'Rescanning a suffix for its minimum.'),
      N(18, 'Keeps the smaller of rightMin and this value.', 'After the loop it holds the smallest value right of the gap.', 'Math.min of the two.', 'An if with an assignment does the same.', 'Updating a running minimum.'),
      N(20, 'Checks whether something must cross this gap and position i is locked.', 'If a bigger value is on the left of a smaller one, they must pass through this gap, which needs a swap at i.', 'Both conditions must hold; an unlocked i costs nothing.', 'Checking locked[i + 1] would be wrong: only the left position of a swap matters.', 'Deciding whether a single gate must open.'),
      N(21, 'Counts one more unlock.', 'Position i must be opened for the sort to finish.', 'unlocks goes up by one.', 'Nothing simpler records it.', 'Counting a required action.'),
      N(24, 'Returns the number of unlocks needed.', 'Every gap has been judged and the impossible case was excluded earlier.', 'unlocks holds the count.', 'Returning the positions instead would answer a different question.', 'The end of a gap-by-gap count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'The pair check visits about n²/2 pairs, and each of the n - 1 gaps rescans the whole list for its left maximum and right minimum; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Mark the ranges with first and last positions',
    idea: 'One pass records where the 2s and 3s start and where the 1s and 2s end. Something must cross every gap from the first 2 up to the last 1 (a 2 passing a 1), and from the first 3 up to the last 2 (a 3 passing a 2). Count the locked positions inside either range.',
    watch: ['n', 'first2', 'first3', 'last1', 'last2', 'i', 'unlocks', 'inTwoOne', 'inThreeTwo'],
    listing: `function solve({ nums, locked }) {
  const n = nums.length;
  let first2 = n;
  let first3 = n;
  let last1 = -1;
  let last2 = -1;
  for (let i = 0; i < n; i++) {
    if (nums[i] === 1) {
      last1 = i;
    } else if (nums[i] === 2) {
      first2 = Math.min(first2, i);
      last2 = i;
    } else {
      first3 = Math.min(first3, i);
    }
  }
  if (first3 < last1) {
    return -1;
  }
  let unlocks = 0;
  for (let i = 0; i < n; i++) {
    const inTwoOne = first2 <= i && i < last1;
    const inThreeTwo = first3 <= i && i < last2;
    if (locked[i] === 1 && (inTwoOne || inThreeTwo)) {
      unlocks++;
    }
  }
  return unlocks;
}`,
    notes: [
      header,
      N(2, 'Counts the values, n.', 'It is the "not found" marker for first positions and the loop bound.', 'The length of nums.', 'Infinity would also mark "not found" for the first positions.', 'Naming a size used as a sentinel.'),
      N(3, 'Starts first2, where the first 2 sits, at n ("none yet").', 'The range of gaps a 2 must cross begins at the first 2.', 'n is past every real position, so no range starts.', 'Using -1 here would make an empty range look full.', 'A sentinel for "first occurrence".'),
      N(4, 'Starts first3, where the first 3 sits, at n ("none yet").', 'The range of gaps a 3 must cross begins at the first 3.', 'n is past every real position.', 'A boolean "seen" flag plus an index is the longer way.', 'A sentinel for "first occurrence".'),
      N(5, 'Starts last1, where the last 1 sits, at -1 ("none yet").', 'Every 2 or 3 before the last 1 must move past it.', '-1 is before every real position, so no range ends after it.', 'Using n here would make every range look full.', 'A sentinel for "last occurrence".'),
      N(6, 'Starts last2, where the last 2 sits, at -1 ("none yet").', 'Every 3 before the last 2 must move past it.', '-1 is before every real position.', 'Nothing simpler.', 'A sentinel for "last occurrence".'),
      N(7, 'Walks every position once.', 'One pass is enough to know where each value starts and ends.', 'i runs from 0 to n - 1.', 'Rescanning for each gap is the brute force.', 'Collecting first and last positions in one pass.'),
      N(8, 'Checks whether this value is a 1.', 'Only the last 1 matters: it is the furthest any bigger value must travel past.', 'A direct comparison.', 'A switch would need more lines and is not allowed in the listing.', 'Dispatching on a small set of values.'),
      N(9, 'Records i as the last 1 so far.', 'A later 1 will overwrite it, leaving the last one.', 'A plain assignment.', 'Scanning from the right would find it first, at the cost of a second loop.', 'Tracking the last occurrence.'),
      N(10, 'Otherwise checks whether this value is a 2.', 'A 2 both starts a range (it must pass 1s) and ends one (3s must pass it).', 'Reached only when the value is not 1.', 'Testing for 3 first works just as well.', 'The second branch of a three-way split.'),
      N(11, 'Keeps the earliest 2.', 'The first 2 is the leftmost value that might need to cross a 1.', 'Math.min keeps the first index seen.', 'Setting it only when it is still n does the same.', 'Tracking the first occurrence.'),
      N(12, 'Records i as the last 2 so far.', 'Any 3 before the last 2 must move past it.', 'A plain assignment; later 2s overwrite it.', 'Nothing simpler.', 'Tracking the last occurrence.'),
      N(14, 'Keeps the earliest 3.', 'The first 3 is the leftmost value that might need to cross a 2.', 'Math.min keeps the first index seen.', 'Values are only 1 to 3, so this branch means a 3.', 'Tracking the first occurrence.'),
      N(17, 'Checks whether some 3 comes before the last 1.', 'A 3 and a 1 can never swap directly, and nothing can help the 3 jump over the 1.', 'Compares two positions.', 'Checking every pair is the brute force.', 'Detecting the impossible case from two indices.'),
      N(18, 'Returns -1: no unlocking can sort this list.', 'The order of that 3 and that 1 can never change.', 'Stops the function.', 'Counting anyway would give a meaningless number.', 'Early exit for an impossible input.'),
      N(20, 'Starts the unlock count at 0.', 'Each locked position inside a required range adds one.', 'A plain counter.', 'Counting the ranges separately could count a position twice.', 'Counting positions that need action.'),
      N(21, 'Walks every position again.', 'Each position is either inside a required range or not.', 'i runs from 0 to n - 1.', 'Summing lock counts over the two ranges with prefix sums also works but needs an overlap correction.', 'A second pass that applies what the first pass learned.'),
      N(22, 'Checks whether gap i lies between the first 2 and the last 1.', 'A 2 left of that gap and a 1 right of it must cross it.', 'Two comparisons; empty when there is no 2 or no 1 after it.', 'Recomputing the left max and right min is the brute force.', 'Testing membership of a half-open range.'),
      N(23, 'Checks whether gap i lies between the first 3 and the last 2.', 'A 3 left of that gap and a 2 right of it must cross it.', 'Two comparisons on the other pair of markers.', 'Merging the two ranges into one interval is wrong when they do not touch.', 'Testing membership of a half-open range.'),
      N(24, 'Checks whether position i is locked and inside either range.', 'Only a locked position in a required range costs an unlock.', 'locked[i] === 1 plus the two range tests, joined by or.', 'Counting each range separately would count overlaps twice.', 'Combining conditions with and / or.'),
      N(25, 'Counts one more unlock.', 'This gate must open for the sort to finish.', 'unlocks goes up by one.', 'Nothing simpler.', 'Counting a required action.'),
      N(28, 'Returns the number of unlocks needed.', 'Every position has been judged once.', 'unlocks holds the count.', 'Nothing else is needed.', 'The end of a two-pass count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two passes over the list: one records four positions, the next tests each position against two ranges. Only a handful of numbers are stored.' },
  },
  teaching: {
    statement: 'A list holds only the values 1, 2 and 3, and each position is either locked or unlocked. You may swap a position i with its right neighbour when position i is unlocked and its value is exactly one more than the neighbour\'s. You may also unlock any locked positions you like. Find the fewest positions you must unlock so that the list can be sorted into non-decreasing order, or -1 if it can never be sorted.',
    inputFormat: 'nums: values 1, 2 or 3. locked: one flag per value, 1 for locked and 0 for unlocked.',
    outputFormat: 'One number: the fewest unlocks, or -1.',
    intuition: 'Think of the gaps between neighbours. A value can only get past a gap through a swap at the gap\'s left position. A gap must be crossed exactly when a bigger value sits on its left and a smaller one on its right. Such a crossing is always a 2 passing a 1 or a 3 passing a 2, unless a 3 sits before a 1, which no swap can ever fix.',
    bruteForce: 'Check every pair for a 3 before a 1, then for each gap rescan the left maximum and right minimum: O(n²) time, O(1) memory.',
    optimal: 'Record the first 2, first 3, last 1 and last 2 in one pass. Refuse if the first 3 is before the last 1. Otherwise count the locked positions in [first 2, last 1) or [first 3, last 2): O(n) time, O(1) memory.',
    edgeCases: ['A single value is already sorted: 0 unlocks.', 'An already sorted list needs 0 unlocks, however many positions are locked.', 'A 3 anywhere before a 1 gives -1 even if everything is unlocked.', 'Only the left position of a swap needs to be unlocked; the right one may stay locked.'],
    mistakes: ['Counting locked positions at the right end of a swap.', 'Joining the two ranges into one interval when they leave a gap between them.', 'Counting a position twice when it lies in both ranges.', 'Simulating swaps for every subset of unlocks, which is exponential.'],
    hints: ['Through which position must a value pass to get from the left of a gap to the right of it?', 'Which pair of values can never trade places, no matter what is unlocked?'],
    interview: 'Clarify the swap rule (which position must be unlocked, and that the difference must be exactly one). Explain the gap argument, mention the n² rescanning baseline, then the four-marker O(n) pass.',
  },
  examples: [
    { name: 'Two separate ranges', raw: { nums: '2, 1, 3, 2', locked: '1, 0, 1, 1' }, why: 'The 2 must pass the 1 through position 0, and the 3 must pass the 2 through position 2; both are locked, so the answer is 2.' },
    { name: 'A 3 before a 1', raw: { nums: '2, 3, 2, 1', locked: '0, 0, 0, 0' }, why: 'The 3 can never get past the 1, so even with nothing locked the answer is -1.' },
    { name: 'Already sorted', raw: { nums: '1, 1, 2, 3', locked: '1, 1, 1, 1' }, why: 'Nothing has to move, so no lock matters: 0.' },
    { name: 'One wide range', raw: { nums: '2, 2, 1, 1', locked: '0, 1, 1, 0' }, why: 'The 2s must cross gaps 0, 1 and 2; position 0 is already open, so only positions 1 and 2 cost an unlock.' },
    { name: 'Single value', raw: { nums: '3', locked: '1' }, why: 'The smallest input is already sorted.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const nums = Array.from({ length: n }, () => randInt(rand, 1, 3));
    if (rand() < 0.6) {
      nums.sort((x, y) => x - y);
      const swaps = randInt(rand, 0, 2 * n);
      for (let s = 0; s < swaps; s++) {
        const i = randInt(rand, 0, Math.max(0, n - 2));
        if (i + 1 < n && (nums[i + 1] ?? 0) - (nums[i] ?? 0) === 1) {
          const t = nums[i] ?? 0;
          nums[i] = nums[i + 1] ?? 0;
          nums[i + 1] = t;
        }
      }
    }
    const locked = Array.from({ length: n }, () => (rand() < 0.6 ? 1 : 0));
    return { nums: nums.join(', '), locked: locked.join(', ') };
  },
});
