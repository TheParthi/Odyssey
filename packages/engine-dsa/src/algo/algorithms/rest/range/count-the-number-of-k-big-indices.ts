import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns how many positions have at least k smaller values on their left and at least k smaller values on their right',
  'nums and k',
  'A plain function is enough: the answer is one count over a fixed array.',
  'Questions about how a value ranks against what came before and what comes after it.',
);

export const countTheNumberOfKBigIndices = problem<In, number>({
  id: 'count-the-number-of-k-big-indices',
  title: 'Count the Number of K Big Indices',
  source: restCredit(530, 'Count the Number of K Big Indices', [
    page('TakeUForward practice page: "Count the Number of K Big Indices"', 'https://takeuforward.org/practice/dsa/count-the-number-of-k-big-indices'),
    doocs(2519, 'Count the Number of K-Big Indices'),
    leetcode('count-the-number-of-k-big-indices', 2519, 'Count the Number of K-Big Indices'),
  ]),
  family: 'range-tree',
  catalogueIds: ['t0530'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: '1 to 10 whole numbers, separated by commas. Each is from 1 to the length of the list.' },
    { name: 'k', label: 'k', hint: 'A whole number from 1 to the length of the list.' },
  ],
  limits: '1–10 numbers, each from 1 to the list length; k from 1 to the list length. (The original allows 100,000 numbers; ten keeps every comparison visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 10 });
    if (!a.ok) return a;
    const n = a.input.length;
    const big = a.input.find((x) => x > n);
    if (big !== undefined) return err('nums', `${S(big)} is larger than the list length ${S(n)}; every number must be from 1 to the length.`);
    const k = intValue(raw['k'], 'k', 1, 10);
    if (!k.ok) return k;
    if (k.input > n) return err('k', `k = ${S(k.input)} is larger than the list length ${S(n)}.`);
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    return nums.filter((x, i) => nums.slice(0, i).filter((y) => y < x).length >= k && nums.slice(i + 1).filter((y) => y < x).length >= k).length;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const key of ['a', 'i', 'b']) {
      const x = v[key];
      if (typeof x === 'number' && x >= 0 && x < input.nums.length) marks[key] = x;
    }
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Count smaller values on both sides by scanning',
    idea: 'For every position, scan everything to its left and count the smaller values, then scan everything to its right and do the same. The position counts when both totals reach k. Each position costs a full pass, so the work is n².',
    watch: ['i', 'a', 'b', 'leftLess', 'rightLess', 'count'],
    listing: `function solve({ nums, k }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    let leftLess = 0;
    let rightLess = 0;
    for (let a = 0; a < i; a++) {
      if (nums[a] < nums[i]) {
        leftLess += 1;
      }
    }
    for (let b = i + 1; b < nums.length; b++) {
      if (nums[b] < nums[i]) {
        rightLess += 1;
      }
    }
    if (leftLess >= k && rightLess >= k) {
      count += 1;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the number of k-big positions at 0.', 'Positions are counted one at a time as they pass the test.', 'A plain counter.', 'Collecting the positions in a list would also work if they were wanted.', 'Counting items that meet a condition.'),
      N(3, 'Picks the position i to test.', 'Every position may be k-big, so each one is checked.', 'i runs over every index of nums.', 'Skipping the first and last k positions is a valid shortcut: they cannot have k values on one side.', 'The outer loop of a per-element check.'),
      N(4, 'Resets the count of smaller values on the left.', 'Each position has its own left side.', 'A fresh 0 for this i.', 'Carrying it over from the previous i would mix two positions.', 'Per-element counters.'),
      N(5, 'Resets the count of smaller values on the right.', 'Each position has its own right side.', 'A fresh 0 for this i.', 'One counter for both sides would lose which side is short.', 'Per-element counters.'),
      N(6, 'Walks every position a to the left of i.', 'All of them are candidates for "smaller and before".', 'a runs from 0 up to i - 1.', 'Stopping once leftLess reaches k saves work but keeps the same worst case.', 'Scanning a prefix.'),
      N(7, 'Checks whether the value at a is smaller than the value at i.', 'Only strictly smaller values count; equal ones do not.', 'A single < comparison.', 'Using <= would count equal values, which the rule excludes.', 'Counting by a strict comparison.'),
      N(8, 'Counts one more smaller value on the left.', 'nums[a] sits before i and is smaller.', 'leftLess grows by one.', 'Nothing simpler counts it.', 'Incrementing a tally.'),
      N(11, 'Walks every position b to the right of i.', 'All of them are candidates for "smaller and after".', 'b runs from i + 1 to the last index.', 'Starting at i would compare i with itself.', 'Scanning a suffix.'),
      N(12, 'Checks whether the value at b is smaller than the value at i.', 'Only strictly smaller values on the right count.', 'A single < comparison.', 'Using <= would count equal values.', 'Counting by a strict comparison.'),
      N(13, 'Counts one more smaller value on the right.', 'nums[b] sits after i and is smaller.', 'rightLess grows by one.', 'Nothing simpler counts it.', 'Incrementing a tally.'),
      N(16, 'Checks that both sides have at least k smaller values.', 'That is exactly the definition of a k-big position.', 'Both tests must hold; && stops at the first false one.', 'Testing only one side would count positions that fail on the other.', 'Combining two thresholds.'),
      N(17, 'Counts position i as k-big.', 'It passed both side tests.', 'count grows by one.', 'Nothing simpler counts it.', 'Incrementing a tally.'),
      N(20, 'Returns the number of k-big positions.', 'Every position has been tested.', 'count is between 0 and the length of nums.', 'Returning the positions themselves would answer a different question.', 'The end of a per-element count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n positions scans the other n - 1 values once; only a few counters are kept.' },
  },
  optimal: {
    name: 'Two Fenwick trees of value counts',
    idea: 'Values are at most n, so a Fenwick tree indexed by value can count "how many stored values are below v" in O(log n). Keep one tree for the values already passed (left) and one for the values still ahead (right): fill the right tree first, then sweep, moving each value from right to left.',
    watch: ['i', 'x', 'j', 'leftLess', 'rightLess', 'count', 'left', 'right'],
    pic(v, input, line) {
      const rightLines = [10, 11, 15, 16, 23, 24];
      const leftLines = [19, 20, 29, 30];
      const key = rightLines.includes(line) ? 'right' : leftLines.includes(line) ? 'left' : null;
      const tree = key === null ? null : v[key];
      if (Array.isArray(tree)) {
        const marks: Record<string, number> = {};
        const j = v['j'];
        if (typeof j === 'number' && j >= 1 && j < tree.length) marks[`${key ?? ''}[j]`] = j;
        return arrayViz(tree as number[], { marks, highlight: Object.values(marks), settled: [0] });
      }
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
      return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ nums, k }) {
  const n = nums.length;
  const left = new Array(n + 1).fill(0);
  const right = new Array(n + 1).fill(0);
  let j = 0;
  let leftLess = 0;
  let rightLess = 0;
  let count = 0;
  for (const x of nums) {
    for (j = x; j <= n; j += j & -j) {
      right[j] += 1;
    }
  }
  for (let i = 0; i < n; i++) {
    for (j = nums[i]; j <= n; j += j & -j) {
      right[j] -= 1;
    }
    leftLess = 0;
    for (j = nums[i] - 1; j > 0; j -= j & -j) {
      leftLess += left[j];
    }
    rightLess = 0;
    for (j = nums[i] - 1; j > 0; j -= j & -j) {
      rightLess += right[j];
    }
    if (leftLess >= k && rightLess >= k) {
      count += 1;
    }
    for (j = nums[i]; j <= n; j += j & -j) {
      left[j] += 1;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Reads the length n.', 'Values lie between 1 and n, so n is also the size of the value range.', 'nums.length, read once.', 'Compressing values first would be needed if they could exceed n.', 'Sizing a tree indexed by value.'),
      N(3, 'Creates the left Fenwick tree, all zero.', 'It will count the values already passed in the sweep.', 'n + 1 entries so values 1..n are valid indices; index 0 is unused.', 'A sorted list with binary search also counts smaller values but inserts in O(n).', 'Counting values seen so far by rank.'),
      N(4, 'Creates the right Fenwick tree, all zero.', 'It will count the values still ahead of the sweep.', 'Same size and layout as the left tree.', 'Computing "ahead" as total minus left minus self needs care with equal values.', 'Counting values not yet reached.'),
      N(5, 'Declares the Fenwick index j once.', 'All six Fenwick loops reuse it, and the panel can show it throughout.', 'Set to 0 now; each loop sets its own start.', 'Declaring a new j in every loop also works.', 'Loop variables declared up front.'),
      N(6, 'Declares leftLess, the smaller-on-the-left count.', 'Each position gets this number from the left tree.', 'Set to 0; reset for every position.', 'Storing the counts in an array for all positions takes O(n) more memory.', 'Holding a per-position result.'),
      N(7, 'Declares rightLess, the smaller-on-the-right count.', 'Each position gets this number from the right tree.', 'Set to 0; reset for every position.', 'A second pass from the right could fill an array of these instead.', 'Holding a per-position result.'),
      N(8, 'Starts the number of k-big positions at 0.', 'Positions are counted as they pass both tests.', 'A plain counter.', 'Nothing simpler counts them.', 'Counting items that meet a condition.'),
      N(9, 'Takes each value x to put into the right tree.', 'Before the sweep every value is still "ahead".', 'A for…of over nums.', 'Building the tree in O(n) from a frequency array is possible but less familiar.', 'Filling a Fenwick tree.'),
      N(10, 'Walks j up from x through the blocks that contain x.', 'Each block covering value x must count it.', 'j += j & -j jumps to the next covering block, up to n.', 'Updating every index from x to n would be O(n).', 'The update loop of every Fenwick tree.'),
      N(11, 'Adds one to the right tree\'s block j.', 'Value x is now counted in every block that covers it.', 'One more value sits inside this block now.', 'Nothing simpler records it.', 'Fenwick point update.'),
      N(14, 'Sweeps the positions left to right, i.', 'At each position the left tree holds exactly the values before it.', 'i runs over every index.', 'Sweeping from the right with the trees swapped works the same.', 'A sweep that moves items from one set to another.'),
      N(15, 'Walks j up from nums[i] to take it out of the right tree.', 'Position i is no longer ahead of itself, so its value must leave the right count.', 'The same update walk as filling, now with -1.', 'Leaving it in is harmless for this query (it is not smaller than itself), but the right tree would no longer mean "values ahead".', 'Moving an item out of a Fenwick-tracked set.'),
      N(16, 'Subtracts one from the right tree\'s block j.', 'The value at i is removed from every block that covers it.', 'One value fewer sits inside this block now.', 'Nothing simpler removes it.', 'Fenwick point update with a negative amount.'),
      N(18, 'Resets leftLess for this position.', 'The prefix sum is built fresh from the left tree.', 'Back to 0 before the walk.', 'Reusing the last value would add two positions\' counts.', 'Starting a Fenwick prefix sum.'),
      N(19, 'Walks j down from nums[i] - 1 in the left tree.', 'Values strictly below nums[i] are 1..nums[i] - 1, a prefix of the value range.', 'j -= j & -j drops the lowest set bit; blocks visited tile 1..nums[i] - 1.', 'Starting at nums[i] would count equal values, which do not count.', 'The query loop of every Fenwick tree.'),
      N(20, 'Adds block j of the left tree to leftLess.', 'Together the visited blocks count every earlier value below nums[i].', 'left[j] holds the count of earlier values in j\'s block.', 'Scanning the earlier values directly is the O(n) brute force.', 'Summing Fenwick blocks.'),
      N(22, 'Resets rightLess for this position.', 'The prefix sum is built fresh from the right tree.', 'Back to 0 before the walk.', 'Reusing the last value would add two positions\' counts.', 'Starting a Fenwick prefix sum.'),
      N(23, 'Walks j down from nums[i] - 1 in the right tree.', 'The same prefix of values, now among those still ahead.', 'The same query walk as for the left tree.', 'A single tree plus totals could give this by subtraction, with more care.', 'The query loop of every Fenwick tree.'),
      N(24, 'Adds block j of the right tree to rightLess.', 'Together the blocks count every later value below nums[i].', 'right[j] holds the count of later values in j\'s block.', 'Scanning the later values directly is the brute force.', 'Summing Fenwick blocks.'),
      N(26, 'Checks that both sides have at least k smaller values.', 'That is the definition of a k-big position.', 'Both thresholds must hold.', 'Checking only one side counts positions that fail the other.', 'Combining two thresholds.'),
      N(27, 'Counts position i as k-big.', 'It passed both side tests.', 'count grows by one.', 'Nothing simpler counts it.', 'Incrementing a tally.'),
      N(29, 'Walks j up from nums[i] in the left tree.', 'The value at i is now behind the sweep, so later positions must see it on their left.', 'The same update walk as before, on the left tree.', 'Adding it before the query would let it count itself as "left" — harmless here since it is not smaller, but out of order.', 'Moving an item into a Fenwick-tracked set.'),
      N(30, 'Adds one to the left tree\'s block j.', 'Every block covering nums[i] now counts it.', 'One more value sits inside this block now.', 'Nothing simpler records it.', 'Fenwick point update.'),
      N(33, 'Returns the number of k-big positions.', 'The sweep has tested every position.', 'count is between 0 and n.', 'Returning the list of positions would answer a different question.', 'The end of a sweep.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Every position does a constant number of Fenwick updates and queries, each O(log n); the two trees hold n + 1 counts each.' },
  },
  teaching: {
    statement: 'Given a list of numbers and a number k, call a position k-big when at least k positions before it hold a strictly smaller value and at least k positions after it also hold a strictly smaller value. Count the k-big positions.',
    inputFormat: 'nums: whole numbers, each from 1 to the length of the list. k: a whole number from 1 to the length of the list.',
    outputFormat: 'One number: how many positions are k-big (0 if none).',
    intuition: 'For each position you need two ranks: how many earlier values are smaller and how many later values are smaller. A sweep keeps "values behind me" and "values ahead of me" as two sets; a Fenwick tree over values answers "how many below v" in each set quickly.',
    bruteForce: 'For every position, scan left and right and count the smaller values: O(n²) time, O(1) memory.',
    optimal: 'Two Fenwick trees indexed by value: fill the right one with everything, then sweep, moving each value from right to left and querying both: O(n log n).',
    edgeCases: ['A single number cannot have k ≥ 1 smaller values on either side: the answer is 0.', 'The first k and the last k positions can never be k-big.', 'Equal values do not count as smaller.', 'An all-equal list has no k-big positions.'],
    mistakes: ['Counting equal values as smaller (querying up to nums[i] instead of nums[i] - 1).', 'Leaving the current value in the right tree, or adding it to the left tree before querying.', 'Requiring k smaller values in total instead of k on each side.'],
    hints: ['For one position, what two numbers decide whether it counts?', 'As you sweep left to right, which values move from "ahead" to "behind", and how can you count values below v in each group fast?'],
    interview: 'State the strict comparison and the "each side separately" rule. Give the O(n²) scan, then the Fenwick sweep; mention that values ≤ n means no coordinate compression is needed, and that merge sort or an ordered set are alternatives.',
  },
  examples: [
    { name: 'Two peaks in the middle', raw: { nums: '2, 1, 6, 3, 7, 5, 1, 4, 2', k: '2' }, why: 'Some middle positions have two smaller values on each side, others fall short on one side.' },
    { name: 'Single number', raw: { nums: '1', k: '1' }, why: 'The smallest input: nothing on either side, so the answer is 0.' },
    { name: 'Equal values do not count', raw: { nums: '3, 3, 3, 1, 3', k: '1' }, why: 'Only the 1 is smaller than the 3s; equal neighbours never count.' },
    { name: 'k = 1 on a valley', raw: { nums: '1, 4, 2, 5, 3', k: '1' }, why: 'With k = 1 a position only needs one smaller value on each side.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const nums = Array.from({ length: n }, () => randInt(rand, 1, n));
    const k = randInt(rand, 1, Math.max(1, Math.min(n, 3)));
    return { nums: nums.join(', '), k: S(k) };
  },
});
