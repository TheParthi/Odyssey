import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const MAX_N = 6;

const header = solveNote(
  'returns the shortest length the array can reach by merging neighbours whose product is at most k',
  'nums and k',
  'A plain function is enough: the numbers are only read and one length comes back.',
  'Packing a row of items into as few groups as possible under a limit on each group.',
);

export const minimizingArrayAfterReplacingPairsWithTheirProduct = problem<In, number>({
  id: 'minimizing-array-after-replacing-pairs-with-their-product',
  title: 'Minimizing Array After Replacing Pairs With Their Product',
  source: restCredit(465, 'Minimizing Array After Replacing Pairs With Their Product', [
    tufPage('minimizing-array-after-replacing-pairs-with-their-product', 'Minimizing Array After Replacing Pairs With Their Product'),
    doocs(2892, 'Minimizing Array After Replacing Pairs With Their Product'),
    leetcode('minimizing-array-after-replacing-pairs-with-their-product', 2892, 'Minimizing Array After Replacing Pairs With Their Product'),
  ]),
  family: 'dp',
  catalogueIds: ['t0465'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `Whole numbers from 0 to 20, separated by commas. 1 to ${S(MAX_N)} of them.` },
    { name: 'k', label: 'Limit k', hint: 'A whole number from 1 to 200: a merged value may not exceed it.' },
  ],
  limits: `1–${S(MAX_N)} numbers, each 0–20; k from 1 to 200. (The original allows 100,000 numbers up to 10^9 and k up to 10^9; six keeps every merge order of the plain search inside the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 0, hi: 20 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, 200);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const n = nums.length;
    const fewest = new Array<number>(n + 1).fill(Infinity);
    fewest[0] = 0;
    for (let end = 1; end <= n; end++) {
      let prod = 1;
      for (let start = end - 1; start >= 0; start--) {
        prod *= nums[start] ?? 1;
        if (start === end - 1 || prod <= k) fewest[end] = Math.min(fewest[end] ?? Infinity, (fewest[start] ?? Infinity) + 1);
      }
    }
    return fewest[n] ?? n;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (Array.isArray(v['arr'])) {
      const arr = v['arr'] as number[];
      if (typeof v['i'] === 'number' && v['i'] + 1 < arr.length) {
        marks['i'] = v['i'];
        marks['i+1'] = v['i'] + 1;
      }
      return arrayViz(arr, { marks, highlight: Object.values(marks) });
    }
    const i = typeof v['i'] === 'number' && v['i'] < input.nums.length ? v['i'] : -1;
    if (i >= 0) marks['i'] = i;
    const settled = i >= 0 ? Array.from({ length: i }, (_, x) => x) : [];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Try every merge order',
    idea: 'From the current array, try merging each neighbouring pair whose product is at most k, recurse on the shorter array, and keep the shortest length ever reached. Every order of merges is explored, so the work grows roughly like n!.',
    watch: ['arr', 'i', 'best'],
    listing: `function solve({ nums, k }) {
  function shrink(arr) {
    let best = arr.length;
    for (let i = 0; i + 1 < arr.length; i++) {
      if (arr[i] * arr[i + 1] <= k) {
        const next = arr.slice(0, i).concat([arr[i] * arr[i + 1]], arr.slice(i + 2));
        best = Math.min(best, shrink(next));
      }
    }
    return best;
  }
  return shrink(nums);
}`,
    notes: [
      header,
      N(2, 'Declares shrink(arr): the shortest length reachable from this array.', 'After any merge the rest of the game is the same game on a shorter array.', 'One parameter, the array as it stands now.', 'Passing indices into the original would not describe merged values.', 'Searching a game tree where each move changes the whole state.'),
      N(3, 'Starts best at the current length: making no more merges is always allowed.', 'If no pair can merge, this array\'s length is the answer from here.', 'arr.length, before any move is tried.', 'Starting at Infinity would need an extra base case for "stuck".', 'A running minimum seeded with the "stop now" option.'),
      N(4, 'Tries each neighbouring pair (i, i + 1).', 'Any allowed merge might lead to the shortest finish.', 'i runs while i + 1 is still inside the array.', 'Only merging the leftmost allowed pair is the greedy idea, which needs proof first.', 'Branching over every legal move.'),
      N(5, 'Checks that the pair\'s product is at most k.', 'Only such pairs may be merged.', 'Multiplies the two neighbours and compares with k.', 'Checking < k would refuse products equal to k, which are allowed.', 'Testing whether a move is legal.'),
      N(6, 'Builds the array after this merge.', 'The pair becomes one number, their product, in the same place.', 'The left part, then the product, then the right part, joined by concat.', 'Changing arr in place would need undoing after the recursive call.', 'Making the next state of a search without touching the current one.'),
      N(7, 'Solves the shorter array and keeps the smaller length.', 'The best finish through this move is whatever shrink returns for next.', 'Math.min folds it into best.', 'Collecting every length first would use memory for nothing.', 'The core step of a minimum search over moves.'),
      N(10, 'Returns the shortest length found from this array.', 'Every legal move and "stop here" have been compared.', 'best holds the minimum.', 'Returning the merge sequence too would show how to get there.', 'Ending one level of a search.'),
      N(12, 'Starts the search from the given numbers.', 'The whole array is the question being asked.', 'shrink(nums) returns the shortest length.', 'Copying nums first is not needed; shrink never changes its argument.', 'Kicking off a recursive search.'),
    ],
    complexity: { time: 'O(n!·n)', space: 'O(n²)', reason: 'Each level may branch on up to n - 1 merges and the depth is up to n - 1, so about n! orders are tried, each building an O(n) array; the stack holds up to n arrays.' },
  },
  better: {
    name: 'Same search, remembering arrays already solved',
    idea: 'Different merge orders often produce the same array (merging 2·3 then 4, or 3·4 first, can meet again later). Store the answer for each array, keyed by its text, and reuse it when the same array comes up again.',
    watch: ['arr', 'i', 'best', 'memo'],
    listing: `function solve({ nums, k }) {
  const memo = new Map();
  function shrink(arr) {
    const key = arr.join(',');
    if (memo.has(key)) {
      return memo.get(key);
    }
    let best = arr.length;
    for (let i = 0; i + 1 < arr.length; i++) {
      if (arr[i] * arr[i + 1] <= k) {
        const next = arr.slice(0, i).concat([arr[i] * arr[i + 1]], arr.slice(i + 2));
        best = Math.min(best, shrink(next));
      }
    }
    memo.set(key, best);
    return best;
  }
  return shrink(nums);
}`,
    notes: [
      header,
      N(2, 'Makes the memo: array text → shortest reachable length.', 'The same array can be reached by many merge orders; it only needs solving once.', 'A Map keyed by the array written as text.', 'An object would work too, but a Map keeps keys clearly separate from built-in names.', 'Top-down dynamic programming over states that are whole arrays.'),
      N(3, 'Declares shrink(arr): the shortest length reachable from this array.', 'The recursion is the plain search; only the caching is new.', 'One parameter, the current array.', 'Changing the state would change what the memo keys mean.', 'Any search whose states repeat.'),
      N(4, 'Turns the array into a text key such as "2,3,4".', 'Arrays are compared by identity in a Map, so equal arrays need a common key.', 'join(\',\') writes the values in order with commas.', 'join(\'\') would mix up 1,23 and 12,3.', 'Building a hashable key from a list.'),
      N(5, 'Checks whether this array was already solved.', 'A second visit can skip the whole subtree below it.', 'memo.has(key) is true after the first full solve.', 'Checking memo.get(key) !== undefined is the same here.', 'The cache lookup of memoised recursion.'),
      N(6, 'Returns the stored length.', 'The subtree was explored once already; the answer cannot change.', 'memo.get(key) gives it back.', 'Recomputing gives the same number more slowly.', 'A cache hit in memoised recursion.'),
      N(8, 'Starts best at the current length: stopping is allowed.', 'If no pair can merge, this length is the answer.', 'arr.length before trying moves.', 'Infinity would need a separate "stuck" case.', 'A running minimum seeded with the "stop now" option.'),
      N(9, 'Tries each neighbouring pair (i, i + 1).', 'Any legal merge might lead to the best finish.', 'i runs while i + 1 is inside the array.', 'Trying only one pair is the greedy shortcut, proven later.', 'Branching over every legal move.'),
      N(10, 'Checks that the pair\'s product is at most k.', 'Only those pairs may merge.', 'Multiplies the neighbours and compares with k.', 'Using < k would wrongly refuse a product equal to k.', 'Testing whether a move is legal.'),
      N(11, 'Builds the array after this merge.', 'The pair is replaced by its product in the same place.', 'Left part, the product, right part, joined by concat.', 'Editing arr in place would corrupt the caller\'s state.', 'Making the next state without touching the current one.'),
      N(12, 'Solves the shorter array (maybe from the memo) and keeps the smaller length.', 'The best finish through this move is shrink(next).', 'Math.min folds it into best.', 'Keeping a list of results would use memory for nothing.', 'The core step of a minimum search.'),
      N(15, 'Saves this array\'s answer in the memo.', 'Any later path that reaches the same array returns at once.', 'memo.set(key, best) after every move was tried.', 'Saving earlier would store a half-finished minimum.', 'Filling the cache after a state is solved.'),
      N(16, 'Returns the shortest length found from this array.', 'The caller compares it with its other moves.', 'best is the minimum over all moves and stopping.', 'Returning memo.get(key) is the same value.', 'Ending a memoised call.'),
      N(18, 'Starts the search from the given numbers.', 'The whole array is the question.', 'shrink(nums) returns the answer.', 'Seeding the memo with single numbers is not needed.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n!·n) worst case, far less with repeats', space: 'O(n!·n)', reason: 'Each distinct reachable array is solved once, but the number of distinct arrays can still grow very fast; the memo keeps one key per array.' },
  },
  optimal: {
    name: 'Greedy left-to-right merging',
    idea: 'Any zero makes the whole product 0, so everything collapses to one number. Otherwise keep a running product cur of the current group; if cur times the next number still fits under k, absorb it, else close the group and start a new one. Absorbing as much as possible never hurts the groups that follow.',
    watch: ['i', 'cur', 'count'],
    listing: `function solve({ nums, k }) {
  if (nums.includes(0)) {
    return 1;
  }
  let count = 1;
  let cur = nums[0];
  for (let i = 1; i < nums.length; i++) {
    if (cur * nums[i] <= k) {
      cur = cur * nums[i];
    } else {
      cur = nums[i];
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Checks whether any number is zero.', 'Zero times anything is 0, which never exceeds k, so a zero swallows every neighbour.', 'includes(0) scans the array once.', 'Handling the zero inside the main loop is possible but needs care with cur.', 'Spotting an absorbing element before a greedy pass.'),
      N(3, 'Returns 1: the whole array can merge into a single 0.', 'Merge the zero with a neighbour, then keep merging the 0 outward.', 'A constant answer for this case.', 'Running the loop anyway could break groups before the zero is reached.', 'An early exit for a special value.'),
      N(5, 'Starts count at 1: the first group is open.', 'Every non-empty array has at least one group.', 'The first number begins it.', 'Starting at 0 and adding at the end is the same with an extra step.', 'Counting groups in a greedy partition.'),
      N(6, 'Starts the running product cur with the first number.', 'cur is the value the current group would merge into.', 'Reads the first number, nums[0].', 'Starting cur at 1 and looping from index 0 works too.', 'Seeding a running product.'),
      N(7, 'Moves through the remaining numbers in order.', 'Each number either joins the open group or starts a new one.', 'i runs from 1 to the last index.', 'Going right to left gives the same count by symmetry.', 'One pass of a greedy partition.'),
      N(8, 'Checks whether the next number fits into the open group.', 'The merged value cur · nums[i] must stay at most k.', 'One multiplication and one comparison; all values are small, so the product is exact.', 'Using < k would wrongly refuse a product equal to k.', 'The decision of a greedy packing step.'),
      N(9, 'Absorbs the number: the group\'s product grows.', 'A smaller group count is never worse, and the next group starts no later.', 'cur becomes cur · nums[i].', 'Storing the group members is not needed, only their product.', 'Extending the current group.'),
      N(11, 'Starts a new group with this number.', 'It cannot join the previous group without going over k.', 'cur restarts at nums[i].', 'Trying to move earlier numbers into the new group never lowers the count.', 'Closing a group when the limit is hit.'),
      N(12, 'Counts the new group.', 'Each group ends as one number in the final array.', 'count grows by one.', 'Counting closures and adding 1 at the end is the same.', 'Tallying groups.'),
      N(15, 'Returns the number of groups, the shortest possible length.', 'Each group merges to one number; no merge order can beat greedy packing.', 'count after the last number.', 'Returning the groups themselves would show the final array.', 'The end of a greedy pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One scan for zero and one greedy pass, each touching every number once; only two numbers are kept.' },
  },
  teaching: {
    statement: 'You have a row of non-negative whole numbers and a limit k. In one move you may pick two neighbours whose product is at most k and replace them with that product (the row gets one shorter). Make any number of moves. What is the shortest row you can end up with?',
    inputFormat: 'nums: a list of whole numbers, each 0 or more. k: a positive whole number, the largest value a merge may produce.',
    outputFormat: 'One whole number: the smallest length the row can be reduced to.',
    intuition: 'The final row is a split of the original into consecutive groups, each merged into its product, and a group is mergeable exactly when its product is at most k. So the question is: how few consecutive groups with product ≤ k cover the row? Packing each group as full as possible from the left is never worse.',
    bruteForce: 'Recursively try every legal merge in every order and keep the shortest row reached: about n! orders, each building a new array.',
    optimal: 'Return 1 if any number is 0; otherwise sweep once, multiplying into the current group while the product stays ≤ k and starting a new group when it would not: O(n) time, O(1) memory.',
    edgeCases: ['A single number → the answer is 1.', 'Any zero → everything collapses into 0, the answer is 1.', 'k = 1 → only 1s (and zeros) can merge.', 'A number larger than k on its own can still stay as a group of one.'],
    mistakes: ['Forgetting the zero case: a zero after a large product still lets everything merge.', 'Using < k instead of <= k.', 'With the original limits (values and k up to 10^9), multiplying two values overflows 32-bit integers; use 64-bit or compare by division.'],
    hints: ['Look at the final row: which original numbers does each final number come from?', 'If a group can be extended to the right without passing k, can that ever make the rest of the row worse?'],
    interview: 'Ask whether values can be 0 and how large they can get. Explain the "consecutive groups" view, then the greedy with its exchange argument, and mention overflow of the product at the original limits.',
  },
  examples: [
    { name: 'Greedy groups', raw: { nums: '3, 2, 5, 1, 4, 6', k: '12' }, why: 'Groups form as [3·2], [5·1], [4], [6]: when 6 cannot join 4, a new group starts. The answer is 4.' },
    { name: 'A zero swallows everything', raw: { nums: '9, 7, 0, 8', k: '5' }, why: 'No other pair fits under 5, but the zero lets every number merge into 0: the answer is 1.' },
    { name: 'Single number', raw: { nums: '17', k: '3' }, why: 'The smallest input: nothing to merge, length 1.' },
    { name: 'Repeated arrays meet again', raw: { nums: '1, 2, 1, 2, 1', k: '4' }, why: 'Many merge orders reach the same middle arrays, which the memo reuses. The whole product 1·2·1·2·1 = 4 fits, so the answer is 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const nums = Array.from({ length: n }, () => (rand() < 0.08 ? 0 : randInt(rand, 1, rand() < 0.5 ? 4 : 20)));
    const k = randInt(rand, 1, rand() < 0.5 ? 20 : 200);
    return { nums: nums.join(', '), k: S(k) };
  },
});
