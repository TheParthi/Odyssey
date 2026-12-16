import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly badNumbers: number[];
}

const header = solveNote(
  'returns the length of the longest stretch of nums that misses at least one of the bad numbers',
  'nums and badNumbers',
  'A plain function fits: two lists go in and one length comes out, nothing is kept between calls.',
  'Longest-window questions with a "must not contain all of these" rule, such as shifts missing a full team.',
);

export const maximumGoodSubarrayLength = problem<In, number>({
  id: 'maximum-good-subarray-length',
  title: 'Maximum Good Subarray Length',
  source: restCredit(777, 'Maximum Good Subarray Length', [tufPage('maximum-length-good-subarray', 'Maximum Good Subarray Length')]),
  family: 'array',
  catalogueIds: ['t0777'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from -20 to 20, separated by commas. 1 to 10 of them.' },
    { name: 'badNumbers', label: 'Bad numbers', hint: 'Different whole numbers from -20 to 20, separated by commas. 1 to 4 of them.' },
  ],
  limits: '1–10 numbers and 1–4 different bad numbers, all from -20 to 20. (The original allows 100,000 numbers and 20 bad numbers from -10,000 to 10,000; ten keep every window visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -20, hi: 20 });
    if (!a.ok) return a;
    const b = intList(raw['badNumbers'], 'badNumbers', { min: 1, max: 4, lo: -20, hi: 20 });
    if (!b.ok) return b;
    if (new Set(b.input).size !== b.input.length) return err('badNumbers', 'The bad numbers must all be different.');
    return { ok: true, input: { nums: a.input, badNumbers: b.input } };
  },
  oracle({ nums, badNumbers }) {
    let longest = 0;
    for (let i = 0; i < nums.length; i++) {
      for (let j = i; j < nums.length; j++) {
        const part = nums.slice(i, j + 1);
        const hasAll = badNumbers.every((b) => part.includes(b));
        if (!hasAll) longest = Math.max(longest, j - i + 1);
      }
    }
    return longest;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    let range: [number, number] | null = null;
    const n = input.nums.length;
    if (typeof v['i'] === 'number' && v['i'] < n) {
      marks['i'] = v['i'];
      if (typeof v['j'] === 'number' && v['j'] < n && v['j'] >= v['i']) {
        marks['j'] = v['j'];
        range = [v['i'], v['j']];
      }
    }
    if (typeof v['right'] === 'number' && v['right'] < n) {
      marks['right'] = v['right'];
      if (typeof v['left'] === 'number' && v['left'] <= v['right']) range = [v['left'], v['right']];
    }
    if (typeof v['left'] === 'number' && v['left'] < n) marks['left'] = v['left'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Grow a window from every start',
    idea: 'For each start i, extend the end j one step at a time and remember which bad numbers the window has met. The moment it has met all of them, every longer window from i is bad too, so stop; until then each length is a good candidate.',
    watch: ['i', 'j', 'seen', 'best'],
    listing: `function solve({ nums, badNumbers }) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    const seen = new Set();
    for (let j = i; j < nums.length; j++) {
      if (badNumbers.includes(nums[j])) {
        seen.add(nums[j]);
      }
      if (seen.size === badNumbers.length) {
        break;
      }
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the longest good length found so far at 0.', 'If no window is good at all, the answer stays 0.', 'It only grows through Math.max further down.', 'Starting at -1 would report "none" differently than the rules expect.', 'Keeping the largest value found while scanning.'),
      N(3, 'Picks every possible start index i of a window.', 'The longest good window could begin anywhere.', 'i runs over every index from 0 to n - 1.', 'Only starting at 0 would miss windows in the middle.', 'Enumerating subarrays by their first index.'),
      N(4, 'Makes an empty set of bad numbers met from this start.', 'Each start builds its own window, so the record starts clean.', 'A Set keeps each bad value once, however often it repeats.', 'An array with includes checks would also work, a bit slower.', 'Tracking which distinct items a growing window contains.'),
      N(5, 'Extends the window end j one entry at a time.', 'Each new end gives one more window starting at i.', 'j runs from i to the last index.', 'Rebuilding the window for each j would repeat earlier work.', 'Growing a subarray from a fixed start.'),
      N(6, 'Checks whether the new entry nums[j] is one of the bad numbers.', 'Only bad values move the window closer to being bad.', 'badNumbers.includes scans the short list of bad values.', 'A Set of bad numbers gives O(1) lookups; the list is tiny here.', 'Membership tests against a small list.'),
      N(7, 'Records that the window now contains this bad number.', 'The window is bad once every bad number has been recorded.', 'seen.add ignores a value that is already there.', 'Counting occurrences is needed only when entries also leave.', 'Collecting the distinct items a window has met.'),
      N(9, 'Checks whether the window has met every bad number.', 'A window holding all of them is not good.', 'Equal sizes mean every distinct bad value is in seen.', 'Comparing seen with badNumbers element by element is slower.', 'Detecting the moment a window covers a full set.'),
      N(10, 'Stops growing windows from this start.', 'Any longer window from i still holds every bad number, so none is good.', 'break leaves the inner loop and moves to the next start.', 'Carrying on would be correct but checks windows that cannot count.', 'Cutting a search short once the rest must fail.'),
      N(12, 'Keeps the larger of the best so far and this window\'s length.', 'This window misses a bad number, so it is good.', 'The window from i to j holds j - i + 1 entries.', 'Writing j - i would be one short, an off-by-one slip.', 'Tracking a running maximum over candidates.'),
      N(15, 'Returns the longest good length found.', 'Every start has grown its window until it turned bad.', 'best holds the largest good length, or 0 if none.', 'Returning the window itself would answer "which" not "how long".', 'The end of an exhaustive search over subarrays.'),
    ],
    complexity: { time: 'O(n²·m)', space: 'O(m)', reason: 'About n²/2 windows, each new entry checked against the m bad numbers; the set holds at most m values.' },
  },
  optimal: {
    name: 'Sliding window with counts of bad numbers',
    idea: 'Move a right end across the array and count how often each bad number sits in the window. Whenever the window holds every bad number, move the left end forward until one of them is gone. The window is then the longest good one ending at right.',
    watch: ['bad', 'count', 'left', 'right', 'best'],
    listing: `function solve({ nums, badNumbers }) {
  const bad = new Set(badNumbers);
  const count = new Map();
  let left = 0;
  let best = 0;
  for (let right = 0; right < nums.length; right++) {
    if (bad.has(nums[right])) {
      count.set(nums[right], (count.get(nums[right]) ?? 0) + 1);
    }
    while (count.size === bad.size) {
      if (bad.has(nums[left])) {
        count.set(nums[left], count.get(nums[left]) - 1);
      }
      if (count.get(nums[left]) === 0) {
        count.delete(nums[left]);
      }
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Puts the bad numbers into a set for fast lookups.', 'Every entry is tested against the bad numbers as it enters or leaves.', 'new Set(badNumbers) answers has() in O(1) time.', 'Scanning the list each time costs O(m) per test.', 'Turning a list into a lookup table.'),
      N(3, 'Makes an empty map from bad number to how often it is in the window.', 'Entries leave the window too, so a plain yes/no is not enough.', 'Only bad numbers ever get a key; count.size is how many are present.', 'An array indexed by value fails for negative numbers.', 'Counting distinct items inside a sliding window.'),
      N(4, 'Starts the window\'s left end at index 0.', 'The first window begins at the start of the array.', 'left only ever moves right, never back.', 'Restarting left for each right end is the brute force.', 'The trailing pointer of a two-pointer window.'),
      N(5, 'Starts the longest good length at 0.', 'If no window is good, the answer is 0.', 'It only grows through Math.max at the end of each pass.', 'Starting at -1 would change the "none found" answer.', 'Keeping the largest value found while scanning.'),
      N(6, 'Moves the right end across the array, one index each pass.', 'Each right end has a longest good window ending there.', 'right runs from 0 to n - 1 and adds nums[right] to the window.', 'Trying every start for each end is the brute force.', 'The leading pointer of a two-pointer window.'),
      N(7, 'Checks whether the entry coming in is a bad number.', 'Only bad numbers are counted in the map.', 'bad.has looks the value up in O(1) time.', 'Counting every value works but makes count.size meaningless.', 'Filtering what a window keeps track of.'),
      N(8, 'Adds one to that bad number\'s count in the window.', 'The window now holds one more copy of it.', '?? 0 treats a missing key as a count of zero.', 'Writing || 0 also works since counts are never 0 here.', 'Updating a frequency map for an added item.'),
      N(10, 'Repeats while the window holds every bad number.', 'Such a window is not good and must be shrunk.', 'count.size equals bad.size exactly when all bad numbers are present.', 'Shrinking only once might leave the window still bad.', 'Shrinking a window until its rule holds again.'),
      N(11, 'Checks whether the entry leaving, nums[left], is a bad number.', 'Only bad numbers have counts to lower.', 'bad.has looks the value up in O(1) time.', 'Skipping this check would put good values into the map.', 'Updating a window for the item removed.'),
      N(12, 'Lowers that bad number\'s count by one.', 'One copy of it is leaving the window.', 'The key is present, because the value entered the window earlier.', 'Deleting the key outright would be wrong when copies remain.', 'Updating a frequency map for a removed item.'),
      N(14, 'Checks whether the leaving value\'s count dropped to zero.', 'A zero count means the window no longer holds that bad number.', 'A non-bad value has no key, so get gives undefined and the test is false.', 'Leaving zero counts in the map would keep count.size too high.', 'Keeping a map\'s size equal to the distinct items present.'),
      N(15, 'Removes that bad number from the map.', 'The window now misses it, so the window is good again.', 'count.delete makes count.size drop by one.', 'Setting it to 0 without deleting breaks the size test.', 'Removing a key once its count reaches zero.'),
      N(17, 'Moves the left end one step right.', 'The leftmost entry has been taken out of the window.', 'left grows by one with the increment operator.', 'Jumping left further could skip a longer good window.', 'Advancing the trailing pointer of a window.'),
      N(19, 'Keeps the larger of the best so far and this window\'s length.', 'The window from left to right is now good.', 'It holds right - left + 1 entries; that is 0 when it shrank to nothing.', 'Measuring before the while loop would count a bad window.', 'Tracking a running maximum over candidates.'),
      N(21, 'Returns the longest good length found.', 'Every right end has had its longest good window measured.', 'best holds the answer, or 0 if no window was good.', 'Returning right - left + 1 would give only the last window.', 'The end of a sliding-window pass.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(m)', reason: 'Each entry enters and leaves the window at most once; the set and the map hold at most m bad numbers.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers nums and a list of different whole numbers badNumbers. A run of neighbouring entries of nums is good when it is missing at least one of the bad numbers; it is bad only if every bad number appears in it. Return the length of the longest good run, or 0 if there is none.',
    inputFormat: 'nums: the list of whole numbers. badNumbers: a list of different whole numbers.',
    outputFormat: 'One number: the length of the longest good run of neighbouring entries.',
    intuition: 'Making a window longer can only add bad numbers to it, never remove them. So for each right end, the left end only has to move forward, and it stops as soon as one bad number is missing.',
    bruteForce: 'From every start, grow the window and stop once it contains all bad numbers: O(n²·m) time, O(m) memory.',
    optimal: 'Two pointers with a count per bad number; shrink from the left while all bad numbers are present: O(n + m) time, O(m) memory.',
    edgeCases: ['One number that is also the only bad number → no good run, answer 0.', 'A bad number that never appears in nums → the whole array is good.', 'Negative values in both lists are ordinary values.', 'With 100,000 numbers, checking every window is too slow.'],
    mistakes: ['Reading the rule backwards and looking for runs with no bad number at all.', 'Forgetting to delete a count that fell to 0, so the window looks bad forever.', 'Measuring the window before shrinking it, so a bad window is counted.'],
    hints: ['If a window already contains every bad number, can a longer window that includes it be good?', 'For a fixed right end, does the best left end ever need to move back to the left?'],
    interview: 'Restate the rule carefully ("misses at least one", not "contains none"), then name the variable-size sliding window and why the left pointer never goes back.',
  },
  examples: [
    { name: 'Shrink past both kinds of entry', raw: { nums: '5, 1, 9, 5, 2, 1, 4', badNumbers: '1, 2' }, why: '5, 1, 9, 5 contains 1 but not 2, so it is good; every longer run holds both: answer 4.' },
    { name: 'A bad number never appears', raw: { nums: '3, 8, 3', badNumbers: '3, 7' }, why: '7 is nowhere in nums, so no run can contain every bad number: the whole array is good, answer 3.' },
    { name: 'No good run', raw: { nums: '6', badNumbers: '6' }, why: 'The only run holds the only bad number, so nothing is good: answer 0.' },
    { name: 'Three bad numbers, negatives', raw: { nums: '-2, 4, -2, 0, 4', badNumbers: '4, -2, 0' }, why: '-2, 4, -2 misses 0, so it is good; any longer run includes 0 together with 4 and -2: answer 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const nums = Array.from({ length: n }, () => randInt(rand, -3, 3));
    const m = randInt(rand, 1, 3);
    const pool = [-3, -2, -1, 0, 1, 2, 3];
    const bad: number[] = [];
    while (bad.length < m) {
      const x = pool[randInt(rand, 0, pool.length - 1)] ?? 0;
      if (!bad.includes(x)) bad.push(x);
    }
    return { nums: nums.join(', '), badNumbers: bad.join(', ') };
  },
});
