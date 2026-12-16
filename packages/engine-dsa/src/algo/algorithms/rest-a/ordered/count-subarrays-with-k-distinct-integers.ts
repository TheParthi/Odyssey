import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
  readonly m: number;
}

const header = solveNote(
  'counts the contiguous subarrays that hold exactly k different values, each of them at least m times',
  'nums, k and m',
  'A plain function is enough: the work is windows over one array with frequency maps.',
  'Counting subarrays under rules about how many distinct values they hold and how often.',
);

export const countSubarraysWithKDistinctIntegers = problem<In, number>({
  id: 'count-subarrays-with-k-distinct-integers',
  title: 'Count Subarrays With K Distinct Integers',
  source: restCredit(1325, 'Count Subarrays With K Distinct Integers', [
    page('TakeUForward practice page: "Count Subarrays With K Distinct Integers"', 'https://takeuforward.org/practice/dsa/count-subarrays-with-k-distinct-integers'),
  ]),
  family: 'hashing',
  catalogueIds: ['t1325'],
  fields: [
    { name: 'nums', label: 'nums', hint: '1 to 8 whole numbers from 1 to 9.' },
    { name: 'k', label: 'k (distinct values)', hint: 'A whole number from 1 to the length of nums.' },
    { name: 'm', label: 'm (minimum repeats)', hint: 'A whole number from 1 to the length of nums.' },
  ],
  limits: '1–8 numbers from 1 to 9; 1 ≤ k, m ≤ length. (The original allows 100,000 numbers up to 100,000; eight keeps every step readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 1, hi: 9 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, a.input.length);
    if (!k.ok) return k;
    const m = intValue(raw['m'], 'm', 1, a.input.length);
    if (!m.ok) return m;
    return { ok: true, input: { nums: a.input, k: k.input, m: m.input } };
  },
  oracle({ nums, k, m }) {
    let found = 0;
    for (let a = 0; a < nums.length; a++) {
      for (let b = a; b < nums.length; b++) {
        const tally: Record<string, number> = {};
        for (const x of nums.slice(a, b + 1)) tally[S(x)] = (tally[S(x)] ?? 0) + 1;
        const counts = Object.values(tally);
        if (counts.length === k && counts.filter((c) => c < m).length === 0) found += 1;
      }
    }
    return found;
  },
  format: (o) => S(o),
  pic(v, input) {
    const n = input.nums.length;
    const marks: Record<string, number> = {};
    const put = (name: string, at: unknown): void => {
      if (typeof at === 'number' && at >= 0 && at < n) marks[name] = at;
    };
    put('l', v['l']);
    put('lo', v['lo']);
    put('mid', v['mid']);
    put('r', v['r']);
    const left = typeof v['l'] === 'number' ? v['l'] : typeof v['lo'] === 'number' ? v['lo'] : -1;
    const right = typeof v['r'] === 'number' ? v['r'] : -1;
    const range: [number, number] | null = left >= 0 && right >= left && right < n ? [left, right] : null;
    return arrayViz(input.nums, { marks, highlight: typeof v['r'] === 'number' && v['r'] < n ? [v['r']] : [], range });
  },
  brute: {
    name: 'Fix the left end, grow the right end',
    idea: 'For every left end, extend the subarray one element at a time while keeping a frequency map and a count of values that have reached m copies. Once more than k values appear, no longer subarray from this left end can qualify, so stop; otherwise count the subarray when it has exactly k values and all k have reached m.',
    watch: ['n', 'total', 'l', 'freq', 'atLeastM', 'r', 'v'],
    listing: `function solve({ nums, k, m }) {
  const n = nums.length;
  let total = 0;
  for (let l = 0; l < n; l++) {
    const freq = new Map();
    let atLeastM = 0;
    for (let r = l; r < n; r++) {
      const v = nums[r];
      freq.set(v, (freq.get(v) ?? 0) + 1);
      if (freq.get(v) === m) {
        atLeastM++;
      }
      if (freq.size > k) {
        break;
      }
      if (freq.size === k && atLeastM === k) {
        total++;
      }
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Stores the length of nums as n.', 'Both loops run up to n.', 'Reads nums.length once.', 'Reading nums.length in each loop test works too.', 'Naming a size used by nested loops.'),
      N(3, 'Starts the count of good subarrays at 0.', 'Each qualifying subarray adds one.', 'A plain counter that only grows.', 'Collecting the subarrays would also show them but costs memory.', 'Counting with a neutral start.'),
      N(4, 'Takes each index l as the left end.', 'Every subarray has exactly one left end.', 'l runs from 0 to n - 1.', 'Fixing the right end and growing leftwards works the same.', 'Enumerating subarrays by their start.'),
      N(5, 'Makes a fresh frequency map for subarrays starting at l.', 'Counts from another left end do not apply.', 'A Map from value to how often it appears in nums[l..r].', 'An array indexed by value works for small values.', 'Tracking counts in a growing window.'),
      N(6, 'Starts the number of values with at least m copies at 0.', 'Comparing it with k avoids rescanning the map for every subarray.', 'Raised when a value\'s count reaches exactly m.', 'Checking every count in the map each time costs O(k) more.', 'Keeping a summary of a frequency map.'),
      N(7, 'Grows the subarray to end at r.', 'Each r gives one new subarray nums[l..r].', 'r runs from l to n - 1.', 'Rebuilding counts from scratch for every r costs an extra factor n.', 'Extending a window one element at a time.'),
      N(8, 'Reads the new element nums[r] as v.', 'v is the value whose count changes.', 'A plain array read.', 'Using nums[r] inline repeats the read.', 'Naming the value under the cursor.'),
      N(9, 'Adds one to the count of v.', 'nums[l..r] now includes this copy of v.', 'get with ?? 0 for a new value, then set the sum.', 'An array of counts would avoid the ?? for small values.', 'Incrementing a frequency in a map.'),
      N(10, 'Checks whether v has just reached m copies.', 'Exactly at m, v becomes "frequent enough"; beyond m it already was.', 'Compares the new count with m using ===.', 'Testing >= m would count the same value several times.', 'Detecting a threshold being crossed.'),
      N(11, 'Counts one more value with at least m copies.', 'Counts only grow as r grows, so it never needs to drop.', 'atLeastM grows by one.', 'Keeping a set of such values works too.', 'Maintaining a summary counter.'),
      N(13, 'Checks whether more than k different values appear.', 'Longer subarrays from l keep all of them, so none can have exactly k.', 'freq.size is the number of distinct values in nums[l..r].', 'Continuing to the end gives the same count but wastes steps.', 'Stopping a window once it can never qualify again.'),
      N(14, 'Stops growing this left end.', 'Every further r would also have too many values.', 'break leaves the inner loop.', 'A flag checked in the loop test works too.', 'Early exit on a monotone rule.'),
      N(16, 'Checks for exactly k values, each at least m times.', 'That is the rule for a good subarray.', 'freq.size is k and all k values passed m.', 'Looping over the map instead of using atLeastM costs O(k).', 'Testing a window against the rule.'),
      N(17, 'Counts nums[l..r] as a good subarray.', 'It has exactly k values, all frequent enough.', 'total grows by one.', 'Recording [l, r] would list the subarrays.', 'Incrementing a result counter.'),
      N(21, 'Returns the number of good subarrays.', 'Every subarray was considered or ruled out by the early stop.', 'total is 0 when none qualifies.', 'Returning the list of subarrays answers a different question.', 'The end of a nested enumeration.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(k)', reason: 'Each left end grows its right end at most to n with O(1) map work per step; the map holds at most k + 1 values before the early stop.' },
  },
  optimal: {
    name: 'Two shrinking windows and the m-th latest positions',
    idea: 'For each right end r, the left ends with exactly k values form one stretch [lo, mid - 1]: lo is the leftmost start with at most k values, mid the leftmost with at most k - 1. Inside that stretch the set of values is fixed, and value u has m copies in nums[l..r] exactly when l is at or before the m-th latest position of u. So the good left ends run from lo to the smallest of those positions (and to mid - 1).',
    watch: ['n', 'pos', 'inBig', 'inSmall', 'lo', 'mid', 'total', 'r', 'v', 'u', 'p', 'limit'],
    listing: `function solve({ nums, k, m }) {
  const n = nums.length;
  const pos = new Map();
  const inBig = new Map();
  const inSmall = new Map();
  let lo = 0;
  let mid = 0;
  let total = 0;
  for (let r = 0; r < n; r++) {
    const v = nums[r];
    if (!pos.has(v)) {
      pos.set(v, []);
    }
    pos.get(v).push(r);
    inBig.set(v, (inBig.get(v) ?? 0) + 1);
    inSmall.set(v, (inSmall.get(v) ?? 0) + 1);
    while (inBig.size > k) {
      const u = nums[lo];
      inBig.set(u, inBig.get(u) - 1);
      if (inBig.get(u) === 0) {
        inBig.delete(u);
      }
      lo++;
    }
    while (inSmall.size > k - 1) {
      const u = nums[mid];
      inSmall.set(u, inSmall.get(u) - 1);
      if (inSmall.get(u) === 0) {
        inSmall.delete(u);
      }
      mid++;
    }
    if (inBig.size < k) {
      continue;
    }
    let limit = mid - 1;
    for (const u of inBig.keys()) {
      const p = pos.get(u);
      limit = Math.min(limit, p.length >= m ? p[p.length - m] : -1);
    }
    if (limit >= lo) {
      total += limit - lo + 1;
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Stores the length of nums as n.', 'The right end r runs up to n.', 'Reads nums.length once.', 'Reading nums.length in the loop test works too.', 'Naming a size used by the main loop.'),
      N(3, 'Makes a map from each value to the list of positions where it appeared so far.', 'The m-th latest position of a value tells how far left a start may go and still keep m copies.', 'Each list grows by push as r moves right, so it stays sorted.', 'Keeping only the last m positions per value saves memory.', 'Remembering occurrences to answer "m-th latest" in O(1).'),
      N(4, 'Makes the frequency map of the wide window [lo, r].', 'lo is the leftmost start whose subarray has at most k values.', 'A Map from value to count, shrunk from the left when too many values appear.', 'An array of counts works for small values.', 'A sliding window with "at most k distinct".'),
      N(5, 'Makes the frequency map of the narrow window [mid, r].', 'mid is the leftmost start with at most k - 1 values, so starts before mid have k or more.', 'Same kind of map, with the limit k - 1.', 'Counting "at most k" minus "at most k - 1" is the usual trick for "exactly k".', 'A second sliding window one value tighter.'),
      N(6, 'Starts the wide window\'s left edge at 0.', 'Left edges only move right as r grows.', 'lo is raised inside the first while loop.', 'Recomputing it from scratch per r would cost O(n) each time.', 'The left pointer of a sliding window.'),
      N(7, 'Starts the narrow window\'s left edge at 0.', 'It also only moves right.', 'mid is raised inside the second while loop.', 'Same remark as for lo.', 'The left pointer of a second window.'),
      N(8, 'Starts the count of good subarrays at 0.', 'Each right end adds the number of good starts.', 'A plain counter that grows by whole stretches.', 'Adding one subarray at a time is the brute force.', 'Counting subarrays by their right end.'),
      N(9, 'Takes each index r as the right end.', 'Every subarray has exactly one right end.', 'r runs from 0 to n - 1.', 'Fixing the left end instead needs different bookkeeping.', 'Enumerating subarrays by their end.'),
      N(10, 'Reads the new element nums[r] as v.', 'v enters both windows and its position list.', 'A plain array read.', 'Using nums[r] inline repeats the read.', 'Naming the value under the cursor.'),
      N(11, 'Checks whether v has no position list yet.', 'A first sighting needs an empty list before pushing.', 'Map has() on the value.', 'A ?? default inside one expression works too.', 'Creating a bucket on first use.'),
      N(12, 'Creates an empty position list for v.', 'Its positions will be pushed in increasing order.', 'Map set with a new array.', 'Creating all lists up front needs the set of values first.', 'Initialising a bucket.'),
      N(14, 'Records r as the latest position of v.', 'The m-th latest position will be read from the end of this list.', 'push keeps the list sorted because r only grows.', 'A ring buffer of size m would keep only what is needed.', 'Appending to an occurrence list.'),
      N(15, 'Adds v to the wide window\'s counts.', 'The wide window now ends at r.', 'get with ?? 0, then set the sum.', 'An array of counts works for small values.', 'Growing a sliding window on the right.'),
      N(16, 'Adds v to the narrow window\'s counts.', 'The narrow window also ends at r.', 'Same update on the second map.', 'Same remark as for the wide window.', 'Growing a second window on the right.'),
      N(17, 'Shrinks the wide window while it holds more than k values.', 'lo must be the leftmost start with at most k values.', 'The test reads the number of keys in inBig.', 'Recounting distinct values per start would be quadratic.', 'Restoring an "at most k distinct" window.'),
      N(18, 'Reads the value leaving the wide window as u.', 'Its count must drop by one.', 'nums[lo] is the leftmost element of the window.', 'Using nums[lo] inline repeats the read.', 'Naming the element that leaves.'),
      N(19, 'Lowers the count of u in the wide window.', 'nums[lo] is no longer inside.', 'Subtracts one with get and set.', 'An array of counts would be a plain decrement.', 'Shrinking a window from the left.'),
      N(20, 'Checks whether u has no copies left in the wide window.', 'A value with count 0 must leave the map, or the distinct count is wrong.', 'Compares the new count with 0.', 'Keeping zero entries and counting non-zero ones is slower.', 'Keeping a map\'s size equal to the distinct count.'),
      N(21, 'Removes u from the wide window\'s map.', 'inBig.size now counts the values still inside.', 'Map delete on the key.', 'Nothing simpler keeps size exact.', 'Dropping an empty bucket.'),
      N(23, 'Moves the wide window\'s left edge one step right.', 'The element at the old lo has been removed.', 'lo grows by one.', 'A for loop could not express "until the rule holds".', 'Advancing the left pointer.'),
      N(25, 'Shrinks the narrow window while it holds more than k - 1 values.', 'mid must be the leftmost start with at most k - 1 values.', 'The test reads the number of keys in inSmall.', 'Same remark as for the wide window.', 'Restoring an "at most k - 1 distinct" window.'),
      N(26, 'Reads the value leaving the narrow window as u.', 'Its count must drop by one.', 'nums[mid] is the leftmost element of the window.', 'Using nums[mid] inline repeats the read.', 'Naming the element that leaves.'),
      N(27, 'Lowers the count of u in the narrow window.', 'nums[mid] is no longer inside.', 'Subtracts one with get and set.', 'An array of counts would be a plain decrement.', 'Shrinking a window from the left.'),
      N(28, 'Checks whether u has no copies left in the narrow window.', 'A value with count 0 must leave the map.', 'Compares the new count with 0.', 'Keeping zero entries is slower to count.', 'Keeping a map\'s size equal to the distinct count.'),
      N(29, 'Removes u from the narrow window\'s map.', 'inSmall.size now counts the values still inside.', 'Map delete on the key.', 'Nothing simpler keeps size exact.', 'Dropping an empty bucket.'),
      N(31, 'Moves the narrow window\'s left edge one step right.', 'The element at the old mid has been removed.', 'mid grows by one.', 'Same remark as for lo.', 'Advancing the left pointer.'),
      N(33, 'Checks whether even the widest allowed window has fewer than k values.', 'Then no subarray ending at r has exactly k values.', 'inBig.size below k means [lo, r] is short of values.', 'Letting the later checks produce 0 works too, with more steps.', 'Skipping a right end that cannot contribute.'),
      N(34, 'Moves on to the next right end.', 'Nothing ending at r can be good.', 'continue jumps to the next r.', 'An else around the rest works with deeper nesting.', 'Skipping work early.'),
      N(36, 'Starts the last allowed left end at mid - 1.', 'Starts from mid onwards have fewer than k values.', 'limit is lowered below by the m-copies rule.', 'Starting at r and capping later is equivalent but less clear.', 'The right edge of a range of valid starts.'),
      N(37, 'Walks over the k values of the window [lo, r].', 'Every one of them must keep m copies in the subarray.', 'Iterates the keys of inBig, which are exactly those values.', 'An ordered set of m-th latest positions gives the minimum in O(log n) instead of O(k).', 'Taking a minimum over a set.'),
      N(38, 'Fetches the position list of value u as p.', 'Its m-th entry from the end bounds the start.', 'Map get; every value in the window has a list.', 'Reading pos.get(u) twice on the next line works but repeats the lookup.', 'Looking up a bucket.'),
      N(39, 'Lowers limit to u\'s m-th latest position, or to -1 if u has fewer than m copies so far.', 'nums[l..r] holds m copies of u exactly when l is at or before that position.', 'p[p.length - m] is the m-th latest position; -1 rules every start out.', 'Counting copies of u for each candidate start would be quadratic.', 'Turning a count rule into a position bound.'),
      N(41, 'Checks whether any start is left between lo and limit.', 'Starts in [lo, limit] have exactly k values, each at least m times.', 'Compares limit with lo.', 'Taking Math.max(0, limit - lo + 1) is the same count.', 'Testing whether a range is empty.'),
      N(42, 'Adds the number of good starts for this right end.', 'Each start from lo to limit gives one good subarray ending at r.', 'The range length limit - lo + 1.', 'Counting them one by one is the brute force.', 'Counting a whole range at once.'),
      N(45, 'Returns the number of good subarrays.', 'Every right end added all of its good starts.', 'total is 0 when none qualifies.', 'Returning the ranges would list the subarrays.', 'The end of a counting sweep.'),
    ],
    complexity: { time: 'O(n·k)', space: 'O(n)', reason: 'Both windows move each pointer at most n times in total, and each right end takes a minimum over the k values in the window; the position lists hold n indices.' },
  },
  teaching: {
    statement: 'You are given an array nums and two numbers k and m. Count the contiguous subarrays that contain exactly k different values, where each of those values appears at least m times inside the subarray.',
    inputFormat: 'nums: whole numbers; k: the exact number of different values; m: the minimum number of copies of each.',
    outputFormat: 'One number: how many subarrays qualify.',
    intuition: 'Fix the right end. Starts with exactly k values form one stretch, found with two sliding windows (at most k values, at most k - 1 values). Inside that stretch the values are fixed and their counts only shrink as the start moves right, so the good starts are a prefix of the stretch, ending where the first value would drop below m copies.',
    bruteForce: 'Fix each left end, extend to the right with a frequency map and a counter of values that reached m, stop once more than k values appear: O(n²).',
    optimal: 'For each right end keep two windows for "at most k" and "at most k - 1" values, and bound the start by the m-th latest position of every value in the window: O(n·k), or O(n log n) with an ordered set of those positions.',
    edgeCases: ['A single element with k = 1 and m = 1: one good subarray.', 'k larger than the number of different values in nums: the answer is 0.', 'm larger than any value\'s total count: the answer is 0.', 'All elements equal with k = 1: every subarray of length at least m counts.', 'With 100,000 elements (original) the quadratic scan is too slow.'],
    mistakes: ['Counting subarrays with at most k values instead of exactly k.', 'Counting a value as "frequent" each time its count passes m instead of once when it reaches m.', 'Forgetting that the m-copies rule must hold for every one of the k values, not just one.', 'Using a 32-bit counter when the answer can reach about n²/2 in the original limits.'],
    hints: ['For a fixed right end, which starts give exactly k different values?', 'Within those starts, how do the counts change as the start moves right?', 'For one value, how far left can the start go and still keep m copies of it?'],
    interview: 'Show the brute force first, then split the rule: "exactly k values" becomes a stretch of starts via two windows, and "each at least m times" becomes a bound from each value\'s m-th latest position. Mention that an ordered set (or a heap with lazy deletion) of those positions brings the minimum to O(log n).',
  },
  examples: [
    { name: 'Two values, twice each', raw: { nums: '7, 7, 3, 3, 3, 9, 7', k: '2', m: '2' }, why: 'Only stretches holding 7 and 3 at least twice each qualify: [7 7 3 3] and [7 7 3 3 3], so 2.' },
    { name: 'Exactly two values', raw: { nums: '1, 2, 1, 2, 3', k: '2', m: '1' }, why: 'With m = 1 this counts subarrays with exactly two different values: six mixing 1 and 2, plus [2 3], so 7.' },
    { name: 'No value repeats enough', raw: { nums: '4, 6, 4', k: '1', m: '2' }, why: 'The two 4s are split by a 6, so any subarray holding both 4s also holds 6: 0.' },
    { name: 'Too few values', raw: { nums: '2, 2, 2', k: '3', m: '1' }, why: 'nums has only one different value, so no subarray has three: 0.' },
    { name: 'One element', raw: { nums: '5', k: '1', m: '1' }, why: 'The smallest case: [5] has one value once, so 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : 8);
    const hi = rand() < 0.5 ? 2 : 4;
    const a = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    return { nums: a.join(', '), k: S(randInt(rand, 1, Math.min(n, 3))), m: S(randInt(rand, 1, Math.min(n, 3))) };
  },
});
