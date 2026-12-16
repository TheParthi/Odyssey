import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';
import type { Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const MAX = 12;

const header = solveNote(
  'returns, for every block of k neighbouring entries, the value seen most often in it (the smallest such value on a tie)',
  'nums and k',
  'A plain function is enough; the answer is one list, one entry per window.',
  'Rolling statistics over a stream: the most common reading in each recent stretch.',
);

const at = (x: unknown): number | null => (typeof x === 'number' ? x : null);

function windowPic(nums: ReadonlyArray<number>, lo: number | null, k: number): ReturnType<typeof arrayViz> {
  if (lo === null || lo < 0) return arrayViz(nums);
  const hi = Math.min(nums.length - 1, lo + k - 1);
  const cells: number[] = [];
  for (let j = lo; j <= hi; j++) cells.push(j);
  return arrayViz(nums, { range: [lo, hi], highlight: cells, marks: { start: lo } });
}

export const modeOfEverySlidingWindow = problem<In, number[]>({
  id: 'mode-of-every-sliding-window',
  title: 'Mode of Every Sliding Window',
  source: restCredit(1184, 'Mode of Every Sliding Window', [tufPage('mode-of-every-sliding-window', 'Mode of Every Sliding Window')]),
  family: 'hashing',
  catalogueIds: ['t1184'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `1 to ${String(MAX)} whole numbers from 1 to 99, separated by commas.` },
    { name: 'k', label: 'Window size k', hint: 'A whole number from 1 up to how many numbers there are.' },
  ],
  limits: `1–${String(MAX)} numbers, each 1–99; 1 ≤ k ≤ n. (The original allows n up to 200,000 and values up to 10^9; a short list keeps every window visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: 1, hi: 99 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, MAX);
    if (!k.ok) return k;
    if (k.input > a.input.length) return err('k', `k is ${String(k.input)} but there are only ${String(a.input.length)} numbers; k must not be larger.`);
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const res: number[] = [];
    for (let s = 0; s + k <= nums.length; s++) {
      const w = nums.slice(s, s + k).sort((x, y) => x - y);
      let bestVal = w[0] ?? 0;
      let bestLen = 0;
      let run = 0;
      for (let j = 0; j < w.length; j++) {
        run = j > 0 && w[j] === w[j - 1] ? run + 1 : 1;
        if (run > bestLen) {
          bestLen = run;
          bestVal = w[j] ?? 0;
        }
      }
      res.push(bestVal);
    }
    return res;
  },
  format: (o) => o.join(', '),
  pic(v: Vars, input) {
    const i = at(v['i']);
    return windowPic(input.nums, i === null ? null : Math.max(0, i - input.k + 1), input.k);
  },
  brute: {
    name: 'Count every window from scratch',
    idea: 'For each window start, build a fresh count of the k values inside it, then walk the counts and keep the value with the highest count, preferring the smaller value on a tie. Simple and clearly right, but each window costs k steps of counting.',
    watch: ['s', 'cnt', 'best', 'out'],
    pic: (v, input) => windowPic(input.nums, at(v['s']), input.k),
    listing: `function solve({ nums, k }) {
  const out = [];
  for (let s = 0; s + k <= nums.length; s++) {
    const cnt = new Map();
    for (let j = s; j < s + k; j++) {
      cnt.set(nums[j], (cnt.get(nums[j]) || 0) + 1);
    }
    let best = nums[s];
    for (const [v, f] of cnt) {
      if (f > cnt.get(best) || (f === cnt.get(best) && v < best)) {
        best = v;
      }
    }
    out.push(best);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates the empty answer list, out.', 'One mode is added for each window, left to right, so the list starts empty.', 'A plain array that grows with push as windows are finished.', 'Pre-sizing an array of n - k + 1 slots works too but adds index bookkeeping.', 'Any problem whose answer is one value per window.'),
      N(3, 'Moves the window start s across every legal position.', 'A window of size k fits only while s + k stays within the list.', 's runs from 0 while s + k <= nums.length, one step at a time.', 'Looping over window ends instead is equivalent; starts read more naturally here.', 'Enumerating all fixed-size windows of an array.'),
      N(4, 'Makes a brand-new count table for this window.', 'Counts from the previous window must not leak into this one.', 'A Map from value to how many times it appears in the window.', 'An object keyed by number also works; a Map keeps numeric keys as numbers.', 'Recounting from scratch, the simplest correct baseline.'),
      N(5, 'Visits each index j inside the current window.', 'Every entry of the window must be counted exactly once.', 'j runs from s up to s + k - 1.', 'Slicing the window first would copy k values for no gain.', 'Scanning a subarray by index range.'),
      N(6, 'Adds one to the count of the value at j.', 'The mode is the value with the largest count, so counts must be exact.', 'cnt.get returns undefined for a new value, so || 0 starts it at zero before adding one.', 'Checking cnt.has first is longer but does the same thing.', 'Building a frequency table, the core of most counting problems.'),
      N(8, 'Starts the best guess at the window\'s first value.', 'Every value in the window has a count, so the first one is a safe starting candidate.', 'best holds a value, and its count is looked up when comparing.', 'Starting at Infinity would need a special case for the first comparison.', 'Seeding a running best with a real candidate instead of a sentinel.'),
      N(9, 'Walks every distinct value v with its count f in the table.', 'The mode must be compared against every value present in the window.', 'for...of over a Map yields [key, value] pairs, destructured into v and f.', 'Sorting the entries by count then value would also find it, at more cost.', 'Scanning a frequency table for its top entry.'),
      N(10, 'Checks whether v beats the current best.', 'A higher count wins; on an equal count the smaller value wins, as the problem demands.', 'The left part compares counts; the right part breaks a tie by value.', 'Forgetting the tie rule returns whichever value the Map met first.', 'Any "best by key, then by tie-breaker" comparison.'),
      N(11, 'Makes v the new best value.', 'It has a higher count, or the same count and a smaller value.', 'A plain assignment; its count is read again from cnt when needed.', 'Keeping the best count in its own variable would save a lookup.', 'Updating a running best candidate.'),
      N(14, 'Records this window\'s mode in out.', 'The window is fully examined, so best is its final answer.', 'push appends it, keeping answers in window order.', 'Writing out[s] = best gives the same list.', 'Emitting one result per window.'),
      N(16, 'Returns the list of modes.', 'Every window from left to right has been handled.', 'out holds n - k + 1 values in order.', 'Returning a string would mix formatting into the algorithm.', 'Finishing a per-window scan.'),
    ],
    complexity: { time: 'O(n·k)', space: 'O(k)', reason: 'There are n - k + 1 windows and each is recounted in k steps; the table holds at most k distinct values.' },
  },
  optimal: {
    name: 'Slide the counts and keep a lazy max-heap',
    idea: 'Keep one count table that is updated as the window slides: add the new value, remove the value that fell out. Every time a count changes, push the pair (count, value) onto a heap ordered by count (larger first) and then value (smaller first). Old pairs whose count is out of date are thrown away only when they reach the top.',
    watch: ['i', 'cnt', 'heap', 'out'],
    listing: `function solve({ nums, k }) {
  const ahead = (a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] < b[1]);
  const cnt = new Map();
  const heap = [];
  const out = [];
  function push(f, v) {
    heap.push([f, v]);
    let c = heap.length - 1;
    while (c > 0 && ahead(heap[c], heap[(c - 1) >> 1])) {
      const p = (c - 1) >> 1;
      [heap[c], heap[p]] = [heap[p], heap[c]];
      c = p;
    }
  }
  function dropTop() {
    const last = heap.pop();
    heap[0] = last;
    let p = 0;
    while (true) {
      const l = 2 * p + 1;
      let m = p;
      if (l < heap.length && ahead(heap[l], heap[m])) m = l;
      if (l + 1 < heap.length && ahead(heap[l + 1], heap[m])) m = l + 1;
      if (m === p) break;
      [heap[p], heap[m]] = [heap[m], heap[p]];
      p = m;
    }
  }
  for (let i = 0; i < nums.length; i++) {
    cnt.set(nums[i], (cnt.get(nums[i]) || 0) + 1);
    push(cnt.get(nums[i]), nums[i]);
    if (i >= k) {
      const old = nums[i - k];
      cnt.set(old, cnt.get(old) - 1);
      if (cnt.get(old) > 0) push(cnt.get(old), old);
    }
    if (i >= k - 1) {
      while (heap[0][0] !== cnt.get(heap[0][1])) {
        dropTop();
      }
      out.push(heap[0][1]);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Defines ahead, which says whether pair a should sit above pair b.', 'The heap must put the highest count on top, and on equal counts the smaller value.', 'Each pair is [count, value]; a wins on a bigger count, or the same count with a smaller value.', 'Encoding both into one number would also sort them but hides the rule.', 'Any priority queue ordered by a key and a tie-breaker.'),
      N(3, 'Creates the count table for the current window.', 'Counts are kept up to date as the window slides, never rebuilt.', 'A Map from value to how many times it is in the window now.', 'An array indexed by value would need the values to be small.', 'Maintaining a frequency table over a sliding window.'),
      N(4, 'Creates the heap as an array of [count, value] pairs.', 'The best pair must be found quickly after every slide.', 'A binary heap stored in an array: the children of index p are 2p + 1 and 2p + 2.', 'A sorted structure (ordered set) also works; JavaScript has none built in.', 'Keeping a running maximum that also has to forget old values.'),
      N(5, 'Creates the empty answer list, out.', 'One mode is added per window, from left to right.', 'A plain array that grows with push.', 'Pre-sizing it would need an extra index.', 'Collecting one result per window.'),
      N(6, 'Starts push, which adds the pair [f, v] to the heap.', 'Every count change creates a new candidate pair that may become the answer.', 'It appends the pair and then lifts it up past weaker parents.', 'Updating the old pair in place would need to know where it sits.', 'Insertion into an array-backed binary heap.'),
      N(7, 'Appends the new pair at the end of the heap array.', 'A heap grows at its last slot, then repairs order upwards.', 'Array push adds [f, v] as the last element.', 'Inserting at the front would break the parent and child positions.', 'The first half of a heap insert.'),
      N(8, 'Puts c on the new pair\'s position.', 'c tracks where the new pair currently sits while it rises.', 'It starts at the last index, heap.length - 1.', 'Recursion could replace the loop but adds call steps.', 'The cursor of a sift-up.'),
      N(9, 'Keeps lifting while the pair beats its parent.', 'A parent must never rank below its child, or the top would be wrong.', 'The parent of index c is (c - 1) >> 1; ahead compares the two pairs.', 'Comparing with every element would turn insert into a linear scan.', 'The loop of a heap sift-up.'),
      N(10, 'Finds the parent index p of c.', 'The pair swaps with its parent when it ranks higher.', '(c - 1) >> 1 halves c - 1 and drops the remainder.', 'Math.floor((c - 1) / 2) gives the same number.', 'Navigating an array-backed tree.'),
      N(11, 'Swaps the pair with its parent.', 'The pair outranks its parent, so it moves one level up.', 'A destructuring assignment exchanges the two array slots.', 'A temporary variable does the same in three lines.', 'The move inside a sift-up.'),
      N(12, 'Moves the cursor c up to the parent slot.', 'The pair now sits there and may need to rise again.', 'c takes the value of p.', 'Not updating c would compare the wrong slots next time.', 'Advancing a sift-up cursor.'),
      N(15, 'Starts dropTop, which removes the top pair of the heap.', 'An out-of-date pair on top must go before the true mode can be read.', 'It moves the last pair to the top and sinks it down.', 'Marking pairs deleted without removing them would leave the top wrong.', 'Deleting the root of a binary heap.'),
      N(16, 'Takes the last pair off the end of the array.', 'Removing from the end keeps the array compact.', 'Array pop removes and returns the last element.', 'Shifting from the front would renumber every slot.', 'The first step of removing a heap root.'),
      N(17, 'Puts that last pair into the top slot, over the old top.', 'This overwrites the out-of-date top; the order is then repaired downwards.', 'A plain assignment to index 0. A stale top always has a valid pair below it, so the heap is never empty here.', 'Rebuilding the whole heap would cost far more.', 'Replacing a heap root before sifting down.'),
      N(18, 'Puts the cursor p on the top slot.', 'The moved pair starts at the top and sinks to its place.', 'p starts at index 0.', 'Recursion could do the same with extra calls.', 'The cursor of a sift-down.'),
      N(19, 'Repeats until the pair has sunk to a correct place.', 'The number of levels to sink is not known in advance.', 'A while (true) loop left by break once neither child is better.', 'A condition at the top would need the child comparison twice.', 'The loop of a heap sift-down.'),
      N(20, 'Finds the left child index l of p.', 'The moved pair must be compared with its children.', 'In an array heap the left child of p is 2p + 1; the right one is l + 1.', 'Storing children explicitly would need node objects.', 'Navigating an array-backed tree downwards.'),
      N(21, 'Assumes for now that p itself is the best of the three.', 'Only a child that ranks higher should take its place.', 'm will end up as the index of the best among p and its children.', 'Comparing the two children first works too but reads less clearly.', 'Choosing the winner among a parent and its children.'),
      N(22, 'Picks the left child if it exists and ranks higher.', 'The best of the three must rise to the parent slot.', 'l < heap.length checks the child exists; ahead compares the pairs.', 'Skipping the length check would read undefined past the end.', 'One comparison of a sift-down.'),
      N(23, 'Picks the right child if it exists and ranks higher still.', 'The right child may beat both the parent and the left child.', 'l + 1 is the right child; it is compared with the current winner m.', 'Comparing it with p instead of m could pick the weaker child.', 'The second comparison of a sift-down.'),
      N(24, 'Stops when no child ranks above the moved pair.', 'The heap order holds again from here down.', 'm still equal to p means neither child won.', 'Continuing would swap a pair with itself forever.', 'The exit test of a sift-down.'),
      N(25, 'Swaps the pair with its better child.', 'The better child must sit above the pair it outranks.', 'A destructuring assignment exchanges slots p and m.', 'A temporary variable would also work.', 'The move inside a sift-down.'),
      N(26, 'Moves the cursor p down to the child slot.', 'The pair now sits there and may need to sink further.', 'p takes the value of m.', 'Forgetting this would loop on the same slot.', 'Advancing a sift-down cursor.'),
      N(29, 'Moves the right edge of the window, i, across the whole list.', 'Each step brings one new value in; once the window is full, one value also leaves.', 'i runs from 0 to the last index.', 'Looping over window starts would need the add and remove indices shifted.', 'The driver loop of a sliding window.'),
      N(30, 'Adds one to the count of the value entering the window.', 'The new value is now part of the window.', 'cnt.get returns undefined for a new value, so || 0 starts it at zero.', 'Checking cnt.has first does the same in more lines.', 'Growing the right side of a sliding window.'),
      N(31, 'Pushes the value\'s new (count, value) pair onto the heap.', 'Its count changed, so its old pair on the heap is now out of date.', 'push adds [count, value] and lifts it into place.', 'Searching the heap for the old pair to fix would take linear time.', 'Lazy updates: add a fresh entry, ignore the stale one later.'),
      N(32, 'Checks whether the window has grown past k values.', 'From the (k + 1)-th value on, the oldest value must leave.', 'When i >= k, the value at i - k has just fallen out of the window.', 'Removing before adding would also work if both indices are adjusted.', 'Shrinking the left side of a fixed-size window.'),
      N(33, 'Reads the value old that just left the window.', 'Its count must go down by one.', 'old is nums[i - k], the value one place before the new window start.', 'Keeping a separate left pointer gives the same index.', 'Finding the outgoing element of a sliding window.'),
      N(34, 'Lowers the count of the value that left.', 'The window no longer contains that copy of it.', 'cnt.set writes the count minus one.', 'Deleting the key when it reaches zero is also fine but not needed.', 'Shrinking a frequency table as a window slides.'),
      N(35, 'Pushes the lowered pair if the value is still in the window.', 'Its old pair is now out of date; a value with count zero can never be the mode.', 'Only a positive count gets a new pair on the heap.', 'Pushing a zero pair is harmless but grows the heap for nothing.', 'Lazy updates after a decrease.'),
      N(37, 'Checks whether the window is full, holding exactly k values.', 'Only full windows have a mode to report.', 'The first full window ends at index k - 1.', 'Starting the loop with a pre-filled window would need a separate first block.', 'Reporting results of a fixed-size window.'),
      N(38, 'Keeps going while the top pair is out of date.', 'A top pair whose count no longer matches the table describes an old window.', 'heap[0] is [count, value]; it is valid only if cnt has that same count for that value.', 'Removing stale pairs eagerly would need their positions in the heap.', 'Lazy deletion in a heap.'),
      N(39, 'Removes the out-of-date top pair.', 'It must not be reported as the mode.', 'dropTop moves the last pair up and sinks it into place.', 'Popping all pairs and rebuilding would cost much more.', 'Cleaning the top of a lazily updated heap.'),
      N(41, 'Records the value of the valid top pair as this window\'s mode.', 'The top has the highest current count, and the smallest value on a tie.', 'heap[0][1] is the value part of the top pair.', 'Reading heap[0][0] would give the count instead of the value.', 'Reading the answer from the top of a heap.'),
      N(44, 'Returns the list of modes.', 'Every full window has reported its mode.', 'out holds n - k + 1 values in window order.', 'Returning a string would mix formatting into the algorithm.', 'Finishing a sliding-window scan.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each slide pushes at most two pairs and each pair is removed at most once, every heap step costing O(log n); the heap can hold O(n) pairs including stale ones.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers and a window size k. Slide a window of k neighbouring entries from the left end to the right end. For each position of the window, report its mode: the value that appears the most times inside it. If several values share the highest count, report the smallest of them. Return the modes in window order.',
    inputFormat: 'nums: a list of positive whole numbers. k: the window size, from 1 up to the length of nums.',
    outputFormat: 'A list of n - k + 1 numbers: the mode of each window, left to right.',
    intuition: 'Moving the window by one changes only two counts: the entering value goes up by one and the leaving value goes down by one. So the counts can be kept up to date cheaply. The hard part is finding the top count again quickly; a heap of (count, value) pairs does that if old pairs are ignored when they surface.',
    bruteForce: 'For each of the n - k + 1 windows, count its k values from scratch and pick the best: O(n·k) time.',
    optimal: 'Slide one count table along the list and push a fresh (count, value) pair whenever a count changes. Before reading a window\'s answer, throw away top pairs whose count no longer matches the table: O(n log n) time, O(n) space.',
    edgeCases: ['k = 1: every value is its own window\'s mode.', 'k = n: there is only one window, the whole list.', 'All values different inside a window: every count is 1, so the smallest value is the mode.', 'A value leaves the window and comes back later: its count goes to zero and then up again.'],
    mistakes: ['Ignoring the tie rule and reporting the first or the largest of the tied values.', 'Reading the heap top without checking that its count is still current.', 'Forgetting to lower the count of the value that left the window.'],
    hints: ['When the window moves by one, how many counts actually change?', 'If a heap holds old (count, value) pairs, how can you tell an old one from a current one?'],
    interview: 'Ask how ties are broken and how large n is. Start from recounting each window, then keep counts while sliding. For the top, explain the lazy heap or an ordered set of (count, value) pairs, and argue why each pair is pushed and removed at most once.',
  },
  examples: [
    { name: 'Counts change as it slides', raw: { nums: '4, 1, 4, 2, 2, 1, 2', k: '3' }, why: 'The first mode (4) loses its lead; stale heap pairs must be thrown away, and a value (1) leaves with its count dropping to zero.' },
    { name: 'All different, k = n', raw: { nums: '5, 3, 8, 1', k: '4' }, why: 'One window where every count is 1, so the tie rule picks the smallest value.' },
    { name: 'k = 1', raw: { nums: '7, 3, 7', k: '1' }, why: 'Each window is a single value, which is its own mode.' },
    { name: 'Single value', raw: { nums: '9', k: '1' }, why: 'The smallest input: one window holding one value.' },
    { name: 'A value comes back', raw: { nums: '3, 3, 5, 6, 5, 6, 3, 3', k: '4' }, why: 'Ties between 5 and 6 go to 5; the value 3 leaves the window completely and later returns to win.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const hi = rand() < 0.5 ? 4 : 30;
    const nums: number[] = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    const k = randInt(rand, 1, n);
    return { nums: nums.join(', '), k: S(k) };
  },
});
