import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly threshold: number[];
}

const header = solveNote(
  'returns the largest total that can be collected when an index may only be taken once the step number has reached its threshold',
  'nums and threshold',
  'A plain function is enough; the two arrays are the whole input.',
  'Scheduling with release times: a task becomes available at some round and one task is done per round.',
);

const MAX = 7;

/** Tries every order of picks (depth-first), independent of the listings. */
function bestByAllOrders(nums: number[], threshold: number[]): number {
  const used = nums.map(() => false);
  const go = (step: number): number => {
    let best = 0;
    nums.forEach((x, i) => {
      if (used[i] === true || (threshold[i] ?? Infinity) > step) return;
      used[i] = true;
      best = Math.max(best, x + go(step + 1));
      used[i] = false;
    });
    return best;
  };
  return go(1);
}

export const maximumTotalSumWithThresholdConstraints = problem<In, number>({
  id: 'maximum-total-sum-with-threshold-constraints',
  title: 'Maximum Total Sum with Threshold Constraints',
  source: restCredit(1094, 'Maximum Total Sum with Threshold Constraints', [tufPage('maximum-total-sum-with-threshold-constraints', 'Maximum Total Sum with Threshold Constraints')]),
  family: 'greedy',
  catalogueIds: ['t1094'],
  fields: [
    { name: 'nums', label: 'Values nums', hint: `1 to ${S(MAX)} whole numbers from 1 to 1000, separated by commas.` },
    { name: 'threshold', label: 'Thresholds', hint: 'Same count as nums; each a whole number from 1 to that count.' },
  ],
  limits: `1–${S(MAX)} entries; values 1–1000; each threshold from 1 to n. (The original allows n up to 100,000 and values up to 10^9, so the total needs 64-bit integers.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: 1, hi: 1000 });
    if (!a.ok) return a;
    const t = intList(raw['threshold'], 'threshold', { min: 1, max: MAX, lo: 1, hi: MAX });
    if (!t.ok) return t;
    if (t.input.length !== a.input.length) return err('threshold', `threshold has ${S(t.input.length)} numbers but nums has ${S(a.input.length)}; they must match.`);
    const bad = t.input.find((x) => x > a.input.length);
    if (bad !== undefined) return err('threshold', `${S(bad)} is larger than n = ${S(a.input.length)}; each threshold must be from 1 to n.`);
    return { ok: true, input: { nums: a.input, threshold: t.input } };
  },
  oracle({ nums, threshold }) {
    return bestByAllOrders(nums, threshold);
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['pick'] === 'number' && v['pick'] >= 0) marks['pick'] = v['pick'];
    const used = Array.isArray(v['used']) ? (v['used'] as boolean[]).flatMap((u, k) => (u ? [k] : [])) : [];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled: used });
  },
  brute: {
    name: 'Simulate the steps, taking the largest available value',
    idea: 'Play the process exactly as described: at each step scan all unused indices whose threshold is at most the step, take the largest value, and move to the next step; stop when nothing is available. Each step scans the whole array, so n steps cost O(n²).',
    watch: ['step', 'i', 'pick', 'total', 'used'],
    listing: `function solve({ nums, threshold }) {
  const used = new Array(nums.length).fill(false);
  let total = 0;
  let step = 1;
  while (true) {
    let pick = -1;
    for (let i = 0; i < nums.length; i++) {
      if (!used[i] && threshold[i] <= step && (pick === -1 || nums[i] > nums[pick])) {
        pick = i;
      }
    }
    if (pick === -1) {
      return total;
    }
    used[pick] = true;
    total += nums[pick];
    step++;
  }
}`,
    notes: [
      header,
      N(2, 'Creates used, marking the indices already taken.', 'Each index may be taken at most once.', 'One false per index.', 'Removing taken entries from a list costs O(n) per removal.', 'Tracking consumed items.'),
      N(3, 'Starts the collected total at 0.', 'Nothing has been taken yet.', 'Values are added as they are taken.', 'Nothing simpler.', 'Keeping a running sum.'),
      N(4, 'Starts the step counter at 1.', 'The process begins at step 1, so only thresholds of 1 are open at first.', 'step grows by one after every pick.', 'Counting from 0 would shift every threshold comparison.', 'Simulating rounds.'),
      N(5, 'Runs one step per pass until nothing can be taken.', 'The process has no fixed length; it ends when no index is available.', 'The return inside is the only exit.', 'A for loop up to n steps also works, since at most n picks happen.', 'Simulating a process until it stops.'),
      N(6, 'Resets pick to -1, meaning "nothing chosen yet".', 'Each step chooses afresh.', '-1 is not an index.', 'Starting at index 0 would need a separate availability check.', 'Running maximum with a sentinel.'),
      N(7, 'Scans every index, i.', 'The best available value could be anywhere.', 'i runs over all n indices each step.', 'A max-heap of available values avoids rescanning.', 'Selecting a maximum under conditions.'),
      N(8, 'Checks that i is unused, already open, and bigger than the current pick.', 'Only open, unused indices may be taken, and the largest is the natural greedy choice.', 'Three conditions joined by &&; pick === -1 lets the first candidate in.', 'Any available index would give the same final total, as the optimal approach shows.', 'Filtering and maximising in one test.'),
      N(9, 'Chooses i as the pick so far.', 'It is the largest available value seen in this scan.', 'pick now holds its index.', 'Storing the value too saves a lookup.', 'Updating a running maximum.'),
      N(12, 'Checks whether nothing was available.', 'Then the process stops at this step.', 'pick stayed -1 through the scan.', 'Counting available indices would show the same.', 'Detecting the end of a process.'),
      N(13, 'Returns the collected total.', 'No more picks are possible.', 'total holds the sum of every value taken.', 'Returning step - 1 would give the number of picks instead.', 'The end of the simulation.'),
      N(15, 'Marks the chosen index as used.', 'It cannot be taken again.', 'used[pick] = true.', 'Setting its value to 0 would also stop reuse but changes the data.', 'Consuming an item.'),
      N(16, 'Adds the chosen value to the total.', 'Taking an index collects its value.', 'total += nums[pick].', 'Nothing simpler.', 'Keeping a running sum.'),
      N(17, 'Moves to the next step.', 'Each pick uses up one step, and higher steps open more indices.', 'step grows by one.', 'Nothing simpler.', 'Advancing a round counter.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to n steps, each scanning all n indices; the used array takes O(n). A max-heap makes it O(n log n).' },
  },
  optimal: {
    name: 'Count thresholds to find where the process stops',
    idea: 'The number of picks does not depend on which index is chosen: at step s, exactly s - 1 indices are used, and s is reachable while at least s indices have threshold <= s. So find the first step where fewer than step indices are open; every index with threshold up to that step has been taken, in any order. Sum those.',
    watch: ['n', 'count', 'i', 'open', 'stop', 'total'],
    pic(v, input) {
      if (typeof v['total'] === 'number') {
        const stop = typeof v['stop'] === 'number' ? v['stop'] : 0;
        const marks: Record<string, number> = {};
        if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
        const taken = input.threshold.flatMap((t, k) => (t <= stop ? [k] : []));
        return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled: taken });
      }
      const count = Array.isArray(v['count']) ? (v['count'] as number[]) : [];
      const marks: Record<string, number> = {};
      if (typeof v['stop'] === 'number' && v['stop'] < count.length) marks['stop'] = v['stop'];
      return arrayViz(count.length > 0 ? count : input.threshold, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ nums, threshold }) {
  const n = nums.length;
  const count = new Array(n + 2).fill(0);
  for (let i = 0; i < n; i++) {
    count[threshold[i]]++;
  }
  let open = 0;
  let stop = 1;
  while (stop <= n) {
    open += count[stop];
    if (open < stop) {
      break;
    }
    stop++;
  }
  let total = 0;
  for (let i = 0; i < n; i++) {
    if (threshold[i] <= stop) {
      total += nums[i];
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Reads the number of indices, n.', 'Thresholds and steps both run from 1 to about n.', 'nums.length, the array size.', 'Using nums.length everywhere is the same, only longer.', 'Naming a size used several times.'),
      N(3, 'Creates count, how many indices have each threshold.', 'Only how many indices open at each step matters for when the process stops.', 'Slots 0 to n + 1, all 0; thresholds are from 1 to n.', 'Sorting the thresholds gives the same information in O(n log n).', 'Counting sort style bucketing.'),
      N(4, 'Visits every index once, i.', 'Each threshold is counted once.', 'i runs from 0 to n - 1.', 'Nothing simpler.', 'Building a frequency table.'),
      N(5, 'Adds one to the bucket of this index\'s threshold.', 'count[t] ends up as the number of indices that open at step t.', 'Thresholds are small whole numbers, so they index the array directly.', 'A Map works for large or sparse thresholds.', 'Building a frequency table.'),
      N(7, 'Starts open, the number of indices with threshold up to the current step, at 0.', 'The process can reach step s only if at least s indices are open by then.', 'It grows by count[stop] as stop rises.', 'A prefix-sum array stores every value; one running number is enough.', 'A running prefix sum.'),
      N(8, 'Starts stop, the candidate stopping step, at 1.', 'The first step is 1.', 'stop rises until the process cannot continue.', 'Nothing simpler.', 'Searching for the first failing step.'),
      N(9, 'Checks steps 1 to n in order.', 'There are only n picks possible, so the process ends by step n + 1.', 'If no break happens, stop ends at n + 1 and every index is taken.', 'A binary search does not fit, since the open-count test is not monotone in general; a linear scan is simplest.', 'Scanning for a stopping point.'),
      N(10, 'Adds the indices that open at this step.', 'open becomes the number of indices with threshold <= stop.', 'open += count[stop].', 'Recounting from scratch each step would be O(n²).', 'Updating a prefix sum.'),
      N(11, 'Checks whether fewer than stop indices are open.', 'stop - 1 indices are already used; if only that many exist, nothing is left to take.', 'open < stop means open = stop - 1, since earlier steps all succeeded.', 'Checking open - (stop - 1) === 0 says the same.', 'Detecting the step where the process halts.'),
      N(12, 'Stops the scan: the process halts at this step.', 'Every open index has been taken by now.', 'break leaves the while loop with stop at the halting step.', 'Returning here would need the sum computed already.', 'Ending a search at the first failure.'),
      N(14, 'Moves to the next step.', 'This step succeeded, so the process reaches the next one.', 'stop grows by one.', 'Nothing simpler.', 'Advancing a scan.'),
      N(16, 'Starts the answer total at 0.', 'The answer is the sum of every index taken.', 'Filled by the loop below.', 'Summing inside the first loop would need stop already known.', 'Keeping a running sum.'),
      N(17, 'Visits every index again, i.', 'Each index is either taken (threshold <= stop) or never opens in time.', 'i runs from 0 to n - 1.', 'Grouping values by threshold first would allow summing whole buckets.', 'Summing only selected items.'),
      N(18, 'Checks whether this index had opened by the halting step.', 'At the halting step every open index is already used, so these are exactly the taken ones.', 'threshold[i] <= stop.', 'Using < stop would wrongly drop indices that opened at the halting step itself.', 'Selecting the taken items.'),
      N(19, 'Adds its value to the total.', 'This index was taken at some step, whatever the order.', 'total += nums[i].', 'Nothing simpler.', 'Keeping a running sum.'),
      N(22, 'Returns the total.', 'It is the same for every valid order, so it is also the maximum.', 'The sum of all taken values.', 'Returning the count of picks would answer a different question.', 'The end of a counting argument.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass to bucket the thresholds, at most n checks to find the halting step, one pass to sum; the count array takes O(n).' },
  },
  teaching: {
    statement: 'You have two arrays of the same length n: values nums and thresholds threshold. Start at step 1 with a total of 0. At each step you may take any index not taken before whose threshold is at most the current step number; add its value to the total and go to the next step. If no index can be taken, the process ends. Return the largest total you can end with.',
    inputFormat: 'nums: n positive whole numbers. threshold: n whole numbers, each from 1 to n.',
    outputFormat: 'One number: the largest reachable total.',
    intuition: 'Once an index opens it stays open, and every step takes exactly one index. So how long the process runs depends only on how many indices open by each step, never on which ones you take. When it stops, every index that had opened is already taken. The total is fixed by the thresholds alone.',
    bruteForce: 'Simulate the process, scanning for the largest open value each step: O(n²). Trying every order (as a check) is exponential and gives the same answer.',
    optimal: 'Count how many indices open at each step, find the first step s where fewer than s are open, and sum every value with threshold <= s: O(n).',
    edgeCases: ['No threshold equals 1 → nothing can be taken at step 1 and the answer is 0.', 'n = 1 with threshold 1 → the single value.', 'All thresholds 1 → every value is taken.', 'The process can halt in the middle, leaving large values with high thresholds untaken.'],
    mistakes: ['Forgetting that the process ends for good: an index that opens after the halting step is never taken.', 'Starting the step at 0 instead of 1.', 'Comparing threshold < step instead of <= step.'],
    hints: ['After k picks, which step are you on?', 'If an index is open at step s, is it still open at step s + 1?', 'When the process stops, is any open index left untaken?'],
    interview: 'Clarify that the step increases after each pick and that thresholds never close. A max-heap greedy is a fine first answer; then show the order does not matter and reduce it to counting. Mention 64-bit totals for values up to 10^9.',
  },
  examples: [
    { name: 'Process halts early', raw: { nums: '5, 8, 3, 7, 2', threshold: '1, 1, 4, 5, 5' }, why: 'Two indices open at step 1, but at step 3 still only two are open, so the process stops: 8 + 5 = 13, and 3, 7, 2 are never taken.' },
    { name: 'Nothing opens at step 1', raw: { nums: '3, 4', threshold: '2, 2' }, why: 'No threshold is 1, so the answer is 0.' },
    { name: 'Single index', raw: { nums: '7', threshold: '1' }, why: 'The smallest input: the one value is taken at step 1.' },
    { name: 'Everything gets taken', raw: { nums: '4, 9, 2, 6, 1', threshold: '1, 2, 2, 5, 3' }, why: 'Enough indices open at every step, so all five values are collected: 22.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const nums = Array.from({ length: n }, () => randInt(rand, 1, rand() < 0.5 ? 20 : 1000));
    const threshold = Array.from({ length: n }, () => randInt(rand, 1, rand() < 0.6 ? Math.min(n, 3) : n));
    return { nums: nums.join(', '), threshold: threshold.join(', ') };
  },
});
