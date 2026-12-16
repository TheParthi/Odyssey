import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, page, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly a: number;
  readonly b: number;
}

const header = solveNote(
  'returns the largest sum of a contiguous subarray whose length is at least a and at most b',
  'nums (the values), a (the shortest allowed length) and b (the longest allowed length)',
  'A plain function is enough; the window bookkeeping fits in a few variables.',
  'Finding the best stretch of days, readings or scores whose length must stay within a range.',
);

function picture(v: Vars, input: In): Viz {
  const marks: Record<string, number> = {};
  if (Array.isArray(v['pre']) && typeof v['j'] === 'number') {
    const pre = v['pre'] as number[];
    const j = v['j'];
    if (j < pre.length) marks['j'] = j;
    let highlight: number[] = [];
    if (Array.isArray(v['dq']) && typeof v['head'] === 'number') {
      highlight = (v['dq'] as number[]).slice(v['head']);
      const front = highlight[0];
      if (front !== undefined) marks['front'] = front;
    } else if (typeof v['s'] === 'number' && v['s'] < pre.length) marks['s'] = v['s'];
    const lo = Math.max(0, j - input.b);
    const hi = j - input.a;
    return arrayViz(pre, { marks, highlight, range: hi >= lo ? [lo, hi] : null });
  }
  if (Array.isArray(v['pre'])) {
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  }
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const j = typeof v['j'] === 'number' ? v['j'] : -1;
  if (i >= 0 && i < input.nums.length) marks['i'] = i;
  if (j >= 0 && j < input.nums.length) marks['j'] = j;
  return arrayViz(input.nums, { marks, highlight: Object.values(marks), range: i >= 0 && j >= i && j < input.nums.length ? [i, j] : null });
}

