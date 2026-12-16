import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the value that would stand at position k (counting from 1) if nums were sorted from small to large',
  'nums (the values, repeats allowed) and k (the wanted rank)',
  'A plain function is enough: the answer is one number and nothing has to be kept between calls.',
  'Order statistics: the k-th cheapest price, the k-th fastest time, a median.',
);

const numsOf = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

/** The working copy (or the input) with the named indices marked. */
function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const values = Array.isArray(v['a']) ? numsOf(v['a']) : input.nums;
  const marks: Record<string, number> = {};
  for (const name of ['lo', 'hi', 'j', 'store']) {
    const at = v[name];
    if (typeof at === 'number' && at >= 0 && at < values.length) marks[name] = at;
  }
  const lo = v['lo'];
  const hi = v['hi'];
  const range: readonly [number, number] | null = typeof lo === 'number' && typeof hi === 'number' && lo <= hi ? [lo, hi] : null;
  return arrayViz(values, { marks, highlight: Object.values(marks), range });
}

/** The max-heap of the k smallest values seen so far, root first. */
function heapPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const heap = numsOf(v['heap']);
  const highlight: number[] = [];
  for (const name of ['i', 'p', 'big']) {
    const at = v[name];
    if (typeof at === 'number' && at >= 0 && at < heap.length && !highlight.includes(at)) highlight.push(at);
  }
  const x = v['x'];
  return { kind: 'heap', values: heap, highlight, pending: typeof x === 'number' ? [`next value ${S(x)}`] : [], output: heap.length === input.k ? [heap[0] ?? 0] : [] };
}

