import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the most odd values found in any window of exactly k neighbouring entries',
  'nums and k',
  'A plain function is enough: one array in, one count out, no state to keep between calls.',
  'Fixed-size window questions: the busiest k minutes, the best k days in a row.',
);

export const maxOddNumbersInKWindow = problem<In, number>({
  id: 'max-odd-numbers-in-k-window',
  title: 'Max Odd Numbers in K Window',
  source: restCredit(772, 'Max Odd Numbers in K Window', [tufPage('max-odd-numbers-in-k-window', 'Max Odd Numbers in K Window')]),
  family: 'array',
  catalogueIds: ['t0772'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from -20 to 20, separated by commas. 1 to 10 of them.' },
    { name: 'k', label: 'Window size k', hint: 'A whole number from 1 up to how many numbers there are.' },
  ],
  limits: '1–10 numbers, each -20 to 20; k from 1 to the count of numbers. (The original allows 100,000 numbers from -10,000 to 10,000; ten keep every window visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -20, hi: 20 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, a.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    let most = 0;
    for (let s = 0; s + k <= nums.length; s++) {
      most = Math.max(most, nums.slice(s, s + k).filter((x) => Math.abs(x) % 2 === 1).length);
    }
    return most;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    let range: [number, number] | null = null;
    if (typeof v['s'] === 'number' && v['s'] + input.k <= input.nums.length) range = [v['s'], v['s'] + input.k - 1];
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) {
      marks['i'] = v['i'];
      if (range === null && v['i'] >= input.k) range = [v['i'] - input.k + 1, v['i']];
      if (range === null) range = [0, Math.min(input.k, input.nums.length) - 1];
    }
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Count the odds in every window',
    idea: 'Slide a start position s across the array and, for each window of k entries starting there, count its odd values from scratch. Simple to trust, but each of the n - k + 1 windows costs k checks.',
    watch: ['s', 'i', 'odd', 'best'],
    listing: `function solve({ nums, k }) {
  let best = 0;
  for (let s = 0; s + k <= nums.length; s++) {
    let odd = 0;
    for (let i = s; i < s + k; i++) {
      if (nums[i] % 2 !== 0) {
        odd++;
      }
    }
    best = Math.max(best, odd);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best count seen so far at 0.', 'A window can hold no odd values at all, so 0 is a safe floor.', 'It only ever grows through Math.max below.', 'Starting at -1 would need a special case for all-even arrays.', 'Keeping the largest value found while scanning.'),
      N(3, 'Visits every start position s of a full window.', 'Each window of exactly k entries is one candidate answer.', 's + k <= nums.length keeps the whole window inside the array.', 'Stopping at s < nums.length would read past the end for the last starts.', 'Listing every fixed-size window by its first index.'),
      N(4, 'Starts this window\'s odd count at 0.', 'Every window is counted from nothing in the brute force.', 'A fresh counter for each start position s.', 'Reusing one counter across windows is exactly the sliding-window idea.', 'Per-candidate state inside a nested loop.'),
      N(5, 'Visits each index i inside the current window.', 'Every entry of the window may be odd and must be checked.', 'i runs from s up to s + k - 1, which is k entries.', 'Slicing the window out would copy k values for nothing.', 'Walking over one subarray by its index range.'),
      N(6, 'Checks whether nums[i] is odd.', 'Only odd values add to the count we want.', 'Testing !== 0 works for negatives, where -3 % 2 gives -1.', 'Testing === 1 would wrongly call every negative odd number even.', 'Parity tests on values that may be negative.'),
      N(7, 'Adds one to this window\'s odd count.', 'The entry just checked is odd and belongs to the window.', 'odd grows by one with the increment operator.', 'Adding nums[i] & 1 also works but hides the meaning a little.', 'Counting the items of a group that pass a test.'),
      N(10, 'Keeps the larger of the best so far and this window\'s count.', 'The answer is the window with the most odd values.', 'Math.max compares the two counts and keeps the bigger one.', 'An if with an assignment does the same in two lines.', 'Tracking a running maximum over candidates.'),
      N(12, 'Returns the most odd values any window held.', 'Every full window has now been counted once.', 'best already holds the largest count seen.', 'Returning the window itself would answer "which" instead of "how many".', 'The end of an exhaustive search over windows.'),
    ],
    complexity: { time: 'O((n - k + 1)·k)', space: 'O(1)', reason: 'Each of the n - k + 1 windows re-checks all k of its entries; only a few counters are stored.' },
  },
  optimal: {
    name: 'Sliding window with one running count',
    idea: 'Neighbouring windows share k - 1 entries. Count the odds in the first window once, then slide right one step at a time: add one if the entry coming in is odd, take one away if the entry leaving is odd, and keep the largest count.',
    watch: ['i', 'odd', 'best'],
    listing: `function solve({ nums, k }) {
  let odd = 0;
  for (let i = 0; i < k; i++) {
    if (nums[i] % 2 !== 0) {
      odd++;
    }
  }
  let best = odd;
  for (let i = k; i < nums.length; i++) {
    if (nums[i] % 2 !== 0) {
      odd++;
    }
    if (nums[i - k] % 2 !== 0) {
      odd--;
    }
    best = Math.max(best, odd);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the running odd count of the window at 0.', 'The first window has not been looked at yet.', 'This one counter is updated as the window slides.', 'An array of per-window counts would use O(n) memory for nothing.', 'The single running total of a sliding window.'),
      N(3, 'Visits the first k entries, which form the first window.', 'The first window must be counted in full once.', 'i runs from 0 to k - 1; k never exceeds n.', 'Counting every window in full is the brute force.', 'Building the first window before sliding it.'),
      N(4, 'Checks whether nums[i] is odd.', 'Only odd values count towards the window total.', 'Testing !== 0 also catches negative odds, where the remainder is -1.', 'Testing === 1 misses negative odd numbers.', 'Parity tests on values that may be negative.'),
      N(5, 'Adds one to the running odd count.', 'This odd entry sits inside the first window.', 'odd grows by one with the increment operator.', 'Adding Math.abs(nums[i]) % 2 is equal but harder to read.', 'Counting the items of a group that pass a test.'),
      N(8, 'Sets the best count to the first window\'s count.', 'The first window is a real candidate and may be the answer.', 'best copies odd before any sliding happens.', 'Starting best at 0 and comparing later is just as correct.', 'Seeding a maximum with the first candidate.'),
      N(9, 'Moves the window right: index i enters it.', 'Each later window differs from the last by one entry in and one out.', 'i runs from k to n - 1; the entry leaving is nums[i - k].', 'Restarting the count for every window wastes k - 1 checks each time.', 'Sliding a fixed-size window one step at a time.'),
      N(10, 'Checks whether the entry coming in, nums[i], is odd.', 'An odd newcomer raises the window\'s count by one.', 'The same remainder test as before, safe for negatives.', 'Checking both ends in one expression reads less clearly.', 'Updating a window total for the element added.'),
      N(11, 'Adds one for the odd entry that entered.', 'The new window holds one more odd value.', 'odd grows by one with the increment operator.', 'Recounting the whole window would give the same number slowly.', 'Updating a window total for the element added.'),
      N(13, 'Checks whether the entry leaving, nums[i - k], is odd.', 'An odd leaver lowers the window\'s count by one.', 'i - k is the index just left of the new window.', 'Forgetting this step lets the count grow forever.', 'Updating a window total for the element removed.'),
      N(14, 'Takes away one for the odd entry that left.', 'That odd value is no longer inside the window.', 'odd shrinks by one with the decrement operator.', 'Doing this before the add gives the same result here.', 'Updating a window total for the element removed.'),
      N(16, 'Keeps the larger of the best so far and the current count.', 'The answer is the most odd values in any window.', 'Math.max compares the two counts and keeps the bigger one.', 'An if with an assignment does the same in two lines.', 'Tracking a running maximum over candidates.'),
      N(18, 'Returns the most odd values any window held.', 'Every window has been reached by sliding once.', 'best already holds the largest running count.', 'Returning odd would give only the last window\'s count.', 'The end of a sliding-window pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Every entry enters the window once and leaves it at most once; only two counters are kept.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers nums and a window size k (1 ≤ k ≤ length of nums). Look at every run of exactly k neighbouring entries. Return the largest number of odd values that any one of those runs contains. Values can be negative; -5 counts as odd.',
    inputFormat: 'nums: the list of whole numbers. k: the window size, from 1 up to the length of nums.',
    outputFormat: 'One number: the most odd values found in a single window of size k.',
    intuition: 'Two neighbouring windows overlap in all but one entry at each end. So the count of the next window is the count of this one, plus one if the newcomer is odd, minus one if the leaver is odd.',
    bruteForce: 'Count the odd values of every window from scratch: O((n - k + 1)·k) time, O(1) memory.',
    optimal: 'Count the first window, then slide it, adjusting one running count for the entry in and the entry out: O(n) time, O(1) memory.',
    edgeCases: ['A single number with k = 1 → the answer is 1 if it is odd, else 0.', 'Negative odd numbers such as -7 must count as odd.', 'k equal to the length → there is only one window, the whole array.', 'With 100,000 numbers and a large k, recounting every window is too slow.'],
    mistakes: ['Testing x % 2 === 1, which is false for negative odd numbers in JavaScript, Java and C++.', 'Forgetting to remove the entry that leaves the window.', 'Comparing best only after the loop, so the first window or the last window is missed.'],
    hints: ['How much does the window change when it moves one step to the right?', 'If you know the count of one window, which two entries decide the count of the next?'],
    interview: 'Say the brute force first, then point out that consecutive windows share k - 1 entries. Mention the negative-remainder trap explicitly: it is a classic hidden test.',
  },
  examples: [
    { name: 'Window slides to the end', raw: { nums: '4, 7, 1, 6, 3, 5, 9', k: '3' }, why: 'The first windows hold two odds each; the last window 3, 5, 9 holds three: answer 3.' },
    { name: 'Negative odd numbers', raw: { nums: '-3, 8, -5, -7, 2', k: '2' }, why: '-5 and -7 are both odd, so the window -5, -7 holds two; a === 1 test would wrongly find none.' },
    { name: 'One number', raw: { nums: '6', k: '1' }, why: 'The smallest case: a single even value, so the only window has no odd entries: answer 0.' },
    { name: 'Window is the whole array', raw: { nums: '2, 4, 6', k: '3' }, why: 'k equals the length, so the first window is the only one and nothing slides: answer 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const nums = Array.from({ length: n }, () => randInt(rand, -20, 20));
    return { nums: nums.join(', '), k: S(randInt(rand, 1, n)) };
  },
});
