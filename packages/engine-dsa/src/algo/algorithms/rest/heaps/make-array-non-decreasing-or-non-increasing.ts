import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the fewest +1 / -1 steps that make nums sorted upwards or sorted downwards, whichever is cheaper',
  'nums',
  'A plain function with one helper that prices one direction; the other direction is the same helper on the reversed list.',
  'Smoothing a noisy signal into a trend with the least total adjustment (L1 isotonic regression).',
);

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

function pic(v: Vars, input: In): Viz {
  if (Array.isArray(v['heap'])) {
    const heap = nums(v['heap']);
    const highlight: number[] = [];
    for (const key of ['c', 'p']) {
      const at = v[key];
      if (typeof at === 'number' && at >= 0 && at < heap.length && !highlight.includes(at)) highlight.push(at);
    }
    const second = typeof v['up'] === 'number' && v['up'] >= 0;
    const pending = [second ? 'pass 2: reversed list (non-increasing)' : 'pass 1: non-decreasing', `operations this pass: ${S(v['ops'] ?? 0)}`];
    if (typeof v['x'] === 'number') pending.push(`current value: ${S(v['x'])}`);
    const output = [v['up'], v['down']].filter((y): y is number => typeof y === 'number' && y >= 0);
    return { kind: 'heap', values: heap, highlight, pending, output };
  }
  const row = Array.isArray(v['dp']) && nums(v['dp']).length > 0 ? nums(v['dp']) : input.nums;
  const marks: Record<string, number> = {};
  if (typeof v['j'] === 'number' && v['j'] < row.length) marks['j'] = v['j'];
  return arrayViz(row, { marks, highlight: Object.values(marks) });
}

/** Independent answer: DP over every target value 0..max for both directions (not just the values present). */
function oracleOf({ nums: a }: In): number {
  const top = Math.max(...a);
  const price = (arr: ReadonlyArray<number>): number => {
    let row = new Array<number>(top + 1).fill(0);
    for (const x of arr) {
      const nextRow = new Array<number>(top + 1).fill(0);
      let low = Infinity;
      for (let t = 0; t <= top; t++) {
        low = Math.min(low, row[t] ?? Infinity);
        nextRow[t] = low + Math.abs(x - t);
      }
      row = nextRow;
    }
    return Math.min(...row);
  };
  return Math.min(price(a), price([...a].reverse()));
}

