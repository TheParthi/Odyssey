import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, nums, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the fewest values that must be moved to the end so that every running total stays at zero or above',
  'nums',
  'A plain function is enough: the state is a running total, a move count and the debts seen so far.',
  'Any "fix a running balance with the fewest changes" question over an ordered list.',
);

function heapPic(v: Vars): Viz {
  const heap = nums(v['heap']);
  const highlight: number[] = [];
  for (const key of ['i', 'p', 'j', 'c']) {
    const at = v[key];
    if (typeof at === 'number' && at < heap.length && !highlight.includes(at)) highlight.push(at);
  }
  return {
    kind: 'heap',
    values: heap,
    highlight,
    pending: [`running sum ${S(typeof v['sum'] === 'number' ? v['sum'] : 0)}`, `moved ${S(typeof v['moves'] === 'number' ? v['moves'] : 0)}`],
    output: [],
  };
}

/** True when keeping the values not in `mask` (in order), then the moved ones largest first, never dips below zero. */
function works(a: ReadonlyArray<number>, mask: number): boolean {
  let run = 0;
  const moved: number[] = [];
  for (let b = 0; b < a.length; b++) {
    const x = a[b] ?? 0;
    if ((mask >> b) & 1) {
      moved.push(x);
      continue;
    }
    run += x;
    if (run < 0) return false;
  }
  for (const x of moved.sort((p, q) => q - p)) {
    run += x;
    if (run < 0) return false;
  }
  return true;
}

