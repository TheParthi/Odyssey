import type { Parsed } from '../../../types.js';
import { N, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, S } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns true when the sorted list can be split into strictly increasing subsequences that are each at least k long',
  'nums (sorted, smallest first) and k',
  'A plain function; the list is only read, never changed.',
  'Splitting items into teams or batches where no team may hold two equal items.',
);

function canSplit(nums: number[], k: number): boolean {
  const groups: number[][] = [];
  const place = (idx: number): boolean => {
    if (idx === nums.length) return groups.every((g) => g.length >= k);
    const x = nums[idx] ?? 0;
    for (const g of groups) {
      if ((g[g.length - 1] ?? 0) < x) {
        g.push(x);
        if (place(idx + 1)) return true;
        g.pop();
      }
    }
    groups.push([x]);
    const ok = place(idx + 1);
    groups.pop();
    return ok;
  };
  return place(0);
}

export const divideArrayIntoIncreasingSequences = problem<In, boolean>({
  id: 'divide-array-into-increasing-sequences',
  title: 'Divide Array Into Increasing Sequences',
  source: restCredit(479, 'Divide Array Into Increasing Sequences', [
    tufPage('divide-array-into-increasing-sequences', 'Divide Array Into Increasing Sequences'),
    doocs(1121, 'Divide Array Into Increasing Sequences'),
    leetcode('divide-array-into-increasing-sequences', 1121, 'Divide Array Into Increasing Sequences'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0479'],
  fields: [
    { name: 'nums', label: 'Sorted numbers', hint: 'Whole numbers from 1 to 20 in non-decreasing order, separated by commas. 1 to 8 of them.' },
    { name: 'k', label: 'Minimum length k', hint: 'A whole number from 1 to the number of values.' },
  ],
  limits: '1–8 numbers, each 1–20, sorted smallest first; k from 1 to the count. (The original allows 10^5 numbers up to 10^5.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 1, hi: 20 });
    if (!a.ok) return a;
    for (let i = 1; i < a.input.length; i++) {
      if ((a.input[i] ?? 0) < (a.input[i - 1] ?? 0)) return err('nums', `The numbers must be in non-decreasing order; ${String(a.input[i])} comes after ${String(a.input[i - 1])}.`);
    }
    const k = intValue(raw['k'], 'k', 1, a.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle: ({ nums, k }) => canSplit(nums, k),
  format: (o) => (o ? 'true' : 'false'),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Count each value by scanning',
    idea: 'Equal values can never share an increasing subsequence, so the most frequent value needs that many separate subsequences, each at least k long. For every entry count its copies with a full scan, keep the largest count, then check count × k against n.',
    watch: ['i', 'j', 'count', 'most'],
    listing: `function solve({ nums, k }) {
  let most = 0;
  let i = 0;
  let j = 0;
  let count = 0;
  for (i = 0; i < nums.length; i++) {
    count = 0;
    for (j = 0; j < nums.length; j++) {
      if (nums[j] === nums[i]) count++;
    }
    most = Math.max(most, count);
  }
  return most * k <= nums.length;
}`,
    notes: [
      header,
      N(2, 'Starts most, the highest number of copies of one value, at 0.', 'That count decides how many subsequences are needed.', 'Any real count is at least 1, so it replaces 0.', 'Starting at 1 also works because the list is never empty.', 'A running maximum.'),
      N(3, 'Declares i, the entry whose copies are counted.', 'Declaring it outside the loop keeps it visible in every step.', 'The outer for loop sets it.', 'A let in the for header would hide it between passes.', 'Loop counters shown in a trace.'),
      N(4, 'Declares j, the entry compared with entry i.', 'Declaring it once keeps it visible in the trace.', 'The inner for loop sets it.', 'A let in the inner header hides it between passes.', 'Loop counters shown in a trace.'),
      N(5, 'Declares count, the copies of nums[i] found so far.', 'Each entry gets its own fresh count.', 'Reset to 0 before each scan.', 'A map from value to count would avoid rescanning.', 'Counting with a nested scan.'),
      N(6, 'Picks each entry i in turn.', 'Every value could be the most frequent one.', 'i runs over all indices, repeats included.', 'Skipping repeats would save work but needs extra checks.', 'The outer loop of a pairwise count.'),
      N(7, 'Resets the count for entry i.', 'Counts from the previous entry must not carry over.', 'A plain assignment of 0.', 'Declaring count inside the loop would do the same.', 'Resetting an accumulator.'),
      N(8, 'Scans the whole list with j.', 'Every copy of nums[i], wherever it is, must be counted.', 'j runs over all indices, including i itself.', 'Since the list is sorted, scanning only the neighbours would be enough; this version does not use that.', 'A full scan per item: the O(n²) counting pattern.'),
      N(9, 'Counts entry j when it equals entry i.', 'Copies of the same value can never go in the same increasing subsequence.', 'count grows by one on a match; i matches itself, so the count is at least 1.', 'Using < instead would count something else entirely.', 'Counting matches in a scan.'),
      N(11, 'Keeps the largest count seen.', 'The most frequent value is the one that forces the most subsequences.', 'Math.max of the old best and this count.', 'An if with an assignment does the same.', 'Updating a running maximum.'),
      N(13, 'Answers whether most subsequences of length k fit in n numbers.', 'Each of the most subsequences needs k numbers, and most × k ≤ n is also enough: deal the sorted list round-robin into most piles.', 'One multiplication and one comparison.', 'Dividing n by k would need care with rounding.', 'Turning a counting bound into a yes/no answer.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n entries is compared with all n entries; only a few counters are stored.' },
  },
  optimal: {
    name: 'One pass over runs of equal values',
    idea: 'The list is sorted, so copies of a value sit next to each other. Walk once, measuring the current run of equal values and keeping the longest run; the answer is longest × k ≤ n.',
    watch: ['i', 'run', 'most'],
    listing: `function solve({ nums, k }) {
  let most = 0;
  let run = 0;
  let i = 0;
  for (i = 0; i < nums.length; i++) {
    if (i > 0 && nums[i] === nums[i - 1]) {
      run++;
    } else {
      run = 1;
    }
    most = Math.max(most, run);
  }
  return most * k <= nums.length;
}`,
    notes: [
      header,
      N(2, 'Starts most, the longest run of one value, at 0.', 'The longest run is the most frequent value, which sets the number of subsequences.', 'Any run is at least 1, so it replaces 0.', 'Starting at 1 works too, since the list is never empty.', 'A running maximum.'),
      N(3, 'Starts run, the length of the current block of equal values, at 0.', 'The first entry will start the first block.', 'A counter reset at each new value.', 'Storing the start index of the block and subtracting works as well.', 'Run-length counting.'),
      N(4, 'Declares i, the entry being read.', 'Declaring it outside the loop keeps it visible in every step.', 'The for loop sets it.', 'A let in the for header would hide it between passes.', 'Loop counters shown in a trace.'),
      N(5, 'Reads every entry once, left to right.', 'Sorted order puts all copies of a value in one block.', 'i runs from 0 to the last index.', 'Counting with a map would not need the sort, at O(n) extra memory.', 'A single sweep over a sorted list.'),
      N(6, 'Checks whether entry i repeats the entry before it.', 'Then it extends the current block of equal values.', 'i > 0 guards the first entry, which has nothing before it.', 'Comparing with the next entry instead would need a guard at the end.', 'Detecting the boundary between runs.'),
      N(7, 'Extends the current run by one.', 'One more copy of the same value has been seen.', 'run grows by one.', 'Recounting the block from its start would cost more.', 'Growing a run of equal neighbours.'),
      N(9, 'Starts a new run of length 1.', 'A new value begins here.', 'run is set to 1 for this entry.', 'Setting it to 0 would undercount every block by one.', 'Starting a fresh run.'),
      N(11, 'Keeps the longest run seen.', 'The most copies of any one value is the number that matters.', 'Math.max of the old best and the current run.', 'Updating only when a run ends needs a final update after the loop.', 'Updating a running maximum.'),
      N(13, 'Answers whether that many subsequences of length k fit in n numbers.', 'Each copy of the commonest value needs its own subsequence of at least k numbers; and if they fit, dealing the sorted list round-robin builds them.', 'One multiplication and one comparison.', 'Dividing n by most and comparing with k would need rounding care.', 'Turning a counting bound into a yes/no answer.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the n numbers with three counters; nothing else is stored.' },
  },
  teaching: {
    statement: 'You get a list of whole numbers sorted from smallest to largest (repeats allowed) and a number k. Can the whole list be split into one or more groups, each taken in list order, so that every group is strictly increasing and has at least k numbers? Each number goes into exactly one group.',
    inputFormat: 'nums: whole numbers in non-decreasing order. k: the smallest allowed group size (1 to the length of nums).',
    outputFormat: 'true if such a split exists, false if it does not.',
    intuition: 'Two equal numbers can never share a group. So if some value appears m times you need at least m groups, and m groups of size k need m × k numbers. That is also enough: deal the sorted list into m piles in turn (1st, 2nd, …, m-th, 1st again …); equal values land in different piles and every pile gets at least floor(n / m) ≥ k numbers.',
    bruteForce: 'Count every entry\'s copies with a full scan, take the largest count m and check m × k ≤ n: O(n²).',
    optimal: 'Because the list is sorted, the copies of each value form one block. One pass finds the longest block m; answer m × k ≤ n. O(n) time, O(1) memory.',
    edgeCases: ['k = 1: every list works (each number can be its own group).', 'One number: true.', 'All numbers equal and k ≥ 2: false.', 'All numbers different: one group holding everything, so true whenever k ≤ n.'],
    mistakes: ['Allowing equal numbers in one group: the groups must be strictly increasing.', 'Trying to build the groups greedily one by one, which is slower and easy to get wrong.', 'Comparing m × k < n instead of ≤ n.'],
    hints: ['What can two equal numbers never do?', 'If a value appears m times, how many groups do you need at least, and how many numbers do they use?'],
    interview: 'State the lower bound (the most frequent value forces that many groups), then prove it is enough with round-robin dealing. Mention that the sort makes counting a single pass.',
  },
  examples: [
    { name: 'Exactly enough', raw: { nums: '1, 1, 2, 3, 3, 4, 5, 6', k: '4' }, why: 'Two values appear twice, so 2 groups of 4 are needed and 8 numbers is just enough: true.' },
    { name: 'Too many copies', raw: { nums: '2, 2, 2, 5, 7, 9', k: '3' }, why: 'Three 2s force three groups of at least 3, which needs 9 numbers but only 6 exist: false.' },
    { name: 'Smallest case', raw: { nums: '4', k: '1' }, why: 'k = 1 and a single number: one group of one, true.' },
    { name: 'All different', raw: { nums: '3, 6, 8, 11, 15', k: '5' }, why: 'No repeats: one group with all five numbers meets k = 5.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const top = rand() < 0.5 ? 4 : 20;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, top)).sort((a, b) => a - b);
    return { nums: nums.join(', '), k: S(randInt(rand, 1, n)) };
  },
});