export const kthSmallestElementInAnArray = problem<In, number>({
  id: 'kth-smallest-element-in-an-array',
  title: 'Kth Smallest Element in an Array',
  source: restCredit(1378, 'Kth Smallest Element in an Array', [tufPage('kth-smallest-element-in-an-array', 'Kth Smallest Element in an Array')]),
  family: 'heap',
  catalogueIds: ['t1378'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: '1 to 10 whole numbers from -10000 to 10000, separated by commas. Repeats are allowed.' },
    { name: 'k', label: 'Rank k', hint: 'A whole number from 1 to the count of numbers. k = 1 asks for the smallest.' },
  ],
  limits: '1–10 numbers, each from -10000 to 10000; 1 ≤ k ≤ the count. (The original allows up to 100,000 numbers; ten keeps every partition step readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -10000, hi: 10000 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, a.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    for (const v of nums) {
      const below = nums.filter((x) => x < v).length;
      const upTo = nums.filter((x) => x <= v).length;
      if (below < k && k <= upTo) return v;
    }
    return Number.NaN;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Sort a copy and read position k',
    idea: 'Sort a copy of the numbers from small to large; the answer is simply the entry at index k - 1. Correct and short, but it puts every value in order when only one position matters.',
    watch: ['a'],
    pic: (v, input) => (Array.isArray(v['a']) ? arrayViz(numsOf(v['a']), { marks: { 'k-th': input.k - 1 }, highlight: [input.k - 1] }) : arrayViz(input.nums)),
    listing: `function solve({ nums, k }) {
  const a = nums.slice().sort((x, y) => x - y);
  return a[k - 1];
}`,
    notes: [
      header,
      N(2, 'Makes a sorted copy of the numbers, a.', 'In sorted order the k-th smallest value sits at a known index.', 'slice copies the array; sort with x - y compares numbers by value.', 'The default sort compares as text and would put -5 after -10 wrongly.', 'Whenever a rank question can afford a full sort.'),
      N(3, 'Returns the entry at index k - 1.', 'Ranks count from 1 but array indices count from 0.', 'a[k - 1] reads one entry of the sorted copy.', 'Using a[k] would return the (k + 1)-th smallest instead.', 'Reading an order statistic out of a sorted list.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting n numbers costs O(n log n) comparisons, and the sorted copy holds all n of them.' },
  },
  better: {
    name: 'Keep the k smallest in a max-heap',
    idea: 'Walk through the numbers keeping only the k smallest seen so far in a max-heap, so the largest of them sits on top. A new number smaller than the top replaces it; once every number is seen, the top is the k-th smallest.',
    watch: ['heap', 'x', 'i', 'p', 'big', 'l', 'r'],
    pic: heapPic,
    listing: `function solve({ nums, k }) {
  const heap = [];
  for (const x of nums) {
    if (heap.length < k) {
      push(heap, x);
    } else if (x < heap[0]) {
      heap[0] = x;
      down(heap, 0);
    }
  }
  return heap[0];
}
function push(heap, x) {
  heap.push(x);
  let i = heap.length - 1;
  while (i > 0 && heap[(i - 1) >> 1] < heap[i]) {
    const p = (i - 1) >> 1;
    [heap[p], heap[i]] = [heap[i], heap[p]];
    i = p;
  }
}
function down(heap, i) {
  while (true) {
    let big = i;
    const l = 2 * i + 1;
    const r = l + 1;
    if (l < heap.length && heap[l] > heap[big]) big = l;
    if (r < heap.length && heap[r] > heap[big]) big = r;
    if (big === i) return;
    [heap[big], heap[i]] = [heap[i], heap[big]];
    i = big;
  }
}`,
    notes: [
      header,
      N(2, 'Starts an empty max-heap, stored as an array.', 'The heap will hold the k smallest values met so far, largest on top.', 'Index 0 is the root; the children of index i sit at 2i + 1 and 2i + 2.', 'A sorted array of k values works too but costs O(k) per insert.', 'Any "keep the best k" stream problem.'),
      N(3, 'Takes the numbers one at a time as x.', 'Each value must be compared with the k smallest found so far.', 'for...of walks nums from left to right.', 'Sorting first would make the heap pointless.', 'Streaming through data while keeping a summary.'),
      N(4, 'Checks whether the heap still has room for k values.', 'Until k values are in, every value is among the k smallest so far.', 'Compares the heap size with k.', 'Building the heap from the first k values at once is a faster start, at more code.', 'Filling a bounded container before it starts evicting.'),
      N(5, 'Adds x to the heap.', 'The heap is not full, so x is one of the k smallest seen so far.', 'push appends x and lifts it until its parent is at least as large.', 'Appending without lifting would break the largest-on-top rule.', 'Inserting into a binary heap.'),
      N(6, 'Takes the branch when x is smaller than the heap\'s largest value.', 'Then the top is no longer among the k smallest, and x is.', 'heap[0] is the largest of the k values kept.', 'A value equal to the top changes nothing, so it is skipped.', 'Deciding whether a new item evicts the worst kept one.'),
      N(7, 'Puts x in place of the old top.', 'The old top is now the (k + 1)-th smallest at best and must leave.', 'Overwriting the root keeps the heap size at k.', 'Popping and then pushing does the same in two sift passes.', 'Replacing the root of a bounded heap.'),
      N(8, 'Sinks the new root to where it belongs.', 'x may be smaller than its children, which breaks the heap order.', 'down swaps it with its larger child until no child is larger.', 'Rebuilding the whole heap would cost O(k) instead of O(log k).', 'Restoring heap order after the root changes.'),
      N(11, 'Returns the top of the heap.', 'The heap holds the k smallest values; the largest of them is the k-th smallest overall.', 'heap[0] is the root, the maximum of the kept values.', 'Returning the minimum of the heap would give the smallest value, not the k-th.', 'Reading the answer of a bounded top-k heap.'),
      N(13, 'Defines push, which adds x to the heap.', 'Inserting must keep every parent at least as large as its children.', 'It receives the heap array and the new value.', 'A library priority queue would hide this, but JavaScript has none built in.', 'Writing the insert half of a binary heap.'),
      N(14, 'Appends x at the end of the array.', 'The new value takes the next free slot of the complete tree.', 'Array push adds it at index heap.length - 1.', 'Inserting at the front would shift every index and break the parent links.', 'The first step of a heap insert.'),
      N(15, 'Starts i at the new value\'s index.', 'The value will be lifted from here toward the root.', 'The last index of the array.', 'Tracking the value instead of its index makes the swap harder.', 'Following one element as it moves in a heap.'),
      N(16, 'Lifts while the value is larger than its parent.', 'A larger child above a smaller parent breaks the max-heap rule.', 'The parent of index i is (i - 1) >> 1; the loop stops at the root.', 'Comparing with <= would also swap equal values for no gain.', 'The sift-up loop of a heap insert.'),
      N(17, 'Finds the parent\'s index p.', 'The value is about to swap with its parent.', 'Shifting i - 1 right by one halves it and drops the fraction.', 'Math.floor((i - 1) / 2) gives the same index.', 'Navigating from a child to its parent in an array heap.'),
      N(18, 'Swaps the value with its parent.', 'The larger value must sit higher in a max-heap.', 'Destructuring assignment exchanges the two slots without a temporary.', 'A temporary variable and three assignments do the same.', 'Moving an element one level up a heap.'),
      N(19, 'Moves i up to the parent\'s index.', 'The value now lives there and may need to rise further.', 'A plain assignment of p to i.', 'Recursing on the parent index works but adds call overhead.', 'Advancing a sift-up by one level.'),
      N(22, 'Defines down, which sinks the value at index i.', 'After the root is replaced, it may be smaller than a child.', 'It receives the heap and the index to fix.', 'A recursive version reads the same but uses the call stack.', 'Writing the sift-down half of a binary heap.'),
      N(23, 'Repeats until the value stops sinking.', 'The value may need to fall several levels.', 'while (true) loops; the return inside ends it.', 'A loop condition would have to repeat the child comparisons.', 'The sift-down loop of a heap.'),
      N(24, 'Assumes the value at i is the largest of the three.', 'If neither child beats it, the heap is in order here.', 'big holds the index of the largest seen so far.', 'Comparing the two children first gives the same result.', 'Picking the largest of a parent and its children.'),
      N(25, 'Finds the left child\'s index l.', 'The left child must be compared with the value at i.', 'In an array heap the left child of i sits at 2i + 1.', 'A tree of node objects would read node.left instead.', 'Navigating from a parent to its children in an array heap.'),
      N(26, 'Finds the right child\'s index r.', 'The right child must be compared too.', 'It sits just after the left child, at 2i + 2.', 'Writing 2 * i + 2 directly is the same number.', 'Navigating from a parent to its children in an array heap.'),
      N(27, 'Picks the left child if it exists and is larger.', 'The largest of the three must rise to index i.', 'The bounds check comes first, so a missing child is never read.', 'Reading heap[l] past the end would give undefined and compare as false.', 'Comparing a parent with its left child.'),
      N(28, 'Picks the right child if it exists and is larger still.', 'It may beat both the parent and the left child.', 'Compared against heap[big], the best so far.', 'Comparing it only with the parent could pick the smaller child.', 'Comparing a parent with its right child.'),
      N(29, 'Stops when no child is larger than the value.', 'The heap rule holds again at i and below.', 'big still equals i, so nothing beat the value.', 'Continuing would make pointless swaps of a value with itself.', 'The exit test of a sift-down.'),
      N(30, 'Swaps the value with its larger child.', 'The larger child must sit above the smaller values.', 'Destructuring assignment exchanges the two slots.', 'Swapping with the smaller child would leave the larger child below a smaller parent.', 'Moving an element one level down a heap.'),
      N(31, 'Moves i down to the child\'s index.', 'The value now lives there and may need to sink further.', 'A plain assignment of big to i.', 'Recursing on big is the same step as a call.', 'Advancing a sift-down by one level.'),
    ],
    complexity: { time: 'O(n log k)', space: 'O(k)', reason: 'Each of the n values costs at most one heap insert or root replacement, O(log k) each; the heap holds k values.' },
  },
  optimal: {
    name: 'Quickselect: partition around a pivot',
    idea: 'Pick a pivot and move every smaller value to its left; the pivot then lands at its final sorted index. If that index is k - 1 it is the answer; otherwise only the side containing index k - 1 needs further work, so half the array is dropped each round on average.',
    watch: ['a', 'want', 'lo', 'hi', 'mid', 'pivot', 'store', 'j'],
    listing: `function solve({ nums, k }) {
  const a = nums.slice();
  const want = k - 1;
  let lo = 0;
  let hi = a.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    [a[mid], a[hi]] = [a[hi], a[mid]];
    const pivot = a[hi];
    let store = lo;
    for (let j = lo; j < hi; j++) {
      if (a[j] < pivot) {
        [a[store], a[j]] = [a[j], a[store]];
        store++;
      }
    }
    [a[store], a[hi]] = [a[hi], a[store]];
    if (store === want) {
      return a[store];
    } else if (store < want) {
      lo = store + 1;
    } else {
      hi = store - 1;
    }
  }
  return a[lo];
}`,
    notes: [
      header,
      N(2, 'Copies the numbers into a working array a.', 'Partitioning moves values around, and the caller\'s array must stay as it was.', 'slice with no arguments copies every value.', 'Working on nums directly saves the O(n) copy if changing it is allowed.', 'Any in-place algorithm run on data the caller still owns.'),
      N(3, 'Turns the rank k into the index want = k - 1.', 'Ranks count from 1, array positions from 0.', 'A single subtraction, done once.', 'Writing k - 1 in every comparison repeats it and invites mistakes.', 'Converting a 1-based rank to a 0-based index.'),
      N(4, 'Starts the search window at the first index.', 'The answer can be anywhere at first.', 'lo is the left end of the window still under consideration.', 'Recursion on subarrays would pass the window as arguments instead.', 'Opening a shrinking search window.'),
      N(5, 'Ends the search window at the last index.', 'The window covers the whole array to begin with.', 'hi is the right end of the window, inclusive.', 'An exclusive end (a.length) works with adjusted tests.', 'Opening a shrinking search window.'),
      N(6, 'Keeps partitioning while the window holds two or more values.', 'A one-value window is already the answer.', 'Every pass either returns or shrinks the window by at least one.', 'lo <= hi would also work but needs a return inside for the single-value case.', 'The outer loop of quickselect.'),
      N(7, 'Picks the middle index as the pivot\'s position.', 'A middle pivot avoids the worst case on input that is already sorted.', 'Halving lo + hi with a right shift.', 'A random index gives the same average cost but makes runs differ.', 'Choosing a pivot for partitioning.'),
      N(8, 'Moves the pivot to the end of the window.', 'With the pivot out of the way, one left-to-right scan can partition the rest.', 'Destructuring assignment swaps a[mid] and a[hi].', 'Partitioning around a pivot left in the middle needs two moving pointers.', 'Setting up a Lomuto partition.'),
      N(9, 'Reads the pivot value.', 'Every other value in the window is compared with it.', 'It is the value now at index hi.', 'Reading a[hi] in every comparison is the same but less clear.', 'Fixing the comparison value of a partition.'),
      N(10, 'Starts store at the left end of the window.', 'store marks where the next value smaller than the pivot goes.', 'Everything before store will be smaller than the pivot.', 'Counting smaller values first and placing them later needs a second pass.', 'The boundary of a Lomuto partition.'),
      N(11, 'Scans the window from lo up to just before the pivot.', 'Each value must end up on the correct side of the pivot.', 'j runs from lo to hi - 1; the pivot itself sits at hi.', 'Scanning from both ends (Hoare\'s scheme) swaps less but is harder to read.', 'The scan of a partition step.'),
      N(12, 'Checks whether the value at j is smaller than the pivot.', 'Smaller values belong on the left side.', 'A strict comparison; values equal to the pivot stay on the right.', 'Using <= would also be correct but moves equal values needlessly.', 'Sorting values into two groups by one comparison.'),
      N(13, 'Moves the smaller value into the left part.', 'It belongs before the pivot\'s final position.', 'Swaps a[store] and a[j]; the value from store was not smaller, so it moves right.', 'Copying into a new left array uses extra memory.', 'Growing the left part of a partition.'),
      N(14, 'Grows the left part by one.', 'The slot at store is now taken by a smaller value.', 'The ++ operator moves the boundary right.', 'Forgetting it would let the next smaller value overwrite this one.', 'Advancing the boundary of a partition.'),
      N(17, 'Puts the pivot right after the smaller values.', 'There it stands at its final sorted index.', 'Swaps a[store] with the pivot at a[hi].', 'Leaving the pivot at hi would leave its rank unknown.', 'Finishing a Lomuto partition.'),
      N(18, 'Checks whether the pivot landed exactly at the wanted index.', 'Then exactly want values are smaller, so the pivot is the answer.', 'Compares the pivot\'s final index with want.', 'Recursing anyway would only shrink the window to this same index.', 'The stop test of quickselect.'),
      N(19, 'Returns the pivot, the k-th smallest value.', 'It sits where it would be in a fully sorted array.', 'a[store] is the pivot after the final swap.', 'Returning pivot gives the same value.', 'Finishing quickselect early.'),
      N(20, 'Takes the branch when the wanted index is right of the pivot.', 'Then the answer is among the values not smaller than the pivot.', 'Compares store with want.', 'Searching both sides would turn quickselect back into quicksort.', 'Choosing the one side that can hold the answer.'),
      N(21, 'Moves the window to just right of the pivot.', 'Everything left of it, and the pivot itself, ranks too low.', 'lo becomes store + 1.', 'Setting lo = store would keep the pivot in play for no reason.', 'Shrinking a search window from the left.'),
      N(23, 'Moves the window to just left of the pivot.', 'The wanted index is left of the pivot, so everything from it rightwards ranks too high.', 'hi becomes store - 1.', 'Setting hi = store would keep the pivot in play for no reason.', 'Shrinking a search window from the right.'),
      N(26, 'Returns the one value left in the window.', 'The window shrank to a single index, which must be the wanted one.', 'lo equals hi here, and that index is want.', 'Returning a[want] gives the same value.', 'Finishing quickselect when the window closes.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'On average each partition halves the window, so the scans add up to about 2n (the worst case, with unlucky pivots, is O(n²)). Partitioning itself needs only a few indices; this listing also copies nums so the input stays unchanged, which costs O(n) on top.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers, possibly with repeats, and a rank k. Imagine the list sorted from smallest to largest and counted from 1: return the value that would stand at position k. Repeated values each take their own position.',
    inputFormat: 'nums: 1 or more whole numbers (negatives allowed). k: a whole number from 1 to the length of nums.',
    outputFormat: 'One number: the k-th smallest value.',
    intuition: 'Sorting answers the question but orders far more than needed. Partitioning around one pivot already tells you exactly how many values are smaller than it, and that count decides which side the answer is on; the other side can be thrown away.',
    bruteForce: 'Sort a copy and read index k - 1: O(n log n) time, O(n) memory.',
    optimal: 'Quickselect: partition around a pivot and keep only the side holding index k - 1, O(n) time on average and O(1) extra memory. A max-heap of size k is a steady O(n log k) middle step.',
    edgeCases: ['A single number with k = 1 → that number.', 'k = 1 → the smallest value; k = n → the largest.', 'Repeated values: [4, 4, 4] with k = 2 is 4, because each copy holds its own position.', 'Negative numbers sort before positive ones: the default text sort gets this wrong.'],
    mistakes: ['Using a[k] instead of a[k - 1] (ranks start at 1).', 'Removing repeats first, which changes every rank after them.', 'Sorting numbers with the default sort, which compares them as text.'],
    hints: ['After one partition you know the pivot\'s exact sorted position. Which side can you ignore?', 'For a steadier bound: which k values do you need to keep while walking through the list, and which of them do you need quick access to?'],
    interview: 'Start with the sort, then offer the size-k max-heap (good for streams and large n with small k), then quickselect with its O(n) average and O(n²) worst case. A random or median-of-three pivot makes the worst case unlikely; median of medians makes it impossible at a large constant.',
  },
  examples: [
    { name: 'Mixed values, k in the middle', raw: { nums: '7, 10, 4, 3, 20, 15', k: '3' }, why: 'The heap fills, then a smaller value replaces its top; quickselect has to narrow the window on both sides.' },
    { name: 'Single number', raw: { nums: '-8', k: '1' }, why: 'The smallest input: the window holds one value from the start.' },
    { name: 'Repeats and negatives', raw: { nums: '2, -3, 2, 9, -3, 0', k: '2' }, why: 'Two copies of -3 take positions 1 and 2, so the answer is -3, not 0.' },
    { name: 'Largest value', raw: { nums: '5, 1, 8, 6, 2', k: '5' }, why: 'k equals the length, so the answer is the maximum and the window keeps moving right.' },
    { name: 'Smallest value', raw: { nums: '12, 30, 18, 25, 11, 40, 27', k: '1' }, why: 'k = 1 keeps a one-value heap and makes quickselect move the window left.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const span = rand() < 0.5 ? 6 : 10000;
    const nums = Array.from({ length: n }, (): number => randInt(rand, -span, span));
    const k = randInt(rand, 1, n);
    return { nums: nums.join(', '), k: S(k) };
  },
});
