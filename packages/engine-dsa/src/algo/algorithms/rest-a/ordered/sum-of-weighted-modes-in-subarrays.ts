import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the total, over every window of k neighbours, of the window\'s mode times how often it occurs',
  'nums and k',
  'Small helper functions for the heap sit beside solve; no class is needed.',
  'Rolling statistics: the most common reading in every stretch of k sensor samples.',
);

const MAXN = 10;
const LIM = 100000;

const num = (v: unknown): number | null => (typeof v === 'number' ? v : null);

export const sumOfWeightedModesInSubarrays = problem<In, number>({
  id: 'sum-of-weighted-modes-in-subarrays',
  title: 'Sum of Weighted Modes in Subarrays',
  source: restCredit(1075, 'Sum of Weighted Modes in Subarrays', [tufPage('sum-of-weighted-modes-in-subarrays', 'Sum of Weighted Modes in Subarrays')]),
  family: 'heap',
  catalogueIds: ['t1075'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `1 to ${String(MAXN)} whole numbers from 1 to ${String(LIM)}, separated by commas.` },
    { name: 'k', label: 'Window length k', hint: 'A whole number from 1 up to the count of numbers.' },
  ],
  limits: `1–${String(MAXN)} numbers, each 1–${String(LIM)}; 1 ≤ k ≤ n. (The original allows n up to 100,000; ${String(MAXN)} keeps every window visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAXN, lo: 1, hi: LIM });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, a.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    let total = 0;
    for (let s = 0; s + k <= nums.length; s++) {
      const w = nums.slice(s, s + k);
      const ranked = [...new Set(w)].map((x) => [w.filter((y) => y === x).length, x] as const).sort((p, q) => q[0] - p[0] || p[1] - q[1]);
      const top = ranked[0];
      if (top !== undefined) total += top[0] * top[1];
    }
    return total;
  },
  format: (o) => S(o),
  pic(v, input) {
    const count = v['count'] instanceof Map ? (v['count'] as Map<number, number>) : new Map<number, number>();
    const i = num(v['i']);
    const ii = i !== null && i < input.nums.length ? i : null;
    const key = ii === null ? null : input.nums[ii];
    return hashViz(input.nums, count, ii, key === null || key === undefined ? null : S(key), null);
  },
  brute: {
    name: 'Recount every window',
    idea: 'For each of the n - k + 1 windows, count its values from scratch in a fresh map, then scan the map for the most frequent value (the smaller value on ties) and add value × count. Each window costs O(k).',
    watch: ['s', 'count', 'i', 'mode', 'freq', 'total'],
    listing: `function solve({ nums, k }) {
  let total = 0;
  for (let s = 0; s + k <= nums.length; s++) {
    const count = new Map();
    for (let i = s; i < s + k; i++) {
      count.set(nums[i], (count.get(nums[i]) ?? 0) + 1);
    }
    let mode = 0;
    let freq = 0;
    for (const [v, f] of count) {
      if (f > freq || (f === freq && v < mode)) {
        mode = v;
        freq = f;
      }
    }
    total += mode * freq;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the running total at 0.', 'Each window adds its weighted mode to it.', 'A plain number; the small limits keep it exact.', 'In Java or C++ this would be a 64-bit long because the total can be large.', 'Summing a value over many windows.'),
      N(3, 'Picks each window start s.', 'Every block of k neighbours counts once.', 's + k <= n keeps the window inside the array.', 'Looping over the window end instead is the same set of windows.', 'Enumerating fixed-length windows.'),
      N(4, 'Makes a fresh count map for this window.', 'This version forgets the previous window and counts again.', 'A Map from value to how many times it occurs.', 'Reusing the previous map is exactly the sliding-window idea.', 'Counting from scratch.'),
      N(5, 'Visits each position i of the window.', 'Every element of the window must be counted.', 'i runs from s to s + k - 1.', 'Sorting the window and counting runs is another way to count.', 'Walking a window.'),
      N(6, 'Adds one to the count of nums[i].', 'The map ends up holding every value\'s frequency in the window.', 'get(...) ?? 0 gives 0 for a value not seen yet.', 'An array indexed by value would need room for 100,000 slots.', 'Frequency counting with a map.'),
      N(8, 'Starts mode at 0, below every allowed value.', 'The first value read from the map will replace it.', 'Values are at least 1, so 0 is a safe "none yet".', 'Reading the first map entry separately would need more code.', 'A running best with a sentinel.'),
      N(9, 'Starts freq, the mode\'s count, at 0.', 'Any real count is at least 1, so the first value wins.', 'A plain number that only ever grows here.', 'Infinity-style sentinels are not needed for counts.', 'A running maximum.'),
      N(10, 'Reads every value v with its count f.', 'The mode can only be found after seeing all counts.', 'Iterating a Map yields [key, value] pairs.', 'Sorting the entries would also find it, at a higher cost.', 'Scanning a frequency table.'),
      N(11, 'Checks whether v beats the current mode.', 'A higher count wins; on a tie, the smaller value wins.', 'Both rules in one condition.', 'Forgetting the tie rule gives whichever value came first in the map.', 'Comparing by two keys.'),
      N(12, 'Makes v the mode.', 'It is the best value seen so far in this window.', 'A plain assignment.', 'Storing a pair [freq, value] would bundle both fields.', 'Updating a running best.'),
      N(13, 'Records the mode\'s count.', 'The weight of a window is mode × its count.', 'A plain assignment.', 'Looking the count up again from the map would also work.', 'Updating a running best.'),
      N(16, 'Adds this window\'s weight, mode × freq, to the total.', 'That is what the problem sums over all windows.', 'One multiplication and one addition.', 'Storing every weight in a list and summing later uses more memory.', 'Accumulating a per-window result.'),
      N(18, 'Returns the sum over all windows.', 'Every window has been weighed.', 'total holds the full sum.', 'Returning a list of weights would answer a different question.', 'The end of a window sweep.'),
    ],
    complexity: { time: 'O(n·k)', space: 'O(k)', reason: 'Each of the n - k + 1 windows is counted in O(k) and its map scanned in O(k); one map of at most k values exists at a time.' },
  },
  optimal: {
    name: 'Sliding counts plus a lazy max-heap',
    idea: 'Slide the window one step at a time, updating only the counts of the value that enters and the value that leaves. Push every new (count, value) pair onto a heap ordered by count, then smaller value. Old pairs are not removed; at query time pop the top while its count is out of date.',
    watch: ['count', 'heap', 'i', 'out', 'total'],
    listing: `function solve({ nums, k }) {
  const count = new Map();
  const heap = [];
  let total = 0;
  for (let i = 0; i < nums.length; i++) {
    count.set(nums[i], (count.get(nums[i]) ?? 0) + 1);
    push(heap, [count.get(nums[i]), nums[i]]);
    if (i >= k) {
      const out = nums[i - k];
      count.set(out, count.get(out) - 1);
      if (count.get(out) > 0) {
        push(heap, [count.get(out), out]);
      }
    }
    if (i >= k - 1) {
      while (heap[0][0] !== (count.get(heap[0][1]) ?? 0)) {
        pop(heap);
      }
      total += heap[0][0] * heap[0][1];
    }
  }
  return total;
}
function before(a, b) {
  return a[0] > b[0] || (a[0] === b[0] && a[1] < b[1]);
}
function push(h, e) {
  h.push(e);
  let c = h.length - 1;
  while (c > 0 && before(h[c], h[(c - 1) >> 1])) {
    const p = (c - 1) >> 1;
    [h[c], h[p]] = [h[p], h[c]];
    c = p;
  }
}
function pop(h) {
  const last = h.pop();
  if (h.length > 0) {
    h[0] = last;
    let c = 0;
    while (2 * c + 1 < h.length) {
      let m = 2 * c + 1;
      if (m + 1 < h.length && before(h[m + 1], h[m])) {
        m = m + 1;
      }
      if (!before(h[m], h[c])) {
        break;
      }
      [h[c], h[m]] = [h[m], h[c]];
      c = m;
    }
  }
}`,
    notes: [
      header,
      N(2, 'Creates count, each value\'s frequency in the current window.', 'Sliding the window changes only two counts per step.', 'A Map from value to count.', 'Recounting each window is the brute force.', 'Keeping window statistics up to date.'),
      N(3, 'Creates heap, an array laid out as a binary heap of [count, value] pairs.', 'The top pair is always the best candidate for the mode.', 'Index 0 is the top; children of c are 2c + 1 and 2c + 2.', 'An ordered set (TreeSet) with real removal is the other classic choice.', 'Keeping a running maximum under changes.'),
      N(4, 'Starts the total at 0.', 'Each full window adds its weight.', 'A plain number; exact for these sizes.', 'In Java or C++ use a 64-bit long here.', 'Summing over windows.'),
      N(5, 'Moves the window\'s right edge to i.', 'Each step adds one element on the right.', 'i runs over every index once.', 'A separate left pointer is implied: it is i - k.', 'The main loop of a sliding window.'),
      N(6, 'Adds one to the count of the entering value.', 'nums[i] has just joined the window.', 'get(...) ?? 0 handles a value not in the window.', 'A fixed array of 100,001 counters is faster in a compiled language.', 'Updating a count on entry.'),
      N(7, 'Pushes the entering value\'s new [count, value] onto the heap.', 'Its count changed, so it needs an up-to-date entry.', 'The old entry stays and becomes stale.', 'Deleting the old entry from a plain heap would cost O(size).', 'Lazy updates in a heap.'),
      N(8, 'Checks whether an element must leave the window.', 'Once more than k elements were added, the oldest drops out.', 'i >= k means index i - k is now outside.', 'A queue of window elements is not needed: the array gives the leaver.', 'Shrinking a sliding window.'),
      N(9, 'Names the leaving value out.', 'Its count must go down by one.', 'nums[i - k] is the element just left of the window.', 'Tracking a left index variable works the same.', 'Finding the element that leaves.'),
      N(10, 'Lowers the count of the leaving value.', 'It is now in the window one time fewer.', 'set(out, old - 1).', 'Deleting the key at 0 is optional; a 0 count is treated as absent.', 'Updating a count on exit.'),
      N(11, 'Checks whether the leaving value is still in the window.', 'Only present values need a fresh heap entry.', 'A count of 0 means it is gone.', 'Pushing [0, out] too would just add another entry to discard.', 'Skipping values that left completely.'),
      N(12, 'Pushes the leaving value\'s lower [count, value].', 'Its old, higher entry is now stale and must not win.', 'Same lazy rule as for the entering value.', 'Decrease-key needs an indexed heap, which is more code.', 'Lazy updates in a heap.'),
      N(15, 'Checks whether the window is full.', 'Weights are only summed for complete windows of length k.', 'The first full window ends at index k - 1.', 'Starting the loop with a pre-filled window also works.', 'Reporting once per complete window.'),
      N(16, 'Repeats while the top entry is out of date.', 'A stale pair shows an old count that no longer matches the map.', 'The top is valid only if its count equals the value\'s current count.', 'Removing stale entries eagerly would need searching inside the heap.', 'Cleaning a lazy heap at query time.'),
      N(17, 'Discards the stale top entry.', 'Its information is old; a correct entry for that value is elsewhere in the heap if the value is present.', 'pop moves the last entry to the top and sifts it down.', 'Popping all stale entries at once is not possible without scanning.', 'Lazy deletion: clean up only what reaches the top.'),
      N(19, 'Adds the mode\'s value times its count.', 'The valid top is the most frequent value, smallest on ties.', 'heap[0] is [count, value].', 'Recomputing the mode by scanning counts would cost O(k).', 'Using the heap top as the answer for a window.'),
      N(22, 'Returns the sum over all windows.', 'Every full window has been weighed.', 'total holds the answer.', 'Returning a list of weights answers a different question.', 'The end of a window sweep.'),
      N(24, 'Declares before, the heap order between two pairs.', 'The heap needs to know which of two entries should sit higher.', 'It takes two [count, value] pairs.', 'Passing a comparator to a library heap is the same idea.', 'Defining a priority.'),
      N(25, 'Says a goes first if its count is higher, or equal with a smaller value.', 'That is exactly the problem\'s rule for choosing the mode.', 'Compares counts, then values.', 'Encoding both in one number is possible but harder to read.', 'Two-key ordering.'),
      N(27, 'Declares push, which adds an entry to the heap.', 'New [count, value] pairs arrive on every slide.', 'Takes the heap array h and the entry e.', 'A heap class with methods is the object-oriented version.', 'Any time a priority queue receives a new item.'),
      N(28, 'Appends the entry at the end of the array.', 'A heap grows at its last leaf to keep its shape complete.', 'Array push adds it after the last cell.', 'Inserting at the front would break the parent/child layout.', 'The first half of a heap insertion.'),
      N(29, 'Starts c at the new entry\'s position.', 'It will climb while it beats its parent.', 'The last index of the array.', 'Rebuilding the whole heap would cost O(size).', 'The start of a sift-up after an insertion.'),
      N(30, 'Climbs while the entry beats its parent.', 'The top must always hold the best pair.', '(c - 1) >> 1 is the parent index.', 'Math.floor((c - 1) / 2) is the same.', 'The loop that restores heap order upwards.'),
      N(31, 'Names the parent index p.', 'Used for the swap and the next position.', 'A right shift divides by two, rounding down.', 'Recomputing it twice would be repetitive.', 'Heap parent arithmetic.'),
      N(32, 'Swaps the entry with its parent.', 'The better pair moves up a level.', 'Destructuring assignment swaps both cells.', 'A temporary variable swap is the older style.', 'Swapping in place.'),
      N(33, 'Moves c up to the parent\'s place.', 'The entry is now there; keep checking higher.', 'c becomes p, one level closer to the top.', 'Recomputing c from scratch is not needed.', 'Continuing a sift-up.'),
      N(36, 'Declares pop, which removes the top entry.', 'Stale tops must be thrown away.', 'Takes the heap array h.', 'A heap class method is the same thing.', 'Whenever the best item of a priority queue is removed.'),
      N(37, 'Removes the last entry and keeps it as last.', 'It will fill the hole left at the top.', 'Array pop takes the final cell in O(1).', 'Shifting the whole array would cost O(size).', 'The first half of removing a heap top.'),
      N(38, 'Checks whether anything is left in the heap.', 'If the popped entry was the only one, there is nothing to reorder.', 'h.length after the pop.', 'Always writing h[0] would re-add the removed entry.', 'Guarding an empty heap.'),
      N(39, 'Puts the last entry at the top.', 'The old top is discarded; the hole must be filled.', 'Writes the saved entry into index 0.', 'Promoting a child directly breaks the complete shape.', 'Filling the root after removing it.'),
      N(40, 'Starts c at the top.', 'The moved entry may be worse than its children.', 'Index 0 is where sifting down begins.', 'Rebuilding the heap is slower.', 'The start of a sift-down after a removal.'),
      N(41, 'Repeats while c has at least one child.', 'A leaf cannot move further down.', '2c + 1 is the left child.', 'Checking both children separately is longer.', 'The loop that restores heap order downwards.'),
      N(42, 'Picks the left child m as the candidate.', 'The better of the two children must move up.', 'The left child sits at index 2c + 1.', 'Comparing three entries at once is harder to read.', 'Choosing a child.'),
      N(43, 'Checks whether the right child is better.', 'Swapping with the worse child would break the order.', 'm + 1 must exist first.', 'Skipping this check leaves the heap wrong.', 'Choosing the better child.'),
      N(44, 'Switches to the right child.', 'It beats the left one.', 'm grows by one to point at the right child.', 'Nothing else changes in this step.', 'Choosing the better child.'),
      N(46, 'Checks whether the entry is already in order.', 'If the best child does not beat it, the heap is fixed.', 'before(child, parent) false means stop.', 'Continuing anyway wastes swaps.', 'Stopping a sift-down.'),
      N(47, 'Stops sifting: the heap is in order.', 'The moved entry is at least as good as both children.', 'break leaves the while loop at once.', 'A flag variable in the loop condition would do the same.', 'Leaving a loop early.'),
      N(49, 'Swaps the entry with its better child.', 'The better pair must sit higher.', 'Destructuring swap.', 'A temporary variable is the older style.', 'Swapping in place.'),
      N(50, 'Moves c down to the child\'s place.', 'Keep checking further down.', 'c becomes m, one level lower.', 'Nothing else is needed for the next pass.', 'Continuing a sift-down.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each slide pushes at most two heap entries (O(log n) each), and every entry is popped at most once over the whole run, so all heap work totals O(n log n). The heap holds O(n) entries.' },
  },
  teaching: {
    statement: 'You are given an array of positive integers and a window length k. For every block of k consecutive elements, find its mode: the value that occurs most often, choosing the smallest such value on a tie. The window\'s weight is that value multiplied by how many times it occurs. Return the sum of the weights of all windows.',
    inputFormat: 'nums: a list of positive integers. k: an integer from 1 to the length of nums.',
    outputFormat: 'One integer: the sum of the weights of all n - k + 1 windows (a 64-bit value in typed languages).',
    intuition: 'Consecutive windows differ by one element in and one out, so only two counts change per slide. The hard part is knowing the mode after a count goes down. A heap of [count, value] pairs keeps the best on top; instead of deleting the outdated pairs, check the top against the live counts and discard it if it no longer matches.',
    bruteForce: 'Count every window from scratch and scan the counts for the mode: O(n·k) time, O(k) memory.',
    optimal: 'Sliding window counts plus a lazy max-heap ordered by (count desc, value asc): O(n log n) time, O(n) memory. An ordered set of (count, value) pairs with real removal gives the same bound.',
    edgeCases: ['n = 1 (so k = 1) → the single value is the mode, weight = that value.', 'k = 1 → every window\'s weight is its own value, so the answer is the sum of the array.', 'All counts tie in a window → the smallest value wins, with count 1 if all are distinct.', 'With n up to 100,000 and large k, recounting each window is too slow.'],
    mistakes: ['Ignoring the tie rule and taking whichever value was counted first.', 'Trusting the heap top without checking it against the current count.', 'Using a 32-bit int for the total in a typed language.'],
    hints: ['From one window to the next, which counts change?', 'How can you keep the most frequent value available when counts can go down as well as up?', 'Is it necessary to delete outdated entries right away, or only when they reach the top?'],
    interview: 'Start with the O(n·k) recount. Then explain sliding counts, and why a plain running maximum fails when a count decreases. Offer the lazy heap or a TreeSet of (count, value) and state the O(n log n) bound and the 64-bit total.',
  },
  examples: [
    { name: 'Stale top must be discarded', raw: { nums: '4, 4, 1, 3, 3, 3', k: '3' }, why: 'Weights 8, 1, 6, 9 make 24; when a 4 leaves, the old [2, 4] entry is stale and gets popped.' },
    { name: 'Tie goes to the smaller value', raw: { nums: '5, 7, 7, 5', k: '4' }, why: '5 and 7 both occur twice; 5 is smaller, so the weight is 5 × 2 = 10.' },
    { name: 'Single element', raw: { nums: '6', k: '1' }, why: 'The smallest input: one window holding 6 once.' },
    { name: 'All distinct, k = n', raw: { nums: '3, 1, 2', k: '3' }, why: 'Every count is 1, so the smallest value, 1, is the mode: answer 1.' },
    { name: 'k = 1 sums the array', raw: { nums: '4, 1, 4', k: '1' }, why: 'Each window is one element, so the answer is 4 + 1 + 4 = 9; discarding a stale top here stops sifting early.' },
    { name: 'Busy heap', raw: { nums: '2, 9, 2, 9, 9, 1, 1, 2, 1, 1', k: '4' }, why: 'Counts rise and fall often, so the heap sifts both up and down and discards several stale entries.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAXN);
    const hi = rand() < 0.7 ? 4 : LIM;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    const k = randInt(rand, 1, n);
    return { nums: nums.join(', '), k: S(k) };
  },
});