export const maximumSubarraySumIi = problem<In, number>({
  id: 'maximum-subarray-sum-ii',
  title: 'Maximum Subarray Sum II',
  source: restCredit(1131, 'Maximum Subarray Sum II', [
    tufPage('maximum-subarray-sum-ii', 'Maximum Subarray Sum II'),
    page('CSES Problem Set: "Maximum Subarray Sum II" (a related statement)', 'https://cses.fi/problemset/task/1644', 'related'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t1131'],
  fields: [
    { name: 'nums', label: 'Values', hint: 'Whole numbers from -1,000,000,000 to 1,000,000,000, separated by commas. 1 to 10 of them.' },
    { name: 'a', label: 'Shortest length a', hint: 'A whole number from 1 to the number of values.' },
    { name: 'b', label: 'Longest length b', hint: 'A whole number from a to the number of values.' },
  ],
  limits: '1–10 values, each from -10^9 to 10^9; 1 ≤ a ≤ b ≤ number of values. (The original allows 200,000 values; ten keep every window and every prefix sum visible.)',
  parse(raw): Parsed<In> {
    const xs = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -1000000000, hi: 1000000000 });
    if (!xs.ok) return xs;
    const n = xs.input.length;
    const a = intValue(raw['a'], 'a', 1, n);
    if (!a.ok) return a;
    const b = intValue(raw['b'], 'b', 1, n);
    if (!b.ok) return b;
    if (b.input < a.input) return err('b', `b (${S(b.input)}) must be at least a (${S(a.input)}).`);
    return { ok: true, input: { nums: xs.input, a: a.input, b: b.input } };
  },
  oracle({ nums, a, b }) {
    const sums: number[] = [];
    for (let len = a; len <= b; len++) {
      for (let start = 0; start + len <= nums.length; start++) sums.push(nums.slice(start, start + len).reduce((x, y) => x + y, 0));
    }
    return Math.max(...sums);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Grow a subarray from every start',
    idea: 'For each start i, extend the subarray one value at a time up to length b, keeping a running sum. Whenever the length is at least a, compare the sum with the best. About n · b subarrays are looked at.',
    watch: ['i', 'j', 'sum', 'best'],
    listing: `function solve({ nums, a, b }) {
  let best = -Infinity;
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length && j - i + 1 <= b; j++) {
      sum += nums[j];
      if (j - i + 1 >= a && sum > best) {
        best = sum;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best below every possible sum.', 'Sums can be negative, so 0 would be a wrong starting answer.', '-Infinity loses to any real sum; a ≤ n guarantees one valid subarray.', 'Starting at nums[0] is wrong when a > 1.', 'A running maximum over values that may all be negative.'),
      N(3, 'Picks the start i of the subarray.', 'Every position may start the best subarray.', 'i runs over every index.', 'Fixing the end instead and growing leftwards is the same search.', 'The outer loop of an all-subarrays search.'),
      N(4, 'Resets the running sum for this start.', 'A new start means a new subarray.', 'sum begins at 0 and grows in the inner loop.', 'Summing each subarray from scratch would add another factor of b.', 'A running total that restarts per outer pass.'),
      N(5, 'Extends the subarray to end at j, while its length is at most b.', 'Longer subarrays than b are not allowed, so the loop stops there.', 'j starts at i; the length is j - i + 1.', 'Looping to the end and testing the length inside would waste work on lengths over b.', 'Enumerating subarrays with a length cap.'),
      N(6, 'Adds nums[j] to the running sum.', 'The subarray from i to j is the previous one plus nums[j].', 'One addition per extension.', 'Prefix sums give the same sum in O(1) without a running total.', 'Incremental sums over growing windows.'),
      N(7, 'Checks the length is at least a and the sum beats the best.', 'Short subarrays are not allowed even if their sum is large.', 'Both conditions must hold; && stops at the first false.', 'Starting j at i + a - 1 skips the short lengths but needs the first a values summed first.', 'Filtering candidates by length before comparing.'),
      N(8, 'Records this sum as the best so far.', 'It is the largest allowed sum seen.', 'A plain assignment.', 'Also storing i and j would let the subarray itself be reported.', 'Updating a running maximum.'),
      N(12, 'Returns the largest allowed sum.', 'Every subarray with length from a to b was checked.', 'best is finite because at least one such subarray exists.', 'Returning the bounds would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n · b)', space: 'O(1)', reason: 'Each of the n starts extends up to b times; only a few numbers are stored.' },
  },
  better: {
    name: 'Prefix sums, scan every allowed start',
    idea: 'With prefix sums pre, the sum of nums[s..j-1] is pre[j] - pre[s]. For each end j, try every start s with length j - s between a and b and keep the largest difference. Each sum is O(1), but each end still scans b - a + 1 starts.',
    watch: ['pre', 'i', 'j', 's', 'best'],
    listing: `function solve({ nums, a, b }) {
  const pre = [0];
  for (let i = 0; i < nums.length; i++) {
    pre.push(pre[i] + nums[i]);
  }
  let best = -Infinity;
  for (let j = a; j <= nums.length; j++) {
    for (let s = Math.max(0, j - b); s <= j - a; s++) {
      best = Math.max(best, pre[j] - pre[s]);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the prefix sums with 0.', 'pre[k] is the sum of the first k values, and the empty prefix sums to 0.', 'An array whose first entry is 0.', 'Without the leading 0, subarrays starting at index 0 need a special case.', 'Any range-sum problem.'),
      N(3, 'Walks over the values to build the prefix sums.', 'Every later range sum reads two of them.', 'i runs over every index of nums.', 'reduce could build it too, but the loop is clearer to trace.', 'Precomputing running totals.'),
      N(4, 'Appends the sum of the first i + 1 values.', 'It is the previous prefix plus nums[i].', 'pre[i + 1] = pre[i] + nums[i] via push.', 'In Java or C++ these sums need 64-bit integers (up to 2 · 10^14).', 'Building prefix sums in one pass.'),
      N(6, 'Starts best below every possible sum.', 'All sums may be negative.', '-Infinity loses to any real difference.', 'Starting at 0 would be wrong for all-negative input.', 'A running maximum with a sentinel.'),
      N(7, 'Picks the end j: the subarray is nums[s..j-1].', 'Ends shorter than a from the start cannot hold an allowed subarray, so j starts at a.', 'j runs from a to n over prefix indices.', 'Looping j from 0 and skipping short ones does the same with extra passes.', 'Fixing one end of a range.'),
      N(8, 'Tries every start s that gives a length from a to b.', 'Length j - s must be at least a and at most b, and s cannot go below 0.', 's runs from max(0, j - b) to j - a.', 'Keeping only the smallest pre[s] in this window is the optimal idea below.', 'Scanning a sliding window of candidate starts.'),
      N(9, 'Keeps the larger of best and this range sum.', 'pre[j] - pre[s] is the sum of nums[s..j-1].', 'Math.max of the two.', 'An if with an assignment does the same.', 'Updating a running maximum from range sums.'),
      N(12, 'Returns the largest allowed sum.', 'Every allowed (start, end) pair was compared.', 'best is finite because at least one allowed subarray exists.', 'Returning the pair would need extra variables.', 'The end of a range-sum search.'),
    ],
    complexity: { time: 'O(n · (b - a + 1))', space: 'O(n)', reason: 'Each of up to n ends tries b - a + 1 starts in O(1) each; the prefix sums take n + 1 numbers.' },
  },
  optimal: {
    name: 'Prefix sums with a monotonic deque of starts',
    idea: 'For a fixed end j the best start is the one with the smallest pre[s] among s in [j - b, j - a]. That window slides right by one as j grows, so a deque of start indices with increasing pre values gives its minimum at the front: push the newly allowed start after popping larger values from the back, and drop the front once it is too far left.',
    watch: ['pre', 'i', 'j', 's', 'dq', 'head', 'best'],
    listing: `function solve({ nums, a, b }) {
  const n = nums.length;
  const pre = [0];
  for (let i = 0; i < n; i++) {
    pre.push(pre[i] + nums[i]);
  }
  const dq = [];
  let head = 0;
  let best = -Infinity;
  for (let j = a; j <= n; j++) {
    const s = j - a;
    while (dq.length > head && pre[dq[dq.length - 1]] >= pre[s]) {
      dq.pop();
    }
    dq.push(s);
    while (dq[head] < j - b) {
      head++;
    }
    best = Math.max(best, pre[j] - pre[dq[head]]);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Names the number of values n.', 'It is read in several loop bounds below.', 'n = nums.length.', 'Writing nums.length each time is the same, just longer.', 'Caching a length used in several places.'),
      N(3, 'Starts the prefix sums with 0.', 'pre[k] is the sum of the first k values; the empty prefix is 0.', 'An array whose first entry is 0.', 'Without it, subarrays starting at index 0 need special handling.', 'Range sums from prefix differences.'),
      N(4, 'Walks over the values to build the prefix sums.', 'The sum of any subarray becomes one subtraction.', 'i runs over every index.', 'A running sum without the array cannot look back at old starts.', 'Precomputing running totals.'),
      N(5, 'Appends the sum of the first i + 1 values.', 'Each prefix is the previous one plus nums[i].', 'push(pre[i] + nums[i]).', 'In Java or C++ these need 64-bit integers.', 'Building prefix sums in one pass.'),
      N(7, 'Makes an empty deque of start indices.', 'It will hold candidate starts whose pre values increase from front to back.', 'A plain array: push and pop at the back, a head index for the front.', 'Array shift() would remove from the front but costs O(n) per call.', 'Sliding-window minimum with a monotonic deque.'),
      N(8, 'Points head at the front of the deque.', 'Entries before head have been dropped from the front.', 'head only ever grows.', 'A real double-ended queue class would hide this index.', 'Simulating a queue front on an array.'),
      N(9, 'Starts best below every possible sum.', 'All sums may be negative.', '-Infinity loses to any real difference.', 'Starting at 0 would be wrong when every value is negative.', 'A running maximum with a sentinel.'),
      N(10, 'Moves the end j of the subarray (it covers nums[s..j-1]).', 'The first end with an allowed length is j = a.', 'j runs over prefix indices from a to n.', 'Fixing the start and sliding the end gives a mirror-image solution.', 'Sweeping one end of a range.'),
      N(11, 'Finds the start that has just become allowed, s = j - a.', 'Moving j right by one makes exactly one new start reach length a.', 'A plain subtraction.', 'Adding every start up front would let too-short starts in.', 'Feeding a sliding window one element per step.'),
      N(12, 'Pops back entries whose prefix is not smaller than pre[s].', 'A start with a bigger or equal prefix that is also older can never beat s again: s stays in the window longer.', 'Compares the back of the deque with the new start while the deque is non-empty.', 'Keeping them would make the minimum need a scan.', 'Maintaining a monotonic (increasing) deque.'),
      N(13, 'Removes the useless back entry.', 'It is dominated by the new start s.', 'pop drops the last element.', 'Marking it dead instead would leave clutter to skip later.', 'The pop of a monotonic stack or deque.'),
      N(15, 'Adds the new start s at the back.', 'It is now a candidate for this end and later ones.', 'push appends it; the deque stays increasing in pre.', 'Pushing before popping would compare s with itself.', 'Pushing onto a monotonic deque.'),
      N(16, 'Drops front starts that are now too far left.', 'A start before j - b would make the subarray longer than b.', 'Compares the front index with j - b.', 'Checking once with if is enough here since the window moves by one, but a loop is the safe habit.', 'Expiring old entries from a sliding window.'),
      N(17, 'Moves the front of the deque one entry right.', 'The old front is out of the window.', 'head grows by 1; the array is not shifted.', 'dq.shift() does the same at O(n) cost.', 'Popping the front of an array-backed queue.'),
      N(19, 'Takes the best sum ending at j.', 'The front start has the smallest prefix in the window, so pre[j] minus it is the largest sum ending at j.', 'Math.max of best and pre[j] - pre[front].', 'Scanning the window for the minimum is the O(n · (b - a)) version.', 'Combining a sliding minimum with prefix differences.'),
      N(21, 'Returns the largest allowed sum.', 'Every end j was paired with its best allowed start.', 'best is finite because a ≤ n.', 'Returning the indices would need the front saved too.', 'The end of a sliding-window sweep.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each start is pushed once and popped or dropped at most once, so the sweep is linear; the prefix sums and the deque take O(n) memory.' },
  },
  teaching: {
    statement: 'Given a list of integers (which may be negative) and two lengths a ≤ b, find the largest sum of a contiguous subarray whose length is between a and b, both included.',
    inputFormat: 'nums: the integers. a: the shortest allowed length. b: the longest allowed length.',
    outputFormat: 'One number: the largest allowed subarray sum.',
    intuition: 'With prefix sums, a subarray sum is pre[end] - pre[start]. For a fixed end, the best start is the allowed one with the smallest prefix. The allowed starts form a window that slides right as the end moves, and a sliding-window minimum is exactly what a monotonic deque gives in O(1) amortised.',
    bruteForce: 'Grow a subarray from every start up to length b with a running sum: O(n · b).',
    optimal: 'Prefix sums plus a monotonic deque over the window of allowed starts: O(n) time, O(n) memory.',
    edgeCases: ['All values negative → the answer is negative; never start best at 0.', 'a = b → only one length is allowed: a fixed-size window.', 'a = 1 and b = n → the classic maximum subarray problem.', 'Values near ±10^9 over 200,000 entries make prefix sums near 2 · 10^14: 64-bit integers are needed in Java and C++.'],
    mistakes: ['Starting the best sum at 0, which is wrong when every value is negative.', 'Letting starts that are too recent (length below a) into the window.', 'Forgetting to drop starts older than j - b, so subarrays longer than b sneak in.', 'Using 32-bit integers for the prefix sums.'],
    hints: ['Write a subarray sum as the difference of two prefix sums. For a fixed end, which start do you want?', 'As the end moves right by one, how does the set of allowed starts change?'],
    interview: 'Confirm whether both bounds are inclusive. Go from O(n · b) to prefix sums, then point out that the allowed starts form a sliding window and use a monotonic deque (a multiset also works in O(n log n)).',
  },
  examples: [
    { name: 'Lengths 2 to 3', raw: { nums: '-1, 3, -2, 5, 3, -5, 2, 2', a: '2', b: '3' }, why: 'The best run 5, 3 (sum 8) beats longer runs that pick up negatives; the deque pops and drops entries.' },
    { name: 'All negative', raw: { nums: '-5, -2, -8', a: '1', b: '2' }, why: 'Every sum is negative; the answer is -2, not 0.' },
    { name: 'Fixed length', raw: { nums: '4, -1, 2, 1, -6, 7', a: '3', b: '3' }, why: 'a = b: only windows of length 3 count; the best is 4 - 1 + 2 = 5.' },
    { name: 'Single value', raw: { nums: '1000000000', a: '1', b: '1' }, why: 'One value at the limit: the only subarray is itself.' },
    { name: 'Long wins', raw: { nums: '2, -1, 2, -1, 2, -1, 2', a: '1', b: '7' }, why: 'With b = n the whole array (sum 5) beats any shorter piece.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const big = rand() < 0.2;
    const nums = Array.from({ length: n }, () => (big ? randInt(rand, -1000000000, 1000000000) : randInt(rand, -9, 9)));
    const a = randInt(rand, 1, n);
    const b = randInt(rand, a, n);
    return { nums: nums.join(', '), a: S(a), b: S(b) };
  },
});
