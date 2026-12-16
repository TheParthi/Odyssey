import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns, for each window of k neighbours from left to right, the smallest non-negative whole number missing from it',
  'nums and k',
  'A plain function; the windows are read from nums without changing it.',
  'Finding the first free ID or slot number in a moving batch of records.',
);

export const mexOfEverySlidingWindow = problem<In, number[]>({
  id: 'mex-of-every-sliding-window',
  title: 'MEX of Every Sliding Window',
  source: restCredit(1172, 'MEX of Every Sliding Window', [page('TakeUForward practice page: "MEX of Every Sliding Window"', 'https://takeuforward.org/practice/dsa/mex-of-every-sliding-window')]),
  family: 'heap',
  catalogueIds: ['t1172'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 20, separated by commas. 1 to 10 of them.' },
    { name: 'k', label: 'Window size k', hint: 'A whole number from 1 up to how many numbers there are.' },
  ],
  limits: '1–10 numbers, each 0–20; k from 1 to the count of numbers. (The original allows 200,000 numbers up to 10^9; ten keeps every window visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 0, hi: 20 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, 10);
    if (!k.ok) return k;
    if (k.input > a.input.length) return err('k', `k = ${S(k.input)} is bigger than the ${S(a.input.length)} numbers given; a window must fit inside nums.`);
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const out: number[] = [];
    for (let i = 0; i + k <= nums.length; i++) {
      const sorted = [...new Set(nums.slice(i, i + k))].sort((x, y) => x - y);
      let m = 0;
      for (const x of sorted) {
        if (x === m) m++;
        else if (x > m) break;
      }
      out.push(m);
    }
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input): Viz {
    if (Array.isArray(v['heap'])) {
      const cnt = Array.isArray(v['cnt']) ? (v['cnt'] as number[]) : [];
      return {
        kind: 'heap',
        values: [...(v['heap'] as number[])],
        highlight: [typeof v['i'] === 'number' ? v['i'] : 0].filter((x) => x < (v['heap'] as number[]).length),
        pending: cnt.map((x, val) => `count of ${S(val)}: ${S(x)}`),
        output: Array.isArray(v['res']) ? [...(v['res'] as number[])] : [],
      };
    }
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    const range: readonly [number, number] | null = i >= 0 && i + input.k <= input.nums.length ? [i, i + input.k - 1] : null;
    return arrayViz(input.nums, { range, marks: range === null ? {} : { i } });
  },
  brute: {
    name: 'Rebuild each window and count up from 0',
    idea: 'For every window, put its values in a set and test 0, 1, 2, ... until one is missing. A window of k values has its mex at most k, so each window costs O(k) and all of them O(n · k).',
    watch: ['res', 'i', 'seen', 'mex'],
    listing: `function solve({ nums, k }) {
  const res = [];
  for (let i = 0; i + k <= nums.length; i++) {
    const seen = new Set(nums.slice(i, i + k));
    let mex = 0;
    while (seen.has(mex)) {
      mex++;
    }
    res.push(mex);
  }
  return res;
}`,
    notes: [
      header,
      N(2, 'Starts the list of answers, res, empty.', 'One mex per window is collected in order.', 'A plain array filled left to right.', 'Preallocating n - k + 1 slots works too.', 'Collecting one result per window.'),
      N(3, 'Visits each window start i.', 'Windows are nums[i .. i + k - 1] for every i where they fit.', 'i + k <= n keeps the window inside the array.', 'Looping over window ends instead only shifts the index.', 'Enumerating fixed-size windows.'),
      N(4, 'Puts the window\'s values in a set, seen.', 'Membership tests are then O(1) each.', 'slice copies the window; Set drops repeats.', 'Sorting the window would also work, at O(k log k).', 'Rebuilding per-window state from scratch.'),
      N(5, 'Starts the mex candidate at 0.', 'The mex is the smallest non-negative number not present.', 'Candidates are tried in increasing order.', 'Starting from the window minimum would miss 0 when it is absent.', 'Searching upward for the first gap.'),
      N(6, 'Keeps going while the candidate is in the window.', 'A present number cannot be the mex.', 'seen.has(mex) is an O(1) lookup.', 'An array of flags would be as fast for small values.', 'Scanning for the first missing value.'),
      N(7, 'Tries the next number up.', 'The current candidate is taken.', 'mex grows by one; at most k + 1 tries per window.', 'Jumping ahead needs a sorted view of the window.', 'Advancing a candidate.'),
      N(9, 'Records this window\'s mex.', 'Answers must follow the windows from left to right.', 'push adds it at the end of res.', 'Writing res[i] is the same.', 'Emitting one result per window.'),
      N(11, 'Returns all the window answers.', 'Every window has been handled.', 'res has n - k + 1 entries.', 'Printing them as they come is the streaming version.', 'Returning collected results.'),
    ],
    complexity: { time: 'O(n · k)', space: 'O(k)', reason: 'Each of the n - k + 1 windows builds a set of k values and tests at most k + 1 candidates; one set of size k is alive at a time.' },
  },
  optimal: {
    name: 'Counts plus a min-heap of missing values',
    idea: 'The mex of k values is at most k, so only values 0..k matter. Keep a count of each in the window and a min-heap holding every value whose count is 0. Slide by updating two counts; a value whose count drops to 0 is pushed, and stale tops (count above 0 again) are popped lazily before reading the minimum.',
    watch: ['cnt', 'heap', 'res', 'r', 'v', 'i', 'p', 'c', 'last'],
    listing: `function solve({ nums, k }) {
  const cnt = new Array(k + 1).fill(0);
  const heap = [];
  function push(v) {
    heap.push(v);
    let i = heap.length - 1;
    while (i > 0 && heap[(i - 1) >> 1] > heap[i]) {
      const p = (i - 1) >> 1;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  }
  function pop() {
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      while (2 * i + 1 < heap.length) {
        let c = 2 * i + 1;
        if (c + 1 < heap.length && heap[c + 1] < heap[c]) {
          c++;
        }
        if (heap[i] <= heap[c]) {
          break;
        }
        [heap[i], heap[c]] = [heap[c], heap[i]];
        i = c;
      }
    }
  }
  for (let v = 0; v <= k; v++) {
    push(v);
  }
  const res = [];
  for (let r = 0; r < nums.length; r++) {
    if (nums[r] <= k) {
      cnt[nums[r]]++;
    }
    if (r >= k && nums[r - k] <= k) {
      cnt[nums[r - k]]--;
      if (cnt[nums[r - k]] === 0) {
        push(nums[r - k]);
      }
    }
    if (r >= k - 1) {
      while (cnt[heap[0]] > 0) {
        pop();
      }
      res.push(heap[0]);
    }
  }
  return res;
}`,
    notes: [
      header,
      N(2, 'Creates cnt, a count for each value 0..k inside the window.', 'The mex of k values is at most k, so larger values never matter.', 'An array of k + 1 zeros indexed by value.', 'A Map would also handle values above k, but they are simply ignored here.', 'Bounding the useful value range before counting.'),
      N(3, 'Creates heap, a min-heap of values whose count is 0.', 'The mex is the smallest value with count 0, i.e. the heap\'s top once stale entries are gone.', 'An array where heap[i] is no bigger than its children 2i + 1 and 2i + 2.', 'A balanced ordered set would allow real deletions instead of lazy ones.', 'Keeping the minimum of a changing set.'),
      N(4, 'Defines push(v): adds v to the heap.', 'Values become missing as the window slides and must be found later.', 'Append, then sift up.', 'Re-sorting the array after each insert would cost O(n log n).', 'Insertion into a binary heap.'),
      N(5, 'Puts v at the end of the heap array.', 'The new value starts as the last leaf.', 'push appends it.', 'Inserting at the right place directly would shift elements.', 'The first half of heap insertion.'),
      N(6, 'Points i at the new value\'s position.', 'i follows the value as it moves up.', 'The last index of the array.', 'Recursion on the index would read the same.', 'Tracking a node during sift-up.'),
      N(7, 'Keeps lifting while the parent is larger.', 'A parent must not exceed its child in a min-heap.', 'The parent of i is (i - 1) >> 1.', 'Stopping on equal values is fine: duplicates may stay below each other.', 'The sift-up loop.'),
      N(8, 'Computes the parent index p.', 'The value will swap with its parent.', '(i - 1) >> 1 halves and rounds down.', 'Math.floor((i - 1) / 2) gives the same number.', 'Navigating an array-stored tree.'),
      N(9, 'Swaps the value with its parent.', 'This restores the order between the two.', 'Destructuring assignment swaps two cells.', 'A temporary variable does the same in three lines.', 'One step of sift-up.'),
      N(10, 'Moves i up to the parent\'s position.', 'The value now sits there and may need to rise again.', 'i becomes p, the parent index.', 'Nothing else tracks where the value went.', 'Advancing a sift.'),
      N(13, 'Defines pop(): removes the smallest value.', 'Stale tops, values present in the window again, must be thrown away.', 'Move the last leaf to the root, then sift down.', 'Removing index 0 with shift would break the heap shape.', 'Deletion from a binary heap.'),
      N(14, 'Takes the last leaf off the array.', 'It will fill the root\'s place.', 'pop returns the last element.', 'Swapping root and last first is the same idea.', 'The first half of heap deletion.'),
      N(15, 'Checks whether anything is left in the heap.', 'If the removed leaf was the root itself, nothing is left to fix.', 'heap.length after the pop.', 'Skipping this would write the leaf back into an empty heap.', 'Guarding the empty case of deletion.'),
      N(16, 'Puts the old last leaf at the root.', 'The root\'s old value is the one being removed.', 'Overwrites heap[0].', 'Rebuilding the heap from scratch would cost O(n).', 'Filling the hole at the root.'),
      N(17, 'Starts the sift-down at the root, i = 0.', 'The new root may be larger than its children.', 'i follows the moved value down.', 'A recursive sift-down reads the same.', 'Tracking a node during sift-down.'),
      N(18, 'Keeps going while i has at least a left child.', 'A leaf cannot violate the heap order below it.', 'The left child of i is 2i + 1.', 'Checking the right child alone would miss single-child nodes.', 'The sift-down loop.'),
      N(19, 'Takes the left child as the candidate c.', 'The smaller child is the one to swap with.', 'c = 2i + 1, the left child index.', 'Starting from the right child gives the same result after the next check.', 'Choosing a child in sift-down.'),
      N(20, 'Checks whether a right child exists and is smaller.', 'Swapping with the larger child would break the order with the other child.', 'Compares heap[c + 1] with heap[c].', 'Comparing both children with the parent first is equivalent.', 'Picking the smaller child.'),
      N(21, 'Switches c to the right child.', 'It is the smaller of the two.', 'c grows by one, to the right child.', 'Using Math.min on values loses the index.', 'Picking the smaller child.'),
      N(23, 'Checks whether the value is already no bigger than its smaller child.', 'Then the heap order holds and the sift can stop.', 'Compares heap[i] with heap[c].', 'Continuing would swap equal values for nothing.', 'The stopping test of sift-down.'),
      N(24, 'Stops the sift-down.', 'The heap is valid again.', 'break leaves the while loop.', 'Returning from pop would do the same here.', 'Ending a sift early.'),
      N(26, 'Swaps the value with its smaller child.', 'This fixes the order at i.', 'Destructuring swaps two cells.', 'A temporary variable does the same.', 'One step of sift-down.'),
      N(27, 'Moves i down to the child\'s position.', 'The value may still be larger than its new children.', 'i becomes c, the child index.', 'Nothing else follows the moved value.', 'Advancing a sift.'),
      N(31, 'Visits each value v from 0 to k.', 'Before any window is built, every one of them is missing.', 'v runs over 0..k.', 'Writing the sorted array [0..k] straight in is a valid heap too.', 'Initialising a set of candidates.'),
      N(32, 'Pushes v as a missing value.', 'The heap must hold every value whose count is 0.', 'Calls push(v), which sifts it up.', 'Heapify in O(k) would be faster but is more code.', 'Filling a heap with starting values.'),
      N(34, 'Starts the list of answers, res, empty.', 'One mex per window is collected in order.', 'A plain array filled left to right.', 'Preallocating n - k + 1 slots also works.', 'Collecting one result per window.'),
      N(35, 'Moves the window\'s right edge to r.', 'Each step adds nums[r] and, once full, drops nums[r - k].', 'r runs over every index.', 'Looping over window starts would need the same two updates.', 'Sliding a fixed-size window.'),
      N(36, 'Checks whether the new value can affect the mex.', 'Values above k can never be the mex of k values.', 'Tests nums[r] <= k before counting.', 'Counting everything in a Map is fine too, just larger.', 'Ignoring values out of range.'),
      N(37, 'Counts the new value in the window.', 'It is no longer missing; any heap copy becomes stale.', 'cnt[nums[r]] grows by one.', 'Removing it from the heap now would need a search; it is dropped lazily later.', 'Adding to a sliding-window count.'),
      N(39, 'Checks whether a value leaves the window and matters.', 'Once r >= k, nums[r - k] falls out of the window.', 'Both the window test and the value range are checked.', 'Removing before adding would also work if done consistently.', 'Dropping the oldest element of a window.'),
      N(40, 'Uncounts the leaving value.', 'The window no longer contains this copy.', 'cnt[nums[r - k]] drops by one.', 'Rebuilding counts per window is the brute force.', 'Removing from a sliding-window count.'),
      N(41, 'Checks whether the leaving value is now missing.', 'A value with count 0 is a mex candidate again.', 'Compares its count with 0.', 'Pushing on every removal would fill the heap with useless copies.', 'Detecting a value that just disappeared.'),
      N(42, 'Pushes that value back onto the heap.', 'The heap must contain every missing value.', 'Calls push with the value.', 'Checking for an existing copy is not needed: extra copies are harmless.', 'Re-adding a candidate.'),
      N(45, 'Checks whether the window is full.', 'Windows exist only from r = k - 1 on.', 'Tests r >= k - 1, the first full window.', 'Building the first window in a separate loop also works.', 'Answering only complete windows.'),
      N(46, 'Throws away tops that are present in the window.', 'A stale top would report a value that is not missing.', 'cnt[heap[0]] > 0 means the top is in the window.', 'Deleting on every count increase needs a heap with arbitrary removal.', 'Lazy deletion from a heap.'),
      N(47, 'Removes the stale top.', 'It is not a valid candidate right now.', 'Calls pop(), which sifts down.', 'If it goes missing again later it will be pushed again.', 'Lazy deletion from a heap.'),
      N(49, 'Records the heap top as this window\'s mex.', 'It is the smallest value whose count is 0.', 'heap[0] after cleaning; the heap is never empty since some value in 0..k is missing.', 'Scanning cnt from 0 would cost O(k) per window.', 'Answering a sliding-window minimum query.'),
      N(52, 'Returns all the window answers.', 'Every window has been answered.', 'res has n - k + 1 entries.', 'Streaming them out is the online version.', 'Returning collected results.'),
    ],
    complexity: { time: 'O((n + k) log n)', space: 'O(n + k)', reason: 'Each slide does O(1) count updates and at most one push; every pop removes a value pushed earlier, so all heap work is O((n + k) log n). The heap and counts hold O(n + k) entries.' },
  },
  teaching: {
    statement: 'You get a list of non-negative whole numbers and a window size k. Slide a window of k neighbours from left to right. For each window, report its mex: the smallest non-negative whole number that does not appear in the window.',
    inputFormat: 'nums: a list of whole numbers, each 0 or more. k: the window size, from 1 to the length of nums.',
    outputFormat: 'A list of n - k + 1 numbers, the mex of each window from left to right.',
    intuition: 'A window holds k values, so it cannot contain all of 0..k: its mex is at most k. Only those k + 1 values matter. Keep how many times each appears in the window, and keep the ones that are missing in a structure that gives the smallest quickly (a min-heap, or an ordered set).',
    bruteForce: 'For each window, build a set and count up from 0 until a number is missing: O(n · k).',
    optimal: 'Counts for 0..k, plus a min-heap of values with count 0, cleaned lazily at the top before each answer: O((n + k) log n).',
    edgeCases: ['k = 1: each window is one number; the mex is 1 if it is 0, else 0.', 'k = n: one window, the mex of the whole list.', 'No 0 anywhere: every mex is 0.', 'Large values (above k) never change the answer.'],
    mistakes: ['Thinking the mex can only grow as the window slides; it can drop when a small value leaves.', 'Forgetting to push a value back when its count returns to 0.', 'Reading the heap top without first popping values that are present again.'],
    hints: ['What is the largest possible mex of k numbers?', 'Which values are candidates for the mex, and how would you get the smallest of them quickly?'],
    interview: 'Note the mex ≤ k bound first; it makes the value range small. Then either a min-heap with lazy deletion or an ordered set of missing values gives O(log) per slide. A segment tree over 0..k that finds the first zero count is another accepted answer.',
  },
  examples: [
    { name: 'Mex drops after the first window', raw: { nums: '2, 0, 1, 0, 3, 1', k: '3' }, why: 'The mex goes 3, 2, 2, 2: when the 2 leaves, the answer falls, so the heap must offer 2 again.' },
    { name: 'k = 1', raw: { nums: '0, 5, 0', k: '1' }, why: 'Single-value windows: 0 gives mex 1, anything else gives 0.' },
    { name: 'No zero at all', raw: { nums: '7, 8, 9', k: '2' }, why: 'Every window misses 0, so every mex is 0.' },
    { name: 'One window, k = n', raw: { nums: '1, 0, 3, 2', k: '4' }, why: 'The whole list is the only window; its mex is 4, the largest possible.' },
    { name: 'Values come back', raw: { nums: '0, 1, 2, 0, 1, 2, 3, 0, 4, 1', k: '4' }, why: 'Values leave and re-enter, so tops go stale and are pushed again; the heap sifts both ways.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const k = randInt(rand, 1, n);
    const hi = rand() < 0.7 ? k + 1 : 20;
    const nums = Array.from({ length: n }, (): number => randInt(rand, 0, Math.min(20, hi)));
    return { nums: nums.join(', '), k: S(k) };
  },
});
