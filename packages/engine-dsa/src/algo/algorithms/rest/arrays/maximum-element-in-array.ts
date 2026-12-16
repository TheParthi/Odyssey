import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the largest value in nums',
  'nums',
  'A plain function is enough: the list is only read and one number comes back.',
  'Any "highest so far" question: top score, peak temperature, largest order.',
);

export const maximumElementInArray = problem<In, number>({
  id: 'maximum-element-in-array',
  title: 'Maximum Element in Array',
  source: restCredit(1224, 'Maximum Element in Array', [tufPage('array-processing-1', 'Maximum Element in Array')]),
  family: 'array',
  catalogueIds: ['t1224'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -100 to 100, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each -100 to 100. (The original allows up to 100 numbers; ten keep the all-pairs version readable step by step.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -100, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    return [...nums].sort((a, b) => b - a)[0] ?? 0;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Test each value against all the others',
    idea: 'A value is the maximum if no other value is bigger. So for each entry, compare it with every entry and remember it if nothing beats it. Correct, but about n² comparisons for a job that needs only n.',
    watch: ['answer', 'i', 'beaten', 'j'],
    listing: `function solve({ nums }) {
  let answer = nums[0];
  for (let i = 0; i < nums.length; i++) {
    let beaten = false;
    for (let j = 0; j < nums.length; j++) {
      if (nums[j] > nums[i]) {
        beaten = true;
      }
    }
    if (!beaten) {
      answer = nums[i];
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Gives answer a starting value from the list.', 'The variable needs a real list value; the loop below always overwrites it with the true maximum.', 'nums[0] exists because the list has at least one number.', 'Starting at 0 would be wrong to return if every number were negative.', 'Initialising a result with a value from the data.'),
      N(3, 'Picks the candidate nums[i] to test.', 'Any entry might be the maximum, so each one is tested.', 'i runs over every index from 0 to the end.', 'Stopping at the first unbeaten value would also be correct and slightly faster.', 'The outer loop of a check-every-candidate search.'),
      N(4, 'Assumes the candidate is not beaten yet.', 'It stays the maximum unless some entry proves bigger.', 'A fresh flag for each candidate.', 'Counting how many entries beat it would do more work than needed.', 'A flag reset per candidate.'),
      N(5, 'Compares the candidate with each entry nums[j].', 'Only a full comparison proves nothing is bigger.', 'j runs over every index, including i itself, which can never beat itself.', 'Skipping j === i saves one comparison and adds a condition.', 'The inner loop of an all-pairs comparison.'),
      N(6, 'Checks whether nums[j] is bigger than the candidate.', 'One bigger entry is enough to rule the candidate out.', 'Strictly greater, so equal values do not rule each other out.', 'Using >= would rule out every value when the maximum appears twice.', 'Testing a candidate against one rival.'),
      N(7, 'Marks the candidate as beaten.', 'A bigger value exists, so this candidate is not the maximum.', 'beaten becomes true and stays true for this candidate.', 'A break here would skip the remaining comparisons safely.', 'Recording a failed test.'),
      N(10, 'Checks whether the candidate survived every comparison.', 'Nothing in the list is bigger, so it is the maximum.', '!beaten is true only when line 7 never ran for this i.', 'Comparing beaten === false is the same test written longer.', 'Acting on the result of a full check.'),
      N(11, 'Stores the unbeaten value as the answer.', 'Every unbeaten value equals the maximum, so storing any of them is correct.', 'A plain assignment of nums[i].', 'Returning at once would also work and end the search earlier.', 'Recording a confirmed answer.'),
      N(14, 'Returns the maximum value.', 'Every candidate has been tested, and an unbeaten one always exists.', 'answer holds a value nothing in the list exceeds.', 'Returning its index would answer a different question.', 'The end of a check-every-candidate search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n candidates is compared with all n entries; only a flag and the answer are stored.' },
  },
  optimal: {
    name: 'One pass with a running maximum',
    idea: 'Keep the biggest value seen so far, starting from the first entry, and replace it whenever a bigger one appears. Each value is looked at once: O(n). With at most 100 numbers both versions are instant, but this is the one to write.',
    watch: ['best', 'i'],
    listing: `function solve({ nums }) {
  let best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] > best) {
      best = nums[i];
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at the first value.', 'The first value is the largest of a one-item prefix, and it works for negative lists.', 'nums[0] exists because the list has at least one number.', 'Starting at 0 or -Infinity needs care: 0 is wrong for all-negative lists.', 'Seeding a running maximum with real data.'),
      N(3, 'Visits every value after the first, i.', 'Each later value might be bigger than the best so far.', 'i starts at 1, because index 0 is already in best.', 'Starting at 0 is also correct, with one wasted comparison.', 'A single scan keeping a running result.'),
      N(4, 'Checks whether nums[i] beats the best so far.', 'Only a bigger value changes the answer.', 'Strictly greater; an equal value would change nothing.', 'Math.max(best, nums[i]) does the same without the if.', 'Comparing against a running maximum.'),
      N(5, 'Makes nums[i] the new best.', 'It is the largest value in the prefix read so far.', 'A plain assignment over the old best.', 'Storing i as well would also give the position of the maximum.', 'Updating a running maximum.'),
      N(8, 'Returns the largest value.', 'After the scan, best is the maximum of the whole list.', 'With a single value the loop never ran and best is that value.', 'Math.max(...nums) gives the same answer in one call.', 'The end of a running-maximum scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each value is compared once with the running best; only best and the index are stored.' },
  },
  teaching: {
    statement: 'Given a list of whole numbers (negative values allowed), return the largest value in it.',
    inputFormat: 'nums: a list of whole numbers, at least one.',
    outputFormat: 'One number: the largest value.',
    intuition: 'The maximum of a list is the maximum of "the best so far" and the next value. Carry the best so far from left to right and it ends as the answer.',
    bruteForce: 'Test each value against every other and keep one that nothing beats: O(n²) time, O(1) memory.',
    optimal: 'One left-to-right pass with a running maximum: O(n) time, O(1) memory. Every value must be looked at, so O(n) cannot be beaten.',
    edgeCases: ['A single number → it is the maximum.', 'All numbers negative → the answer is negative; a start of 0 would be wrong.', 'The maximum appears more than once → return the value once.', 'The maximum is the first entry → best never changes.'],
    mistakes: ['Initialising the maximum to 0, which fails when every value is negative.', 'Sorting the whole list just to read one value: O(n log n) for an O(n) job.', 'Using >= in the brute force, which lets equal copies of the maximum rule each other out.'],
    hints: ['What is the largest value among just the first number?', 'If you know the largest of the first k numbers, how do you get the largest of the first k + 1?'],
    interview: 'A warm-up: state the O(n) scan, mention seeding with the first element rather than 0, and note that no method can skip reading a value.',
  },
  examples: [
    { name: 'Maximum in the middle', raw: { nums: '4, 9, 2, 9, 1' }, why: '9 appears twice; the scan replaces best only once, and the brute force accepts both copies.' },
    { name: 'All negative', raw: { nums: '-7, -3, -12' }, why: 'The answer -3 is negative, so a starting value of 0 would give a wrong result.' },
    { name: 'Single number', raw: { nums: '-100' }, why: 'The smallest input: the only value is the answer.' },
    { name: 'Rising list', raw: { nums: '1, 2, 3, 4' }, why: 'Every step finds a bigger value, so best changes each time.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 10 : 100;
    const nums = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { nums: nums.join(', ') };
  },
});
