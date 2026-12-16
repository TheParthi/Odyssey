import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

const MAX_N = 5;

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns true when nums can be split into k groups that all have the same sum',
  'nums and k',
  'A plain function with one inner recursive helper; the helper shares the running state with it.',
  'Fair splitting: dividing jobs, weights or money into equal shares.',
);

/** The numbers (used ones settled), plus the bucket sums when there are buckets. */
function partPic(v: Vars, input: In): Viz {
  const values = Array.isArray(v['a']) ? (v['a'] as number[]) : input.nums;
  const marks: Record<string, number> = {};
  if (typeof v['idx'] === 'number' && v['idx'] < values.length) marks['idx'] = v['idx'];
  if (typeof v['i'] === 'number' && v['i'] < values.length) marks['i'] = v['i'];
  const mask = typeof v['mask'] === 'number' ? v['mask'] : 0;
  const settled = values.flatMap((_, j) => ((mask >> j) & 1 ? [j] : []));
  if (Array.isArray(v['buckets'])) {
    return arrayViz(v['buckets'] as number[], { marks: typeof v['b'] === 'number' && v['b'] < (v['buckets'] as number[]).length ? { b: v['b'] } : {}, highlight: typeof v['b'] === 'number' ? [v['b']] : [] });
  }
  return arrayViz(values, { marks, highlight: Object.values(marks), settled });
}

/** Bottom-up over every subset: reach[mask] = fill of the open group, or -1 if mask cannot be packed. */
function oracle({ nums, k }: In): boolean {
  const total = nums.reduce((x, y) => x + y, 0);
  if (total % k !== 0) return false;
  const target = total / k;
  const n = nums.length;
  const reach = new Array<number>(1 << n).fill(-1);
  reach[0] = 0;
  for (let mask = 0; mask < 1 << n; mask++) {
    const fill = reach[mask] ?? -1;
    if (fill < 0) continue;
    nums.forEach((x, j) => {
      if ((mask >> j) & 1) return;
      if (fill + x <= target) reach[mask | (1 << j)] = (fill + x) % target;
    });
  }
  return reach[(1 << n) - 1] === 0;
}

