import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly target: number;
}

const MAX = 10;
const BIG = 1_000_000_000;

/** The min-heap with the entries being compared, or the brute force's array with its pointers. */
function picture(v: Vars, input: In, line: number): Viz {
  const ops = typeof v['ops'] === 'number' ? v['ops'] : 0;
  if (Array.isArray(v['heap'])) {
    const heap = (v['heap'] as unknown[]).filter((e): e is number => typeof e === 'number');
    const at = (name: string): number[] => {
      const x = v[name];
      return typeof x === 'number' && x < heap.length ? [x] : [];
    };
    const highlight = line >= 13 && line <= 16 ? [...at('i'), ...at('p')] : line >= 24 && line <= 33 ? [...at('i'), ...at('c')] : [];
    return {
      kind: 'heap',
      values: heap,
      highlight,
      pending: [`target: ${S(input.target)}`, `operations so far: ${S(ops)}`],
      output: [ops],
    };
  }
  const a = Array.isArray(v['a']) ? (v['a'] as number[]) : input.nums;
  const marks: Record<string, number> = {};
  if (typeof v['m'] === 'number' && v['m'] < a.length) marks['m'] = v['m'];
  if (typeof v['j'] === 'number' && v['j'] < a.length) marks['j'] = v['j'];
  return arrayViz(a, { marks, highlight: Object.values(marks) });
}

const header = solveNote(
  'returns how many combine operations it takes until every score is at least target, or -1 if that never happens',
  'nums (the scores) and target (the level every score must reach)',
  'A plain function; the heap is a plain array with its operations written out.',
  'Merging the two weakest items into a stronger one until everything clears a quality bar.',
);