export const makeThePrefixSumNonNegative = problem<In, number>({
  id: 'make-the-prefix-sum-non-negative',
  title: 'Make the Prefix Sum Non-negative',
  source: restCredit(647, 'Make the Prefix Sum Non-negative', [
    page('TakeUForward practice page: "Make the Prefix Sum Non-negative"', 'https://takeuforward.org/practice/dsa/make-the-prefix-sum-non-negative'),
    doocs(2599, 'Make the Prefix Sum Non-negative'),
    leetcode('make-the-prefix-sum-non-negative', 2599, 'Make the Prefix Sum Non-negative'),
  ]),
  family: 'heap',
  catalogueIds: ['t0647'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -20 to 20, separated by commas. 1 to 8 of them, with a total of 0 or more.' }],
  limits: '1–8 numbers, each from -20 to 20, total at least 0. (The original allows 10^5 numbers between -10^9 and 10^9; a total of 0 or more is what makes a fix always possible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: -20, hi: 20 });
    if (!a.ok) return a;
    const total = a.input.reduce((s, x) => s + x, 0);
    if (total < 0) return err('nums', `The numbers add up to ${S(total)}. The total must be 0 or more, otherwise no order of the numbers keeps every running sum non-negative.`);
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums: a }) {
    let best = a.length;
    for (let mask = 0; mask < 1 << a.length; mask++) {
      let bits = 0;
      for (let b = 0; b < a.length; b++) bits += (mask >> b) & 1;
      if (bits < best && works(a, mask)) best = bits;
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (Array.isArray(v['taken'])) {
      const taken = nums(v['taken']);
      if (typeof v['k'] === 'number' && v['k'] < taken.length) marks['k'] = v['k'];
      if (typeof v['worst'] === 'number' && v['worst'] < taken.length) marks['worst'] = v['worst'];
      return arrayViz(taken, { marks, highlight: Object.values(marks) });
    }
    return arrayViz(input.nums, {});
  },
  brute: {
    name: 'Repair with a linear scan for the worst debt',
    idea: 'Walk the list keeping a running sum and a plain list of the negative values passed so far. Whenever the sum dips below zero, scan that list for the most negative value, send it to the end (undo it) and count one move. Each scan is O(n), so the whole walk is O(n²).',
    watch: ['v', 'sum', 'moves', 'taken', 'worst', 'k'],
    listing: `function solve({ nums }) {
  const taken = [];
  let sum = 0;
  let moves = 0;
  let worst = 0;
  let k = 0;
  let v = 0;
  for (v of nums) {
    sum += v;
    if (v < 0) {
      taken.push(v);
    }
    if (sum < 0) {
      worst = 0;
      for (k = 1; k < taken.length; k++) {
        if (taken[k] < taken[worst]) {
          worst = k;
        }
      }
      sum -= taken[worst];
      taken.splice(worst, 1);
      moves++;
    }
  }
  return moves;
}`,
    notes: [
      header,
      N(2, 'Creates taken, the negative values still in place so far.', 'When the sum dips, one of these must be sent to the end.', 'A plain array in the order the values were met.', 'A heap would find the worst one faster, as the optimal approach does.', 'Remembering candidates for a later repair.'),
      N(3, 'Starts the running sum at zero.', 'The running sum is exactly the prefix sum of the values still in place.', 'Each value is added as the walk reaches it.', 'Building a prefix array first would need a second pass to repair.', 'Tracking a running total.'),
      N(4, 'Starts the move count at zero.', 'This count is the answer once the walk ends.', 'It grows by one per value sent to the end.', 'Counting the moved values at the end needs them stored too.', 'Counting repairs made by a greedy.'),
      N(5, 'Declares worst, the slot of the most negative value found.', 'It is set fresh at each repair; declaring it once keeps it visible in the trace.', 'A slot index into taken.', 'Storing the value instead would need a second search to remove it.', 'Holding the result of an argmin search.'),
      N(6, 'Declares the scan index k before the loops.', 'A name declared up front is readable at every step of the trace.', 'Set by the inner for loop.', 'Declaring it in the for header is the usual style and works the same.', 'Preparing a loop counter.'),
      N(7, 'Declares v, the value being visited.', 'Declaring it before the loop keeps it readable at every step.', 'The for-of loop below assigns each value to it.', 'const v inside the loop header is the usual style.', 'Preparing a loop variable.'),
      N(8, 'Visits the values in their given order.', 'The prefix sums depend on the order, and values stay in place unless moved.', 'A for-of loop over nums.', 'An index loop works too; the index is never needed.', 'A single pass over a sequence.'),
      N(9, 'Adds v to the running sum.', 'The value is assumed to stay in place unless a repair moves something.', 'Positive values raise the sum, negative ones lower it.', 'Checking before adding would miss cheaper repairs elsewhere.', 'Optimistic greedy: take now, repair later.'),
      N(10, 'Checks whether v is negative.', 'Only negative values can cause a dip, so only they are candidates to move.', 'A single comparison with zero.', 'Storing every value would make the scan longer for nothing.', 'Filtering what a later repair needs.'),
      N(11, 'Adds v to the candidate list.', 'If the sum dips later, v may be the best value to move.', 'Array push at the end.', 'Keeping the list sorted would make each insert O(n).', 'Recording a candidate.'),
      N(13, 'Checks whether the running sum has gone below zero.', 'A negative prefix breaks the rule, so one value must be moved now.', 'A single comparison with zero.', 'Waiting until the end would miss the dip in the middle.', 'Detecting the moment a greedy must repair.'),
      N(14, 'Starts the search at the first candidate.', 'The most negative candidate gives the biggest repair for one move.', 'worst = 0 is the first slot of taken.', 'Starting at -1 would need a special case on the first comparison.', 'Starting an argmin scan.'),
      N(15, 'Walks the remaining candidates.', 'Every candidate must be compared to find the most negative.', 'k runs from 1 to the end of taken.', 'Math.min over the list finds the value but not its slot.', 'A linear argmin scan.'),
      N(16, 'Checks whether candidate k is more negative.', 'Only a smaller value improves the repair.', 'Compares taken[k] with taken[worst].', 'Using <= would pick the later of equal values; either is fine.', 'Comparing in an argmin scan.'),
      N(17, 'Records k as the most negative so far.', 'It is the best value to move found yet.', 'A plain assignment of the slot.', 'Tracking the value too would save one array read.', 'Updating an argmin.'),
      N(20, 'Takes the moved value out of the running sum.', 'A value sent to the end no longer counts in any earlier prefix.', 'Subtracting a negative raises the sum.', 'Adding its absolute value says the same thing.', 'Undoing a choice in a running total.'),
      N(21, 'Removes the moved value from the candidates.', 'It cannot be moved twice.', 'splice deletes one slot and closes the gap.', 'Marking it as used would keep the list longer.', 'Removing a used candidate.'),
      N(22, 'Counts one more move.', 'Each repair sends exactly one value to the end.', 'moves grows by one.', 'Counting later from the list sizes is possible but less direct.', 'Counting repairs.'),
      N(25, 'Returns the number of moves.', 'One move per dip, each the most helpful possible, is the fewest.', 'moves after the walk.', 'Returning the new order would answer a different question.', 'Ending a single-pass greedy.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each repair scans the list of negatives, which can hold O(n) values, and there can be O(n) repairs; the list itself takes O(n) memory.' },
  },
  optimal: {
    name: 'Greedy with a min-heap of debts',
    idea: 'Walk the list with a running sum and put every negative value into a min-heap. When the sum dips below zero, pop the heap top (the most negative value seen so far), send it to the end and count one move. Each repair costs O(log n) instead of a scan.',
    watch: ['v', 'sum', 'moves', 'heap', 'i', 'p', 'j', 'c'],
    pic: heapPic,
    listing: `function solve({ nums }) {
  const heap = [];
  let sum = 0;
  let moves = 0;
  let v = 0;
  let i = 0;
  let p = 0;
  let j = 0;
  let c = 0;
  for (v of nums) {
    sum += v;
    if (v < 0) {
      heap.push(v);
      i = heap.length - 1;
      while (i > 0 && heap[(i - 1) >> 1] > heap[i]) {
        p = (i - 1) >> 1;
        [heap[i], heap[p]] = [heap[p], heap[i]];
        i = p;
      }
    }
    if (sum < 0) {
      sum -= heap[0];
      moves++;
      heap[0] = heap[heap.length - 1];
      heap.pop();
      j = 0;
      while (2 * j + 1 < heap.length) {
        c = 2 * j + 1;
        if (c + 1 < heap.length && heap[c + 1] < heap[c]) c++;
        if (heap[j] <= heap[c]) break;
        [heap[j], heap[c]] = [heap[c], heap[j]];
        j = c;
      }
    }
  }
  return moves;
}`,
    notes: [
      header,
      N(2, 'Creates an empty min-heap for the negative values still in place.', 'A repair needs the most negative of them quickly.', 'A plain array laid out as a binary heap: the parent of slot s is (s - 1) >> 1.', 'A sorted list would cost O(n) per insert; the heap costs O(log n).', 'Any "undo the worst choice so far" greedy.'),
      N(3, 'Starts the running sum at zero.', 'It is the prefix sum of the values still in place.', 'Each value is added when the walk reaches it.', 'A prefix array would need rebuilding after every move.', 'Tracking a running total.'),
      N(4, 'Starts the move count at zero.', 'The count is the answer once the walk ends.', 'Grows by one per value sent to the end.', 'Counting heap pops another way gives the same number.', 'Counting repairs made by a greedy.'),
      N(5, 'Declares v, the value being visited.', 'Declaring it before the loop keeps it readable at every step.', 'The for-of loop below assigns each value to it.', 'const v in the loop header is the usual style.', 'Preparing a loop variable.'),
      N(6, 'Declares i, the slot used while lifting a new value.', 'Declared once so the trace can show it at every step.', 'Set when a value is pushed.', 'Declaring it inside the branch works the same.', 'Preparing a sift-up index.'),
      N(7, 'Declares p, the parent slot during a lift.', 'Declared once so the trace can show it at every step.', 'Set inside the sift-up loop.', 'Computing the parent inline twice would avoid the name.', 'Preparing a sift-up index.'),
      N(8, 'Declares j, the slot used while sinking the root.', 'Declared once so the trace can show it at every step.', 'Set when the top is removed.', 'Declaring it inside the branch works the same.', 'Preparing a sift-down index.'),
      N(9, 'Declares c, the child slot during a sink.', 'Declared once so the trace can show it at every step.', 'Set inside the sift-down loop.', 'Two separate child names would need more comparisons.', 'Preparing a sift-down index.'),
      N(10, 'Visits the values in their given order.', 'Prefix sums follow the order, and values stay put unless moved.', 'A for-of loop over nums.', 'An index loop works too; the index is never needed.', 'A single pass over a sequence.'),
      N(11, 'Adds v to the running sum.', 'The value is assumed to stay unless a repair moves something.', 'Positive values raise the sum, negative ones lower it.', 'Checking first would skip values that a later repair could keep.', 'Optimistic greedy: take now, repair later.'),
      N(12, 'Checks whether v is negative.', 'Only negative values can be worth moving to the end.', 'A single comparison with zero.', 'Pushing positives too would only make the heap bigger.', 'Filtering what a later repair needs.'),
      N(13, 'Adds v at the end of the heap.', 'It becomes a candidate for a future repair.', 'Array push, then the value is lifted to its place.', 'Inserting into sorted position would shift many values.', 'First step of a heap insert.'),
      N(14, 'Points i at the new value\'s slot.', 'The lift starts where the value landed.', 'The last index of the heap.', 'A recursive lift would carry i as an argument.', 'Starting a sift-up.'),
      N(15, 'Lifts while the parent is larger than this value.', 'A min-heap needs every parent no larger than its children.', 'Stops at the root or once the parent is small enough.', 'Using >= would swap equal values for nothing.', 'The loop of a min-heap sift-up.'),
      N(16, 'Finds the parent slot of i.', 'The value is compared with and swapped toward its parent.', 'A right shift of i - 1 halves it, rounding down.', 'Math.floor((i - 1) / 2) gives the same index.', 'Navigating an array-shaped heap.'),
      N(17, 'Swaps the value with its parent.', 'The smaller value moves toward the root.', 'Array destructuring swaps two slots at once.', 'A temporary variable does the same in three lines.', 'One step of sift-up.'),
      N(18, 'Moves i up to the parent slot.', 'The value now sits there and may rise again.', 'i takes the parent index p.', 'Recursing on p would do the same.', 'Advancing a sift-up.'),
      N(21, 'Checks whether the running sum is below zero.', 'This prefix breaks the rule, so one value must go to the end now.', 'A single comparison with zero.', 'Fixing it only at the end would allow a dip in the middle.', 'Detecting the moment a greedy must repair.'),
      N(22, 'Takes the most negative value out of the sum.', 'Moving the largest debt gives back the most for one move.', 'heap[0] is the minimum; subtracting a negative raises the sum.', 'Moving the newest value instead could leave a bigger debt in place.', 'Exchange-argument greedy with a heap.'),
      N(23, 'Counts one more move.', 'That value has been sent to the end.', 'moves grows by one.', 'Collecting moved values would also give the count.', 'Counting repairs.'),
      N(24, 'Copies the last heap value into the root slot.', 'The root has been used and the hole must be filled.', 'heap[0] takes the value of the last slot.', 'Shifting every value left would cost O(n).', 'First step of a heap pop.'),
      N(25, 'Drops the last slot, now a duplicate.', 'Its value already sits at the root.', 'Array pop removes the final element.', 'splice at 0 would renumber every slot.', 'Second step of a heap pop.'),
      N(26, 'Starts sinking from the root.', 'The moved value may be larger than its children.', 'j is the slot being repaired.', 'A recursive sift-down works the same.', 'Starting a sift-down.'),
      N(27, 'Keeps going while slot j has a left child.', 'A slot without children cannot break the order.', 'The left child of j is 2j + 1.', 'Testing only the right child misses heaps of even size.', 'The loop of a heap sift-down.'),
      N(28, 'Takes the left child as the smaller one for now.', 'The value must swap with its smaller child.', 'c starts at 2j + 1.', 'Starting from the right child needs the same test mirrored.', 'Choosing a child in sift-down.'),
      N(29, 'Switches to the right child if it exists and is smaller.', 'Swapping with the larger child would put it above a smaller sibling.', 'Checks the right child is inside the heap first.', 'Skipping the bounds check compares with undefined.', 'Picking the smaller child in a min-heap.'),
      N(30, 'Stops if the value is no larger than that child.', 'The heap order then holds below this slot.', 'break leaves the sift-down loop.', 'Continuing would swap equal values for nothing.', 'The stopping test of sift-down.'),
      N(31, 'Swaps the value with its smaller child.', 'The smaller value rises, restoring the parent rule here.', 'Array destructuring swaps two slots.', 'A temporary variable works the same way.', 'One step of sift-down.'),
      N(32, 'Moves j down to the child slot.', 'The value now sits there and may sink further.', 'j takes the child index c.', 'Recursing on c would do the same.', 'Advancing a sift-down.'),
      N(36, 'Returns the number of moves.', 'Each dip was fixed with one move, the most helpful one, so the count is the fewest.', 'moves after the walk.', 'Returning heap size would count the wrong thing.', 'Ending a single-pass greedy.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each value is pushed at most once and popped at most once, and each heap operation costs O(log n); the heap can hold every negative value.' },
  },
  teaching: {
    statement: 'You get a list of whole numbers whose total is zero or more. In one move you may take any value out of the list and append it to the end. Find the fewest moves after which every running total, read from the start, is zero or more.',
    inputFormat: 'nums: a list of whole numbers (some may be negative); their total is at least 0.',
    outputFormat: 'One whole number: the fewest values that must be moved to the end.',
    intuition: 'Walk from the left. The first time the running total goes negative, some negative value before this point must leave. Sending the most negative one away fixes the most for the same single move, and a value sent to the end never hurts there because the total of the whole list is non-negative. A min-heap keeps that most negative value ready.',
    bruteForce: 'Do the same walk, but find the most negative value so far by scanning a plain list on every dip: O(n²) time. (Trying every subset of values to move would be O(2^n · n).)',
    optimal: 'Walk once, push each negative value into a min-heap, and pop the top whenever the running total dips below zero, counting the pops: O(n log n) time, O(n) memory.',
    edgeCases: ['A single value (it must be 0 or more): no move is needed.', 'No negative values at all: the answer is 0.', 'The very first value is negative: it must be moved at once.', 'The total is exactly zero: the last running total ends at 0, which is allowed.', 'With the original limits, running totals reach 10^14, beyond 32-bit integers; use 64-bit sums.'],
    mistakes: ['Moving the value that caused the dip instead of the most negative value seen so far.', 'Forgetting that a moved value no longer counts in earlier running totals.', 'Treating a running total of exactly zero as a failure.'],
    hints: ['When the running total first goes negative, which values could you move to fix it?', 'Among those, which one fixes the most with a single move?', 'Why is it always safe to put moved values at the end?'],
    interview: 'Ask whether the total is guaranteed non-negative (it is what makes a fix possible). Explain the exchange argument for moving the most negative value, then the heap. Mention 64-bit sums for the full limits. It is the same pattern as keeping the most transactions without a negative balance.',
  },
  examples: [
    { name: 'One dip, one move', raw: { nums: '3, -5, 4, -1, -2, 6' }, why: 'The total goes to -2 after -5; moving -5 to the end fixes everything else.' },
    { name: 'The worst debt is not the newest', raw: { nums: '6, -1, -4, -2, -3, -7, 1, 12' }, why: 'At -2 the sum first dips and -4 (not the newest value, -2) is moved; later -7 dips it again and is moved too, with the heap re-ordering after each removal.' },
    { name: 'Negative first', raw: { nums: '-3, 5' }, why: 'The very first running total is negative, so -3 must go to the end: 1 move.' },
    { name: 'Nothing to fix', raw: { nums: '0' }, why: 'The smallest input: a single zero already has a non-negative running total.' },
    { name: 'Several small debts lifted in the heap', raw: { nums: '9, -2, -1, -3, -4, 2' }, why: 'Pushing -3 and -4 lifts them past their parents; the dip at -4 moves -4 away.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const hi = rand() < 0.5 ? 6 : 20;
    const values = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    while (values.reduce((s, x) => s + x, 0) < 0) {
      const neg = values.flatMap((x, k) => (x < 0 ? [k] : []));
      const k = neg[randInt(rand, 0, neg.length - 1)] ?? 0;
      values[k] = -(values[k] ?? 0);
    }
    return { nums: values.join(', ') };
  },
});