export const partitionToKEqualSumSubsets = problem<In, boolean>({
  id: 'partition-to-k-equal-sum-subsets',
  title: 'Partition to K Equal Sum Subsets',
  source: restCredit(319, 'Partition to K Equal Sum Subsets', [
    page('TakeUForward practice page: "Partition to K Equal Sum Subsets"', 'https://takeuforward.org/practice/dsa/partition-to-k-equal-sum-subsets'),
    doocs(698, 'Partition to K Equal Sum Subsets'),
    leetcode('partition-to-k-equal-sum-subsets', 698, 'Partition to K Equal Sum Subsets'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0319'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `Whole numbers from 1 to 20, separated by commas. 1 to ${String(MAX_N)} of them.` },
    { name: 'k', label: 'Groups k', hint: 'A whole number from 1 up to how many numbers there are.' },
  ],
  limits: `1–${String(MAX_N)} numbers, each 1–20; k from 1 to the count of numbers. (The original allows 16 numbers up to 10,000, each value at most 4 times; ${String(MAX_N)} keeps the search within the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: 20 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, MAX_N);
    if (!k.ok) return k;
    if (k.input > a.input.length) return err('k', `k is ${String(k.input)}, but there are only ${String(a.input.length)} numbers; k cannot be larger.`);
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle,
  format: (o) => S(o),
  pic: partPic,
  brute: {
    name: 'Drop each number into any bucket with room',
    idea: 'Keep k buckets. Put the numbers in one at a time, trying every bucket that still has room under the target share, and back out when a number fits nowhere. If every number is placed, all buckets are exactly full.',
    watch: ['idx', 'b', 'buckets', 'done'],
    listing: `function solve({ nums, k }) {
  const total = nums.reduce((x, y) => x + y, 0);
  if (total % k !== 0) {
    return false;
  }
  const target = total / k;
  if (Math.max(...nums) > target) {
    return false;
  }
  const buckets = new Array(k).fill(0);
  function place(idx) {
    if (idx === nums.length) {
      return true;
    }
    for (let b = 0; b < k; b++) {
      if (buckets[b] + nums[idx] <= target) {
        buckets[b] += nums[idx];
        const done = place(idx + 1);
        buckets[b] -= nums[idx];
        if (done) {
          return true;
        }
      }
    }
    return false;
  }
  return place(0);
}`,
    notes: [
      header,
      N(2, 'Adds up all the numbers.', 'Each of the k groups must get exactly total / k.', 'reduce with a starting value of 0.', 'A for loop adding into a variable does the same.', 'Working out a fair share before splitting.'),
      N(3, 'Checks whether the total divides evenly by k.', 'Whole numbers cannot make k equal sums if the total does not split evenly.', 'total % k is the remainder of the division.', 'Skipping this check lets the search run and fail slowly.', 'A cheap impossibility test before a search.'),
      N(4, 'Answers false at once.', 'No split can work when the share is not a whole number.', 'Returns before any search.', 'Continuing would waste the whole search.', 'Early exit on an impossible input.'),
      N(6, 'Works out the share each group must reach.', 'Every bucket must end exactly at this value.', 'total / k, a whole number after the check above.', 'Comparing bucket sums with each other instead would be messier.', 'Fixing the target of a packing search.'),
      N(7, 'Checks whether some number alone is bigger than the share.', 'Such a number fits in no bucket, and without this test the search would try every placement of the others first.', 'Math.max(...nums) is the largest number.', 'Letting the search discover it costs exponential work on inputs like many 1s and one big number.', 'A cheap impossibility test before a search.'),
      N(8, 'Answers false at once.', 'The largest number can never be placed.', 'Returns before any bucket is filled.', 'Searching would only confirm it, slowly.', 'Early exit on an impossible input.'),
      N(10, 'Creates k empty buckets.', 'Each bucket\'s running sum shows how much room it has left.', 'new Array(k).fill(0) gives k zero sums.', 'Keeping lists of numbers per bucket shows more but only the sums matter.', 'Bin-packing style backtracking.'),
      N(11, 'Declares place(idx): put nums[idx] and everything after it into buckets.', 'One call decides where one number goes.', 'Returns true as soon as every number is placed.', 'Filling one bucket at a time is the other common order.', 'The recursive step of an assignment search.'),
      N(12, 'Checks whether every number has a bucket.', 'Nothing overflowed and the total is k shares, so all buckets are exactly full.', 'idx has run past the last index.', 'Checking every bucket equals target here is redundant but also correct.', 'The base case of an assignment search.'),
      N(13, 'Reports success.', 'A valid split has been found.', 'Returns true up through every call.', 'Collecting the groups would be needed only to print them.', 'Ending a search on the first solution.'),
      N(15, 'Tries each bucket for the current number.', 'Any bucket with room might be the right one.', 'b runs from 0 to k - 1.', 'Skipping buckets with equal sums cuts repeats; that is the next approach.', 'Trying every choice for one item.'),
      N(16, 'Checks that the number fits in bucket b.', 'A bucket may never go past the target share.', 'Current sum plus nums[idx] compared with target.', 'Allowing overflow and checking at the end explores far more.', 'Pruning by capacity.'),
      N(17, 'Puts the number in bucket b.', 'Deeper calls must see the bucket with this number in it.', 'Adds nums[idx] to buckets[b].', 'Copying the buckets per call would cost O(k) each time.', 'The "choose" step of backtracking.'),
      N(18, 'Places all the remaining numbers.', 'This placement is good only if the rest can follow.', 'Recursion with idx + 1.', 'An explicit stack of choices would do the same.', 'The "explore" step of backtracking.'),
      N(19, 'Takes the number back out of bucket b.', 'The buckets must be restored before trying the next bucket, or before returning.', 'Subtracts nums[idx] again.', 'Skipping the undo when done is true is possible, since the search ends anyway.', 'The "unchoose" step of backtracking.'),
      N(20, 'Checks whether the deeper search succeeded.', 'One success is enough for the whole answer.', 'done is the result of the recursive call.', 'Trying all buckets anyway would waste work.', 'Stopping a search on the first solution.'),
      N(21, 'Passes the success upward.', 'The split exists, so every caller can stop too.', 'Returns true to the caller at once.', 'Setting a global flag works but is harder to follow.', 'Unwinding a successful search.'),
      N(25, 'Reports that this number fits nowhere.', 'With the choices above it, no completion exists; the caller tries something else.', 'Returns false after every bucket failed.', 'Throwing an exception to unwind is not needed.', 'The dead end of a backtracking branch.'),
      N(27, 'Starts placing from the first number.', 'All buckets are empty at the start.', 'place(0) is the whole answer.', 'Sorting first can speed things up; the next approach does that.', 'Kicking off a recursive search.'),
    ],
    complexity: { time: 'O(k^n)', space: 'O(n+k)', reason: 'Each of the n numbers may try all k buckets, so the search can branch k ways n times; the recursion is n deep and the buckets take k numbers.' },
  },
  better: {
    name: 'Biggest first, skip buckets that look the same',
    idea: 'Sort the numbers from largest to smallest so a bad start fails early, refuse at once if the largest number is bigger than the share, and never try a bucket whose sum equals the bucket before it: both choices lead to the same set of bucket sums, so one try covers both.',
    watch: ['a', 'idx', 'b', 'buckets', 'done'],
    listing: `function solve({ nums, k }) {
  const total = nums.reduce((x, y) => x + y, 0);
  if (total % k !== 0) {
    return false;
  }
  const target = total / k;
  const a = nums.slice().sort((x, y) => y - x);
  if (a[0] > target) {
    return false;
  }
  const buckets = new Array(k).fill(0);
  function place(idx) {
    if (idx === a.length) {
      return true;
    }
    for (let b = 0; b < k; b++) {
      if (b > 0 && buckets[b] === buckets[b - 1]) {
        continue;
      }
      if (buckets[b] + a[idx] <= target) {
        buckets[b] += a[idx];
        const done = place(idx + 1);
        buckets[b] -= a[idx];
        if (done) {
          return true;
        }
      }
    }
    return false;
  }
  return place(0);
}`,
    notes: [
      header,
      N(2, 'Adds up all the numbers.', 'The share per group is total / k.', 'reduce starting from 0.', 'A for loop gives the same sum.', 'Working out a fair share before splitting.'),
      N(3, 'Checks whether the total divides evenly by k.', 'An uneven total can never give k equal whole sums.', 'The remainder total % k must be 0.', 'Letting the search find out is far slower.', 'A cheap impossibility test before a search.'),
      N(4, 'Answers false at once.', 'The share would not be a whole number.', 'Returns before any search.', 'Continuing would explore a hopeless tree.', 'Early exit on an impossible input.'),
      N(6, 'Works out the share each group must reach.', 'Buckets are filled up to exactly this value.', 'total / k, a whole number after the check above.', 'Comparing buckets with each other is messier.', 'Fixing the target of a packing search.'),
      N(7, 'Makes a copy of the numbers sorted largest first.', 'Big numbers have the fewest places to go, so placing them first fails bad branches early.', 'slice copies; sort with y - x orders from large to small.', 'Smallest first also works but explores many more dead ends.', 'Ordering items before a packing search.'),
      N(8, 'Checks whether the largest number alone is bigger than the share.', 'Such a number fits in no bucket, so no split exists.', 'a[0] is the largest after sorting.', 'The search would find this too, after trying every bucket.', 'A second cheap impossibility test.'),
      N(9, 'Answers false at once.', 'The largest number cannot be placed anywhere.', 'Returns before the search.', 'Searching would only confirm it slowly.', 'Early exit on an impossible input.'),
      N(11, 'Creates k empty buckets.', 'Each bucket sum shows how much room is left.', 'new Array(k).fill(0).', 'Storing the numbers per bucket would only matter for printing.', 'Bin-packing style backtracking.'),
      N(12, 'Declares place(idx): put a[idx] and everything after it into buckets.', 'One call decides one number\'s bucket.', 'Returns true once every number is placed.', 'Filling one bucket at a time is the other usual order.', 'The recursive step of an assignment search.'),
      N(13, 'Checks whether every number has been placed.', 'No bucket overflowed and the total is k shares, so all are exactly full.', 'idx has passed the last index.', 'Checking each bucket here is redundant.', 'The base case of an assignment search.'),
      N(14, 'Reports success.', 'A valid split exists.', 'Returns true up the calls.', 'Recording the groups is needed only to print them.', 'Ending a search on the first solution.'),
      N(16, 'Tries each bucket for the current number.', 'Any bucket with room might be right.', 'b runs from 0 to k - 1.', 'A memo over used numbers is the next step up.', 'Trying every choice for one item.'),
      N(17, 'Checks whether bucket b holds the same sum as the bucket before it.', 'Putting the number in either gives the same bucket sums, only relabelled, so the earlier try already covered this one.', 'Compares neighbouring bucket sums.', 'A set of sums tried at this level catches non-neighbours too.', 'Breaking symmetry between identical containers.'),
      N(18, 'Skips the look-alike bucket.', 'Its subtree repeats one already searched.', 'continue moves to the next bucket.', 'Searching it anyway is the brute force.', 'Pruning a symmetric branch.'),
      N(20, 'Checks that the number fits in bucket b.', 'A bucket may not pass the share.', 'Current sum plus a[idx] against target.', 'Checking at the end only would explore overflowing branches.', 'Pruning by capacity.'),
      N(21, 'Puts the number in bucket b.', 'Deeper calls must see it there.', 'Adds a[idx] to buckets[b].', 'Copying buckets per call costs O(k) each time.', 'The "choose" step of backtracking.'),
      N(22, 'Places all the remaining numbers.', 'This choice is good only if the rest can follow.', 'Recursion with idx + 1.', 'An explicit stack would do the same.', 'The "explore" step of backtracking.'),
      N(23, 'Takes the number back out.', 'Buckets must be restored before the next try.', 'Subtracts a[idx].', 'Skipping the undo when done is true is possible since the search ends.', 'The "unchoose" step of backtracking.'),
      N(24, 'Checks whether the deeper search succeeded.', 'One success settles the answer.', 'done holds the recursive result.', 'Trying more buckets would waste work.', 'Stopping a search on the first solution.'),
      N(25, 'Passes the success upward.', 'Every caller can stop as well.', 'Returns true to the caller at once.', 'A global flag works but reads worse.', 'Unwinding a successful search.'),
      N(29, 'Reports that this number fits nowhere useful.', 'Every bucket was tried or skipped as a repeat.', 'Returns false to the caller.', 'Nothing else can be tried at this level.', 'The dead end of a backtracking branch.'),
      N(31, 'Starts placing from the largest number.', 'All buckets start empty.', 'place(0) gives the answer.', 'Starting from the smallest gives the same answer more slowly.', 'Kicking off a recursive search.'),
    ],
    complexity: { time: 'O(k^n)', space: 'O(n+k)', reason: 'The worst case still branches over buckets for every number, but sorting and the look-alike skip cut most branches in practice; the recursion is n deep plus k bucket sums.' },
  },
  optimal: {
    name: 'Bitmask of used numbers, with memo',
    idea: 'Describe a state by which numbers are used (a bitmask). The open group\'s fill is then fixed too (used sum mod share), so fill groups one after another, add any unused number that fits, and remember for each mask whether it can be finished. There are only 2^n masks.',
    watch: ['mask', 'fill', 'i', 'ok'],
    listing: `function solve({ nums, k }) {
  const total = nums.reduce((x, y) => x + y, 0);
  if (total % k !== 0) {
    return false;
  }
  const target = total / k;
  const n = nums.length;
  const full = (1 << n) - 1;
  const memo = new Map();
  function can(mask, fill) {
    if (mask === full) {
      return true;
    }
    if (memo.has(mask)) {
      return memo.get(mask);
    }
    let ok = false;
    for (let i = 0; i < n; i++) {
      if ((mask & (1 << i)) === 0 && fill + nums[i] <= target) {
        ok = can(mask | (1 << i), (fill + nums[i]) % target);
        if (ok) {
          break;
        }
      }
    }
    memo.set(mask, ok);
    return ok;
  }
  return can(0, 0);
}`,
    notes: [
      header,
      N(2, 'Adds up all the numbers.', 'The share per group is total / k.', 'reduce starting from 0.', 'A for loop gives the same sum.', 'Working out a fair share before splitting.'),
      N(3, 'Checks whether the total divides evenly by k.', 'An uneven total can never give k equal whole sums.', 'The remainder total % k must be 0.', 'The search would fail anyway, much later.', 'A cheap impossibility test before a search.'),
      N(4, 'Answers false at once.', 'The share would not be a whole number.', 'Returns before any search.', 'Continuing would waste the search.', 'Early exit on an impossible input.'),
      N(6, 'Works out the share each group must reach.', 'Groups are filled up to exactly this value, one at a time.', 'total / k, a whole number after the check above.', 'Tracking k bucket sums is the backtracking version.', 'Fixing the target of a packing search.'),
      N(7, 'Names the count of numbers, n.', 'The mask has one bit per number.', 'nums.length, the count of numbers.', 'Writing nums.length everywhere reads worse.', 'Sizing a bitmask state space.'),
      N(8, 'Builds the mask with every bit set.', 'Reaching it means every number has been used.', '(1 << n) - 1 is n one-bits.', 'Counting used numbers separately would duplicate the mask.', 'The "all chosen" state of a subset DP.'),
      N(9, 'Creates the memo: mask → can it be finished.', 'Different orders of picking reach the same mask; its answer never changes.', 'A Map keyed by the mask number.', 'An array of size 2^n also works and is faster for large n.', 'Memoizing a subset search.'),
      N(10, 'Declares can(mask, fill): can the unused numbers complete the split?', 'mask says which numbers are used; fill is how full the open group is.', 'fill is fixed by the mask, so the memo needs only the mask.', 'Passing the whole bucket array would make states far more numerous.', 'Bitmask DP written as a recursion.'),
      N(11, 'Checks whether every number is used.', 'Each group was closed at exactly the share, so the split is complete.', 'Compares mask with full.', 'Also checking fill === 0 is redundant: the total is k shares.', 'The base case of a subset search.'),
      N(12, 'Reports success.', 'A full split was found.', 'Returns true to the caller at once.', 'Collecting the groups is needed only to print them.', 'Ending a search on the first solution.'),
      N(14, 'Checks whether this mask was solved already.', 'A repeat visit can reuse the stored answer.', 'memo.has(mask) looks the mask up.', 'Without it, the same subsets are searched again in every order.', 'The memo lookup of a memoized recursion.'),
      N(15, 'Returns the remembered answer.', 'It was worked out in full the first time.', 'memo.get(mask) gives true or false.', 'Recomputing gives the same answer slower.', 'Reusing a solved subproblem.'),
      N(17, 'Starts the answer as "cannot finish".', 'Unless some number leads to success, this mask is a dead end.', 'A plain false that one success overturns.', 'Returning early would skip saving the answer.', 'A default result that a search may overturn.'),
      N(18, 'Tries each number as the next one in the open group.', 'Any unused number that fits could be next.', 'i runs over all n numbers.', 'Choosing only numbers after the last one picked cuts repeats further.', 'Trying every choice in a subset search.'),
      N(19, 'Checks that number i is unused and fits in the open group.', 'A used number cannot be reused, and the group may not pass the share.', 'Bit i of mask is 0, and fill + nums[i] <= target.', 'Allowing overflow and checking later explores far more.', 'Testing membership in a bitmask, plus a capacity test.'),
      N(20, 'Uses number i and solves the rest.', 'Setting bit i is the new state; the open group resets to 0 when it hits the share exactly.', 'mask | (1 << i) sets the bit; % target closes a full group.', 'A separate branch for "group full" would do the same in more lines.', 'Moving to a bigger subset in bitmask DP.'),
      N(21, 'Checks whether that led to a full split.', 'One success settles this mask.', 'ok holds the recursive result.', 'Continuing would not change a true answer.', 'Stopping on the first solution.'),
      N(22, 'Stops trying further numbers.', 'The mask is known to be finishable.', 'break leaves the loop.', 'Returning here would skip the memo store.', 'Early exit from a search loop.'),
      N(26, 'Stores the answer for this mask.', 'Any later visit reads it in O(1).', 'memo.set(mask, ok).', 'Storing only failures also works, since a success ends the search.', 'Filling the memo after solving a subproblem.'),
      N(27, 'Returns whether this mask can be finished.', 'The caller uses it to judge its own choice.', 'ok, now also saved.', 'Returning memo.get(mask) would read back the same value.', 'Finishing a memoized call.'),
      N(29, 'Starts with nothing used and an empty open group.', 'The whole answer is whether the empty start can be finished.', 'can(0, 0): no bit set, open group empty.', 'A bottom-up loop over all masks is the iterative version.', 'Kicking off a memoized search.'),
    ],
    complexity: { time: 'O(n 2^n)', space: 'O(2^n)', reason: 'There are 2^n masks, each solved once with a loop over n numbers; the memo holds up to 2^n answers.' },
  },
  teaching: {
    statement: 'You are given a list of positive whole numbers and a count k. Decide whether the numbers can be shared out into k groups, using every number exactly once, so that every group adds up to the same amount.',
    inputFormat: 'nums: positive whole numbers, comma separated. k: the number of groups (at most the count of numbers).',
    outputFormat: 'true if such a split into k equal-sum groups exists, otherwise false.',
    intuition: 'Each group must reach total / k, so if that is not a whole number, or one number is bigger than it, the answer is no. Otherwise, build the groups one at a time: which numbers are used decides how full the open group is, so the set of used numbers alone is the state, and there are only 2^n such sets.',
    bruteForce: 'Drop each number into any of the k buckets that has room, backing out on failure: up to k^n placements. Sorting biggest first and skipping look-alike buckets prunes it a lot.',
    optimal: 'Memoized search over bitmasks of used numbers, filling one group at a time: O(n · 2^n) time and O(2^n) memory.',
    edgeCases: ['k = 1: the whole list is one group, so the answer is always true.', 'k equals the count of numbers: true only if every number is the same.', 'Total not divisible by k: false without any search.', 'One number bigger than the share: false without any search.'],
    mistakes: ['Forgetting the divisibility check and letting the search run on a fractional share.', 'Memoizing on (mask, fill) and storing huge tables, when fill is already fixed by the mask.', 'Not undoing the bucket change after the recursive call.', 'Treating buckets with equal sums as different and searching the same thing many times.'],
    hints: ['What must each group add up to? When is that impossible right away?', 'If you know which numbers are already used, do you also know how full the current group is?', 'How many different sets of used numbers can there be?'],
    interview: 'Start with the share and the quick rejections. Present bucket backtracking, then the two prunings (largest first, skip equal buckets). Finish with the bitmask memo and its O(n · 2^n) bound, explaining why fill need not be part of the key.',
  },
  examples: [
    { name: 'Two shares of ten', raw: { nums: '6, 2, 4, 3, 5', k: '2' }, why: 'Total 20, share 10: 6 + 4 and 2 + 3 + 5. The answer is true.' },
    { name: 'Divisible but impossible', raw: { nums: '3, 3, 3, 2, 1', k: '3' }, why: 'Share 4, but three 3s would each need a 1 and there is only one: false, after the memo has stopped several repeat searches.' },
    { name: 'One number, one group', raw: { nums: '7', k: '1' }, why: 'The smallest case: the single group holds everything, so true.' },
    { name: 'Odd total', raw: { nums: '4, 5, 6', k: '2' }, why: 'Total 15 cannot be split into two equal whole sums: false before any search.' },
    { name: 'One number too big', raw: { nums: '10, 1, 1', k: '3' }, why: 'Share 4, but 10 fits in no group: false.' },
  ],
  generate(rand) {
    if (rand() < 0.5) {
      const k = randInt(rand, 1, 3);
      const t = randInt(rand, 2, 20);
      const nums: number[] = [];
      for (let g = 0; g < k; g++) {
        const x = randInt(rand, 1, t);
        if (x === t || nums.length + 2 > MAX_N) nums.push(t);
        else nums.push(x, t - x);
      }
      if (rand() < 0.3 && nums.length > 1) nums[0] = Math.min(20, (nums[0] ?? 1) + 1);
      for (let i = nums.length - 1; i > 0; i--) {
        const j = randInt(rand, 0, i);
        [nums[i], nums[j]] = [nums[j] ?? 1, nums[i] ?? 1];
      }
      return { nums: nums.join(', '), k: S(k) };
    }
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? 4 : 20;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums: nums.join(', '), k: S(randInt(rand, 1, n)) };
  },
});