export const minimumOperationsToExceedTarget = problem<In, number>({
  id: 'minimum-operations-to-exceed-target',
  title: 'Minimum Operations To Exceed Target',
  source: restCredit(421, 'Minimum Operations To Exceed Target', [tufPage('minimum-operations-to-exceed-target', 'Minimum Operations To Exceed Target')]),
  family: 'heap',
  catalogueIds: ['t0421'],
  fields: [
    { name: 'nums', label: 'Scores', hint: `Whole numbers from 1 to ${S(BIG)}, separated by commas. 2 to ${S(MAX)} of them.` },
    { name: 'target', label: 'Target', hint: `A whole number from 1 to ${S(BIG)}. Every score must end at or above it.` },
  ],
  limits: `2–${S(MAX)} scores, each from 1 to 10⁹; target from 1 to 10⁹. (The original allows up to 2 × 10⁵ scores; ten keep every heap step readable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 2, max: MAX, lo: 1, hi: BIG });
    if (!a.ok) return a;
    const t = intValue(raw['target'], 'target', 1, BIG);
    if (!t.ok) return t;
    return { ok: true, input: { nums: a.input, target: t.input } };
  },
  oracle({ nums, target }) {
    const a = [...nums];
    let ops = 0;
    for (;;) {
      a.sort((p, q) => p - q);
      if ((a[0] ?? 0) >= target) return ops;
      if (a.length < 2) return -1;
      const [x = 0, y = 0] = a.splice(0, 2);
      a.push(2 * x + y);
      ops += 1;
    }
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Scan for the two smallest every time',
    idea: 'Keep the scores in a plain list. Each round, scan the list for the smallest score; if it already reaches the target, stop. Otherwise take it out, scan again for the next smallest, take that out too, and add the combined score. Every round reads the whole list, so n rounds cost about n².',
    watch: ['a', 'ops', 'm', 'j', 'x', 'y'],
    listing: `function solve({ nums, target }) {
  const a = nums.slice();
  let ops = 0;
  let m = 0;
  let j = 0;
  let x = 0;
  let y = 0;
  while (a.length >= 2) {
    m = 0;
    for (j = 1; j < a.length; j++) {
      if (a[j] < a[m]) {
        m = j;
      }
    }
    if (a[m] >= target) {
      return ops;
    }
    x = a[m];
    a.splice(m, 1);
    m = 0;
    for (j = 1; j < a.length; j++) {
      if (a[j] < a[m]) {
        m = j;
      }
    }
    y = a[m];
    a.splice(m, 1);
    a.push(2 * x + y);
    ops++;
  }
  if (a[0] >= target) {
    return ops;
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Copies the scores into a, a list that will shrink.', 'Each operation removes two scores and adds one; the input should stay untouched.', 'slice makes a shallow copy of the list.', 'Changing nums itself would alter the caller\'s data.', 'Working on a copy before destructive changes.'),
      N(3, 'Starts the operation count at 0.', 'The answer is the number of combines performed.', 'A plain counter, raised once per round.', 'Working it out from the list length afterwards is possible but less clear.', 'Counting the steps of a simulation.'),
      N(4, 'Declares m, the position of the smallest score found.', 'Each round needs the two smallest scores.', 'Reset to 0 before each scan.', 'Sorting the list every round would find both at once, at O(n log n) per round.', 'A running minimum by position.'),
      N(5, 'Declares j, the position being scanned.', 'Declared once so the panel shows it throughout.', 'Moved by both scan loops.', 'A let in each for header behaves the same.', 'Naming a loop counter up front.'),
      N(6, 'Declares x, the smallest score of the round.', 'It is doubled in the combined score.', 'Set when the first scan ends.', 'Reading it after removal would need the position again.', 'Holding a value taken out of a list.'),
      N(7, 'Declares y, the second smallest score of the round.', 'It is added once to the combined score.', 'Set when the second scan ends.', 'A second pass over a sorted list would find it too.', 'Holding a value taken out of a list.'),
      N(8, 'Repeats while at least two scores remain.', 'An operation needs two scores.', 'Reads only the list length.', 'Checking the target here too would need the minimum first.', 'The main loop of a simulation.'),
      N(9, 'Starts the scan with position 0 as the smallest.', 'Some score must be the first candidate.', 'm goes back to 0.', 'Starting with Infinity as a value works when tracking values instead of positions.', 'Resetting a running minimum.'),
      N(10, 'Scans the rest of the list.', 'The smallest score may be anywhere.', 'j runs from 1 to the last index.', 'A heap would give the smallest at once.', 'A linear scan for a minimum.'),
      N(11, 'Checks whether score j is smaller than the best so far.', 'Only a smaller score replaces the candidate.', 'Compares a[j] with a[m].', 'Using <= would pick the last of equal minimums, which gives the same total.', 'Comparing during a minimum scan.'),
      N(12, 'Records position j as the smallest so far.', 'It beats every score seen before it in this scan.', 'm is set to the position j.', 'Storing the value only would lose where to remove it.', 'Updating a running minimum.'),
      N(15, 'Checks whether even the smallest score reaches the target.', 'Then every score does, and no more operations are needed.', 'Compares a[m] with target using >=.', 'Using > would demand one combine too many when a score equals the target.', 'The stopping test of the simulation.'),
      N(16, 'Returns the count of operations done.', 'Every score is at or above the target.', 'ops holds the number of rounds completed.', 'Breaking out and returning later would add a jump.', 'Ending a simulation on success.'),
      N(18, 'Keeps the smallest score as x.', 'It is one of the two scores to combine.', 'Reads a[m] before removing it.', 'Removing first would lose the value.', 'Taking a value before deleting it.'),
      N(19, 'Removes the smallest score from the list.', 'It is used up by this operation.', 'splice(m, 1) removes one entry at position m.', 'Swapping it to the end and popping is faster but reorders the list.', 'Deleting from a list by position.'),
      N(20, 'Starts the second scan at position 0.', 'The next smallest score is now the smallest of what is left.', 'm goes back to 0.', 'Remembering the second smallest during the first scan saves a pass.', 'Resetting a running minimum.'),
      N(21, 'Scans the remaining scores.', 'The second smallest may be anywhere.', 'j runs from 1 to the last index again.', 'A heap would give it with one pop.', 'A linear scan for a minimum.'),
      N(22, 'Checks whether score j is smaller than the best so far.', 'Only a smaller score replaces the candidate.', 'Compares a[j] with a[m].', 'The same test as the first scan.', 'Comparing during a minimum scan.'),
      N(23, 'Records position j as the smallest of the rest.', 'It beats every score seen before it in this scan.', 'm is set to the position j.', 'Storing the value only would lose where to remove it.', 'Updating a running minimum.'),
      N(26, 'Keeps the second smallest score as y.', 'It is the other score to combine.', 'Reads a[m] before removing it.', 'Removing first would lose the value.', 'Taking a value before deleting it.'),
      N(27, 'Removes it from the list.', 'It is used up by this operation.', 'splice(m, 1) removes one entry at position m.', 'Filtering would build a new list every time.', 'Deleting from a list by position.'),
      N(28, 'Adds the combined score.', 'The rule is twice the smaller plus the larger.', 'Pushes 2 * x + y; JavaScript numbers hold it exactly far beyond 32-bit limits.', 'In Java or C++ this sum needs a 64-bit type.', 'Replacing two items by their merge.'),
      N(29, 'Counts the operation.', 'One combine has been done.', 'ops grows by one.', 'Counting before the combine would be off by one if it failed.', 'Counting the steps of a simulation.'),
      N(31, 'Checks the single score left.', 'With one score, no operation is possible; it either reaches the target or not.', 'Compares a[0] with target.', 'Returning -1 without the test would be wrong when the merged score reaches the target.', 'Deciding the result after a simulation runs out.'),
      N(32, 'Returns the count: the last score reached the target.', 'The final merge was enough.', 'ops counts every round done.', 'Returning ops + 1 would count an operation that never happened.', 'Ending a simulation on success.'),
      N(34, 'Returns -1: the target cannot be reached.', 'Only one score is left and it is still too small.', 'A fixed answer for the impossible case.', 'Throwing an error would not match the expected output.', 'Reporting failure with a sentinel.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to n - 1 rounds, each scanning and splicing a list of up to n scores. The copy of the scores takes O(n).' },
  },
  optimal: {
    name: 'Min-heap: pop two, push one',
    idea: 'Put every score in a min-heap, so the smallest is always on top. While the top is below the target and two scores remain, pop the two smallest, push their combined score and count the operation. Each pop and push costs O(log n).',
    watch: ['heap', 'i', 'p', 'c', 'top', 'v', 'ops', 'x', 'y'],
    listing: `function solve({ nums, target }) {
  const heap = [];
  let i = 0;
  let p = 0;
  let c = 0;
  let top = 0;
  let ops = 0;
  let x = 0;
  let y = 0;
  function push(v) {
    heap.push(v);
    i = heap.length - 1;
    while (i > 0 && heap[(i - 1) >> 1] > heap[i]) {
      p = (i - 1) >> 1;
      [heap[i], heap[p]] = [heap[p], heap[i]];
      i = p;
    }
  }
  function pop() {
    top = heap[0];
    heap[0] = heap[heap.length - 1];
    heap.pop();
    i = 0;
    while (2 * i + 1 < heap.length) {
      c = 2 * i + 1;
      if (c + 1 < heap.length && heap[c + 1] < heap[c]) {
        c++;
      }
      if (heap[i] <= heap[c]) {
        break;
      }
      [heap[i], heap[c]] = [heap[c], heap[i]];
      i = c;
    }
    return top;
  }
  for (const v of nums) {
    push(v);
  }
  while (heap.length >= 2 && heap[0] < target) {
    x = pop();
    y = pop();
    push(2 * x + y);
    ops++;
  }
  if (heap[0] < target) {
    return -1;
  }
  return ops;
}`,
    notes: [
      header,
      N(2, 'Starts an empty min-heap of scores.', 'The two smallest scores are needed again and again; a heap keeps the smallest on top.', 'A plain array: the entry at i has children at 2i + 1 and 2i + 2.', 'A ready-made priority queue would hide the steps being taught.', 'Array-based binary heap.'),
      N(3, 'Declares i, the position of the entry being moved.', 'Both push and pop move one entry along a path.', 'Shared by both helpers and shown in the panel.', 'A local in each helper would vanish from the panel between calls.', 'Naming a cursor up front.'),
      N(4, 'Declares p, the parent position during a push.', 'A new entry is compared with the one above it.', 'Set from i on each pass of the push loop.', 'Computing it inline each time would repeat the formula.', 'Naming the parent index of a heap.'),
      N(5, 'Declares c, the child position during a pop.', 'The moved entry is compared with its smaller child.', 'Set from i on each pass of the pop loop.', 'Comparing both children separately would add lines.', 'Naming the child index of a heap.'),
      N(6, 'Declares top, the score a pop takes out.', 'pop must remember the old top before overwriting it.', 'Set at the start of each pop.', 'A local const in pop would vanish from the panel.', 'Holding a removed value.'),
      N(7, 'Starts the operation count at 0.', 'The answer is the number of combines performed.', 'A plain counter, raised once per combine.', 'Working it out from sizes afterwards is less clear.', 'Counting the steps of a simulation.'),
      N(8, 'Declares x, the smaller score of a combine.', 'It is doubled in the combined score.', 'Set by the first pop of each round.', 'Reading the heap top directly would lose it after the pop.', 'Holding a value taken from a heap.'),
      N(9, 'Declares y, the larger score of a combine.', 'It is added once to the combined score.', 'Set by the second pop of each round.', 'A second variable keeps the formula readable.', 'Holding a value taken from a heap.'),
      N(10, 'Declares push(v): adds a score and restores heap order.', 'Both the start-up and each combine add scores.', 'Appends v, then swaps it upward while its parent is larger.', 'Building the heap from the whole list at once (heapify) is O(n) but longer to show.', 'Insertion into an array heap.'),
      N(11, 'Appends the new score at the end.', 'The end is the only free slot that keeps the tree shape.', 'push adds v as the last entry.', 'Inserting into a sorted spot would cost O(n).', 'The first half of a heap insert.'),
      N(12, 'Starts sift-up at the new last position.', 'The new score may be smaller than its parents.', 'i is the last index.', 'Rebuilding the whole heap would cost O(n).', 'The start of a sift-up.'),
      N(13, 'Keeps going while the parent is larger than the entry.', 'In a min-heap no parent may be larger than its child.', 'Reads the parent at (i - 1) >> 1 and compares; nothing is changed.', 'Comparing with <= would also stop, but swapping equal values is harmless.', 'The loop of a sift-up.'),
      N(14, 'Finds the parent position.', 'The entry swaps with the score directly above it.', '(i - 1) >> 1 halves i - 1 and drops the fraction.', 'Math.floor((i - 1) / 2) gives the same number.', 'Parent index in an array heap.'),
      N(15, 'Swaps the entry with its parent.', 'The smaller score moves up one level.', 'Array destructuring exchanges the two slots.', 'A temporary variable does the same in three lines.', 'The swap in a sift-up.'),
      N(16, 'Follows the entry to its new position.', 'It may still be smaller than its new parent.', 'i takes the parent position p.', 'Forgetting this would compare the wrong pair next.', 'Moving the cursor of a sift.'),
      N(19, 'Declares pop(): removes and returns the smallest score.', 'Each combine needs the two smallest scores.', 'Moves the last entry to the top, then swaps it downward.', 'Removing index 0 with shift would break the layout and cost O(n).', 'Removal from an array heap.'),
      N(20, 'Remembers the smallest score.', 'The top slot is about to be overwritten.', 'top takes heap[0].', 'Reading it after the overwrite would lose it.', 'Saving a value before replacing it.'),
      N(21, 'Moves the last score to the top slot.', 'The tree must stay complete, so the last slot is the one emptied.', 'Copies the last entry over index 0.', 'Leaving a hole at the top would break the heap shape.', 'The first half of a heap removal.'),
      N(22, 'Drops the last slot, now a duplicate.', 'Its score already sits at the top.', 'pop removes the last entry.', 'splice at the end does the same with more typing.', 'Shrinking an array heap.'),
      N(23, 'Starts sift-down at the top.', 'The moved score may be larger than its children.', 'i goes back to 0.', 'Rebuilding the heap would cost more.', 'The start of a sift-down.'),
      N(24, 'Keeps going while the entry has at least one child.', 'A leaf cannot move further down.', 'The left child is at 2i + 1; it must exist.', 'Checking inside the loop and breaking would add lines.', 'The loop of a sift-down.'),
      N(25, 'Finds the left child position.', 'The entry is compared with its smaller child.', '2 * i + 1 is the left child.', 'The right child is the next slot, checked below.', 'Child index in an array heap.'),
      N(26, 'Checks whether a right child exists and is smaller.', 'The smaller child is the one that may rise.', 'Two tests joined by &&; the first guards the second.', 'Picking the left child always would break the heap order.', 'Choosing a child in a sift-down.'),
      N(27, 'Switches to the right child.', 'It is the smaller of the two.', 'c moves from the left child to the right one.', 'A second variable for the right child adds nothing.', 'Choosing a child in a sift-down.'),
      N(29, 'Checks whether the entry is already no larger than that child.', 'Then the heap order holds and the sift stops.', 'Compares heap[i] with heap[c].', 'Using < would make one extra swap of equal scores.', 'The stopping test of a sift-down.'),
      N(30, 'Leaves the sift-down loop.', 'Nothing below needs to move.', 'break jumps past the loop.', 'A flag variable would do the same with more lines.', 'Leaving a loop on a condition.'),
      N(32, 'Swaps the entry with its smaller child.', 'The smaller child moves up, the entry moves down.', 'Array destructuring exchanges the two slots.', 'A temporary variable does the same in three lines.', 'The swap in a sift-down.'),
      N(33, 'Follows the entry to its new position.', 'It may still be larger than its new children.', 'i takes the child position c.', 'Forgetting this would loop on the same slot.', 'Moving the cursor of a sift.'),
      N(35, 'Returns the smallest score that was removed.', 'The caller combines it with the next one.', 'top was saved before the overwrite.', 'Returning heap[0] here would give the new top instead.', 'Finishing a heap removal.'),
      N(37, 'Takes each starting score in turn.', 'Every score must be in the heap before combining starts.', 'v is the current score.', 'Heapifying the whole array in place is O(n) instead of O(n log n).', 'Loading a heap one item at a time.'),
      N(38, 'Pushes the score into the heap.', 'The heap then keeps the smallest on top.', 'Calls push, which sifts it up.', 'Pushing in sorted order would avoid swaps but needs a sort first.', 'Inserting into a heap.'),
      N(40, 'Repeats while two scores remain and the smallest is below the target.', 'If the smallest reaches the target, all do; with one score, no combine is possible.', 'Reads the heap size and its top; nothing is changed.', 'Testing only the size would keep combining after the goal is met.', 'The main loop of a heap simulation.'),
      N(41, 'Takes the smallest score.', 'It is the min of the pair to combine.', 'pop returns the old top and restores order.', 'Peeking without popping would leave it in the heap.', 'Removing the minimum.'),
      N(42, 'Takes the next smallest score.', 'It is the max of the pair to combine.', 'A second pop; the heap may become empty here.', 'Reading a child of the top directly would not keep the heap valid.', 'Removing the minimum again.'),
      N(43, 'Pushes the combined score.', 'The rule is twice the smaller plus the larger.', 'push(2 * x + y); JavaScript numbers hold it exactly far beyond 32-bit limits.', 'In Java or C++ the sum needs a 64-bit type.', 'Replacing two heap items by their merge.'),
      N(44, 'Counts the operation.', 'One combine has been done.', 'ops grows by one.', 'Counting inside push would also count the start-up pushes.', 'Counting the steps of a simulation.'),
      N(46, 'Checks whether the smallest score is still below the target.', 'This only happens when a single score is left and it is too small.', 'Reads the heap top.', 'Checking the size alone would miss that the last score may be big enough.', 'Deciding the result after a simulation stops.'),
      N(47, 'Returns -1: the target cannot be reached.', 'No operation is possible and a score is still too small.', 'A fixed answer for the impossible case.', 'Throwing an error would not match the expected output.', 'Reporting failure with a sentinel.'),
      N(49, 'Returns the number of operations.', 'Every score is now at or above the target.', 'ops counts every combine done.', 'Returning the final heap would answer a different question.', 'Ending a simulation on success.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Loading n scores costs O(n log n); each of at most n - 1 combines does two pops and a push, O(log n) each. The heap holds at most n scores.' },
  },
  teaching: {
    statement: 'You get a list of at least two positive scores and a target. One operation removes the two smallest scores, say a ≤ b, and adds the single score 2·a + b. Find the fewest operations after which every score is at least the target. If you end up with one score that is still below the target, return -1.',
    inputFormat: 'nums: whole numbers from 1 to 10⁹ separated by commas (at least two). target: a whole number from 1 to 10⁹.',
    outputFormat: 'One whole number: the number of operations, or -1 when the target cannot be reached.',
    intuition: 'There is no choice to make: the rule always takes the two smallest scores. So the answer is a simulation, and the only question is how to find the two smallest quickly each time. A min-heap does exactly that.',
    bruteForce: 'Simulate with a plain list, scanning it twice per operation for the two smallest: O(n²) time.',
    optimal: 'Simulate with a min-heap: two pops and one push per operation, O(n log n) in all, O(n) memory.',
    edgeCases: [
      'Every score already reaches the target: 0 operations.',
      'A score equal to the target counts as reached.',
      'Two small scores and a large target: one merge leaves a single score that is still too small, so -1.',
      'Scores near 10⁹: 2·a + b passes the 32-bit limit, so typed languages need 64-bit numbers.',
    ],
    mistakes: [
      'Stopping only when the smallest score is strictly above the target, which adds an extra operation.',
      'Forgetting the case where one score remains, which loops forever or reads an empty heap.',
      'Using 32-bit integers for 2·a + b in Java or C++.',
    ],
    hints: [
      'Is there any decision to make in each operation, or is it fully fixed by the rule?',
      'Which structure hands you the smallest item quickly, again and again, while items are added?',
    ],
    interview: 'Point out that the process is forced, so the work is a simulation. Use a min-heap and state O(n log n). Mention the 64-bit overflow of 2·a + b and the single-score -1 case before writing code.',
  },
  examples: [
    { name: 'Two combines', raw: { nums: '4, 1, 9, 2, 30', target: '9' }, why: '1 and 2 make 4, then 4 and 4 make 12; the smallest left is 9, which equals the target: 2 operations.' },
    { name: 'Three combines', raw: { nums: '1, 5, 2, 9, 3, 4', target: '8' }, why: '1 and 2 make 4, then 3 and 4 make 10, then 4 and 5 make 13; the smallest left is 9: 3 operations.' },
    { name: 'Already done', raw: { nums: '12, 15, 40', target: '10' }, why: 'The smallest score is already above the target, so no operation is needed: 0.' },
    { name: 'Impossible', raw: { nums: '1, 1', target: '100' }, why: 'One merge gives 3, the only score left, still below 100: -1.' },
    { name: 'Last merge is enough', raw: { nums: '3, 9', target: '10' }, why: 'One merge gives 2·3 + 9 = 15, the only score left, and it reaches 10: 1.' },
    { name: 'Near the 32-bit limit', raw: { nums: '1000000000, 999999999, 5', target: '1000000000' }, why: '5 and 999999999 make 1000000009, beyond what a 32-bit int holds; one operation is enough.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 8);
    const r = rand();
    const hi = r < 0.6 ? 20 : r < 0.8 ? 1000 : BIG;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    const target = randInt(rand, 1, Math.min(BIG, hi * (rand() < 0.5 ? 2 : 8)));
    return { nums: nums.join(', '), target: S(target) };
  },
});
