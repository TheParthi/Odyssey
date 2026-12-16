import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the largest value that appears exactly once in nums, or -1 when every value repeats',
  'nums',
  'A plain function is enough; the question is a single pass of counting.',
  'Any "find the best item that is not duplicated" question, such as the highest score nobody else tied.',
);

export const largestUniqueNumber = problem<In, number>({
  id: 'largest-unique-number',
  title: 'Largest Unique Number',
  source: restCredit(547, 'Largest Unique Number', [
    page('TakeUForward practice page: "Largest Unique Number"', 'https://takeuforward.org/practice/dsa/largest-unique-number'),
    doocs(1133, 'Largest Unique Number'),
    leetcode('largest-unique-number', 1133, 'Largest Unique Number'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0547'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 50, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each 0–50. (The original allows up to 2000 numbers, each 0–1000; the small range keeps the counting table readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 0, hi: 50 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const once = nums.filter((x) => nums.indexOf(x) === nums.lastIndexOf(x));
    return once.length === 0 ? -1 : Math.max(...once);
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['cnt'])) {
      const marks: Record<string, number> = {};
      if (typeof v['v'] === 'number' && v['v'] >= 0) marks['v'] = v['v'];
      if (typeof v['x'] === 'number' && v['v'] === undefined) marks['x'] = v['x'];
      return arrayViz(v['cnt'] as number[], { marks, highlight: Object.values(marks) });
    }
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Count each value by rescanning',
    idea: 'For every entry, walk the whole list again and count how many times its value appears. A value seen exactly once is a candidate; keep the largest candidate. Simple, but n entries each rescanned means about n² comparisons.',
    watch: ['best', 'i', 'count', 'j'],
    listing: `function solve({ nums }) {
  let best = -1;
  for (let i = 0; i < nums.length; i++) {
    let count = 0;
    for (let j = 0; j < nums.length; j++) {
      if (nums[j] === nums[i]) {
        count++;
      }
    }
    if (count === 1 && nums[i] > best) {
      best = nums[i];
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at -1, the answer when nothing is unique.', 'If every value repeats, the problem wants -1, so that is the starting answer.', 'Every real value is at least 0, so any unique value beats -1.', 'Using null would need a separate check before returning.', 'A running maximum that starts at the "not found" answer.'),
      N(3, 'Picks the entry i whose value is being tested.', 'Every value might be the unique one, so each is tested in turn.', 'i walks every index from 0 to the last one.', 'Testing each distinct value once would save repeats but needs extra memory.', 'The outer loop of a check-every-item search.'),
      N(4, 'Resets the counter for this value to 0.', 'Each value gets its own fresh count of appearances.', 'A local variable created on every pass of the outer loop.', 'Keeping one counter outside the loop would mix counts of different values.', 'Counting something per candidate.'),
      N(5, 'Walks the whole list again with j.', 'Every position, including i itself, may hold the same value.', 'j runs from 0 to the last index.', 'Starting j at i + 1 would miss copies that come earlier in the list.', 'Counting occurrences by a full rescan.'),
      N(6, 'Checks whether position j holds the same value as position i.', 'Only equal values add to the count.', 'A strict equality test between two numbers.', 'A hash map would answer this for all values at once.', 'Matching items during a linear scan.'),
      N(7, 'Adds one to the count of this value.', 'Another copy of nums[i] was found.', 'The ++ operator increases count by one.', 'Stopping once count reaches 2 would be a valid early exit.', 'Tallying matches.'),
      N(10, 'Checks that the value appears exactly once and beats the best so far.', 'Only unique values qualify, and only a larger one improves the answer.', 'Both parts must be true; && stops early when count is not 1.', 'Collecting all unique values first and taking the max also works.', 'Filtering and maximising in one test.'),
      N(11, 'Records this value as the new best.', 'It is the largest unique value seen so far.', 'A plain assignment of nums[i] into best.', 'Math.max(best, nums[i]) would do the same inside the count check.', 'Updating a running maximum.'),
      N(14, 'Returns the largest unique value, or -1.', 'Every entry has been tested.', 'best still holds -1 if no value was unique.', 'Returning the index instead would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n entries triggers a full rescan of n entries; only a few counters are kept.' },
  },
  optimal: {
    name: 'Counting table, then scan values from the top down',
    idea: 'Count every value in a table indexed by the value itself. Then walk the table from the largest value down to 0; the first value whose count is exactly 1 is the largest unique number.',
    watch: ['top', 'cnt', 'x', 'v'],
    listing: `function solve({ nums }) {
  const top = Math.max(...nums);
  const cnt = new Array(top + 1).fill(0);
  for (const x of nums) {
    cnt[x]++;
  }
  for (let v = top; v >= 0; v--) {
    if (cnt[v] === 1) {
      return v;
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Finds the largest value in the list, top.', 'The counting table only needs slots from 0 up to the largest value.', 'Math.max with the spread operator reads every entry once.', 'A fixed table of 1001 slots (the original limit) works too but is mostly empty here.', 'Sizing a counting table from the data.'),
      N(3, 'Creates the counting table cnt, all zeros.', 'cnt[v] will hold how many times value v appears.', 'An array of top + 1 slots, filled with 0.', 'A Map would work for any range of values, at a small cost per lookup.', 'Counting when values are small whole numbers.'),
      N(4, 'Takes each value x from the list.', 'Every entry must be counted once.', 'for…of walks nums in order.', 'An index loop works the same; the index is not needed.', 'One pass that builds a frequency table.'),
      N(5, 'Adds one to the count for x.', 'This records one more appearance of x.', 'The slot cnt[x] is used directly, no searching.', 'A Map would need get and set with a default of 0.', 'Updating a frequency table.'),
      N(7, 'Walks the values from top down to 0.', 'Going from the largest value down means the first unique one found is the answer.', 'v starts at top and decreases by one each pass.', 'Walking upward would need to keep the last unique value seen instead.', 'Reverse traversal to stop at the first hit.'),
      N(8, 'Checks whether value v appears exactly once.', 'Unique means a count of exactly one; zero means the value is absent.', 'A single table lookup and comparison.', 'Testing cnt[v] > 0 would also accept repeated values.', 'Reading a frequency table.'),
      N(9, 'Returns v, the largest unique value.', 'No larger value was unique, since they were checked first.', 'The loop stops right here.', 'Continuing the loop would only find smaller unique values.', 'An early exit from a top-down search.'),
      N(12, 'Returns -1 because no value appears exactly once.', 'The whole table was checked without finding a count of 1.', 'Reached only after the loop runs out.', 'Throwing an error would break the stated contract.', 'The "not found" answer of a search.'),
    ],
    complexity: { time: 'O(n + M)', space: 'O(M)', reason: 'One pass counts the n values; one pass walks the M + 1 table slots, where M is the largest value. The table holds M + 1 counts.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers. Some values may appear several times. Return the largest value that appears exactly once in the list. If every value appears two or more times, return -1.',
    inputFormat: 'nums: a list of whole numbers from 0 upward, at least one of them.',
    outputFormat: 'One whole number: the largest value that occurs exactly once, or -1 when there is none.',
    intuition: 'The question is really about counts: first learn how often each value occurs, then look at the values from biggest to smallest and stop at the first one that occurs once.',
    bruteForce: 'For each entry, rescan the whole list to count its copies, and keep the largest value whose count is 1: O(n²) time, O(1) extra memory.',
    optimal: 'Build a counting table in one pass, then scan it from the largest value downward and return the first value with count 1: O(n + M) time and O(M) memory.',
    edgeCases: ['A single number → it is unique, so it is the answer.', 'Every value repeated → -1.', '0 can be the answer when it is the only unique value.', 'The largest value may repeat while a smaller one is unique.'],
    mistakes: ['Returning the largest value without checking that it is unique.', 'Treating "appears at most once in a row" as unique; copies can be far apart.', 'Scanning the table upward and returning the first unique value, which is the smallest.'],
    hints: ['What do you need to know about each value before deciding whether it can be the answer?', 'If you look at values from the largest down, when can you stop?'],
    interview: 'Confirm the value range first: small values allow a plain counting array, large ones call for a hash map. Then mention the O(n²) rescan, the count-then-scan solution, and that sorting descending and checking neighbours is another O(n log n) option.',
  },
  examples: [
    { name: 'Largest value repeats', raw: { nums: '12, 40, 7, 40, 19, 7, 3' }, why: '40 and 7 appear twice; among the rest (12, 19, 3) the largest is 19.' },
    { name: 'Every value repeats', raw: { nums: '6, 2, 6, 2, 2' }, why: 'No value occurs exactly once, so the answer is -1.' },
    { name: 'A single number', raw: { nums: '27' }, why: 'The smallest input: the only value is unique.' },
    { name: 'Zero is the answer', raw: { nums: '5, 0, 5, 9, 9' }, why: 'Only 0 is unique, so the top-down scan walks all the way to 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 6 : 50;
    const nums = Array.from({ length: n }, () => randInt(rand, 0, hi));
    return { nums: nums.join(', ') };
  },
});
