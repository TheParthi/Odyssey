import type { LineNote, Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the largest value of (sum × gcd) over every contiguous run of at least k numbers',
  'nums and k',
  'A plain function plus a small gcd helper keeps both ideas visible.',
  'Scoring every window of an array by a combination of its sum and a property that only shrinks as it grows.',
);

const GCD = `function gcd(a, b) {
  let t = 0;
  while (b !== 0) {
    t = a % b;
    a = b;
    b = t;
  }
  return a;
}`;

/** Notes for the gcd helper, which starts at line `at`. */
function gcdNotes(at: number): LineNote[] {
  return [
    N(at, 'Enters gcd with two whole numbers a and b.', 'Every window\'s score needs the greatest common divisor of its values.', 'gcd(0, x) is x, which lets a run start from 0.', 'Math has no built-in gcd in JavaScript, so it is written here.', 'Any number-theory step on two values.'),
    N(at + 1, 'Declares the temporary t for the remainder.', 'The swap of a and b needs the remainder kept somewhere for a moment.', 'Set to 0; each round overwrites it.', 'A destructuring swap [a, b] = [b, a % b] does the same in one line.', 'Swapping two values through a temporary.'),
    N(at + 2, 'Repeats while b is not zero.', 'Euclid\'s rule: gcd(a, b) = gcd(b, a mod b), and gcd(a, 0) = a.', 'Each round makes b smaller, so the loop ends.', 'Trying every divisor from min(a, b) down would be much slower.', 'Euclid\'s algorithm.'),
    N(at + 3, 'Takes the remainder of a divided by b.', 'Any common divisor of a and b also divides a mod b.', 'The % operator gives the remainder.', 'Repeated subtraction gives the same remainder more slowly.', 'The core step of Euclid\'s algorithm.'),
    N(at + 4, 'Moves the old b into a.', 'The pair (a, b) becomes (b, a mod b).', 'A plain assignment.', 'Recursion gcd(b, a % b) expresses the same move.', 'Shifting a pair forward.'),
    N(at + 5, 'Moves the remainder into b.', 'This finishes the step to the smaller pair.', 'b takes t, the saved remainder.', 'Nothing simpler finishes the swap.', 'Shifting a pair forward.'),
    N(at + 7, 'Returns a, the greatest common divisor.', 'When b reaches 0, a divides everything the original pair did.', 'a is at least 1 here because every value is at least 1.', 'Returning b would always give 0.', 'The end of Euclid\'s algorithm.'),
  ];
}

