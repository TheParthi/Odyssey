import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_LEN = 12;

const header = solveNote(
  'returns 1 when the digits of the smallest entry add up to an even number, and 0 when they add up to an odd one',
  'nums',
  'A plain function: find one value, then look at its digits.',
  'Warm-ups that chain two small steps: a minimum search and a digit sum.',
);

export const sumOfDigitsInTheMinimumNumber = problem<In, number>({
  id: 'sum-of-digits-in-the-minimum-number',
  title: 'Sum of Digits in the Minimum Number',
  source: restCredit(682, 'Sum of Digits in the Minimum Number', [
    tufPage('sum-of-digits-in-the-minimum-number', 'Sum of Digits in the Minimum Number'),
    doocs(1085, 'Sum of Digits in the Minimum Number'),
    leetcode('sum-of-digits-in-the-minimum-number', 1085, 'Sum of Digits in the Minimum Number'),
  ]),
  family: 'math',
  catalogueIds: ['t0682'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from 1 to 100, separated by commas. 1 to ${S(MAX_LEN)} of them.` }],
  limits: `1–${S(MAX_LEN)} numbers here, each 1–100, so the all-pairs brute force stays readable; the original allows up to 100 numbers.`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_LEN, lo: 1, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const low = Math.min(...nums);
    const total = S(low).split('').reduce((acc, ch) => acc + Number(ch), 0);
    return total % 2 === 0 ? 1 : 0;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    const low = typeof v['smallest'] === 'number' ? input.nums.indexOf(v['smallest']) : -1;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled: low >= 0 ? [low] : [] });
  },
  brute: {
    name: 'Test every entry against all others',
    idea: 'An entry is the minimum when no other entry is smaller. Check each entry against every entry (n² comparisons) to find one that nothing beats, then add up its digits with % 10 and / 10 and report the parity: 1 for even, 0 for odd.',
    watch: ['i', 'j', 'isMin', 'smallest', 'm', 'sum'],
    listing: `function solve({ nums }) {
  let smallest = -1;
  let i = 0;
  let j = 0;
  let isMin = true;
  let sum = 0;
  let m = 0;
  for (i = 0; i < nums.length; i++) {
    isMin = true;
    for (j = 0; j < nums.length; j++) {
      if (nums[j] < nums[i]) {
        isMin = false;
      }
    }
    if (isMin) {
      smallest = nums[i];
    }
  }
  m = smallest;
  while (m > 0) {
    sum = sum + (m % 10);
    m = Math.floor(m / 10);
  }
  return sum % 2 === 0 ? 1 : 0;
}`,
    notes: [
      header,
      N(2, 'Starts smallest at -1, meaning "not found yet".', 'Every real entry is at least 1, so -1 cannot be mistaken for one.', 'The outer loop overwrites it with the entry nothing beats.', 'Starting at nums[0] is the single-pass idea of the optimal version.', 'A sentinel for a value still to be found.'),
      N(3, 'Declares i, the candidate entry being tested.', 'Declared before the loops so each step can show it.', 'The outer loop runs it over every index.', 'A let in the for header works the same.', 'Loop counters shown in a step-by-step trace.'),
      N(4, 'Declares j, the entry the candidate is compared with.', 'Declared before the loops so each step can show it.', 'The inner loop runs it over every index.', 'A let in the for header works the same.', 'Loop counters shown in a step-by-step trace.'),
      N(5, 'Declares isMin, whether the candidate is still unbeaten.', 'Declared before the loops so each step can show it.', 'Each candidate resets it to true.', 'Counting smaller entries instead of a flag works too.', 'A flag that one counterexample switches off.'),
      N(6, 'Starts the digit sum at 0.', 'Nothing has been added yet.', 'A let that grows by one digit at a time.', 'Declaring it later would leave it unwatched in the early steps.', 'Accumulating a total.'),
      N(7, 'Declares m, the part of the minimum whose digits are not yet added.', 'The digit loop takes this copy apart.', 'It is set to smallest after the search.', 'Using smallest itself would destroy it.', 'Working on a copy of a value.'),
      N(8, 'Tries each entry as the possible minimum.', 'The minimum is one of the entries, so testing them all finds it.', 'i runs over every index.', 'Sorting a copy and taking the first entry is another brute-force route.', 'Exhaustive candidate search.'),
      N(9, 'Assumes the candidate is the minimum until shown otherwise.', 'One smaller entry is enough to rule it out.', 'A plain assignment.', 'Breaking out of the inner loop on the first smaller entry would save steps.', 'Resetting a per-candidate flag.'),
      N(10, 'Compares the candidate with every entry.', 'Only after all comparisons is the candidate known to be unbeaten.', 'j runs over every index, including i itself (which is harmless).', 'Starting j at i + 1 would miss smaller entries earlier in the list.', 'All-pairs comparison.'),
      N(11, 'Checks whether entry j is smaller than the candidate.', 'A smaller entry proves the candidate is not the minimum.', 'A strict comparison, so equal entries do not rule each other out.', 'Using <= would rule out every copy of a repeated minimum.', 'Looking for a counterexample.'),
      N(12, 'Marks the candidate as beaten.', 'Some entry is smaller, so it cannot be the minimum.', 'A plain assignment.', 'Nothing simpler records it.', 'Switching off a flag.'),
      N(15, 'Checks whether the candidate stayed unbeaten.', 'Only the minimum (or a copy of it) survives every comparison.', 'The flag is true when no entry was smaller.', 'Comparing a count of smaller entries with 0 is the same test.', 'Acting on a search result.'),
      N(16, 'Records the candidate as the minimum.', 'Nothing in the list is smaller than it.', 'A plain assignment; equal copies write the same value.', 'Stopping at the first unbeaten entry would save steps.', 'Recording the result of a search.'),
      N(19, 'Copies the minimum into m for the digit loop.', 'The loop removes digits from m one at a time.', 'A plain assignment.', 'Reading digits from text works too.', 'Preparing a digit walk.'),
      N(20, 'Repeats while digits are left in m.', 'Each pass adds one digit and removes it.', 'Ends when m reaches 0; at most three passes for values up to 100.', 'Splitting the text into characters is the other common way.', 'Walking a number\'s digits.'),
      N(21, 'Adds the last digit of m to the sum.', 'The answer depends on the total of the digits.', 'm % 10 is the units digit.', 'Only the parity matters, so adding mod 2 would also work.', 'Summing decimal digits.'),
      N(22, 'Drops the last digit of m.', 'The next pass sees the next digit to the left.', 'Whole-number division by 10.', 'Nothing simpler removes the last digit.', 'Walking a number\'s digits from the right.'),
      N(24, 'Returns 1 for an even digit sum and 0 for an odd one.', 'That is the required output: even gives 1, odd gives 0.', 'sum % 2 is 0 exactly when the sum is even.', 'Returning 1 - sum % 2 gives the same number.', 'Mapping a parity to an answer code.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n entries is compared with all n entries; the digit sum of a value up to 100 takes at most three steps; only a few numbers are kept.' },
  },
  optimal: {
    name: 'One pass for the minimum, then the digit sum',
    idea: 'Keep a running minimum: start with the first entry and replace it whenever a smaller one appears. One pass of n - 1 comparisons finds it. Then add up its digits with % 10 and / 10 and report 1 for an even sum, 0 for an odd one.',
    watch: ['i', 'smallest', 'm', 'sum'],
    listing: `function solve({ nums }) {
  let smallest = nums[0];
  let i = 0;
  let sum = 0;
  let m = 0;
  for (i = 1; i < nums.length; i++) {
    if (nums[i] < smallest) {
      smallest = nums[i];
    }
  }
  m = smallest;
  while (m > 0) {
    sum = sum + (m % 10);
    m = Math.floor(m / 10);
  }
  return sum % 2 === 0 ? 1 : 0;
}`,
    notes: [
      header,
      N(2, 'Starts the running minimum at the first entry.', 'The list always has at least one entry, and the first is the minimum of the first one.', 'nums[0] is a real value, so no sentinel is needed.', 'Starting at Infinity also works and lets the loop start at 0.', 'Initialising a running minimum.'),
      N(3, 'Declares i, the entry being looked at.', 'Declared before the loop so each step can show it.', 'The loop runs it from 1 to the last index.', 'A let in the for header works the same.', 'Loop counters shown in a step-by-step trace.'),
      N(4, 'Starts the digit sum at 0.', 'Nothing has been added yet.', 'A let that grows by one digit at a time.', 'Declaring it later would leave it unwatched in the early steps.', 'Accumulating a total.'),
      N(5, 'Declares m, the copy of the minimum the digit loop takes apart.', 'Declared early so every step can show it.', 'It is set after the minimum is known.', 'Using smallest itself would destroy it.', 'Working on a copy of a value.'),
      N(6, 'Looks at every entry after the first.', 'Any of them could be smaller than the minimum so far.', 'i runs from 1 to the last index.', 'Math.min(...nums) does the same pass in one call.', 'A single pass for a minimum.'),
      N(7, 'Checks whether this entry beats the minimum so far.', 'Only a strictly smaller entry changes the answer.', 'A single comparison.', 'Using <= would also work but rewrites equal values for nothing.', 'Updating a running minimum.'),
      N(8, 'Records the new minimum.', 'This entry is smaller than everything seen so far.', 'A plain assignment.', 'Storing the index instead would let the picture point at it.', 'Updating a running minimum.'),
      N(11, 'Copies the minimum into m for the digit loop.', 'The loop removes digits from m one at a time.', 'A plain assignment.', 'Reading digits from text works too.', 'Preparing a digit walk.'),
      N(12, 'Repeats while digits are left in m.', 'Each pass adds one digit and removes it.', 'Ends when m reaches 0; at most three passes for values up to 100.', 'Splitting the text into characters is the other common way.', 'Walking a number\'s digits.'),
      N(13, 'Adds the last digit of m to the sum.', 'The answer depends on the total of the digits.', 'm % 10 is the units digit.', 'Only the parity matters, so adding mod 2 would also work.', 'Summing decimal digits.'),
      N(14, 'Drops the last digit of m.', 'The next pass sees the next digit to the left.', 'Whole-number division by 10.', 'Nothing simpler removes the last digit.', 'Walking a number\'s digits from the right.'),
      N(16, 'Returns 1 for an even digit sum and 0 for an odd one.', 'That is the required output: even gives 1, odd gives 0.', 'sum % 2 is 0 exactly when the sum is even.', 'Returning 1 - sum % 2 gives the same number.', 'Mapping a parity to an answer code.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass of n - 1 comparisons finds the minimum; its digit sum takes at most three steps for values up to 100; only a few numbers are kept.' },
  },
  teaching: {
    statement: 'Given a list of positive whole numbers, find the smallest one and add up its decimal digits. Return 1 if that digit sum is even and 0 if it is odd.',
    inputFormat: 'nums: a list of whole numbers from 1 to 100 (1 to 100 of them in the original).',
    outputFormat: 'One number: 1 when the minimum\'s digit sum is even, 0 when it is odd.',
    intuition: 'Two small jobs in a row: find the minimum, then sum its digits. Note the output is reversed from what you might guess: even gives 1, odd gives 0.',
    bruteForce: 'Test each entry against every other to find one nothing is smaller than: O(n²) comparisons, then the digit sum.',
    optimal: 'Keep a running minimum in one pass: O(n) comparisons, then the digit sum in at most three steps.',
    edgeCases: ['A single entry: it is the minimum.', 'The minimum appears more than once; any copy gives the same answer.', 'The minimum is 100: its digits add to 1, which is odd, so the answer is 0.', 'A one-digit minimum: its digit sum is the number itself.'],
    mistakes: ['Returning 1 for odd and 0 for even, the wrong way round.', 'Summing the digits of every entry, or of the largest entry, instead of the smallest.', 'Using the parity of the minimum itself rather than of its digit sum (12 is even, but 1 + 2 = 3 is odd).'],
    hints: ['Can you find the smallest entry while reading the list only once?', 'How do % 10 and division by 10 let you visit each digit of a number?'],
    interview: 'Read the output rule carefully (even → 1). The one-pass minimum and a digit loop are expected; mention Math.min or a library min as the practical shortcut.',
  },
  examples: [
    { name: 'Odd digit sum', raw: { nums: '47, 12, 85, 30' }, why: 'The minimum is 12 and 1 + 2 = 3 is odd, so the answer is 0 even though 12 itself is even.' },
    { name: 'Even digit sum', raw: { nums: '100, 64, 91, 73' }, why: 'The minimum is 64 and 6 + 4 = 10 is even: 1.' },
    { name: 'Single entry', raw: { nums: '7' }, why: 'The only entry is the minimum; 7 is odd: 0.' },
    { name: 'Repeated minimum', raw: { nums: '55, 19, 28, 19, 73' }, why: '19 appears twice; either copy gives 1 + 9 = 10, which is even: 1.' },
    { name: 'Minimum is 100', raw: { nums: '100, 100' }, why: '1 + 0 + 0 = 1 is odd: 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const lo = rand() < 0.2 ? 90 : 1;
    return { nums: Array.from({ length: n }, () => randInt(rand, lo, 100)).join(', ') };
  },
});