export const makeArrayNonDecreasingOrNonIncreasing = problem<In, number>({
  id: 'make-array-non-decreasing-or-non-increasing',
  title: 'Make Array Non decreasing or Non increasing',
  source: restCredit(475, 'Make Array Non decreasing or Non increasing', [
    tufPage('make-array-non-decreasing-or-non-increasing', 'Make Array Non decreasing or Non increasing'),
    doocs(2263, 'Make Array Non-decreasing or Non-increasing'),
    leetcode('make-array-non-decreasing-or-non-increasing', 2263, 'Make Array Non-decreasing or Non-increasing'),
  ]),
  family: 'heap',
  catalogueIds: ['t0475'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 1000, separated by commas. 1 to 8 of them.' }],
  limits: '1–8 numbers, each 0–1000. (The original allows 1000 numbers; eight keeps every step of both passes readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 0, hi: 1000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle: oracleOf,
  format: (o) => S(o),
  pic,
  brute: {
    name: 'DP over the values already in the list',
    idea: 'Some cheapest answer only uses values that already appear in nums. So for each prefix and each candidate value v (sorted), dp[v] is the cheapest cost of making the prefix non-decreasing with its last entry equal to v. The next entry may take value v if the previous ended at any value up to v, so a running minimum over smaller values gives each new row. Do this for nums and for its reverse.',
    watch: ['vals', 'dp', 'x', 'j', 'best', 'next', 'up', 'down'],
    listing: `function solve({ nums }) {
  const vals = [...new Set(nums)].sort((a, b) => a - b);
  let dp = [];
  let next = [];
  let best = 0;
  let x = 0;
  let j = 0;
  let up = -1;
  let down = -1;
  function cost(arr) {
    dp = vals.map(() => 0);
    for (x of arr) {
      best = Infinity;
      next = [];
      for (j = 0; j < vals.length; j++) {
        best = Math.min(best, dp[j]);
        next.push(best + Math.abs(x - vals[j]));
      }
      dp = next;
    }
    return Math.min(...dp);
  }
  up = cost(nums);
  down = cost([...nums].reverse());
  return Math.min(up, down);
}`,
    notes: [
      header,
      N(2, 'Lists the distinct values of nums in increasing order.', 'Some cheapest answer uses only values already present, so these are the only targets worth trying.', 'A Set drops repeats; sort with a - b orders them as numbers.', 'Trying every value from 0 to 1000 also works but costs 1001 columns per row.', 'Shrinking a DP\'s value range to the values that matter.'),
      N(3, 'Declares dp, the cost row for the prefix processed so far.', 'dp[j] is the cheapest way to make the prefix non-decreasing with its last value equal to vals[j].', 'Declared before the helper so the trace shows it on every step.', 'A 2-D table of all prefixes would use more memory for the same answer.', 'A rolling DP row.'),
      N(4, 'Declares next, the row being built for one more entry.', 'Each row is computed only from the previous one.', 'Starts empty; each pass of the outer loop rebuilds it.', 'Updating dp in place would mix old and new values.', 'Double-buffering a DP row.'),
      N(5, 'Declares best, a running minimum over the previous row.', 'The previous entry may end at any value up to vals[j], so the cheapest of those is needed.', 'Starts at 0; each new row resets it to Infinity.', 'Taking Math.min over a slice for every j would cost O(m²) per row.', 'Prefix minimum inside a DP transition.'),
      N(6, 'Declares x, the entry of the list being priced.', 'Declaring loop variables before the loop keeps them readable on every step of the trace.', 'Starts at 0; the loop sets it to each entry in turn.', 'for (const x of arr) is the usual style; it hides x outside the loop.', 'Declaring loop variables before a traced loop.'),
      N(7, 'Declares j, the index of the candidate value.', 'Declared up front so the trace shows it on every step.', 'Starts at 0; the inner loop runs it across vals.', 'A let in the for header is the usual style and works the same.', 'Declaring loop variables before a traced loop.'),
      N(8, 'Declares up, the cost of making the list non-decreasing.', 'Both directions are priced and the cheaper one is the answer.', 'Starts at -1, meaning "not priced yet".', 'A const at the call site is the usual style; declaring it early keeps it in the trace.', 'Holding one of two candidate answers.'),
      N(9, 'Declares down, the cost of making the list non-increasing.', 'Non-increasing nums is the same as non-decreasing reversed nums.', 'Starts at -1, meaning "not priced yet".', 'Writing a second DP with the comparison flipped would duplicate the code.', 'Holding one of two candidate answers.'),
      N(10, 'Declares cost, which prices making arr non-decreasing.', 'The same work serves both directions: the second call gets the reversed list.', 'Takes an array and returns the least number of +1 / -1 steps.', 'Copy-pasting the loop for the other direction would double the code.', 'Reusing one routine for a mirrored case.'),
      N(11, 'Starts the row for an empty prefix: every ending value costs 0.', 'Before any entry is processed nothing has been changed.', 'map gives one 0 per candidate value.', 'Starting with the first entry\'s row directly needs a special case.', 'The base row of a DP.'),
      N(12, 'Takes the next entry of the list.', 'Each entry adds one row to the DP.', 'for...of walks arr from left to right.', 'An index loop works the same; the index is not needed.', 'Advancing a DP one item at a time.'),
      N(13, 'Resets the running minimum for the new row.', 'The minimum must start fresh for every row.', 'Infinity is larger than any real cost.', 'Starting at dp[0] would also work if the loop began at j = 1.', 'Starting a prefix minimum.'),
      N(14, 'Starts a fresh row for this entry.', 'The new row is computed from the old one and must not overwrite it while reading.', 'next becomes an empty array.', 'Reusing one array and writing backwards is possible but subtle.', 'Double-buffering a DP row.'),
      N(15, 'Tries each candidate value vals[j] for this entry.', 'The entry may be moved to any candidate value.', 'j runs over every index of vals.', 'Trying only nearby values would miss cheaper fixes.', 'Iterating over DP states.'),
      N(16, 'Updates the cheapest previous row value with an ending value up to vals[j].', 'The previous entry must not be larger than this one\'s new value.', 'Math.min keeps the smaller of best and dp[j]; vals is sorted, so this covers every smaller value.', 'Scanning dp[0..j] every time gives the same number more slowly.', 'A running prefix minimum.'),
      N(17, 'Records the cost of ending this prefix at vals[j].', 'Cheapest previous cost plus the steps to move x to vals[j].', 'Math.abs(x - vals[j]) counts the +1 or -1 steps for this entry.', 'Squaring the difference would solve a different problem (least squares).', 'A DP transition.'),
      N(19, 'Makes the new row the current one.', 'The next entry builds on this prefix.', 'dp now points at next.', 'Copying element by element is not needed; next is fresh each pass.', 'Rolling a DP row forward.'),
      N(21, 'Returns the cheapest cost over all ending values.', 'The last entry may end at any candidate value.', 'Math.min over the final row.', 'Returning dp at the largest value would ignore cheaper endings.', 'Reading the answer from a DP\'s last row.'),
      N(23, 'Prices the list as it is: the non-decreasing direction.', 'This is one of the two shapes the answer may take.', 'Calls cost on nums.', 'Calling with a sorted copy would price a different list.', 'Evaluating one candidate.'),
      N(24, 'Prices the reversed list: the non-increasing direction.', 'Reversing turns "non-increasing" into "non-decreasing", so the same helper works.', 'A copy is reversed so nums itself is not changed.', 'reverse() on nums directly would change the input.', 'Solving a mirrored case by reversing the input.'),
      N(25, 'Returns the cheaper of the two directions.', 'Either shape satisfies the problem.', 'Math.min of up and down.', 'Returning only up would ignore the other allowed shape.', 'Choosing the best of two candidates.'),
    ],
    complexity: { time: 'O(n · m)', space: 'O(m)', reason: 'Each of the n entries builds one row of m ≤ n candidate values, twice (once per direction); only two rows are kept at a time.' },
  },
  optimal: {
    name: 'Max-heap slope trick',
    idea: 'Walk left to right keeping every value seen so far in a max-heap. When a new value x is smaller than the largest earlier value, the two must meet somewhere between them, which costs their difference whatever the meeting point; pay it and lower that largest value to x (replace the heap top by x). The heap then still describes the cheapest shapes of the prefix. Run once on nums and once on its reverse.',
    watch: ['heap', 'x', 'c', 'p', 'ops', 'up', 'down'],
    listing: `function solve({ nums }) {
  let heap = [];
  let ops = 0;
  let x = 0;
  let c = 0;
  let p = 0;
  let up = -1;
  let down = -1;
  function push(v) {
    heap.push(v);
    c = heap.length - 1;
    p = (c - 1) >> 1;
    while (c > 0 && heap[c] > heap[p]) {
      [heap[c], heap[p]] = [heap[p], heap[c]];
      c = p;
      p = (c - 1) >> 1;
    }
  }
  function sink() {
    p = 0;
    c = 1;
    while (c < heap.length) {
      if (c + 1 < heap.length && heap[c + 1] > heap[c]) {
        c = c + 1;
      }
      if (heap[p] >= heap[c]) {
        break;
      }
      [heap[c], heap[p]] = [heap[p], heap[c]];
      p = c;
      c = 2 * p + 1;
    }
  }
  function cost(arr) {
    heap = [];
    ops = 0;
    for (x of arr) {
      push(x);
      if (heap[0] > x) {
        ops += heap[0] - x;
        heap[0] = x;
        sink();
      }
    }
    return ops;
  }
  up = cost(nums);
  down = cost([...nums].reverse());
  return Math.min(up, down);
}`,
    notes: [
      header,
      N(2, 'Declares heap, a max-heap of the values seen so far in this pass.', 'Its top is the largest earlier value, the one most likely to clash with a smaller newcomer.', 'An array laid out as a binary heap: children of index i at 2i + 1 and 2i + 2, largest at index 0.', 'A sorted list would also expose the maximum but costs O(n) per insert.', 'Keeping the largest of a changing group on top.'),
      N(3, 'Declares ops, the steps paid so far in this pass.', 'Every clash between a newcomer and the largest earlier value adds to it.', 'Starts at 0; cost resets it for each direction.', 'Returning a list of fixes would show more but is not asked for.', 'A running total.'),
      N(4, 'Declares x, the value being added.', 'Declaring loop variables before the loop keeps them readable on every step of the trace.', 'Starts at 0; the loop sets it to each entry in turn.', 'for (const x of arr) is the usual style; it hides x outside the loop.', 'Declaring loop variables before a traced loop.'),
      N(5, 'Declares c, the child index used by the heap repairs.', 'push and sink share it, so the trace shows it moving in either one.', 'Starts at 0; push and sink set it before use.', 'A local let in each helper is the usual style; it would vanish from the other steps.', 'Sharing scratch variables between helper functions.'),
      N(6, 'Declares p, the parent index used by the heap repairs.', 'push and sink share it, so the trace shows it moving in either one.', 'Starts at 0; push and sink set it before use.', 'A local let in each helper is the usual style; it would vanish from the other steps.', 'Sharing scratch variables between helper functions.'),
      N(7, 'Declares up, the cost of making the list non-decreasing.', 'Both directions are priced and the cheaper one wins.', 'Starts at -1, meaning "not priced yet".', 'A const at the call site is the usual style; early declaration keeps it in the trace.', 'Holding one of two candidate answers.'),
      N(8, 'Declares down, the cost of making the list non-increasing.', 'Non-increasing nums is non-decreasing reversed nums.', 'Starts at -1, meaning "not priced yet".', 'A second routine with flipped comparisons would duplicate the code.', 'Holding one of two candidate answers.'),
      N(9, 'Declares push, which adds v to the max-heap.', 'Every entry of the list enters the heap once.', 'Appends v, then lets it climb while it is larger than its parent.', 'A library priority queue would hide the steps shown here.', 'Writing a heap insert by hand.'),
      N(10, 'Puts the new value in the first free slot at the bottom.', 'The tree shape stays complete; only the order may be broken.', 'push appends v at the end of the array.', 'Inserting at the front would shift every index.', 'The first half of a heap insert.'),
      N(11, 'Sets c to the index of the new value.', 'It may be larger than its parent and need to climb.', 'c is the last index.', 'Tracking the value instead of the index would not say where to swap.', 'Starting a sift-up.'),
      N(12, 'Sets p to the index of c\'s parent.', 'Sift-up compares a node only with its parent.', '(c - 1) >> 1 halves c - 1 and drops the remainder.', 'Math.floor((c - 1) / 2) is the same index.', 'Finding a parent in an array-based heap.'),
      N(13, 'Checks whether the new value is larger than its parent.', 'In a max-heap every parent must be at least as large as its children.', 'c > 0 stops at the root.', 'Using >= would swap equal values for nothing.', 'The test of every sift-up step.'),
      N(14, 'Swaps the value with its parent.', 'The larger value belongs above.', 'Destructuring swaps both cells at once.', 'A temporary variable does the same in three lines.', 'Moving an element up a heap.'),
      N(15, 'Follows the value to its new index.', 'It may still be larger than its new parent.', 'c takes the value of p.', 'Restarting from the bottom would repeat settled comparisons.', 'Climbing a heap path.'),
      N(16, 'Recomputes the parent of the new position.', 'The next comparison is one level higher.', 'Same formula; at the root it gives -1, but c > 0 ends the loop first.', 'Computing it in the loop condition would hide it from the trace.', 'Climbing a heap path.'),
      N(19, 'Declares sink, which repairs the heap after its top was lowered.', 'Lowering the top can put a smaller value above larger children.', 'Moves the top value down, swapping with its larger child, until order holds.', 'Popping and pushing would do the same repair in two operations.', 'Writing a sift-down by hand.'),
      N(20, 'Starts p at the root, where the lowered value sits.', 'Only the top changed, so the repair starts there.', 'p is set to index 0, the root.', 'Rebuilding the whole heap would cost O(n) instead of O(log n).', 'Starting a sift-down.'),
      N(21, 'Sets c to the root\'s left child.', 'Sift-down compares a node with its children.', 'The left child of index p is 2p + 1, so 1 for the root.', 'Computing it in the condition would hide it from the trace.', 'Finding a child in an array-based heap.'),
      N(22, 'Keeps sinking while the node has at least a left child.', 'A leaf is always in order.', 'Compares c with the heap length.', 'An endless loop with a break at the leaves hides the stop rule.', 'The loop of a sift-down.'),
      N(23, 'Checks whether the right child exists and is larger than the left one.', 'The node must be compared with its larger child.', 'c + 1 is the right child.', 'Always using the left child could put a smaller value above a larger sibling.', 'Choosing a child during sift-down.'),
      N(24, 'Picks the right child as the one to compare with.', 'It is the larger of the two children.', 'c becomes c + 1.', 'Keeping the left child would break order between siblings after a swap.', 'Choosing a child during sift-down.'),
      N(26, 'Checks whether the node is already at least as large as its larger child.', 'Then heap order holds below it and the repair is done.', 'Compares heap[p] with heap[c].', 'Using > would swap equal values for nothing.', 'The stop test of a sift-down.'),
      N(27, 'Stops sinking the lowered value.', 'Order is already correct from here down.', 'break leaves the while loop.', 'Continuing would only make useless comparisons.', 'Ending a sift-down early.'),
      N(29, 'Swaps the node with its larger child.', 'The larger value belongs above.', 'Destructuring swaps both cells at once.', 'A temporary variable does the same in three lines.', 'Moving an element down a heap.'),
      N(30, 'Follows the sinking value to its new index.', 'It may still be smaller than its new children.', 'p takes the value of c.', 'Restarting from the root would repeat settled comparisons.', 'Descending a heap path.'),
      N(31, 'Sets c to the left child of the new position.', 'The next comparison is one level lower.', '2p + 1 is the left child.', 'Starting with the right child would need the same pick-the-larger test.', 'Descending a heap path.'),
      N(34, 'Declares cost, which prices making arr non-decreasing.', 'The same routine serves both directions; the second call gets the reversed list.', 'Resets the heap and the total, then processes arr left to right.', 'Two copies of the loop would duplicate every line.', 'Reusing one routine for a mirrored case.'),
      N(35, 'Empties the heap for a new pass.', 'The second direction must not see values from the first.', 'heap becomes a new empty array.', 'Setting heap.length = 0 would empty it in place, also fine.', 'Resetting state between runs.'),
      N(36, 'Resets the step count for a new pass.', 'Each direction is priced on its own.', 'ops is set back to 0.', 'Keeping one total for both would mix the two answers.', 'Resetting state between runs.'),
      N(37, 'Takes the next entry of the list.', 'Entries are added one at a time, left to right.', 'for...of walks arr in order.', 'An index loop works the same; the index is not needed.', 'Processing a sequence in order.'),
      N(38, 'Adds the entry to the heap.', 'It becomes one of the earlier values for later entries.', 'Calls push, which sifts it up.', 'Adding it only when there is no clash would lose a breakpoint of the cost.', 'Inserting into a max-heap.'),
      N(39, 'Checks whether some earlier value is larger than this entry.', 'A larger value before a smaller one breaks the non-decreasing order.', 'heap[0] is the largest value so far.', 'Comparing only with the previous entry misses clashes further back.', 'Detecting a violation using the heap top.'),
      N(40, 'Pays the gap between the largest earlier value and this entry.', 'The two must end equal or in order, which costs at least their difference, wherever they meet.', 'ops grows by heap[0] - x.', 'Paying the gap to the previous entry instead can undercount.', 'Charging the unavoidable cost of a clash.'),
      N(41, 'Lowers the largest earlier value to x.', 'After paying, that value is treated as moved down to x, which keeps later choices cheapest.', 'Overwrites the heap top; the heap now holds x twice (once pushed, once here).', 'Popping and pushing x again gives the same multiset with more work.', 'Replacing the top of a heap.'),
      N(42, 'Repairs the heap after lowering its top.', 'The new top may now be smaller than its children.', 'Calls sink on the shared heap.', 'Skipping this would leave a wrong maximum on top for the next entry.', 'Restoring heap order after a key decrease.'),
      N(45, 'Returns the total steps for this direction.', 'Every clash has been paid for.', 'ops holds the sum of all gaps.', 'Returning the adjusted list would need the breakpoints unwound.', 'Ending one pass of a two-pass method.'),
      N(47, 'Prices the list as it is: the non-decreasing direction.', 'One of the two allowed shapes.', 'Calls cost on nums.', 'Calling with a sorted copy would price a different list.', 'Evaluating one candidate.'),
      N(48, 'Prices the reversed list: the non-increasing direction.', 'Reversing turns non-increasing into non-decreasing, so the same routine works.', 'A copy is reversed so nums itself stays unchanged.', 'reverse() on nums directly would change the input.', 'Solving a mirrored case by reversing.'),
      N(49, 'Returns the cheaper of the two directions.', 'Either shape satisfies the problem.', 'Math.min of up and down.', 'Returning only up would ignore the other shape.', 'Choosing the best of two candidates.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each entry does one push and at most one sink, both O(log n), and this runs twice; the heap holds up to n values.' },
  },
  teaching: {
    statement: 'You may add 1 to or subtract 1 from any entry of a list of whole numbers, as often as you like; each change is one operation. Find the fewest operations that leave the list either never going down (non-decreasing) or never going up (non-increasing).',
    inputFormat: 'nums: whole numbers from 0 to 1000, separated by commas.',
    outputFormat: 'One whole number: the least number of +1 / -1 operations needed for either shape.',
    intuition: 'Price each shape separately; non-increasing is just non-decreasing on the reversed list. For non-decreasing, whenever a new value is below the largest earlier value, those two must meet, and that costs their gap no matter where. Paying the gap and lowering the largest value to the new one keeps the cheapest future options open, and a max-heap finds the largest earlier value quickly.',
    bruteForce: 'DP over prefix and ending value, using only the values present in the list: O(n²) time, O(n) memory, run for both directions.',
    optimal: 'Max-heap slope trick: push each value; if the top is larger, pay the gap and replace the top with the value. O(n log n) time, O(n) memory, run for both directions.',
    edgeCases: ['A single number → already sorted, 0 operations.', 'Already non-decreasing → 0 even though non-increasing would cost more.', 'Strictly decreasing → 0, since non-increasing is allowed.', 'All equal → 0 in both directions.'],
    mistakes: ['Pricing only the non-decreasing shape and forgetting the other direction.', 'Comparing each entry only with its neighbour and paying local gaps, which undercounts or overcounts.', 'Popping the top without pushing the new value back, so the heap loses a breakpoint.'],
    hints: ['Can you turn "non-increasing" into "non-decreasing" without writing new code?', 'If a new value is smaller than the largest earlier value, what is the least it costs to fix those two, wherever they meet?'],
    interview: 'Start with the DP over (prefix, ending value) and the fact that ending values can be taken from the list itself; that is a solid O(n²) answer for n ≤ 1000. Then present the max-heap slope trick as the O(n log n) improvement and explain why replacing the top is safe.',
  },
  examples: [
    { name: 'Mixed list', raw: { nums: '6, 2, 9, 4, 4, 1, 7' }, why: 'Several clashes in both directions; the heap top is lowered more than once.' },
    { name: 'Already rising', raw: { nums: '1, 3, 3, 8, 12' }, why: 'Non-decreasing already, so the first pass pays nothing and the answer is 0.' },
    { name: 'Already falling', raw: { nums: '90, 70, 40, 10' }, why: 'The first pass pays a lot, but the reversed pass pays nothing: the answer is 0.' },
    { name: 'One number', raw: { nums: '0' }, why: 'The smallest input: one value is sorted both ways.' },
    { name: 'Zigzag', raw: { nums: '5, 1, 5, 1, 5, 1, 5, 1' }, why: 'Every second value clashes, so the heap grows and is repaired many times.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const hi = rand() < 0.5 ? 12 : 1000;
    return { nums: Array.from({ length: n }, () => S(randInt(rand, 0, hi))).join(', ') };
  },
});
