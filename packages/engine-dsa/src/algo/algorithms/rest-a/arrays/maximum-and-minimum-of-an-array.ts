import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the largest and the smallest value of the list, largest first',
  'nums',
  'A plain function is enough: the list is only read and two numbers come back.',
  'Any summary of readings: the hottest and coldest day, the highest and lowest price.',
);

const at = (x: unknown): number | null => (typeof x === 'number' ? x : null);

export const maximumAndMinimumOfAnArray = problem<In, number[]>({
  id: 'maximum-and-minimum-of-an-array',
  title: 'Maximum and Minimum of an Array',
  source: restCredit(1404, 'Maximum and Minimum of an Array', [
    page('TakeUForward practice page: "Maximum and Minimum of an Array"', 'https://takeuforward.org/practice/dsa/maximum-and-minimum-of-an-array'),
  ]),
  family: 'array',
  catalogueIds: ['t1404', 't1426'],
  fields: [{ name: 'nums', label: 'Numbers', hint: '1 to 10 whole numbers from -100000 to 100000, separated by commas.' }],
  limits: '1–10 numbers, each from -100000 to 100000. (The original allows up to 100 numbers; ten keeps every comparison visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -100000, hi: 100000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input.map((x) => (x === 0 ? 0 : x)) } };
  },
  oracle({ nums }) {
    return [Math.max(...nums), Math.min(...nums)];
  },
  format: (o) => `max ${S(o[0])}, min ${S(o[1])}`,
  pic(v, input) {
    const marks: Record<string, number> = {};
    const i = at(v['i']);
    const j = at(v['j']);
    if (i !== null && i < input.nums.length) marks['i'] = i;
    if (j !== null && j < input.nums.length) marks['j'] = j;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Test every value against all the others',
    idea: 'A value is the largest when nobody in the list is bigger, and the smallest when nobody is smaller. Check each value against every value in the list: n values times n comparisons, so O(n²) work for an answer one pass could find.',
    watch: ['largest', 'smallest', 'beaten', 'undercut', 'i', 'j'],
    listing: `function solve({ nums }) {
  let largest = nums[0];
  let smallest = nums[0];
  let beaten = false;
  let undercut = false;
  for (let i = 0; i < nums.length; i++) {
    beaten = false;
    undercut = false;
    for (let j = 0; j < nums.length; j++) {
      if (nums[j] > nums[i]) {
        beaten = true;
      }
      if (nums[j] < nums[i]) {
        undercut = true;
      }
    }
    if (!beaten) {
      largest = nums[i];
    }
    if (!undercut) {
      smallest = nums[i];
    }
  }
  return [largest, smallest];
}`,
    notes: [
      header,
      N(2, 'Starts largest at the first value of the list.', 'The list always has at least one value, so this is a real candidate.', 'nums[0] is read once; the loop below confirms or replaces it.', 'Starting from -Infinity also works but shows a value not in the list.', 'Seeding a running answer with a real element.'),
      N(3, 'Starts smallest at the first value as well.', 'The same first value is a valid guess for the minimum too.', 'nums[0] again, read into a second variable.', 'Starting from Infinity also works but is not one of the values.', 'Seeding a running answer with a real element.'),
      N(4, 'Declares beaten: has some value beaten nums[i]?', 'It records whether a bigger value exists for the candidate.', 'Declared once here and reset for every candidate below.', 'Declaring it inside the loop is the same, but this keeps it watchable.', 'A flag gathered during an inner search.'),
      N(5, 'Declares undercut: is some value below nums[i]?', 'It records whether a smaller value exists for the candidate.', 'Declared once here and reset for every candidate below.', 'One flag per question keeps both answers in one sweep.', 'A flag gathered during an inner search.'),
      N(6, 'Takes each index i as the candidate to test.', 'Any value could be the largest or the smallest one.', 'i runs from 0 up to the last index of nums.', 'Testing only some candidates could miss the real answer.', 'The outer loop of an all-pairs check.'),
      N(7, 'Clears beaten for the new candidate.', 'The previous candidate\'s result must not leak into this one.', 'A plain reset to false before the inner sweep.', 'Forgetting the reset makes every later candidate look beaten.', 'Resetting per-candidate state.'),
      N(8, 'Clears undercut for the new candidate.', 'The previous candidate\'s result must not leak into this one.', 'A plain reset to false before the inner sweep.', 'Forgetting the reset makes every later candidate look undercut.', 'Resetting per-candidate state.'),
      N(9, 'Compares the candidate with every value j.', 'Only a full sweep proves that nobody is bigger or smaller.', 'j runs over every index, including i itself.', 'Comparing with itself is harmless: a value is never bigger than itself.', 'The inner loop of an all-pairs check.'),
      N(10, 'Checks whether nums[j] is bigger than the candidate.', 'One bigger value is enough to rule the candidate out as largest.', 'A strict > so equal values do not rule each other out.', 'Using >= would rule out every copy of a repeated maximum.', 'Looking for a witness against a claim.'),
      N(11, 'Marks the candidate as beaten.', 'A bigger value exists, so nums[i] is not the maximum.', 'The flag stays true for the rest of the sweep.', 'Breaking out early would also skip the smaller-value test.', 'Recording a witness.'),
      N(13, 'Checks whether nums[j] is smaller than the candidate.', 'One smaller value is enough to rule it out as smallest.', 'A strict < so equal values do not rule each other out.', 'Using <= would rule out every copy of a repeated minimum.', 'Looking for a witness against a claim.'),
      N(14, 'Marks the candidate as undercut.', 'A smaller value exists, so nums[i] is not the minimum.', 'The flag stays true for the rest of the sweep.', 'A counter of smaller values would work, but a flag is enough.', 'Recording a witness.'),
      N(17, 'Asks whether nothing beat the candidate.', 'A value that nobody beats is the maximum of the list.', 'Reads the flag the sweep just finished filling.', 'Comparing with largest instead would be the one-pass method.', 'Acting on the result of an inner search.'),
      N(18, 'Records nums[i] as the largest value.', 'No value in the list is bigger, so this is the maximum.', 'A plain assignment; repeated maxima write the same value.', 'Stopping the outer loop here would skip the minimum search.', 'Saving a proven answer.'),
      N(20, 'Asks whether nothing undercut the candidate.', 'A value that nobody is below is the minimum of the list.', 'Reads the second flag from the same sweep.', 'Comparing with smallest instead would be the one-pass method.', 'Acting on the result of an inner search.'),
      N(21, 'Records nums[i] as the smallest value.', 'No value in the list is smaller, so this is the minimum.', 'A plain assignment; repeated minima write the same value.', 'Remembering the index too would tell where the minimum sits.', 'Saving a proven answer.'),
      N(24, 'Returns the pair: largest first, then smallest.', 'Every candidate was tested, so both answers are proven.', 'An array of two numbers in the order the problem asks.', 'An object { max, min } would also work but needs another format.', 'Returning two results from one function.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n candidates is compared with all n values; only a few variables are kept.' },
  },
  optimal: {
    name: 'One pass with a running largest and smallest',
    idea: 'Keep the largest and smallest values seen so far, both starting at the first value. Each new value is compared with both and replaces whichever it beats. One pass over n values gives both answers in O(n) time and O(1) memory.',
    watch: ['largest', 'smallest', 'i'],
    listing: `function solve({ nums }) {
  let largest = nums[0];
  let smallest = nums[0];
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] > largest) {
      largest = nums[i];
    }
    if (nums[i] < smallest) {
      smallest = nums[i];
    }
  }
  return [largest, smallest];
}`,
    notes: [
      header,
      N(2, 'Starts largest at the first value of the list.', 'With one value seen, that value is the largest so far.', 'nums[0] exists because the list holds at least one value.', 'Starting from -Infinity works but needs the loop to begin at 0.', 'Seeding a running maximum with a real element.'),
      N(3, 'Starts smallest at the first value as well.', 'With one value seen, that value is also the smallest so far.', 'The same nums[0] is copied into a second variable.', 'Starting from Infinity works but needs the loop to begin at 0.', 'Seeding a running minimum with a real element.'),
      N(4, 'Visits every remaining value, from index 1 on.', 'Index 0 is already counted in both running answers.', 'i runs from 1 to the last index; a one-value list skips the body.', 'Starting at 0 is also correct, just one wasted comparison pair.', 'A single left-to-right pass.'),
      N(5, 'Checks whether this value beats the largest so far.', 'Only a bigger value can change the maximum.', 'A strict > leaves ties alone, which changes nothing.', 'Math.max(largest, nums[i]) does the same in one line.', 'Updating a running maximum.'),
      N(6, 'Makes this value the new largest.', 'It is bigger than everything seen before it.', 'A plain assignment over the old largest.', 'Saving i as well would remember where the maximum is.', 'Updating a running maximum.'),
      N(8, 'Checks whether this value is below the smallest so far.', 'Only a smaller value can change the minimum.', 'A separate if, since a value can never improve both at once after index 0.', 'Using else if is a small speed-up, but two ifs are easier to read.', 'Updating a running minimum.'),
      N(9, 'Makes this value the new smallest.', 'It is smaller than everything seen before it.', 'A plain assignment over the old smallest.', 'Math.min(smallest, nums[i]) is an equal one-line choice.', 'Updating a running minimum.'),
      N(12, 'Returns the pair: largest first, then smallest.', 'The pass is over, so both running answers cover the whole list.', 'An array of two numbers in the order the problem asks.', 'Two separate functions would read the list twice.', 'Returning two results from one pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each value after the first is compared with the two running answers once; two numbers are stored.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers, possibly negative, with at least one entry. Report the largest value in the list and the smallest value in the list.',
    inputFormat: 'nums: a list of 1 or more whole numbers.',
    outputFormat: 'Two numbers: the largest value, then the smallest value (shown here as "max …, min …").',
    intuition: 'You do not need to sort to know the extremes. Walking the list once while remembering the biggest and smallest value seen so far is enough: any value that is not the final answer gets beaten at some point.',
    bruteForce: 'For each value, scan the whole list to see whether anything is bigger or smaller; a value nobody beats is the maximum, one nobody undercuts is the minimum: O(n²) time, O(1) memory. Sorting a copy and reading both ends is another simple route at O(n log n).',
    optimal: 'One pass with a running largest and smallest, both seeded with the first value: O(n) time, O(1) memory. Every value has to be looked at, so O(n) is the best possible.',
    edgeCases: ['A single value → it is both the largest and the smallest.', 'All values negative → the largest is the one closest to zero.', 'All values equal → largest and smallest are the same number.', 'The maximum or minimum may sit at the very first or very last position.'],
    mistakes: ['Starting largest at 0, which gives a wrong answer when every value is negative.', 'Seeding with -Infinity and Infinity and joining the two checks with else if: the first value only updates the maximum, so a one-value list reports Infinity as its minimum.', 'Sorting the caller\'s list in place just to read its ends.'],
    hints: ['What do you know about the extremes after seeing only the first value?', 'When a new value arrives, which of your two answers can it change?'],
    interview: 'A warm-up: write the single pass, then mention that comparing values in pairs (bigger of the pair against the max, smaller against the min) cuts the comparisons from about 2n to about 1.5n, still O(n).',
  },
  examples: [
    { name: 'Mixed signs', raw: { nums: '7, -2, 15, 3, -9, 4' }, why: 'The maximum (15) and minimum (-9) both appear later in the list, so both running answers get replaced.' },
    { name: 'One value', raw: { nums: '-5' }, why: 'The smallest input: -5 is both the largest and the smallest.' },
    { name: 'All negative', raw: { nums: '-40, -3, -17, -3' }, why: 'Starting from 0 would wrongly report 0; the answer is max -3, min -40, with -3 repeated.' },
    { name: 'All equal', raw: { nums: '6, 6, 6' }, why: 'Nothing ever beats anything; both answers stay at 6.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.6 ? 6 : 10);
    const hi = rand() < 0.7 ? 50 : 100000;
    const nums = Array.from({ length: n }, (): number => randInt(rand, -hi, hi));
    return { nums: nums.join(', ') };
  },
});