export const maximumGcdSumOfASubarray = problem<In, number>({
  id: 'maximum-gcd-sum-of-a-subarray',
  title: 'Maximum GCD-Sum of a Subarray',
  source: restCredit(649, 'Maximum GCD-Sum of a Subarray', [
    page('TakeUForward practice page: "Maximum GCD-Sum of a Subarray"', 'https://takeuforward.org/practice/dsa/maximum-gcd-sum-of-a-subarray'),
    doocs(2941, 'Maximum GCD-Sum of a Subarray'),
    leetcode('maximum-gcd-sum-of-a-subarray', 2941, 'Maximum GCD-Sum of a Subarray'),
  ]),
  family: 'math',
  catalogueIds: ['t0649'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: '1 to 8 whole numbers from 1 to 60, separated by commas.' },
    { name: 'k', label: 'Minimum length k', hint: 'A whole number from 1 to the length of the list.' },
  ],
  limits: '1–8 numbers, each 1–60; k from 1 to the list length. (The original allows 100,000 numbers up to 1,000,000; small values keep every gcd readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 1, hi: 60 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, 8);
    if (!k.ok) return k;
    if (k.input > a.input.length) return err('k', `k = ${S(k.input)} is longer than the list of ${S(a.input.length)} numbers.`);
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const divides = (d: number, w: number[]): boolean => w.every((x) => x % d === 0);
    let best = 0;
    for (let i = 0; i < nums.length; i++) {
      for (let j = i + k; j <= nums.length; j++) {
        const w = nums.slice(i, j);
        let d = Math.min(...w);
        while (!divides(d, w)) d--;
        best = Math.max(best, d * w.reduce((x, y) => x + y, 0));
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    const range = typeof v['i'] === 'number' && typeof v['j'] === 'number' && v['j'] < input.nums.length ? ([v['i'], v['j']] as const) : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Grow every window from every start',
    idea: 'Fix a start i and extend the end j one step at a time, updating the running sum and the running gcd. Every window of length at least k gets scored as sum × gcd. That is n²/2 windows, each with a gcd step.',
    watch: ['i', 'j', 'g', 'sum', 'best', 'a', 'b'],
    listing: `function solve({ nums, k }) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    let g = 0;
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      g = gcd(g, nums[j]);
      sum += nums[j];
      if (j - i + 1 >= k) {
        best = Math.max(best, sum * g);
      }
    }
  }
  return best;
}
${GCD}`,
    notes: [
      header,
      N(2, 'Starts the best score at 0.', 'Every real score is at least 1, so the first window replaces it.', 'A plain number holding the running maximum.', 'Starting at -Infinity also works but 0 reads more simply.', 'A running maximum with a safe start.'),
      N(3, 'Picks the start of the window, i.', 'Every position may start the best window.', 'i runs over every index.', 'Stopping at n - k would skip starts that cannot reach length k.', 'The outer loop of an all-windows search.'),
      N(4, 'Resets the running gcd to 0 for the new start.', 'gcd(0, x) = x, so 0 is the neutral starting value.', 'The first gcd call turns it into nums[i].', 'Starting at nums[i] and the loop at i + 1 does the same.', 'Neutral elements for running combinations.'),
      N(5, 'Resets the running sum for the new start.', 'The window\'s sum is built as the end moves right.', 'Starts from a plain 0.', 'Prefix sums would give any window\'s sum in O(1).', 'A running total.'),
      N(6, 'Moves the end of the window, j, one step right.', 'Each step adds one more number to the window.', 'j runs from i to the last index.', 'Recomputing gcd and sum from scratch for each window would cost an extra factor of n.', 'Growing a window from a fixed start.'),
      N(7, 'Folds the new number into the window\'s gcd.', 'gcd of the window = gcd(old gcd, new number).', 'Calls the gcd helper below.', 'Recomputing the gcd of the whole window repeats work.', 'Running gcd over a growing window.'),
      N(8, 'Adds the new number to the window\'s sum.', 'The score uses the sum of the whole window.', 'A plain addition.', 'Nothing simpler keeps the sum.', 'A running total.'),
      N(9, 'Checks that the window has at least k numbers.', 'Only windows of length k or more are allowed.', 'The length is j - i + 1.', 'Writing j - i >= k would demand one number too many.', 'A minimum-length rule.'),
      N(10, 'Keeps the larger of the best score and this window\'s score.', 'This window is allowed, so it competes for the maximum.', 'Score = sum × gcd.', 'An if (score > best) does the same.', 'Updating a running maximum.'),
      N(14, 'Returns the best score.', 'Every window has been scored.', 'best is at least the score of the whole array.', 'Returning the window itself would answer a different question.', 'The end of an exhaustive search.'),
      ...gcdNotes(16),
    ],
    complexity: { time: 'O(n² log A)', space: 'O(1)', reason: 'There are about n²/2 windows and each adds one gcd step of O(log A), where A is the largest value; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Few distinct gcds per end, with prefix sums',
    idea: 'For windows ending at i, the gcd only takes a few distinct values: moving the start left can only keep it or at least halve it. Keep one group per distinct gcd, remembering its leftmost start (the longest window, so the largest sum). Prefix sums give each group\'s sum in O(1).',
    watch: ['i', 'x', 'start', 'val', 'g', 'sum', 'best', 'groups', 'next', 'a', 'b'],
    pic(v, input) {
      const list = v['groups'];
      const rows: Array<[string, string]> = Array.isArray(list) ? (list as number[][]).map(([s = 0, d = 0]) => [`start ${S(s)}`, `gcd ${S(d)}`]) : [];
      const i = typeof v['i'] === 'number' && v['i'] < input.nums.length ? v['i'] : null;
      const hot = typeof v['start'] === 'number' ? `start ${S(v['start'])}` : null;
      return hashViz(input.nums, rows, i, hot);
    },
    listing: `function solve({ nums, k }) {
  const pre = [0];
  let best = 0;
  let groups = [];
  let next = [];
  let g = 0;
  let sum = 0;
  for (const x of nums) {
    pre.push(pre[pre.length - 1] + x);
  }
  for (let i = 0; i < nums.length; i++) {
    next = [];
    for (const [start, val] of groups) {
      g = gcd(val, nums[i]);
      if (next.length === 0 || next[next.length - 1][1] !== g) {
        next.push([start, g]);
      }
    }
    if (next.length === 0 || next[next.length - 1][1] !== nums[i]) {
      next.push([i, nums[i]]);
    }
    groups = next;
    for (const [start, val] of groups) {
      if (i - start + 1 >= k) {
        sum = pre[i + 1] - pre[start];
        best = Math.max(best, sum * val);
      }
    }
  }
  return best;
}
${GCD}`,
    notes: [
      header,
      N(2, 'Starts the prefix sums with 0.', 'pre[t] will be the sum of the first t numbers, so any window sum is one subtraction.', 'pre[0] = 0 stands for the empty prefix.', 'Keeping running sums per group instead would need updating every group each step.', 'Prefix sums for O(1) range totals.'),
      N(3, 'Starts the best score at 0.', 'Every real score is at least 1, so the first allowed window replaces it.', 'A plain running maximum.', 'Starting at -Infinity also works.', 'A running maximum with a safe start.'),
      N(4, 'Starts with no groups.', 'Before the first number there are no windows.', 'Each group is a pair [leftmost start, gcd] for windows ending at the current position.', 'Storing every start separately is the brute force again.', 'Compressing many windows into a few classes.'),
      N(5, 'Declares next, the groups being built for the new end.', 'Groups for end i are made from the groups for end i - 1.', 'An empty array, replaced every round.', 'Updating groups in place would need care while reading it.', 'Double buffering a small list.'),
      N(6, 'Declares g, a group\'s gcd after adding the new number.', 'Each old group\'s gcd is combined with nums[i].', 'Set to 0; each pass overwrites it.', 'Computing it inside the condition would call gcd twice.', 'Holding a computed value for a test.'),
      N(7, 'Declares sum, a window\'s total.', 'The score multiplies it by the group\'s gcd.', 'Set to 0; overwritten for each allowed group.', 'Inlining the subtraction in the score works too.', 'Holding a computed value.'),
      N(8, 'Takes each number x to build the prefix sums.', 'The prefix sums are filled once before the sweep.', 'A for…of over nums.', 'Filling them during the sweep also works.', 'Building prefix sums.'),
      N(9, 'Appends the next prefix sum.', 'pre[t + 1] = pre[t] + nums[t].', 'Reads the last prefix and adds x.', 'reduce could build the array in one line, but less readably.', 'Building prefix sums.'),
      N(11, 'Moves the end of the windows, i, one step right.', 'Every window ends somewhere; this tries each end in turn.', 'i runs over every index.', 'Sweeping from the right with start-anchored groups works the same.', 'A sweep over window ends.'),
      N(12, 'Starts an empty list of groups for end i.', 'The groups for end i - 1 are about to be extended by nums[i].', 'A new empty array.', 'Clearing the old array would lose the groups still being read.', 'Double buffering a small list.'),
      N(13, 'Takes each old group: its leftmost start and its gcd.', 'Extending every window in a group by nums[i] gives the same new gcd for the whole group.', 'Destructures the pair [start, val].', 'Visiting every start separately costs O(n) per end.', 'Walking a compressed list of classes.'),
      N(14, 'Computes the group\'s gcd with nums[i] included.', 'The window now ends one step further right.', 'gcd(old gcd, new number).', 'Recomputing over the whole window would cost its length.', 'Running gcd over a growing window.'),
      N(15, 'Checks whether this gcd is new compared with the last group added.', 'Groups whose gcds became equal must merge, keeping the leftmost start.', 'Groups come in order of start, so equal gcds sit next to each other.', 'A map from gcd to start would merge too but loses the order.', 'Merging equal neighbours in a sorted list.'),
      N(16, 'Adds the group with its start and new gcd.', 'Its gcd differs from the previous group, so it stays a separate class.', 'Pushes the pair [start, g].', 'Keeping a later start for the same gcd would give a shorter window and a smaller sum.', 'Building a compressed list.'),
      N(19, 'Checks whether the one-number window [i, i] has a new gcd.', 'A window holding only nums[i] has gcd nums[i]; it may equal the last group\'s gcd.', 'Compares nums[i] with the last group\'s gcd.', 'Always pushing it would create a duplicate group with a worse start.', 'Merging equal neighbours in a sorted list.'),
      N(20, 'Adds the group of the window that starts at i.', 'No earlier start gives this gcd, so it needs its own group.', 'Pushes [i, nums[i]].', 'Nothing simpler records it.', 'Building a compressed list.'),
      N(22, 'Makes next the current list of groups.', 'These are exactly the gcd classes for windows ending at i.', 'A plain reassignment; next gets a new array next round.', 'Copying is not needed because next is replaced, not changed.', 'Swapping buffers.'),
      N(23, 'Takes each group for end i.', 'Each group\'s best window is the one from its leftmost start.', 'Destructures [start, val] again.', 'Only the groups long enough matter, but the check is cheap.', 'Scoring a compressed list.'),
      N(24, 'Checks that the group\'s longest window has at least k numbers.', 'Only windows of length k or more are allowed.', 'Length from start to i is i - start + 1.', 'A later start of the same group would be shorter and score less, so only the leftmost is tested.', 'A minimum-length rule.'),
      N(25, 'Computes the window\'s sum from the prefix sums.', 'Sum of nums[start..i] = pre[i + 1] - pre[start].', 'One subtraction.', 'Adding the numbers one by one would cost the window\'s length.', 'Prefix-sum range totals.'),
      N(26, 'Keeps the larger of the best score and this group\'s score.', 'Values are positive, so the leftmost start gives the largest sum for this gcd.', 'Score = sum × gcd.', 'An if (score > best) does the same.', 'Updating a running maximum.'),
      N(30, 'Returns the best score.', 'Every gcd class of every end has been scored.', 'best covers every allowed window, because each window lies in some group.', 'Returning the window would answer a different question.', 'The end of a sweep.'),
      ...gcdNotes(32),
    ],
    complexity: { time: 'O(n log² A)', space: 'O(n)', reason: 'Each end keeps at most about log A groups (each new gcd at least halves), and each group needs one gcd step of O(log A); the prefix sums take O(n).' },
  },
  teaching: {
    statement: 'Score a contiguous run of numbers as (its sum) × (the greatest common divisor of its numbers). Given a list of positive numbers and a minimum length k, return the highest score over all runs that contain at least k numbers.',
    inputFormat: 'nums: positive whole numbers. k: the minimum run length, from 1 to the length of the list.',
    outputFormat: 'One number: the highest sum × gcd over runs of length k or more.',
    intuition: 'Fix the end of the window and slide the start left: the gcd can only stay the same or drop to a divisor, at least halving each time it changes. So there are only about log A different gcds, and for each one the leftmost start is best because it adds the most positive numbers.',
    bruteForce: 'Try every start, grow the window to the right keeping a running sum and gcd, and score each long-enough window: O(n² log A).',
    optimal: 'Sweep the end; keep [leftmost start, gcd] groups (at most about log A of them), merge equal gcds, and score each group with prefix sums: O(n log² A).',
    edgeCases: ['A single number with k = 1: the score is that number squared.', 'k equal to the length: only the whole array is allowed.', 'All numbers equal: the whole array wins, sum × value.', 'Numbers with gcd 1 everywhere: a short run with a big shared factor can beat the long run.'],
    mistakes: ['Ignoring the length rule and scoring short windows.', 'Keeping the latest start for a gcd instead of the leftmost one, which gives a smaller sum.', 'Using 32-bit arithmetic: in the original limits the score reaches about 10^17 and needs 64-bit integers (BigInt in JavaScript).'],
    hints: ['With the end fixed, how many different gcd values can the windows ending there have?', 'For two windows ending at the same place with the same gcd, which one scores more?'],
    interview: 'Point out that the gcd of a window ending at i changes at most log A times as the start moves left — the classic "distinct gcds of subarrays" trick. Mention the n² baseline first and the 64-bit overflow in the original limits.',
  },
  examples: [
    { name: 'Shared factor beats length', raw: { nums: '6, 9, 3, 12, 5', k: '2' }, why: 'The 5 breaks every common factor, so the best run stops before it.' },
    { name: 'Single number', raw: { nums: '7', k: '1' }, why: 'The smallest input: one window, score 7 × 7.' },
    { name: 'Long minimum length', raw: { nums: '4, 8, 8, 2, 10, 10', k: '3' }, why: 'Short runs of large equal numbers are not allowed; the gcd groups have to merge.' },
    { name: 'Whole array required', raw: { nums: '9, 6, 15', k: '3' }, why: 'k equals the length, so only the whole array counts (gcd 3).' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const base = randInt(rand, 1, 6);
    const nums = Array.from({ length: n }, () => (rand() < 0.6 ? base * randInt(rand, 1, 10) : randInt(rand, 1, 60)));
    const k = randInt(rand, 1, n);
    return { nums: nums.join(', '), k: S(k) };
  },
});
