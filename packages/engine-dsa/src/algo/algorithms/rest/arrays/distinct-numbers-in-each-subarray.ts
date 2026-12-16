import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns, for every window of k neighbouring entries, how many different values that window holds',
  'nums and k',
  'A plain function is enough; the windows are read from the array and nothing is changed.',
  'Rolling statistics: distinct visitors per k-minute window, distinct products per k orders.',
);

/** The array with the current window shaded and the table of values counted in it. */
function windowViz(values: ReadonlyArray<number>, start: number | null, end: number | null, at: number | null, table: ReadonlyArray<{ key: string; value: string }>, hot: string | null): Viz {
  const highlight: number[] = [];
  if (start !== null && end !== null) for (let x = Math.max(0, start); x <= Math.min(end, values.length - 1); x++) highlight.push(x);
  const marks: Record<string, number> = {};
  if (start !== null && start >= 0 && start < values.length) marks['start'] = start;
  if (at !== null && at >= 0 && at < values.length) marks['i'] = at;
  return { kind: 'hash', values: [...values], marks, highlight, table, hot, found: null };
}

export const distinctNumbersInEachSubarray = problem<In, number[]>({
  id: 'distinct-numbers-in-each-subarray',
  title: 'Distinct Numbers in Each Subarray',
  source: restCredit(226, 'Distinct Numbers in Each Subarray', [
    page('TakeUForward practice page: "Distinct Numbers in Each Subarray"', 'https://takeuforward.org/practice/dsa/distinct-numbers-in-each-subarray'),
    doocs(1852, 'Distinct Numbers in Each Subarray'),
    leetcode('distinct-numbers-in-each-subarray', 1852, 'Distinct Numbers in Each Subarray'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0226'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 20, separated by commas. 1 to 10 of them.' },
    { name: 'k', label: 'Window size k', hint: 'A whole number from 1 up to how many numbers you entered.' },
  ],
  limits: '1–10 numbers, each 1–20; 1 ≤ k ≤ how many numbers there are. (The original allows up to 100,000 numbers, each up to 100,000; ten keeps every window visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 20 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, a.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const out: number[] = [];
    for (let s = 0; s + k <= nums.length; s++) {
      const sorted = nums.slice(s, s + k).sort((x, y) => x - y);
      out.push(sorted.filter((x, t) => t === 0 || x !== sorted[t - 1]).length);
    }
    return out;
  },
  format: (o) => `[${o.map(S).join(', ')}]`,
  pic(v, input) {
    const k = input.k;
    if (v['count'] instanceof Map) {
      const count = v['count'] as Map<number, number>;
      const i = typeof v['i'] === 'number' ? v['i'] : null;
      const table = [...count].map(([key, value]) => ({ key: S(key), value: S(value) }));
      const hot = typeof v['out'] === 'number' ? S(v['out']) : i !== null && i < input.nums.length ? S(input.nums[i]) : null;
      return windowViz(input.nums, i === null ? null : i - k + 1, i, i, table, hot);
    }
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const j = typeof v['j'] === 'number' ? v['j'] : null;
    const table = v['seen'] instanceof Set ? [...(v['seen'] as Set<number>)].map((x) => ({ key: S(x), value: 'seen' })) : [];
    const hot = j !== null && j < input.nums.length ? S(input.nums[j]) : null;
    return windowViz(input.nums, i, i === null ? null : i + k - 1, j, table, hot);
  },
  brute: {
    name: 'Count each window from scratch',
    idea: 'For every starting index, put the k entries of that window into a fresh set and report the set\'s size. Simple and clearly right, but every window is rebuilt from nothing, so the work is about (n - k + 1) × k.',
    watch: ['i', 'j', 'seen', 'ans'],
    listing: `function solve({ nums, k }) {
  const ans = [];
  for (let i = 0; i + k <= nums.length; i++) {
    const seen = new Set();
    for (let j = i; j < i + k; j++) {
      seen.add(nums[j]);
    }
    ans.push(seen.size);
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Creates the empty answer list, ans.', 'One count per window will be appended, in window order.', 'An empty array that grows with push.', 'Pre-sizing it to n - k + 1 slots works too but needs an index.', 'Collecting one result per window.'),
      N(3, 'Picks the start i of the next window.', 'Every window of k neighbours starts somewhere from 0 to n - k.', 'The test i + k <= nums.length stops once the window would run past the end.', 'Looping to nums.length and checking inside would waste passes.', 'Enumerating all fixed-size windows.'),
      N(4, 'Makes a fresh, empty set for this window.', 'A set keeps each value once, so its size is the distinct count.', 'new Set() starts empty for every window.', 'Reusing one set would need removals, which is the optimal idea.', 'Counting distinct values in one group.'),
      N(5, 'Walks j over the k positions of the window.', 'Every entry in the window must be looked at.', 'j runs from i up to i + k - 1.', 'Slicing the window first would copy it for nothing.', 'Visiting each member of a fixed window.'),
      N(6, 'Adds the value at j to the set.', 'Repeated values collapse into one entry, which is the point.', 'Set.add ignores a value that is already present.', 'An object or Map with counts also works but is more than needed here.', 'De-duplicating as you go.'),
      N(8, 'Appends the window\'s distinct count.', 'The set now holds each different value of the window once.', 'seen.size is that number.', 'Sorting the window and counting changes would also work, at O(k log k).', 'Recording the result of one window.'),
      N(10, 'Returns the list of counts.', 'Every window has been measured, from left to right.', 'ans has n - k + 1 entries.', 'Printing as you go would lose the list the caller wants.', 'The end of a window-by-window scan.'),
    ],
    complexity: { time: 'O((n - k + 1) · k)', space: 'O(k)', reason: 'Each of the n - k + 1 windows reads its k entries into a new set; the set holds at most k values.' },
  },
  optimal: {
    name: 'Slide one window with a count map',
    idea: 'Keep a map from value to how many times it appears in the current window. Moving the window right adds one entry and removes one; when a value\'s count falls to 0 it is deleted, so the map\'s size is always the distinct count.',
    watch: ['i', 'out', 'count', 'ans'],
    listing: `function solve({ nums, k }) {
  const count = new Map();
  const ans = [];
  for (let i = 0; i < nums.length; i++) {
    count.set(nums[i], (count.get(nums[i]) ?? 0) + 1);
    if (i >= k) {
      const out = nums[i - k];
      count.set(out, count.get(out) - 1);
      if (count.get(out) === 0) {
        count.delete(out);
      }
    }
    if (i >= k - 1) {
      ans.push(count.size);
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Creates the count map for the current window.', 'It records how many copies of each value are inside the window right now.', 'A Map from value to count; it starts empty.', 'An array indexed by value works when values are small (here up to 20).', 'Sliding windows that need per-value counts.'),
      N(3, 'Creates the empty answer list, ans.', 'One distinct count per full window is appended.', 'An empty array that grows with push.', 'Writing into a pre-sized array would need a separate index.', 'Collecting one result per window.'),
      N(4, 'Moves the right edge of the window to i.', 'Each pass brings exactly one new entry into the window.', 'i runs over every index once, so the whole scan is linear.', 'Two nested loops would rebuild each window, the brute force.', 'The main loop of a fixed-size sliding window.'),
      N(5, 'Counts the entry that just came in.', 'The new value is now part of the window one more time.', 'get returns undefined for a new value, so ?? 0 starts it at zero before adding 1.', 'Checking has() first and branching does the same in two lines.', 'Adding an element to a counted window.'),
      N(6, 'Checks whether the window has grown past k entries.', 'Once i reaches k, the entry k places back has fallen out of the window.', 'The window is i - k + 1 .. i, so index i - k is the one leaving.', 'Comparing a size variable with k is the same test.', 'Deciding when a fixed window must shrink on the left.'),
      N(7, 'Names the value leaving the window, out.', 'It sits k places behind the entry that just arrived.', 'Reads nums[i - k].', 'A separate left pointer would hold the same index.', 'Finding the element that drops off a sliding window.'),
      N(8, 'Lowers the count of the leaving value by one.', 'One copy of it is no longer inside the window.', 'The value is certainly in the map, so get returns a number.', 'Storing counts in an array would make this arr[out]--.', 'Removing an element from a counted window.'),
      N(9, 'Checks whether that was its last copy.', 'A value with count 0 is no longer in the window and must not be counted.', 'Compares the new count with 0.', 'Leaving zero entries in the map would make size wrong.', 'Keeping a map\'s size equal to the number of live keys.'),
      N(10, 'Deletes the value from the map.', 'Its last copy has left, so the map size drops by one.', 'Map.delete removes the key entirely.', 'Counting non-zero entries each time would cost O(k) per window.', 'Pruning dead keys so size stays meaningful.'),
      N(13, 'Checks whether the window is full yet.', 'Only windows of exactly k entries are reported; the first k - 1 passes are still filling up.', 'The window is full from i = k - 1 on.', 'Pre-filling the first k - 1 entries in a separate loop is the same idea.', 'Skipping the warm-up of a sliding window.'),
      N(14, 'Records the window\'s distinct count.', 'Every value still in the map appears at least once in the window.', 'count.size is the number of keys.', 'Keeping a separate "distinct" counter updated on 0→1 and 1→0 also works.', 'Reading the answer off a maintained structure.'),
      N(17, 'Returns the list of counts.', 'Each full window contributed one count, left to right.', 'ans has n - k + 1 entries.', 'Nothing else needs returning.', 'The end of a sliding-window scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(k)', reason: 'Each index enters the window once and leaves once, each with O(1) map work; the map never holds more than k keys.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers and a window size k. Slide a window of k neighbouring entries from the left end to the right end, one step at a time. For each position of the window, report how many different values it contains.',
    inputFormat: 'nums: a list of positive whole numbers. k: a whole number from 1 to the length of nums.',
    outputFormat: 'A list of n - k + 1 numbers: the distinct count of each window, from the leftmost window to the rightmost.',
    intuition: 'Two neighbouring windows share all but two entries: one leaves on the left and one arrives on the right. If you keep a count of every value in the window, updating it for those two entries is enough, and the number of values with a non-zero count is the answer.',
    bruteForce: 'Rebuild a set for every window and report its size: O((n - k + 1) · k) time, O(k) memory.',
    optimal: 'Slide a single window, keeping a value → count map; delete a value when its count reaches 0 and read the map\'s size after each step: O(n) time, O(k) memory.',
    edgeCases: ['k = 1 → every window has one entry, so every count is 1.', 'k = n → there is a single window: the whole list.', 'All entries equal → every window has exactly 1 distinct value.', 'With up to 100,000 numbers, rebuilding each window is too slow; the sliding map is needed.'],
    mistakes: ['Forgetting to delete a value whose count dropped to 0, so the map size counts values no longer in the window.', 'Removing the wrong index when the window moves (it is i - k, not i - k + 1).', 'Reporting a count before the first window is full.'],
    hints: ['Two neighbouring windows differ in only two entries. What changes when one leaves and one arrives?', 'How can a map tell you how many different values are present if some counts can drop to zero?'],
    interview: 'State the brute force, then point out the overlap between neighbouring windows. Mention that an array of counts can replace the map when values are small, and that a running "distinct" counter avoids relying on map size.',
  },
  examples: [
    { name: 'Repeats inside windows', raw: { nums: '1, 2, 3, 2, 2, 1, 3', k: '3' }, why: 'Windows hold repeated values, and a value\'s last copy leaves the window more than once, exercising the delete.' },
    { name: 'Window of one', raw: { nums: '4, 4, 7', k: '1' }, why: 'k = 1: every window holds one value, so every count is 1.' },
    { name: 'Whole list is one window', raw: { nums: '5, 1, 5, 9', k: '4' }, why: 'k = n: a single window, nothing ever leaves.' },
    { name: 'All equal', raw: { nums: '6, 6, 6, 6, 6', k: '2' }, why: 'A value leaves but another copy stays, so its count drops without reaching 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 3 : 20;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums: nums.join(', '), k: S(randInt(rand, 1, n)) };
  },
});
