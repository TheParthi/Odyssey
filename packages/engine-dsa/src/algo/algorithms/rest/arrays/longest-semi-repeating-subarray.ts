import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const MAX_N = 10;

const header = solveNote(
  'returns the length of the longest stretch of nums in which at most k different values appear more than once',
  'nums and k',
  'A plain function fits: the list is read and one length comes back.',
  'Windows with a budget of "bad" items: limited repeats, limited distinct values, limited zeros.',
);

export const longestSemiRepeatingSubarray = problem<In, number>({
  id: 'longest-semi-repeating-subarray',
  title: 'Longest Semi-Repeating Subarray',
  source: restCredit(691, 'Longest Semi-Repeating Subarray', [tufPage('longest-semi-repeating-subarray', 'Longest Semi-Repeating Subarray')]),
  family: 'hashing',
  catalogueIds: ['t0691'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 9, separated by commas. 1 to 10 of them.' },
    { name: 'k', label: 'Allowed repeated values k', hint: 'A whole number from 0 up to how many numbers you entered.' },
  ],
  limits: '1–10 numbers, each 1–9; k from 0 to the count of numbers. (The original allows 100,000 numbers up to 100,000; small values make repeats common.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: 9 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 0, MAX_N);
    if (!k.ok) return k;
    if (k.input > a.input.length) return err('k', `k is ${S(k.input)} but there are only ${S(a.input.length)} numbers; k may be at most that.`);
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    let best = 0;
    for (let i = 0; i < nums.length; i++) {
      for (let j = i; j < nums.length; j++) {
        const part = nums.slice(i, j + 1);
        const repeated = new Set(part.filter((x, p) => part.indexOf(x) !== p)).size;
        if (repeated <= k) best = Math.max(best, part.length);
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const lo = typeof v['left'] === 'number' ? v['left'] : typeof v['i'] === 'number' ? v['i'] : null;
    const hi = typeof v['right'] === 'number' ? v['right'] : typeof v['j'] === 'number' ? v['j'] : null;
    const marks: Record<string, number> = {};
    const n = input.nums.length;
    if (lo !== null && lo < n) marks[typeof v['left'] === 'number' ? 'left' : 'i'] = lo;
    if (hi !== null && hi < n) marks[typeof v['right'] === 'number' ? 'right' : 'j'] = hi;
    const range: [number, number] | null = lo !== null && hi !== null && lo <= hi && hi < n ? [lo, hi] : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Grow a window from every start',
    idea: 'For each start i, extend the end j one step at a time, keeping counts of the values inside and how many values have reached a second copy. Stop extending once that number passes k. Every start is tried, so about n²/2 windows are looked at.',
    watch: ['i', 'j', 'c', 'count', 'rep', 'best'],
    listing: `function solve({ nums, k }) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    const count = new Map();
    let rep = 0;
    for (let j = i; j < nums.length; j++) {
      const c = (count.get(nums[j]) ?? 0) + 1;
      count.set(nums[j], c);
      if (c === 2) {
        rep++;
      }
      if (rep > k) {
        break;
      }
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best length at 0.', 'Any single number is a valid stretch, so the first window replaces it.', 'It only grows through Math.max below.', 'Starting at 1 also works because the list is never empty.', 'A running maximum over candidates.'),
      N(3, 'Picks the start of the stretch, i.', 'The longest stretch may begin at any index.', 'i runs from 0 to the last index.', 'A sliding window avoids restarting at every i; that is the optimal version.', 'The outer loop of an all-subarrays search.'),
      N(4, 'Makes an empty map of value counts for this start.', 'Counts must describe only the window that begins at i.', 'Keys are values, entries are how often they appear in nums[i..j].', 'An array of 10 slots works because values are 1 to 9.', 'Counting frequencies inside a window.'),
      N(5, 'Starts the number of repeated values at 0.', 'This is the quantity limited by k.', 'It grows when some value reaches its second copy.', 'Recounting repeats from the map each time costs more work.', 'Keeping a summary of a frequency map up to date.'),
      N(6, 'Extends the end of the stretch, j.', 'Each extension adds one number to the window.', 'j runs from i to the last index.', 'Starting j at i + 1 would skip the one-number window.', 'Growing a window to the right.'),
      N(7, 'Works out the new count of nums[j], c.', 'The new number may be a second, third or later copy.', 'Map.get gives undefined for a new value; ?? 0 turns that into 0, then plus one.', 'Checking count.has first takes two lookups.', 'Updating a counter that may not exist yet.'),
      N(8, 'Stores the new count in the map.', 'Later copies of the same value must see it.', 'Map.set overwrites the old count.', 'An array indexed by value would be equally fast here.', 'Writing back a frequency.'),
      N(9, 'Checks whether this value just became repeated.', 'A value counts as repeated once, at its second copy, not at every copy.', 'Exactly 2 means it was single until now.', 'Testing c >= 2 would count a value again at its third copy.', 'Counting a threshold crossing once.'),
      N(10, 'Counts one more repeated value in the window.', 'This value now appears more than once inside it.', 'rep grows by one.', 'Recomputing rep from the map would cost O(n) each time.', 'Maintaining a count of items over a threshold.'),
      N(12, 'Checks whether the window now has too many repeated values.', 'More than k repeated values breaks the rule.', 'A single comparison with k.', 'Using >= would reject windows with exactly k repeats, which are allowed.', 'Testing a window against its budget.'),
      N(13, 'Stops extending from this start.', 'Adding more numbers can never lower the number of repeated values.', 'break leaves the j loop and moves to the next start.', 'Continuing the loop would only test windows that are sure to fail.', 'Pruning a search when it cannot recover.'),
      N(15, 'Keeps the longer of the best so far and this window.', 'The window nums[i..j] obeys the rule, so its length is a candidate.', 'Its length is j - i + 1 because both ends are included.', 'An if (len > best) best = len does the same.', 'Updating a running maximum.'),
      N(18, 'Returns the longest valid length.', 'Every start has been extended as far as the rule allows.', 'best holds the largest window that obeyed the rule.', 'Returning the window\'s ends would need them stored too.', 'The end of an all-subarrays search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of n starts may extend over up to n numbers; the count map holds at most n values.' },
  },
  optimal: {
    name: 'Sliding window with a repeat counter',
    idea: 'Move a right edge across the list, adding one number at a time. When the number of values with two or more copies goes past k, move the left edge forward, removing numbers, until it is back within k. Each number enters and leaves once.',
    watch: ['right', 'c', 'count', 'rep', 'left', 'out', 'best'],
    listing: `function solve({ nums, k }) {
  const count = new Map();
  let rep = 0;
  let left = 0;
  let best = 0;
  for (let right = 0; right < nums.length; right++) {
    const c = (count.get(nums[right]) ?? 0) + 1;
    count.set(nums[right], c);
    if (c === 2) {
      rep++;
    }
    while (rep > k) {
      const out = count.get(nums[left]) - 1;
      count.set(nums[left], out);
      if (out === 1) {
        rep--;
      }
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Makes the map of value counts inside the window.', 'Both edges update it, so it always describes nums[left..right].', 'Keys are values, entries are how many copies the window holds.', 'An array of 10 slots works because values are 1 to 9.', 'Counting frequencies inside a sliding window.'),
      N(3, 'Starts the number of repeated values at 0.', 'This is the quantity the window must keep at k or below.', 'It changes only when a count crosses between 1 and 2.', 'Recounting from the map at every step would cost O(n).', 'Keeping a summary of a frequency map up to date.'),
      N(4, 'Puts the left edge at the start, left.', 'The window begins as the empty stretch before index 0.', 'left only ever moves to the right.', 'Restarting left for every right is the brute force.', 'Opening a sliding window.'),
      N(5, 'Starts the best length at 0.', 'The first number makes a valid window and replaces it.', 'It only grows through Math.max below.', 'Starting at 1 also works because the list is never empty.', 'A running maximum over windows.'),
      N(6, 'Moves the right edge over every index, right.', 'Each number joins the window exactly once.', 'right runs from 0 to the last index.', 'A while loop with a manual right++ works the same.', 'Growing a sliding window to the right.'),
      N(7, 'Works out the new count of the entering number, c.', 'It may be the value\'s first, second or later copy in the window.', 'Map.get gives undefined for a new value; ?? 0 makes it 0, then plus one.', 'Checking count.has first takes two lookups.', 'Updating a counter that may not exist yet.'),
      N(8, 'Stores the new count in the map.', 'The left edge will read it when this value leaves.', 'Map.set overwrites the old count.', 'An array indexed by value would be equally fast here.', 'Writing back a frequency.'),
      N(9, 'Checks whether this value just became repeated.', 'A value counts once as repeated, when its second copy arrives.', 'Exactly 2 marks the crossing.', 'Testing c >= 2 would count a value again at its third copy.', 'Counting a threshold crossing once.'),
      N(10, 'Counts one more repeated value in the window.', 'The window now holds this value at least twice.', 'rep grows by one.', 'Nothing cheaper tracks the number of repeated values.', 'Maintaining a count of items over a threshold.'),
      N(12, 'Shrinks while the window has more than k repeated values.', 'The window must obey the rule before its length can count.', 'Each pass removes the leftmost number.', 'Shrinking by a single step can leave the window still too big.', 'The shrink loop of a variable-size sliding window.'),
      N(13, 'Lowers the count of the leaving number, out.', 'nums[left] is about to drop out of the window.', 'Its count is at least 1, so out is at least 0.', 'Deleting the key at 0 would keep the map smaller, at the cost of a line.', 'Removing an item from a window\'s frequencies.'),
      N(14, 'Stores the lowered count in the map.', 'Later lookups must see the window without this copy.', 'Map.set overwrites the old count.', 'count.delete when out is 0 is a tidy alternative.', 'Writing back a frequency.'),
      N(15, 'Checks whether this value just stopped being repeated.', 'Dropping from 2 copies to 1 removes it from the repeated values.', 'Exactly 1 marks the crossing back down.', 'Testing out < 2 would also fire when dropping from 1 to 0.', 'Counting a threshold crossing once.'),
      N(16, 'Counts one fewer repeated value in the window.', 'This value now appears only once inside it.', 'rep shrinks by one.', 'Recomputing rep from the map would cost O(n) each time.', 'Maintaining a count of items over a threshold.'),
      N(18, 'Moves the left edge one place right.', 'The leftmost number has been removed from the counts.', 'left grows by one each pass.', 'Jumping left further needs stored positions, with no gain in speed.', 'Advancing the left edge of a sliding window.'),
      N(20, 'Keeps the longer of the best so far and this window.', 'The window nums[left..right] now obeys the rule.', 'Its length is right - left + 1 because both ends are included.', 'An if (len > best) best = len does the same.', 'Updating a running maximum over windows.'),
      N(22, 'Returns the longest valid length.', 'Every right edge has been paired with the furthest-left start that obeys the rule.', 'best holds the largest such window.', 'Returning the window\'s ends would need them stored too.', 'The end of a sliding-window pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each number enters the window once and leaves at most once; the count map holds at most n values.' },
  },
  teaching: {
    statement: 'You get a list of whole numbers and a whole number k. Call a stretch of consecutive numbers semi-repeating when at most k different values appear in it more than once. A value with five copies still counts as one repeated value. Return the length of the longest semi-repeating stretch.',
    inputFormat: 'nums: a list of positive whole numbers. k: a whole number from 0 to the length of nums.',
    outputFormat: 'One number: the length of the longest semi-repeating stretch.',
    intuition: 'Making a stretch longer can only add repeated values, never remove them. So for every end, the valid starts form a block, and a left edge that only moves forward finds the furthest-left valid start. Track how many values sit at two or more copies.',
    bruteForce: 'From every start, extend to the right while the number of repeated values stays within k: O(n²) time, O(n) memory.',
    optimal: 'Sliding window: add on the right, shrink from the left while more than k values repeat, and record the length: O(n) time, O(n) memory.',
    edgeCases: ['A single number → the answer is 1 for any k.', 'k = 0 → the stretch must hold no repeats at all: the longest run of distinct values.', 'All numbers equal with k ≥ 1 → the whole list counts: only one value repeats.', 'With 100,000 numbers the O(n²) version is too slow.'],
    mistakes: ['Counting every extra copy as a new repeat, instead of each repeated value once.', 'Updating the repeat counter at c >= 2 or out < 2, so it moves at the wrong crossings.', 'Using an if instead of a while to shrink the window.'],
    hints: ['If a stretch has too many repeated values, can a longer stretch that contains it ever be fine?', 'When a copy enters or leaves the window, at what count does the number of repeated values change?'],
    interview: 'Pin down the definition first: repeated values are counted by value, not by copy. Then it is the standard "longest window with at most k bad things" pattern; say why the window is monotone and that each index moves at most twice.',
  },
  examples: [
    { name: 'One repeat allowed', raw: { nums: '4, 5, 4, 6, 5, 6, 7', k: '1' }, why: 'The stretch 4, 6, 5, 6, 7 has only 6 repeated, length 5; anything longer repeats two values.' },
    { name: 'No repeats allowed', raw: { nums: '5, 3, 1, 3, 2, 1', k: '0' }, why: 'With k = 0 the window must hold distinct values; the left edge drops a value seen once (5) and then the first 3. Answer 3.' },
    { name: 'One number', raw: { nums: '7', k: '0' }, why: 'The smallest list: one number never repeats, so the answer is 1.' },
    { name: 'All copies of one value', raw: { nums: '2, 2, 2, 2', k: '1' }, why: 'The value 2 counts as a single repeated value however many copies it has, so the whole list is valid.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? 3 : 9;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums: nums.join(', '), k: S(randInt(rand, 0, Math.min(n, 3))) };
  },
});
