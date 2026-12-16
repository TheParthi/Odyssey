import { err, intList, intValue, randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, SourceCredit, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';
import { A2Z_SHEET, tufPage } from '../sources.js';

/**
 * The Odyssey Sheet's heap problems, part 2 (positions 366–371). The heap code (sift up, sift
 * down) is written out in each listing, because a learner should see the whole mechanism; the
 * traced helpers below mirror those lines and are told which listing line each step belongs to.
 */

const S = String;

/** A heap picture: the array in level order, waiting values, and what has been produced. */
function heapViz(values: ReadonlyArray<number>, highlight: ReadonlyArray<number>, pending: ReadonlyArray<string>, output: ReadonlyArray<number>): Viz {
  return { kind: 'heap', values: [...values], highlight: [...highlight], pending: [...pending], output: [...output] };
}

type Pic = (hl: number[]) => Viz;

/** Listing lines of the sift-up block: push, `let i`, the while test, `const p`, the swap, `i = p`. */
interface UpLines {
  readonly push: number;
  readonly i: number;
  readonly loop: number;
  readonly p: number;
  readonly swap: number;
  readonly set: number;
}

/** Listing lines of the sift-down block: `let j`, `for (;;)`, `l, r`, `let m`, left test, right test, stop, swap, `j = m`. */
interface DownLines {
  readonly j: number;
  readonly loop: number;
  readonly lr: number;
  readonly m: number;
  readonly left: number;
  readonly right: number;
  readonly stop: number;
  readonly swap: number;
  readonly set: number;
}

/** Appends `item` and sifts it up (min-heap on `key`), emitting a step per listing line. */
function pushUp<E>(h: E[], item: E, key: (e: E) => number, t: Tracer, L: UpLines, pic: Pic): void {
  const v = (x: number) => key(h[x] as E);
  h.push(item);
  t.emit('push', L.push, `Put ${S(key(item))} at the end of the heap, slot ${S(h.length - 1)}.`, pic([h.length - 1]), [['heap', h.map(key)]]);
  let i = h.length - 1;
  t.emit('start', L.i, `Start sifting up from slot ${S(i)}.`, pic([i]), [['i', i]]);
  for (;;) {
    const p = (i - 1) >> 1;
    const go = i > 0 && v(p) > v(i);
    const say = i === 0 ? 'Slot 0 is the root, so the sift-up stops here.' : go ? `Parent ${S(v(p))} is bigger than ${S(v(i))}: out of order.` : `Parent ${S(v(p))} is not bigger than ${S(v(i))}: heap order holds, stop.`;
    t.emit('compare', L.loop, say, pic(i > 0 ? [i, p] : [i]), [['i', i]]);
    if (!go) break;
    t.emit('parent', L.p, `The parent of slot ${S(i)} is slot ${S(p)}.`, pic([i, p]), [['p', p]]);
    const x = h[p] as E;
    h[p] = h[i] as E;
    h[i] = x;
    t.emit('swap', L.swap, `Swap them: ${S(v(p))} moves up to slot ${S(p)}.`, pic([p, i]), [['heap', h.map(key)]]);
    i = p;
    t.emit('climb', L.set, `Carry on from slot ${S(i)}.`, pic([i]), [['i', i]]);
  }
}

/** Sifts the root down (min-heap on `key`), emitting a step per listing line. */
function siftDown<E>(h: E[], key: (e: E) => number, t: Tracer, L: DownLines, pic: Pic): void {
  const v = (x: number) => key(h[x] as E);
  let j = 0;
  t.emit('start', L.j, `Start sifting ${S(v(0))} down from the root.`, pic([0]), [['j', 0]]);
  for (;;) {
    t.emit('level', L.loop, `Compare slot ${S(j)} with its children.`, pic([j]), [['j', j]]);
    const l = 2 * j + 1;
    const r = l + 1;
    const kids = [l, r].filter((c) => c < h.length);
    const which = kids.length === 2 ? `slots ${S(l)} and ${S(r)}` : kids.length === 1 ? `only slot ${S(l)}` : 'no slots at all';
    t.emit('children', L.lr, `The children of slot ${S(j)} are ${which}.`, pic([j, ...kids]), [['l', l], ['r', r]]);
    let m = j;
    t.emit('guess', L.m, `Assume slot ${S(j)} (${S(v(j))}) is the smallest of the family.`, pic([j]), [['m', m]]);
    const lw = l < h.length && v(l) < v(m);
    t.emit('left', L.left, l >= h.length ? 'There is no left child to compare.' : lw ? `Left child ${S(v(l))} is smaller than ${S(v(m))}: m = ${S(l)}.` : `Left child ${S(v(l))} is not smaller than ${S(v(m))}.`, pic(l < h.length ? [l, m] : [m]), [['m', lw ? l : m]]);
    if (lw) m = l;
    const rw = r < h.length && v(r) < v(m);
    t.emit('right', L.right, r >= h.length ? 'There is no right child to compare.' : rw ? `Right child ${S(v(r))} is smaller than ${S(v(m))}: m = ${S(r)}.` : `Right child ${S(v(r))} is not smaller than ${S(v(m))}.`, pic(r < h.length ? [r, m] : [m]), [['m', rw ? r : m]]);
    if (rw) m = r;
    t.emit('stop', L.stop, m === j ? `Slot ${S(j)} is no bigger than its children: heap order holds, stop.` : `Slot ${S(m)} is smaller than slot ${S(j)}, so keep sinking.`, pic([j, m]), [['m', m]]);
    if (m === j) break;
    const x = h[m] as E;
    h[m] = h[j] as E;
    h[j] = x;
    t.emit('swap', L.swap, `Swap slots ${S(j)} and ${S(m)}: ${S(v(j))} rises, ${S(v(m))} sinks.`, pic([j, m]), [['heap', h.map(key)]]);
    j = m;
    t.emit('descend', L.set, `Carry on from slot ${S(j)}.`, pic([j]), [['j', j]]);
  }
}

const id = (x: number) => x;

/**
 * The "keep only the k largest" block used by K-th largest (better) and the stream problem: push
 * and sift up, then if the heap holds k + 1 values drop the root and sift down. `L` is the line of
 * `heap.push(...)`; the rest of the block follows it line for line.
 */
function keepK(h: number[], x: number, k: number, t: Tracer, L: number, pic: Pic): void {
  pushUp(h, x, id, t, { push: L, i: L + 1, loop: L + 2, p: L + 3, swap: L + 4, set: L + 5 }, pic);
  const over = h.length > k;
  t.emit('size', L + 7, over ? `The heap holds ${S(h.length)} values, one more than k = ${S(k)}: drop the smallest.` : `The heap holds ${S(h.length)} of at most k = ${S(k)} values: keep them all.`, pic([]), [['size', h.length]]);
  if (!over) return;
  const gone = h[0] ?? 0;
  const last = h.pop() ?? 0;
  h[0] = last;
  t.emit('drop', L + 8, `Remove the smallest, ${S(gone)}: it cannot be among the k largest. The last value, ${S(last)}, moves to the root.`, pic([0]), [['dropped', gone]]);
  siftDown(h, id, t, { j: L + 9, loop: L + 10, lr: L + 11, m: L + 12, left: L + 13, right: L + 14, stop: L + 15, swap: L + 16, set: L + 17 }, pic);
}

const keepKNotes = (L: number, k: string, input: string): LineNote[] => [
  N(L, `Adds the next value from ${input} to the end of the heap array.`, 'A new value always starts in the first free slot, the next leaf of the tree.', 'Slot i has children 2i + 1 and 2i + 2, so the array is the tree in level order.', 'A sorted array would also work, but inserting into it shifts up to k values each time.', 'Any priority queue: schedulers, event simulations, top-k lists.'),
  N(L + 1, 'Starts the sift-up at the slot the new value landed in.', 'The new leaf may be smaller than its parent, which would break heap order.', 'i is the index of the value that is climbing.', 'Rebuilding the whole heap would cost O(k) instead of O(log k).', 'Every insert into a binary heap.'),
  N(L + 2, 'Keeps climbing while the parent is bigger than the value at i.', 'In a min-heap every parent must be no bigger than its children.', '(i − 1) >> 1 is the parent index: integer halving after subtracting one.', 'Math.floor((i − 1) / 2) is the same; the shift is the common idiom.', 'Restoring order after an insert into a binary heap.'),
  N(L + 3, 'Names the parent slot p of slot i.', 'The swap and the next round both need the parent index.', 'The same (i − 1) >> 1 formula as in the loop test.', 'Computing it once in a variable keeps the swap line readable.', 'Walking from a leaf up to the root of a heap.'),
  N(L + 4, 'Swaps the value with its bigger parent.', 'The smaller value moves up one level, so the pair is in heap order again.', 'Destructuring assignment swaps two array slots in one line.', 'A temporary variable does the same in three lines.', 'Swapping two entries of an array.'),
  N(L + 5, 'Moves i up to the parent slot.', 'The value may still be smaller than its new parent, so the check repeats.', 'A plain assignment; the while test runs again.', 'Recursion would also work but adds a call per level.', 'Any loop that climbs a tree by parent links.'),
  N(L + 7, `Checks whether the heap now holds more than ${k} values.`, `Only the ${k} largest values seen so far are worth keeping.`, 'heap.length counts every value stored in the array.', 'Checking before pushing (and comparing with the root) avoids some work but adds a branch.', 'Keeping a bounded top-k window over a stream.'),
  N(L + 8, 'Overwrites the root, the smallest kept value, with the last value of the array.', 'The smallest of k + 1 values can never be among the k largest, so it is dropped.', 'heap.pop() removes and returns the last slot; that value takes the root slot.', 'Splicing out index 0 would shift every value and break the tree shape.', 'Removing the minimum from any binary heap.'),
  N(L + 9, 'Starts the sift-down at the root.', 'The value moved to the root is probably too big for that spot.', 'j is the index of the value that is sinking.', 'Rebuilding the heap from scratch would cost O(k) instead of O(log k).', 'Every remove-minimum on a binary heap.'),
  N(L + 10, 'Loops until the sinking value finds its place.', 'The number of levels to go down is not known in advance.', 'for (;;) runs forever; the break below ends it.', 'A while (true) loop is the same thing written another way.', 'Loops whose exit test sits in the middle of the body.'),
  N(L + 11, 'Works out the two child slots of j.', 'The sinking value must be compared with both children.', 'Left child is 2j + 1, right child is one further along.', 'Storing the children in objects would make this a pointer tree instead of an array.', 'Array-backed binary trees and heaps.'),
  N(L + 12, 'Assumes slot j already holds the smallest of j and its children.', 'The two checks below replace m if a child is smaller.', 'm is an index, not a value, so it can be swapped by position.', 'Comparing the two children first is equivalent but needs more branches.', 'Finding the smallest of a few candidates.'),
  N(L + 13, 'Moves m to the left child if it exists and is smaller.', 'A smaller child must rise above the sinking value.', 'l < heap.length guards against reading past the end of the array.', 'Without the guard an undefined comparison silently returns false, which hides bugs.', 'Bounds-checked child access in a heap.'),
  N(L + 14, 'Moves m to the right child if it exists and is smaller still.', 'The smaller of the two children is the one that may rise.', 'It compares with heap[m], which may already be the left child.', 'Swapping with the left child alone could put a bigger value above the right child.', 'Bounds-checked child access in a heap.'),
  N(L + 15, 'Stops when no child is smaller than the value at j.', 'Then every parent on this path is no bigger than its children again.', 'm === j means neither check found a smaller child.', 'A loop condition could do this, but m is only known mid-body.', 'Ending a sift-down early.'),
  N(L + 16, 'Swaps the sinking value with its smaller child.', 'The child rises, so its own subtree stays in order.', 'Destructuring assignment swaps two slots in one line.', 'A temporary variable does the same in three lines.', 'Swapping two entries of an array.'),
  N(L + 17, 'Moves j down to the child slot.', 'The value may still be bigger than its new children.', 'A plain assignment; the loop goes round again.', 'Recursion would also work but adds a call per level.', 'Any loop that walks down a tree.'),
];

/**
 * Credit for an A2Z-only sheet entry: it has no row number in the TakeUForward problem list, so
 * the maths kit's `credit` (which needs a row) does not fit.
 */
function a2zCredit(title: string, sheetPos: number, slug: string): SourceCredit {
  return {
    credit: `"${title}" — Striver's A2Z sheet (Odyssey Sheet entry ${S(sheetPos)}; not a numbered row of the TakeUForward problem list). Problem by TakeUForward (Striver).`,
    links: [A2Z_SHEET, tufPage(slug, title)],
    opened: false,
  };
}

// ───────────────────────────── 366. K-th largest element in an array ─────────────────────────────

interface KIn {
  readonly nums: number[];
  readonly k: number;
}

const kFnNote: LineNote = N(1, 'Declares solve, which returns the k-th largest value of nums.', 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured into nums and k; nums is not changed.', 'A method on a class would add nothing for a single query.', 'Order statistics: medians, percentiles, leaderboards.');

const kthBrute: Approach<KIn, number> = {
  key: 'brute',
  name: 'Sort everything, largest first',
  idea: 'Sort a copy of the numbers from largest to smallest and read position k − 1. It is short and correct, but it puts every value in order when only one position matters.',
  listing: `function solve({ nums, k }) {
  const a = nums.slice();
  a.sort((x, y) => y - x);
  return a[k - 1];
}`,
  syntaxLines: [5],
  notes: [
    kFnNote,
    N(2, 'Copies the numbers so the caller\'s list keeps its order.', 'sort works in place and would otherwise reorder the input.', 'slice() with no arguments copies the whole array.', 'Sorting nums directly saves the copy if the caller does not care.', 'Defensive copies before an in-place operation.'),
    N(3, 'Sorts the copy from largest to smallest.', 'After that the k-th largest is simply the k-th entry.', 'The comparator y − x is negative when y < x, which puts bigger values first.', 'Sorting ascending and reading index n − k works equally well.', 'Ranking anything by a score.'),
    N(4, 'Returns the value at index k − 1.', 'Positions are counted from 0, so the first largest is at index 0.', 'Duplicates each take their own position, so they are counted separately.', 'Nothing more to compute once the list is in order.', 'Reading an order statistic from a sorted list.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The sort compares about n log n pairs, and the copy holds all n values.' },
  run({ nums, k }, t) {
    const a = nums.slice();
    t.emit('copy', 2, `Copy the ${S(a.length)} numbers before sorting them.`, arrayViz(a), [['a', [...a]]]);
    a.sort((x, y) => y - x);
    t.emit('sort', 3, `Sorted largest first: ${a.join(', ')}.`, arrayViz(a, { marks: { 'k-1': k - 1 } }), [['a', [...a]]]);
    const ans = a[k - 1] ?? 0;
    t.emit('return', 4, `Index k − 1 = ${S(k - 1)} holds ${S(ans)}, the answer.`, arrayViz(a, { marks: { 'k-1': k - 1 }, highlight: [k - 1], settled: [k - 1] }), [['answer', ans]]);
    return ans;
  },
};

const kthBetter: Approach<KIn, number> = {
  key: 'better',
  name: 'Min-heap of the k largest',
  idea: 'Walk the numbers once and keep a min-heap holding the k largest seen so far; whenever it grows to k + 1, drop its root, the smallest. At the end the root is the k-th largest. Each step costs O(log k), not a full sort.',
  listing: `function solve({ nums, k }) {
  const heap = [];
  for (const x of nums) {
    heap.push(x);
    let i = heap.length - 1;
    while (i > 0 && heap[(i - 1) >> 1] > heap[i]) {
      const p = (i - 1) >> 1;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
    if (heap.length > k) {
      heap[0] = heap.pop();
      let j = 0;
      for (;;) {
        const l = 2 * j + 1, r = l + 1;
        let m = j;
        if (l < heap.length && heap[l] < heap[m]) m = l;
        if (r < heap.length && heap[r] < heap[m]) m = r;
        if (m === j) break;
        [heap[m], heap[j]] = [heap[j], heap[m]];
        j = m;
      }
    }
  }
  return heap[0];
}`,
  syntaxLines: [10, 22, 23, 24, 26],
  notes: [
    kFnNote,
    N(2, 'Starts an empty min-heap stored in a plain array.', 'It will hold the k largest values seen so far, smallest at the root.', 'Slot 0 is the root; slot i has children 2i + 1 and 2i + 2.', 'JavaScript has no built-in priority queue, so the heap is written out.', 'Top-k problems over data too big to sort.'),
    N(3, 'Visits every number once.', 'Any of them could be among the k largest.', 'for...of walks the array from left to right.', 'An index loop works the same; the value is all that is needed.', 'Single-pass processing of a list or stream.'),
    ...keepKNotes(4, 'k', 'nums'),
    N(25, 'Returns the root of the heap.', 'The heap holds exactly the k largest values, and the root is the smallest of them.', 'heap[0] is always the minimum of a min-heap.', 'Popping k − 1 times from a max-heap of everything also works but costs more.', 'Reading the k-th best from a bounded top-k heap.'),
  ],
  complexity: { time: 'O(n log k)', space: 'O(k)', reason: 'Each of the n values is pushed and sifted through a heap of at most k + 1 values, a path of about log k levels.' },
  run({ nums, k }, t) {
    const heap: number[] = [];
    let from = 0;
    const pic: Pic = (hl) => heapViz(heap, hl, nums.slice(from).map(S), []);
    t.emit('init', 2, `Start an empty min-heap that will keep the ${S(k)} largest values.`, pic([]), [['heap', []]]);
    for (const x of nums) {
      from++;
      t.emit('next', 3, `Next number: ${S(x)}.`, pic([]), [['x', x]]);
      keepK(heap, x, k, t, 4, pic);
    }
    const ans = heap[0] ?? 0;
    t.emit('return', 25, `The root, ${S(ans)}, is the smallest of the ${S(k)} largest: the answer.`, heapViz(heap, [0], [], [ans]), [['answer', ans]]);
    return ans;
  },
};

export const kthLargestArray: AlgorithmDef<KIn, number> = {
  id: 'kth-largest-array',
  title: 'K-th largest element in an array',
  source: a2zCredit('K-th Largest element in an array', 366, 'k-th-largest-element-in-an-array'),
  family: 'heap',
  catalogueIds: ['a344'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from -99 to 99, commas between. Up to 10.' },
    { name: 'k', label: 'k', hint: 'Which largest to find: 1 is the maximum. From 1 to the count of numbers.' },
  ],
  limits: '1–10 numbers, each from -99 to 99; 1 ≤ k ≤ count. (The original allows up to 100,000 numbers; ten keep every partition visible.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -99, hi: 99 });
    if (!nums.ok) return nums;
    const k = intValue(raw['k'], 'k', 1, nums.input.length);
    if (!k.ok) return err('k', k.errors[0]?.message ?? 'k must be between 1 and the count of numbers.');
    return { ok: true, input: { nums: nums.input, k: k.input } };
  },
  optimalName: 'Quickselect with a fixed last-element pivot',
  approaches: [kthBrute, kthBetter],
  listing: `function solve({ nums, k }) {
  const a = nums.slice();
  let lo = 0, hi = a.length - 1;
  const want = k - 1;
  while (true) {
    const pivot = a[hi];
    let s = lo;
    for (let j = lo; j < hi; j++) {
      if (a[j] > pivot) {
        [a[s], a[j]] = [a[j], a[s]];
        s++;
      }
    }
    [a[s], a[hi]] = [a[hi], a[s]];
    if (s === want) return a[s];
    if (s < want) lo = s + 1;
    else hi = s - 1;
  }
}`,
  syntaxLines: [12, 13, 18, 19],
  notes: [
    kFnNote,
    N(2, 'Copies the numbers so partitioning does not reorder the caller\'s list.', 'Quickselect moves values around inside the array it works on.', 'slice() with no arguments copies the whole array.', 'Working on nums directly saves O(n) memory when the caller allows it.', 'In-place algorithms that must not disturb their input.'),
    N(3, 'Sets the window lo..hi that must contain the answer.', 'At first the answer could be anywhere.', 'Both ends are inclusive indices into a.', 'Recursion on subarrays would carry the same two numbers as arguments.', 'Any search that narrows a range.'),
    N(4, 'Works out the index the answer would have in descending order.', 'The k-th largest sits at index k − 1 when the array is sorted largest first.', 'Subtracting one turns the 1-based k into a 0-based index.', 'Partitioning ascending and aiming for n − k is the mirror image.', 'Converting a 1-based rank to an array index.'),
    N(5, 'Repeats partition rounds until the pivot lands on the wanted index.', 'Each round fixes one value in its final place and shrinks the window.', 'The return inside the loop ends it; the window always still holds want.', 'A recursive version is equivalent but uses the call stack.', 'Selection and binary-search-like narrowing loops.'),
    N(6, 'Picks the last value of the window as the pivot.', 'A fixed rule keeps every run the same, so traces are repeatable.', 'a[hi] is read once and kept in pivot.', 'A random pivot gives expected O(n) on every input; the fixed rule can hit O(n²) on sorted data.', 'Partition-based algorithms: quicksort, quickselect.'),
    N(7, 'Starts the store slot s at the left edge of the window.', 'Values bigger than the pivot will be packed into slots lo, lo + 1, ….', 's always points at the next free slot for a bigger value.', 'Hoare\'s two-pointer partition does fewer swaps but is harder to follow.', 'Lomuto-style partitioning.'),
    N(8, 'Walks every slot of the window except the pivot itself.', 'Each value must end up on the correct side of the pivot.', 'j runs from lo to hi − 1.', 'Including hi would compare the pivot with itself for nothing.', 'One-pass partitioning of a range.'),
    N(9, 'Checks whether a[j] is bigger than the pivot.', 'Bigger values belong to the left part, because the order is largest first.', 'A strict comparison sends values equal to the pivot to the right part.', 'Sending ties left works too; either way equal values are handled correctly.', 'Splitting a list by a threshold.'),
    N(10, 'Swaps the bigger value into the store slot s.', 'This grows the block of bigger values at the front of the window.', 'Destructuring assignment swaps two slots in one line.', 'A temporary variable does the same in three lines.', 'Swapping two entries of an array.'),
    N(11, 'Moves the store slot one place right.', 'The slot just filled now belongs to the bigger block.', 's++ adds one after the swap.', 'Nothing simpler; s counts how many bigger values have been found.', 'Maintaining a write pointer during partitioning.'),
    N(14, 'Puts the pivot into slot s, between the two parts.', 'Everything left of s is bigger and everything right is not, so s is the pivot\'s final place.', 'Swapping a[s] with a[hi] moves the pivot from the end into the gap.', 'Leaving the pivot at the end would lose track of its true position.', 'Finishing a Lomuto partition.'),
    N(15, 'Returns the pivot if it landed exactly on the wanted index.', 'Its position is final, so it is the k-th largest.', 's === want compares two indices.', 'Sorting the window further would be wasted work.', 'The stop test of any selection algorithm.'),
    N(16, 'Moves the window right of the pivot if the answer lies there.', 'Only the side that contains want needs more work.', 'lo jumps past s, because slots up to s are bigger values.', 'Quicksort would recurse into both sides; selection needs one.', 'Discarding half the search space.'),
    N(17, 'Otherwise moves the window left of the pivot.', 'The wanted index is before s, among the bigger values.', 'hi becomes s − 1, dropping the pivot and everything after it.', 'Nothing simpler; it is the mirror of the line above.', 'Discarding half the search space.'),
  ],
  complexity: { time: 'O(n) average, O(n²) worst', space: 'O(n) for the copy', reason: 'Each round partitions the window once and keeps only one side, so on typical data the windows shrink geometrically (n + n/2 + …). With the fixed last-element pivot an already sorted list shrinks the window by one each round, which is the O(n²) worst case; a random pivot avoids it in expectation.' },
  run({ nums, k }, t) {
    const a = nums.slice();
    let lo = 0;
    let hi = a.length - 1;
    const pic = (marks: Record<string, number>, hl: number[] = [], settled: number[] = []) => arrayViz(a, { marks, highlight: hl, range: [lo, hi], settled });
    t.emit('copy', 2, `Copy the ${S(a.length)} numbers so they can be rearranged.`, arrayViz(a), [['a', [...a]]]);
    t.emit('window', 3, `The answer is somewhere in slots ${S(lo)} to ${S(hi)}.`, pic({ lo, hi }), [['lo', lo], ['hi', hi]]);
    const want = k - 1;
    t.emit('want', 4, `Largest first, the ${S(k)}-th largest belongs at index ${S(want)}.`, pic({ lo, hi, want }), [['want', want]]);
    for (;;) {
      t.emit('round', 5, `Partition slots ${S(lo)} to ${S(hi)} around a pivot.`, pic({ lo, hi }), [['lo', lo], ['hi', hi]]);
      const pivot = a[hi] ?? 0;
      t.emit('pivot', 6, `The pivot is the window's last value, ${S(pivot)} (a fixed rule, no randomness).`, pic({ lo, hi }, [hi]), [['pivot', pivot]]);
      let s = lo;
      t.emit('store', 7, `Values bigger than ${S(pivot)} will be packed from slot ${S(s)}.`, pic({ lo, hi, s }), [['s', s]]);
      for (let j = lo; j < hi; j++) {
        t.emit('scan', 8, `Look at slot ${S(j)}: ${S(a[j])}.`, pic({ s, j, hi }, [j]), [['j', j]]);
        const big = (a[j] ?? 0) > pivot;
        t.emit('compare', 9, big ? `${S(a[j])} > ${S(pivot)}: it belongs in the bigger part.` : `${S(a[j])} is not bigger than ${S(pivot)}: leave it on the right.`, pic({ s, j, hi }, [j, hi]), [['j', j], ['s', s]]);
        if (big) {
          const x = a[s] ?? 0;
          a[s] = a[j] ?? 0;
          a[j] = x;
          t.emit('swap', 10, s === j ? `${S(a[s])} is already in store slot ${S(s)}.` : `Swap ${S(a[s])} into store slot ${S(s)}.`, pic({ s, j, hi }, [s, j]), [['a', [...a]]]);
          s++;
          t.emit('grow', 11, `The bigger part now ends before slot ${S(s)}.`, pic({ s, j, hi }), [['s', s]]);
        }
      }
      const y = a[s] ?? 0;
      a[s] = a[hi] ?? 0;
      a[hi] = y;
      t.emit('place', 14, `Put the pivot ${S(pivot)} into slot ${S(s)}: bigger values to its left, the rest to its right.`, pic({ s }, [s, hi], [s]), [['a', [...a]]]);
      if (s === want) {
        t.emit('found', 15, `The pivot landed on index ${S(want)}, so ${S(a[s])} is the ${S(k)}-th largest.`, arrayViz(a, { highlight: [s], settled: [s] }), [['answer', a[s] ?? 0]]);
        return a[s] ?? 0;
      }
      t.emit('check', 15, `The pivot landed on ${S(s)}, not ${S(want)}: keep searching one side.`, pic({ s, want }, [s], [s]), [['s', s]]);
      if (s < want) {
        lo = s + 1;
        t.emit('right', 16, `Index ${S(want)} is right of ${S(s)}: the window becomes ${S(lo)} to ${S(hi)}.`, pic({ lo, hi, want }), [['lo', lo]]);
      } else {
        hi = s - 1;
        t.emit('left', 17, `Index ${S(want)} is left of ${S(s)}: the window becomes ${S(lo)} to ${S(hi)}.`, pic({ lo, hi, want }), [['hi', hi]]);
      }
    }
  },
  oracle({ nums, k }) {
    // The value x with fewer than k values strictly above it and at least k values at or above it.
    for (const x of nums) {
      const above = nums.filter((y) => y > x).length;
      const atLeast = nums.filter((y) => y >= x).length;
      if (above < k && k <= atLeast) return x;
    }
    return 0;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a list of whole numbers and a number k, return the value that would be in position k if the list were sorted from largest to smallest. Equal values each take their own position, so this is not the k-th distinct value.',
    inputFormat: 'A list of 1 to 10 whole numbers, each from -99 to 99, and k from 1 to the count of numbers.',
    outputFormat: 'One number: the k-th largest value.',
    intuition: 'Only one position matters, so fully sorting is more than needed. A partition step around a pivot fixes the pivot\'s final position in one pass; if that is not position k − 1, only one side can contain the answer.',
    bruteForce: 'Sort a copy largest first and read index k − 1: O(n log n) time and O(n) extra memory.',
    optimal: 'Quickselect: partition around the window\'s last value (a fixed pivot rule, so runs are repeatable), then continue on the one side that holds index k − 1. O(n) on average; the fixed pivot makes sorted input O(n²), which a random pivot avoids in expectation. A size-k min-heap (the better approach) is O(n log k) with no bad cases.',
    edgeCases: ['A single number with k = 1: the number itself.', 'k equal to the count: the smallest value, which may be negative.', 'Repeated values: two equal largest values are the 1st and 2nd largest, both the same.'],
    mistakes: ['Removing duplicates first, which turns the question into the k-th distinct value.', 'Mixing up k − 1 (descending) with n − k (ascending) and returning the wrong end.', 'Using a max-heap of all n values when a min-heap of k values is enough.'],
    hints: ['After one partition around a pivot, which positions are final?', 'Does the side that does not contain index k − 1 ever need looking at again?', 'If you keep only k values, which one should be thrown away when a new one arrives?'],
    interview: 'Give the heap answer (O(n log k), simple and safe) and then quickselect (O(n) average). Say plainly that a fixed pivot has an O(n²) worst case and that a random or median-of-medians pivot fixes it.',
  },
  examples: [
    { name: 'Duplicates', raw: { nums: '4, -2, 9, 7, 9, 1', k: '3' }, why: 'The two 9s are the 1st and 2nd largest, so the 3rd largest is 7; partitions go both left and right.' },
    { name: 'Single', raw: { nums: '5', k: '1' }, why: 'The smallest case: one number is its own largest.' },
    { name: 'Smallest, negatives', raw: { nums: '-8, -3, -15, -1', k: '4' }, why: 'k equals the count, so the answer is the minimum, -15.' },
    { name: 'Second largest', raw: { nums: '6, 2, 8, 3, 10, 5, 1', k: '2' }, why: 'A longer list where the heap keeps only two values at a time.' },
    { name: 'Deep heap', raw: { nums: '30, 12, 25, 8, 40, 17, 3, 22', k: '4' }, why: 'With k = 4 the kept heap has two levels, so drops sink past both children.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.4 ? 5 : 99;
    const vals = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    if (rand() < 0.15) vals.sort((a, b) => a - b);
    return { nums: vals.join(', '), k: S(randInt(rand, 1, n)) };
  },
};

// ───────────────────────────── 367. K-th largest element in a stream ─────────────────────────────

interface StreamIn {
  readonly k: number;
  readonly nums: number[];
  readonly adds: number[];
}

const streamFn: LineNote = N(1, 'Declares solve, which returns the k-th largest value after each add.', 'The playground and the tests call solve with the parsed input object.', 'The input is destructured into k, the starting numbers and the values added later.', 'The original is a class with add(); a function over the whole add list shows the same work.', 'Running statistics over a live stream: scores, prices, latencies.');

const streamBrute: Approach<StreamIn, number[]> = {
  key: 'brute',
  name: 'Re-sort the whole stream after every add',
  idea: 'Keep every value seen; after each add, sort a copy largest first and read index k − 1. Correct, but every add pays for a full sort of the whole stream, which keeps growing.',
  listing: `function solve({ k, nums, adds }) {
  const seen = nums.slice();
  const out = [];
  for (const x of adds) {
    seen.push(x);
    const sorted = seen.slice().sort((a, b) => b - a);
    out.push(sorted[k - 1]);
  }
  return out;
}`,
  syntaxLines: [8, 10],
  notes: [
    streamFn,
    N(2, 'Copies the starting numbers into seen, the whole stream so far.', 'Every value ever added must be kept, since any of them may be the answer later.', 'slice() copies, so the caller\'s list is not changed by the pushes.', 'Keeping only the k largest is enough, which is the optimal idea.', 'Logging every event of a stream.'),
    N(3, 'Starts the list of answers, one per add.', 'Each add produces one k-th largest value.', 'An empty array that grows inside the loop.', 'Nothing simpler; the answers are needed in order.', 'Collecting one result per query.'),
    N(4, 'Handles the added values one at a time, in order.', 'The answer after each add depends on everything added before it.', 'for...of walks the adds from first to last.', 'An index loop works the same; only the value is needed.', 'Replaying a stream of events.'),
    N(5, 'Appends the new value to the stream.', 'It is now part of the data the answer is taken from.', 'push adds at the end in O(1).', 'Inserting it in sorted position would avoid the sort but shift values.', 'Appending to a log.'),
    N(6, 'Sorts a copy of the whole stream, largest first.', 'Then the k-th largest is simply at index k − 1.', 'slice() copies; the comparator b − a puts bigger values first.', 'This is the waste: one new value does not justify reordering everything.', 'Answering a one-off ranking question.'),
    N(7, 'Records the value at index k − 1 as this add\'s answer.', 'Indices start at 0, so the k-th largest is at k − 1.', 'Duplicates keep their own positions, so they count separately.', 'Nothing more to compute once the copy is sorted.', 'Reading an order statistic from a sorted list.'),
    N(9, 'Returns one answer per added value.', 'The caller asked for the k-th largest after each add.', 'A plain return of the collected array.', 'Nothing else to compute.', 'Returning a batch of query results.'),
  ],
  complexity: { time: 'O(m · S log S)', space: 'O(S)', reason: 'Each of the m adds sorts a copy of the whole stream of size S, which costs S log S comparisons and S memory.' },
  run({ k, nums, adds }, t) {
    const seen = nums.slice();
    const out: number[] = [];
    t.emit('seen', 2, `The stream starts with ${S(seen.length)} value(s).`, arrayViz(seen), [['seen', [...seen]]]);
    t.emit('out', 3, 'No answers yet; one will be added per new value.', arrayViz(seen), [['out', []]]);
    for (const x of adds) {
      t.emit('next', 4, `The next value added is ${S(x)}.`, arrayViz(seen), [['x', x]]);
      seen.push(x);
      t.emit('push', 5, `Append ${S(x)}: the stream now holds ${S(seen.length)} values.`, arrayViz(seen, { highlight: [seen.length - 1] }), [['seen', [...seen]]]);
      const sorted = seen.slice().sort((a, b) => b - a);
      t.emit('sort', 6, `Sorted largest first: ${sorted.join(', ')}.`, arrayViz(sorted, { marks: { 'k-1': k - 1 } }), [['sorted', sorted]]);
      const ans = sorted[k - 1] ?? 0;
      out.push(ans);
      t.emit('answer', 7, `Index ${S(k - 1)} holds ${S(ans)}, the ${S(k)}-th largest after adding ${S(x)}.`, arrayViz(sorted, { marks: { 'k-1': k - 1 }, highlight: [k - 1] }), [['out', [...out]]]);
    }
    t.emit('return', 9, `The answers are ${out.join(', ')}.`, arrayViz(out), [['answer', [...out]]]);
    return out;
  },
};

export const kthLargestStream: AlgorithmDef<StreamIn, number[]> = {
  id: 'kth-largest-stream',
  title: 'K-th largest element in a stream',
  source: credit(121, 'Kth largest element in a stream of running integers', 367, 'kth-largest-element-in-a-stream-of-running-integers'),
  family: 'heap',
  catalogueIds: ['t0121'],
  fields: [
    { name: 'k', label: 'k', hint: 'Which largest to report after each add: 1 to 9.' },
    { name: 'nums', label: 'Starting numbers', hint: 'Whole numbers from -99 to 99, commas between. At least k − 1 of them, up to 8. May be empty when k = 1.' },
    { name: 'adds', label: 'Values added', hint: 'Whole numbers from -99 to 99, added one at a time. 1 to 6 of them.' },
  ],
  limits: 'k from 1 to 9; 0–8 starting numbers (at least k − 1); 1–6 added values; every value from -99 to 99. (The original allows far longer streams; these keep the heap readable.)',
  parse(raw) {
    const k = intValue(raw['k'], 'k', 1, 9);
    if (!k.ok) return k;
    const nums = intList(raw['nums'], 'nums', { min: 0, max: 8, lo: -99, hi: 99 });
    if (!nums.ok) return nums;
    if (nums.input.length < k.input - 1) return err('nums', `With k = ${S(k.input)} the stream must start with at least ${S(k.input - 1)} number(s), so that it holds k values after the first add.`);
    const adds = intList(raw['adds'], 'adds', { min: 1, max: 6, lo: -99, hi: 99 });
    if (!adds.ok) return adds;
    return { ok: true, input: { k: k.input, nums: nums.input, adds: adds.input } };
  },
  optimalName: 'Min-heap holding the k largest',
  approaches: [streamBrute],
  listing: `function solve({ k, nums, adds }) {
  const heap = [], out = [];
  const all = nums.concat(adds);
  for (let idx = 0; idx < all.length; idx++) {
    heap.push(all[idx]);
    let i = heap.length - 1;
    while (i > 0 && heap[(i - 1) >> 1] > heap[i]) {
      const p = (i - 1) >> 1;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
    if (heap.length > k) {
      heap[0] = heap.pop();
      let j = 0;
      for (;;) {
        const l = 2 * j + 1, r = l + 1;
        let m = j;
        if (l < heap.length && heap[l] < heap[m]) m = l;
        if (r < heap.length && heap[r] < heap[m]) m = r;
        if (m === j) break;
        [heap[m], heap[j]] = [heap[j], heap[m]];
        j = m;
      }
    }
    if (idx >= nums.length) out.push(heap[0]);
  }
  return out;
}`,
  syntaxLines: [11, 23, 24, 26, 28],
  notes: [
    streamFn,
    N(2, 'Starts an empty min-heap and an empty answer list.', 'The heap will hold the k largest values seen so far, smallest at the root.', 'The heap is a plain array: slot i has children 2i + 1 and 2i + 2.', 'JavaScript has no built-in priority queue, so the heap is written out.', 'Top-k tracking over a stream.'),
    N(3, 'Lines up the starting numbers followed by the added ones.', 'Both go through the same heap; only the adds produce answers.', 'concat returns a new array and leaves both inputs alone.', 'Two loops (one for nums, one for adds) would repeat the heap code.', 'Treating a backlog and live events the same way.'),
    N(4, 'Visits every value of the stream in order.', 'Each value must be offered to the heap once.', 'idx is kept so the loop can tell starting numbers from added ones.', 'for...of would lose the position needed on the last line of the loop.', 'Processing a stream one event at a time.'),
    ...keepKNotes(5, 'k', 'the stream'),
    N(25, 'Records the root as the answer, but only for added values.', 'The root of a heap holding the k largest is the k-th largest.', 'idx >= nums.length is true exactly for positions that came from adds.', 'Answering for the starting numbers too would print values nobody asked for.', 'Reporting a running statistic after each event.'),
    N(27, 'Returns one answer per added value.', 'The caller asked for the k-th largest after each add.', 'A plain return of the collected array.', 'Nothing else to compute.', 'Returning a batch of query results.'),
  ],
  complexity: { time: 'O((n + m) log k)', space: 'O(k)', reason: 'Every starting and added value is pushed through a heap of at most k + 1 values (about log k levels), and the root is read in O(1).' },
  run({ k, nums, adds }, t) {
    const heap: number[] = [];
    const out: number[] = [];
    const all = nums.concat(adds);
    let from = 0;
    const pic: Pic = (hl) => heapViz(heap, hl, all.slice(from).map(S), out);
    t.emit('init', 2, `Start an empty min-heap that will keep the ${S(k)} largest values.`, pic([]), [['heap', []], ['out', []]]);
    t.emit('all', 3, `The stream is ${S(nums.length)} starting value(s) then ${S(adds.length)} added one(s).`, pic([]), [['all', [...all]]]);
    for (let idx = 0; idx < all.length; idx++) {
      from = idx + 1;
      const x = all[idx] ?? 0;
      t.emit('next', 4, idx < nums.length ? `Starting value ${S(x)} (position ${S(idx)}).` : `Added value ${S(x)} (position ${S(idx)}).`, pic([]), [['idx', idx], ['x', x]]);
      keepK(heap, x, k, t, 5, pic);
      if (idx >= nums.length) {
        out.push(heap[0] ?? 0);
        t.emit('answer', 25, `After adding ${S(x)} the root is ${S(heap[0])}: the ${S(k)}-th largest so far.`, pic([0]), [['out', [...out]]]);
      } else {
        t.emit('skip', 25, `${S(x)} was a starting value, so no answer is recorded for it.`, pic([]), [['out', [...out]]]);
      }
    }
    t.emit('return', 27, `The answers are ${out.join(', ')}.`, heapViz(heap, [], [], out), [['answer', [...out]]]);
    return out;
  },
  oracle({ k, nums, adds }) {
    // For each prefix, the value x with fewer than k values above it and at least k at or above it.
    const res: number[] = [];
    const seen = [...nums];
    for (const a of adds) {
      seen.push(a);
      const pick = seen.find((x) => seen.filter((y) => y > x).length < k && seen.filter((y) => y >= x).length >= k);
      res.push(pick ?? 0);
    }
    return res;
  },
  format: (o) => o.join(', '),
  teaching: {
    statement: 'A stream starts with some whole numbers, and then values are added one at a time. After each add, report the k-th largest value in the whole stream so far (equal values count separately). The stream always holds at least k values after an add.',
    inputFormat: 'k from 1 to 9; 0 to 8 starting numbers (at least k − 1 of them); 1 to 6 added values; all from -99 to 99.',
    outputFormat: 'One number per added value: the k-th largest after that add, in order.',
    intuition: 'Values smaller than the current k-th largest can never matter again: the k-th largest only ever stays or rises. So keep just the k largest, in a min-heap whose root is exactly the answer.',
    bruteForce: 'Keep every value and sort the whole stream after each add: O(S log S) per add, with S the stream size.',
    optimal: 'A min-heap of the k largest. Each new value is pushed; if the heap then holds k + 1 values, the root (smallest) is dropped. The root is the answer: O(log k) per add and O(k) memory.',
    edgeCases: ['k = 1 with no starting numbers: the answer is the running maximum.', 'Starting with exactly k − 1 numbers: the first add fills the heap to k.', 'Negative values and repeated values, which keep their own positions.'],
    mistakes: ['Using a max-heap of everything, which makes each answer cost k pops.', 'Dropping the root before pushing the new value, which can throw away the new value\'s rightful place.', 'Recording answers for the starting numbers as well as the adds.'],
    hints: ['Once a value falls below the k-th largest, can it ever become the answer again?', 'Which value of the k largest do you need to see quickly?', 'What should happen when the kept set grows to k + 1?'],
    interview: 'This is the standard bounded-heap design question: explain why a min-heap (not a max-heap) of size k, state O(log k) per add and O(k) memory, and mention that the constructor pre-loads the starting numbers through the same add logic.',
  },
  examples: [
    { name: 'Rising answers', raw: { k: '3', nums: '5, 1, 8', adds: '6, 2, 10, 7' }, why: 'A small value (2) leaves the answer unchanged; big ones push it up.' },
    { name: 'Running maximum', raw: { k: '1', nums: '', adds: '-4, -9, -1' }, why: 'k = 1 with an empty start and only negatives: the answer is the largest so far.' },
    { name: 'Ties', raw: { k: '2', nums: '3', adds: '3, 3, 0' }, why: 'Equal values each count, so the 2nd largest stays 3.' },
    { name: 'Deep heap', raw: { k: '4', nums: '20, 11, 35', adds: '27, 4, 50, 16, 31' }, why: 'With k = 4 a drop can sink through two levels of the heap.' },
  ],
  generate(rand) {
    const k = randInt(rand, 1, rand() < 0.5 ? 4 : 9);
    const lo = Math.max(0, k - 1);
    const n = randInt(rand, lo, Math.max(lo, 8));
    const hi = rand() < 0.4 ? 5 : 99;
    const nums = Array.from({ length: Math.min(n, 8) }, () => randInt(rand, -hi, hi));
    const adds = Array.from({ length: randInt(rand, 1, 6) }, () => randInt(rand, -hi, hi));
    return { k: S(k), nums: nums.join(', '), adds: adds.join(', ') };
  },
};

// ───────────────────────────── 368. Sort a k-sorted array ─────────────────────────────

interface KSortIn {
  readonly nums: number[];
  readonly k: number;
}

/** The smallest k for which nums is k-sorted: equal values are matched in order (a stable sort), which never increases any distance. */
function displacement(nums: ReadonlyArray<number>): number {
  const order = nums.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v || a.i - b.i);
  return order.reduce((d, e, pos) => Math.max(d, Math.abs(e.i - pos)), 0);
}

const ksFn: LineNote = N(1, 'Declares solve, which returns the numbers in ascending order.', 'The playground and the tests call solve with the parsed input object.', 'The input is destructured into nums and k; nums itself is not changed.', 'Sorting the caller\'s array in place is also common; a new array keeps the input readable.', 'Repairing nearly sorted data: late network packets, merged logs.');
const ksReturn = (line: number): LineNote => N(line, 'Returns the numbers in ascending order.', 'Every value is now in its sorted position.', 'A plain return of the finished array.', 'Nothing else to compute once the array is sorted.', 'The end of any sorting routine.');

const ksBrute: Approach<KSortIn, number[]> = {
  key: 'brute',
  name: 'Sort everything, ignoring k',
  idea: 'Copy the numbers and run a general sort. It is correct for any input, but it throws away the promise that each value is at most k places from home, so it pays the full O(n log n).',
  listing: `function solve({ nums, k }) {
  const a = nums.slice();
  a.sort((x, y) => x - y);
  return a;
}`,
  syntaxLines: [5],
  notes: [
    ksFn,
    N(2, 'Copies the numbers so the caller\'s list keeps its order.', 'sort works in place and would otherwise change the input.', 'slice() with no arguments copies the whole array.', 'Sorting nums directly saves the copy if the caller allows it.', 'Defensive copies before an in-place operation.'),
    N(3, 'Sorts the copy in ascending order.', 'A general sort is always correct, whatever k is.', 'The comparator x − y is negative when x < y, putting smaller values first.', 'The default sort compares as text, so 10 would come before 9 without the comparator.', 'Sorting numbers in JavaScript.'),
    ksReturn(4),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'A comparison sort over all n values does about n log n comparisons, whatever k is; the copy holds n values.' },
  run({ nums }, t) {
    const a = nums.slice();
    t.emit('copy', 2, `Copy the ${S(a.length)} numbers before sorting.`, arrayViz(a), [['a', [...a]]]);
    a.sort((x, y) => x - y);
    t.emit('sort', 3, `A general sort gives ${a.join(', ')}.`, arrayViz(a, { settled: a.map((_, i) => i) }), [['a', [...a]]]);
    t.emit('return', 4, `The sorted numbers are ${a.join(', ')}.`, arrayViz(a, { settled: a.map((_, i) => i) }), [['answer', [...a]]]);
    return a;
  },
};

const ksBetter: Approach<KSortIn, number[]> = {
  key: 'better',
  name: 'Insertion sort, which moves each value at most k places',
  idea: 'Insertion sort slides each value left past bigger ones. In a k-sorted array no value has to travel far, so each slide is short: O(n · k) in total. Good for tiny k, but it grows with k.',
  listing: `function solve({ nums, k }) {
  const a = nums.slice();
  for (let i = 1; i < a.length; i++) {
    const x = a[i];
    let j = i - 1;
    while (j >= 0 && a[j] > x) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = x;
  }
  return a;
}`,
  syntaxLines: [9, 11, 13],
  notes: [
    ksFn,
    N(2, 'Copies the numbers so the caller\'s list keeps its order.', 'The insertion sort shifts values inside the array it works on.', 'slice() with no arguments copies the whole array.', 'Working on nums directly saves the copy if the caller allows it.', 'Defensive copies before an in-place operation.'),
    N(3, 'Takes each value from the second one onwards.', 'Everything left of i is already sorted; value i joins it.', 'i runs from 1 to the last index.', 'Starting at 0 would only compare the first value with nothing.', 'Growing a sorted prefix one value at a time.'),
    N(4, 'Holds the value being inserted in x.', 'Its slot will be overwritten while bigger values shift right.', 'A plain read of a[i] into a constant.', 'Swapping neighbours instead of shifting does the same with more writes.', 'Insertion into a sorted run.'),
    N(5, 'Starts comparing with the value just left of i.', 'The sorted prefix is searched from its right end.', 'j = i − 1 is the last index of the prefix.', 'Binary search could find the place faster, but the shifting would remain.', 'Scanning a sorted run from the end.'),
    N(6, 'Keeps going while the value at j is bigger than x.', 'Bigger values must move right to make room for x.', 'j >= 0 stops at the front of the array.', 'Because the array is k-sorted, this loop runs at most about k times.', 'Shifting a run to open a gap.'),
    N(7, 'Shifts the bigger value one slot right.', 'That opens a gap at j for x or for the next shift.', 'a[j + 1] = a[j] copies; the value at j will be overwritten later.', 'A swap would write both slots each time, twice the writes.', 'Making room inside an array.'),
    N(8, 'Moves j one slot further left.', 'The next value to the left may also be bigger than x.', 'j-- subtracts one.', 'Nothing simpler; the while test checks again.', 'Walking left through a run.'),
    N(10, 'Drops x into the gap.', 'Everything left of the gap is no bigger and everything right is bigger.', 'j + 1 is the gap, because j stopped on a value that is not bigger, or on −1.', 'Writing at j would overwrite a value that is in place.', 'Finishing an insertion.'),
    ksReturn(12),
  ],
  complexity: { time: 'O(n · k)', space: 'O(n) for the copy', reason: 'Each of the n values shifts left past at most about k bigger values, because no value sits more than k places from its sorted position.' },
  run({ nums }, t) {
    const a = nums.slice();
    const pic = (marks: Record<string, number>, hl: number[], upto: number) => arrayViz(a, { marks, highlight: hl, range: [0, upto] });
    t.emit('copy', 2, `Copy the ${S(a.length)} numbers to sort them in place.`, arrayViz(a), [['a', [...a]]]);
    for (let i = 1; ; i++) {
      t.emit('next', 3, i < a.length ? `Insert slot ${S(i)} into the sorted part before it.` : 'Every value has been inserted into the sorted part.', arrayViz(a, { marks: i < a.length ? { i } : {}, range: [0, Math.min(i, a.length) - 1] }), [['i', i]]);
      if (i >= a.length) break;
      const x = a[i] ?? 0;
      t.emit('hold', 4, `Hold x = ${S(x)} while bigger values move right.`, pic({ i }, [i], i), [['x', x]]);
      let j = i - 1;
      t.emit('start', 5, `Compare with slot ${S(j)} first.`, pic({ i, j }, [j], i), [['j', j]]);
      for (;;) {
        const go = j >= 0 && (a[j] ?? 0) > x;
        t.emit('compare', 6, j < 0 ? 'Reached the front of the array.' : go ? `${S(a[j])} > ${S(x)}: it must move right.` : `${S(a[j])} is not bigger than ${S(x)}: stop here.`, pic(j >= 0 ? { i, j } : { i }, j >= 0 ? [j] : [], i), [['j', j]]);
        if (!go) break;
        a[j + 1] = a[j] ?? 0;
        t.emit('shift', 7, `Shift ${S(a[j])} from slot ${S(j)} to slot ${S(j + 1)}.`, pic({ i, j }, [j, j + 1], i), [['a', [...a]]]);
        j--;
        t.emit('left', 8, `Move left to slot ${S(j)}.`, pic(j >= 0 ? { i, j } : { i }, [], i), [['j', j]]);
      }
      a[j + 1] = x;
      t.emit('place', 10, `Place ${S(x)} at slot ${S(j + 1)}.`, pic({ i }, [j + 1], i), [['a', [...a]]]);
    }
    t.emit('return', 12, `The sorted numbers are ${a.join(', ')}.`, arrayViz(a, { settled: a.map((_, q) => q) }), [['answer', [...a]]]);
    return a;
  },
};

const DOWN_368: DownLines = { j: 8, loop: 9, lr: 10, m: 11, left: 12, right: 13, stop: 14, swap: 15, set: 16 };

export const sortKSorted: AlgorithmDef<KSortIn, number[]> = {
  id: 'sort-k-sorted',
  title: 'Sort a k-sorted array',
  source: credit(1381, 'Sort a K-Sorted Array', 368, 'sort-a-k-sorted-array'),
  family: 'heap',
  catalogueIds: ['t1381'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 99, commas between. Up to 10. Each must be at most k places from its sorted position.' },
    { name: 'k', label: 'k', hint: 'The most any value is out of place: 0 up to one less than the count.' },
  ],
  limits: '1–10 numbers, each from 1 to 99; 0 ≤ k < count, and the list must really be k-sorted. (The original allows 100,000 numbers.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 99 });
    if (!nums.ok) return nums;
    const k = intValue(raw['k'], 'k', 0, nums.input.length - 1);
    if (!k.ok) return k;
    const d = displacement(nums.input);
    if (d > k.input) return err('k', `This list is not ${S(k.input)}-sorted: some value is ${S(d)} places from its sorted position. Use k ≥ ${S(d)}.`);
    return { ok: true, input: { nums: nums.input, k: k.input } };
  },
  optimalName: 'Min-heap of the next k + 1 values',
  approaches: [ksBrute, ksBetter],
  listing: `function solve({ nums, k }) {
  const heap = [], out = [];
  const take = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let j = 0;
      for (;;) {
        const l = 2 * j + 1, r = l + 1;
        let m = j;
        if (l < heap.length && heap[l] < heap[m]) m = l;
        if (r < heap.length && heap[r] < heap[m]) m = r;
        if (m === j) break;
        [heap[m], heap[j]] = [heap[j], heap[m]];
        j = m;
      }
    }
    out.push(top);
  };
  for (const x of nums) {
    heap.push(x);
    let i = heap.length - 1;
    while (i > 0 && heap[(i - 1) >> 1] > heap[i]) {
      const p = (i - 1) >> 1;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
    if (heap.length > k) take();
  }
  while (heap.length > 0) take();
  return out;
}`,
  syntaxLines: [17, 18, 20, 28, 30, 33],
  notes: [
    ksFn,
    N(2, 'Starts an empty min-heap and an empty output list.', 'The heap holds the values that could be the next smallest; out collects them in order.', 'The heap is a plain array: slot i has children 2i + 1 and 2i + 2.', 'JavaScript has no built-in priority queue, so the heap is written out.', 'Streaming sorts and merges.'),
    N(3, 'Defines take, which moves the heap\'s smallest value to the output.', 'It is needed in two places: inside the main loop and when draining at the end.', 'An arrow function that reads and changes heap and out from the enclosing scope.', 'Copying the code into both places would duplicate fifteen lines.', 'Small local helpers that share state with their caller.'),
    N(4, 'Remembers the root, the smallest value in the heap.', 'The root is overwritten below, so it must be saved first.', 'heap[0] is always the minimum of a min-heap.', 'Swapping root and last then popping is an equivalent way.', 'Remove-minimum on a binary heap.'),
    N(5, 'Removes the last value of the heap array.', 'The heap shrinks by one; the last value needs a new home.', 'pop() removes and returns the final slot in O(1).', 'Splicing out slot 0 would shift every value and break the tree shape.', 'Remove-minimum on a binary heap.'),
    N(6, 'Checks whether any values are left in the heap.', 'If the heap is now empty there is nothing to reorder.', 'heap.length > 0 after the pop.', 'Without the check the last value would be put back into an empty heap.', 'Guarding the final removal from a heap.'),
    N(7, 'Puts the removed last value at the root.', 'This keeps the tree shape complete; heap order is fixed next.', 'A plain assignment into slot 0.', 'Any other slot would leave a hole in the tree.', 'Remove-minimum on a binary heap.'),
    N(8, 'Starts the sift-down at the root.', 'The value just placed at the root is probably too big for it.', 'j is the index of the value that is sinking.', 'Rebuilding the heap would cost O(k) instead of O(log k).', 'Every remove-minimum on a binary heap.'),
    N(9, 'Loops until the sinking value finds its place.', 'The number of levels to go down is not known in advance.', 'for (;;) runs forever; the break below ends it.', 'A while (true) loop is the same thing written another way.', 'Loops whose exit test sits in the middle of the body.'),
    N(10, 'Works out the two child slots of j.', 'The sinking value must be compared with both children.', 'Left child is 2j + 1, right child is one further along.', 'A pointer-based tree would store children explicitly instead.', 'Array-backed binary trees and heaps.'),
    N(11, 'Assumes slot j holds the smallest of j and its children.', 'The two checks below replace m if a child is smaller.', 'm is an index, so the swap can use it directly.', 'Comparing the children first is equivalent but needs more branches.', 'Finding the smallest of a few candidates.'),
    N(12, 'Moves m to the left child if it exists and is smaller.', 'A smaller child must rise above the sinking value.', 'l < heap.length guards against reading past the end.', 'Without the guard an undefined comparison silently returns false.', 'Bounds-checked child access in a heap.'),
    N(13, 'Moves m to the right child if it exists and is smaller still.', 'Only the smaller of the two children may rise.', 'It compares with heap[m], which may already be the left child.', 'Swapping with the left child alone could break order with the right child.', 'Bounds-checked child access in a heap.'),
    N(14, 'Stops when no child is smaller than the value at j.', 'Then heap order holds all along this path again.', 'm === j means neither check moved m.', 'A loop condition could do this, but m is only known mid-body.', 'Ending a sift-down early.'),
    N(15, 'Swaps the sinking value with its smaller child.', 'The child rises, so its own subtree stays in order.', 'Destructuring assignment swaps two slots in one line.', 'A temporary variable does the same in three lines.', 'Swapping two entries of an array.'),
    N(16, 'Moves j down to the child slot.', 'The value may still be bigger than its new children.', 'A plain assignment; the loop goes round again.', 'Recursion would also work but adds a call per level.', 'Any loop that walks down a tree.'),
    N(19, 'Appends the saved smallest value to the output.', 'Values leave the heap in ascending order, so out grows sorted.', 'push adds at the end of out.', 'Writing back into nums would need a separate write index.', 'Emitting results from a priority queue.'),
    N(21, 'Feeds every value of the array into the heap in order.', 'Each value must pass through the heap once.', 'for...of walks the array from left to right.', 'Pre-loading the first k + 1 values first is equivalent but needs two loops.', 'Streaming data through a bounded buffer.'),
    N(22, 'Adds the value to the end of the heap array.', 'A new value starts in the first free slot, the next leaf.', 'push grows the array by one.', 'A sorted window would need shifting on every insert.', 'Any insert into a binary heap.'),
    N(23, 'Starts the sift-up at the new value\'s slot.', 'The new leaf may be smaller than its parent.', 'i is the index of the climbing value.', 'Rebuilding the heap would cost O(k).', 'Every insert into a binary heap.'),
    N(24, 'Keeps climbing while the parent is bigger.', 'In a min-heap every parent must be no bigger than its children.', '(i − 1) >> 1 is the parent index.', 'Math.floor((i − 1) / 2) is the same; the shift is the usual idiom.', 'Restoring order after a heap insert.'),
    N(25, 'Names the parent slot p of slot i.', 'The swap and the next round both need it.', 'The same (i − 1) >> 1 formula as in the test.', 'Keeping it in a variable makes the swap line readable.', 'Climbing from a leaf to the root.'),
    N(26, 'Swaps the value with its bigger parent.', 'The smaller value moves up a level, restoring order for that pair.', 'Destructuring assignment swaps two slots in one line.', 'A temporary variable does the same in three lines.', 'Swapping two entries of an array.'),
    N(27, 'Moves i up to the parent slot.', 'The value may still be smaller than its new parent.', 'A plain assignment; the while test runs again.', 'Recursion would also work but adds a call per level.', 'Any loop that climbs a tree.'),
    N(29, 'Takes the smallest value once the heap holds k + 1 values.', 'The value for the next output slot is among these k + 1, because nothing is more than k places away.', 'heap.length > k means k + 1 values are waiting.', 'Taking earlier could output a value before a smaller one has arrived.', 'Bounded look-ahead buffers.'),
    N(31, 'Drains whatever is left in the heap.', 'After the last input value no more can arrive, so the rest come out smallest first.', 'take() is called until the heap is empty.', 'Sorting the leftovers would also work but mixes two methods.', 'Flushing a buffer at the end of a stream.'),
    N(32, 'Returns the values in ascending order.', 'Every value left the heap in order, so out is sorted.', 'A plain return of out.', 'Nothing else to compute.', 'The end of any sorting routine.'),
  ],
  complexity: { time: 'O(n log k)', space: 'O(k) for the heap', reason: 'Each of the n values is pushed into and taken out of a heap that never holds more than k + 1 values, so each move costs about log k swaps.' },
  run({ nums, k }, t) {
    const heap: number[] = [];
    const out: number[] = [];
    let from = 0;
    const pic: Pic = (hl) => heapViz(heap, hl, nums.slice(from).map(S), out);
    t.emit('init', 2, `Start an empty heap; it will never hold more than k + 1 = ${S(k + 1)} values.`, pic([]), [['heap', []], ['out', []]]);
    t.emit('helper', 3, 'Define take: it moves the heap\'s smallest value to the output.', pic([]), [['k', k]]);
    const take = (why: string) => {
      const top = heap[0] ?? 0;
      t.emit('top', 4, `${why} The smallest waiting value is ${S(top)}.`, pic([0]), [['top', top]]);
      const last = heap.pop() ?? 0;
      t.emit('pop', 5, `Remove the last heap slot, ${S(last)}.`, pic([]), [['last', last]]);
      t.emit('left', 6, heap.length > 0 ? `${S(heap.length)} value(s) remain, so the heap must be repaired.` : 'The heap is now empty; nothing to repair.', pic([]), [['size', heap.length]]);
      if (heap.length > 0) {
        heap[0] = last;
        t.emit('root', 7, `Put ${S(last)} at the root.`, pic([0]), [['heap', [...heap]]]);
        siftDown(heap, id, t, DOWN_368, pic);
      }
      out.push(top);
      t.emit('emit', 19, `Append ${S(top)} to the output: ${out.join(', ')}.`, pic([]), [['out', [...out]]]);
    };
    for (const x of nums) {
      from++;
      t.emit('next', 21, `Next value from the array: ${S(x)}.`, pic([]), [['x', x]]);
      pushUp(heap, x, id, t, { push: 22, i: 23, loop: 24, p: 25, swap: 26, set: 27 }, pic);
      const full = heap.length > k;
      t.emit('full', 29, full ? `The heap holds ${S(heap.length)} = k + 1 values, so its smallest is safe to output.` : `The heap holds ${S(heap.length)} of k + 1 = ${S(k + 1)} values: wait for more.`, pic([]), [['size', heap.length]]);
      if (full) take('Take one now.');
    }
    for (;;) {
      t.emit('drain', 31, heap.length > 0 ? `No more input; ${S(heap.length)} value(s) still wait in the heap.` : 'The heap is empty: every value has been output.', pic([]), [['size', heap.length]]);
      if (heap.length === 0) break;
      take('Drain one.');
    }
    t.emit('return', 32, `The sorted numbers are ${out.join(', ')}.`, heapViz([], [], [], out), [['answer', [...out]]]);
    return out;
  },
  oracle({ nums }) {
    // Repeatedly pull out the smallest remaining value (selection by scanning), independent of every listing.
    const rest = [...nums];
    const res: number[] = [];
    while (rest.length > 0) {
      const m = Math.min(...rest);
      res.push(m);
      rest.splice(rest.indexOf(m), 1);
    }
    return res;
  },
  format: (o) => o.join(', '),
  teaching: {
    statement: 'An array is k-sorted when every value is at most k positions away from where it would be in sorted order. Given such an array and k, return its values in ascending order, using the fact that no value is far from home.',
    inputFormat: 'A list of 1 to 10 whole numbers from 1 to 99, and k from 0 to one less than the count; the list must really be k-sorted.',
    outputFormat: 'The same numbers in ascending order.',
    intuition: 'The smallest value of the whole array must be within the first k + 1 slots, because it belongs at slot 0 and is at most k away. After taking it, the same holds for the next one. So a window of k + 1 values always contains the next value to output.',
    bruteForce: 'Ignore k and sort normally: O(n log n). Insertion sort (the better approach) uses k and costs O(n · k).',
    optimal: 'Push values into a min-heap; whenever it holds k + 1 values, move its root to the output. When the input runs out, drain the heap. O(n log k) time and O(k) extra memory.',
    edgeCases: ['k = 0: the array is already sorted and every value comes straight back out.', 'k = n − 1: any order is allowed, and the heap grows to the whole array.', 'A single value with k = 0.', 'Repeated values, which may sit in either order.'],
    mistakes: ['Taking from the heap when it holds only k values, which can output a value before a smaller one has arrived.', 'Forgetting to drain the heap after the last input value.', 'Using a max-heap, which hands out values from the wrong end.'],
    hints: ['Where can the smallest value of the whole array be?', 'How many values must you have seen before you are sure of the next output?', 'What happens to the values still waiting when the input ends?'],
    interview: 'State the window argument (the next smallest is always among the next k + 1 values), give O(n log k), and compare with insertion sort\'s O(n · k), which is fine only when k is tiny.',
  },
  examples: [
    { name: 'k = 2', raw: { nums: '12, 4, 9, 20, 15, 31, 26', k: '2' }, why: 'Each value is at most two places away; the heap holds three at a time.' },
    { name: 'Already sorted', raw: { nums: '3, 7, 7, 40', k: '0' }, why: 'k = 0: each value goes straight in and out of the heap, repeats included.' },
    { name: 'Single', raw: { nums: '8', k: '0' }, why: 'The smallest case.' },
    { name: 'Far out of place', raw: { nums: '50, 10, 40, 30, 20', k: '4' }, why: 'k = n − 1: the heap fills with everything and sift-downs go two levels deep.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const sorted = Array.from({ length: n }, () => randInt(rand, 1, rand() < 0.3 ? 9 : 99)).sort((a, b) => a - b);
    const shuffle = rand() < 0.5 ? 1 : 3;
    // Swap random pairs that are close together, then state the true k (or a bit more).
    for (let s = 0; s < n; s++) {
      const i = randInt(rand, 0, n - 1);
      const j = Math.min(n - 1, i + randInt(rand, 0, shuffle));
      const x = sorted[i] ?? 0;
      sorted[i] = sorted[j] ?? 0;
      sorted[j] = x;
    }
    const k = Math.min(n - 1, displacement(sorted) + randInt(rand, 0, 1));
    return { nums: sorted.join(', '), k: S(k) };
  },
};

// ───────────────────────────── 369. Merge k sorted lists ─────────────────────────────

/**
 * The lists are modelled as arrays read with a position (`pos`), not as linked nodes: following
 * a `next` pointer is the same as moving to `pos + 1`, and what this problem teaches is which head
 * to take next, which reads more clearly without node objects.
 */
interface ListsIn {
  readonly lists: number[][];
}

function parseLists(raw: string | undefined) {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length < 2) return err('lists', 'Enter at least two sorted lists, one per line (or separated by semicolons).');
  if (lines.length > 4) return err('lists', `${S(lines.length)} lists is over the limit of 4.`);
  const lists: number[][] = [];
  for (const [n, line] of lines.entries()) {
    const p = intList(line, 'lists', { min: 1, max: 4, lo: -99, hi: 99 });
    if (!p.ok) return err('lists', `List ${S(n + 1)}: ${p.errors[0]?.message ?? 'not a list of whole numbers.'}`);
    if (p.input.some((x, i) => i > 0 && x < (p.input[i - 1] ?? x))) return err('lists', `List ${S(n + 1)} is not in ascending order.`);
    lists.push(p.input);
  }
  const total = lists.reduce((s, l) => s + l.length, 0);
  if (total > 10) return err('lists', `${S(total)} numbers in total is over the limit of 10.`);
  return { ok: true as const, input: { lists } };
}

const mkFn: LineNote = N(1, 'Declares solve, which merges several sorted lists into one sorted list.', 'The playground and the tests call solve with the parsed input object.', 'The input is destructured into lists, an array of sorted arrays; none is changed.', 'Linked nodes would work the same way; arrays with a read position keep the picture simple.', 'Merging sorted runs: external sorting, combining sorted logs or shards.');
const mkReturn = (line: number, what: string): LineNote => N(line, what, 'Every value of every list has been placed in ascending order.', 'A plain return of the merged array.', 'Nothing else to compute once all lists are used up.', 'Returning the result of a merge.');

const mkBrute: Approach<ListsIn, number[]> = {
  key: 'brute',
  name: 'Pour everything together and sort',
  idea: 'Copy every value of every list into one array and sort it. It works, but it ignores that each list is already sorted, so it pays O(N log N) for N values in total.',
  listing: `function solve({ lists }) {
  const all = [];
  for (const list of lists) {
    for (const x of list) all.push(x);
  }
  all.sort((a, b) => a - b);
  return all;
}`,
  syntaxLines: [5, 8],
  notes: [
    mkFn,
    N(2, 'Starts one array that will hold every value.', 'All values are gathered before any ordering happens.', 'An empty array literal that grows below.', 'Pre-sizing the array is possible but adds nothing at this size.', 'Flattening nested collections.'),
    N(3, 'Visits each list in turn.', 'Every list contributes all of its values.', 'for...of walks the outer array.', 'lists.flat() does the same in one call.', 'Iterating a collection of collections.'),
    N(4, 'Copies every value of the current list into all.', 'The order of arrival does not matter, because a sort follows.', 'An inner for...of with a one-line push.', 'all.push(...list) is shorter but spreads the whole list as arguments.', 'Flattening nested collections.'),
    N(6, 'Sorts the gathered values in ascending order.', 'This is the step that ignores the lists\' own order.', 'The comparator a − b puts smaller values first.', 'Without a comparator JavaScript compares as text and puts -7 after 10.', 'Sorting numbers in JavaScript.'),
    mkReturn(7, 'Returns the sorted array of all values.'),
  ],
  complexity: { time: 'O(N log N)', space: 'O(N)', reason: 'All N values are copied into one array and sorted with about N log N comparisons.' },
  run({ lists }, t) {
    const all: number[] = [];
    t.emit('init', 2, 'Start an empty array for every value.', arrayViz(all), [['all', []]]);
    for (const [li, list] of lists.entries()) {
      t.emit('list', 3, `Take list ${S(li)}: ${list.join(', ')}.`, arrayViz(all), [['list', [...list]]]);
      for (const x of list) {
        all.push(x);
        t.emit('copy', 4, `Copy ${S(x)} into the pile.`, arrayViz(all, { highlight: [all.length - 1] }), [['all', [...all]]]);
      }
    }
    all.sort((a, b) => a - b);
    t.emit('sort', 6, `Sort the pile: ${all.join(', ')}.`, arrayViz(all, { settled: all.map((_, i) => i) }), [['all', [...all]]]);
    t.emit('return', 7, `The merged list is ${all.join(', ')}.`, arrayViz(all, { settled: all.map((_, i) => i) }), [['answer', [...all]]]);
    return all;
  },
};

const mkBetter: Approach<ListsIn, number[]> = {
  key: 'better',
  name: 'Merge the lists in one at a time',
  idea: 'Keep a merged result and fold each list into it with the two-pointer merge from merge sort. It uses the lists\' order, but the early values are copied again on every fold, about O(N · k) work for k lists.',
  listing: `function solve({ lists }) {
  let merged = [];
  for (const list of lists) {
    const next = [];
    let i = 0, j = 0;
    while (i < merged.length || j < list.length) {
      if (j >= list.length || (i < merged.length && merged[i] <= list[j])) {
        next.push(merged[i++]);
      } else {
        next.push(list[j++]);
      }
    }
    merged = next;
  }
  return merged;
}`,
  syntaxLines: [9, 11, 12, 14, 16],
  notes: [
    mkFn,
    N(2, 'Starts with an empty merged result.', 'Merging the first list into nothing gives that list back.', 'let, because merged is replaced after every fold.', 'Starting from lists[0] saves one fold but needs a special case.', 'Folding a collection into an accumulator.'),
    N(3, 'Folds each list into the merged result in turn.', 'After list number i, merged holds lists 0 to i in order.', 'for...of walks the lists from first to last.', 'Merging in pairs (like merge sort) cuts the copying to O(N log k).', 'Combining many sorted runs.'),
    N(4, 'Starts the new merged array for this fold.', 'The two inputs are read, never changed; the result goes here.', 'An empty array that the loop fills.', 'Merging in place would need shifting.', 'The output buffer of a merge.'),
    N(5, 'Puts one read position on each input: i on merged, j on list.', 'Each position marks the next unread value of its side.', 'Both start at 0, the front of each sorted input.', 'Removing values from the front with shift() would cost O(n) each time.', 'The two-pointer merge.'),
    N(6, 'Continues while either side still has unread values.', 'Every value of both sides must reach next.', 'The || keeps going until both positions are past their ends.', 'Copying the leftover tail separately is equivalent.', 'Draining two sorted sources.'),
    N(7, 'Decides to take from merged when list is used up or merged\'s value is not bigger.', 'Taking the smaller head keeps next in ascending order.', 'The <= takes from merged on ties, which keeps earlier lists first (stable).', 'Testing list first is the mirror image and equally correct.', 'Choosing the smaller of two heads.'),
    N(8, 'Appends merged\'s head and moves i past it.', 'That value is the smallest unread one.', 'i++ inside the index reads at i and then adds one.', 'Two lines (read, then i += 1) say the same more slowly.', 'Advancing a read pointer.'),
    N(10, 'Otherwise appends list\'s head and moves j past it.', 'list\'s head is smaller, or merged is used up.', 'j++ inside the index reads at j and then adds one.', 'Nothing simpler; it mirrors the line above.', 'Advancing a read pointer.'),
    N(13, 'Replaces merged with the result of this fold.', 'The next list is merged into everything so far.', 'A plain reassignment; the old array is dropped.', 'Copying back into the old array would waste a pass.', 'Updating an accumulator.'),
    mkReturn(15, 'Returns the merged result of all the lists.'),
  ],
  complexity: { time: 'O(N · k)', space: 'O(N)', reason: 'Fold number i copies everything merged so far again, so early values are copied up to k times; N values in total.' },
  run({ lists }, t) {
    let merged: number[] = [];
    t.emit('init', 2, 'merged starts empty; each list will be folded into it.', arrayViz(merged), [['merged', []]]);
    for (const [li, list] of lists.entries()) {
      t.emit('list', 3, `Fold list ${S(li)} (${list.join(', ')}) into merged (${merged.length > 0 ? merged.join(', ') : 'empty'}).`, arrayViz(merged), [['list', [...list]]]);
      const next: number[] = [];
      t.emit('next', 4, 'Start a new array for the result of this fold.', arrayViz(next), [['next', []]]);
      let i = 0;
      let j = 0;
      t.emit('ptrs', 5, 'Read positions i (merged) and j (list) start at the front.', arrayViz(merged, { marks: merged.length > 0 ? { i } : {} }), [['i', i], ['j', j]]);
      for (;;) {
        const more = i < merged.length || j < list.length;
        t.emit('more', 6, more ? `Unread values remain: ${S(merged.length - i)} in merged, ${S(list.length - j)} in the list.` : 'Both sides are used up: this fold is done.', arrayViz(next), [['i', i], ['j', j]]);
        if (!more) break;
        const fromMerged = j >= list.length || (i < merged.length && (merged[i] ?? 0) <= (list[j] ?? 0));
        const say = j >= list.length ? `The list is used up, so take ${S(merged[i])} from merged.` : i >= merged.length ? `merged is used up, so take ${S(list[j])} from the list.` : fromMerged ? `${S(merged[i])} ≤ ${S(list[j])}: take from merged.` : `${S(list[j])} < ${S(merged[i])}: take from the list.`;
        t.emit('choose', 7, say, arrayViz(next), [['i', i], ['j', j]]);
        if (fromMerged) {
          next.push(merged[i] ?? 0);
          i++;
          t.emit('takeM', 8, `Append ${S(next[next.length - 1])}; i moves to ${S(i)}.`, arrayViz(next, { highlight: [next.length - 1] }), [['next', [...next]]]);
        } else {
          next.push(list[j] ?? 0);
          j++;
          t.emit('takeL', 10, `Append ${S(next[next.length - 1])}; j moves to ${S(j)}.`, arrayViz(next, { highlight: [next.length - 1] }), [['next', [...next]]]);
        }
      }
      merged = next;
      t.emit('fold', 13, `merged is now ${merged.join(', ')}.`, arrayViz(merged), [['merged', [...merged]]]);
    }
    t.emit('return', 15, `The merged list is ${merged.join(', ')}.`, arrayViz(merged, { settled: merged.map((_, q) => q) }), [['answer', [...merged]]]);
    return merged;
  },
};

type Head = [number, number, number];
const headKey = (e: Head) => e[0];
const UP_369: UpLines = { push: 5, i: 6, loop: 7, p: 8, swap: 9, set: 10 };
const DOWN_369: DownLines = { j: 20, loop: 21, lr: 22, m: 23, left: 24, right: 25, stop: 26, swap: 27, set: 28 };

export const mergeKSortedLists: AlgorithmDef<ListsIn, number[]> = {
  id: 'merge-k-sorted-lists',
  title: 'Merge k sorted lists',
  source: credit(78, 'Merge K sorted Lists', 369, 'merge-k-sorted-lists'),
  family: 'heap',
  catalogueIds: ['t0078'],
  fields: [{ name: 'lists', label: 'Sorted lists', hint: 'One ascending list per line (or separated by ;), numbers from -99 to 99 with commas between. 2 to 4 lists, 1 to 4 numbers each, 10 in total.', multiline: true }],
  limits: '2–4 lists, each with 1–4 numbers in ascending order, 10 numbers in total, each from -99 to 99. (The original allows 100 lists of 100 nodes.)',
  parse(raw) {
    return parseLists(raw['lists']);
  },
  optimalName: 'Min-heap of the list heads',
  approaches: [mkBrute, mkBetter],
  listing: `function solve({ lists }) {
  const heap = [], out = [];
  const less = (a, b) => a[0] < b[0];
  const add = (item) => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0 && less(heap[i], heap[(i - 1) >> 1])) {
      const p = (i - 1) >> 1;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  for (let li = 0; li < lists.length; li++) add([lists[li][0], li, 0]);
  while (heap.length > 0) {
    const [value, li, pos] = heap[0];
    out.push(value);
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let j = 0;
      for (;;) {
        const l = 2 * j + 1, r = l + 1;
        let m = j;
        if (l < heap.length && less(heap[l], heap[m])) m = l;
        if (r < heap.length && less(heap[r], heap[m])) m = r;
        if (m === j) break;
        [heap[m], heap[j]] = [heap[j], heap[m]];
        j = m;
      }
    }
    if (pos + 1 < lists[li].length) add([lists[li][pos + 1], li, pos + 1]);
  }
  return out;
}`,
  syntaxLines: [11, 12, 29, 30, 32, 34],
  notes: [
    mkFn,
    N(2, 'Starts an empty min-heap and an empty output list.', 'The heap holds at most one waiting value per list: that list\'s current head.', 'Each heap entry is [value, list number, position in that list].', 'JavaScript has no built-in priority queue, so the heap is written out.', 'k-way merges in databases and external sorting.'),
    N(3, 'Defines less, which orders heap entries by their value.', 'Entries carry their list and position too, but only the value decides order.', 'a[0] is the value part of an entry.', 'Comparing whole entries would need a tie rule that the answer does not care about.', 'Custom comparators for priority queues.'),
    N(4, 'Defines add, which pushes an entry and sifts it up.', 'Entries are added in two places: the first heads, then each replacement head.', 'An arrow function that changes heap from the enclosing scope.', 'Writing the sift-up twice would duplicate seven lines.', 'Small local helpers that share state with their caller.'),
    N(5, 'Puts the entry at the end of the heap array.', 'A new entry always starts in the next free leaf.', 'push grows the array by one.', 'A sorted array of heads would need shifting on every insert.', 'Any insert into a binary heap.'),
    N(6, 'Starts the sift-up at the new entry\'s slot.', 'The new leaf may be smaller than its parent.', 'i is the index of the climbing entry.', 'Re-heapifying everything would cost O(k).', 'Every insert into a binary heap.'),
    N(7, 'Keeps climbing while the entry is smaller than its parent.', 'In a min-heap no parent may be bigger than a child.', 'less(child, parent) with parent index (i − 1) >> 1.', 'Math.floor((i − 1) / 2) gives the same parent index.', 'Restoring order after a heap insert.'),
    N(8, 'Names the parent slot p.', 'The swap and the next round both use it.', 'The same (i − 1) >> 1 formula as in the test.', 'Keeping it in a variable makes the swap line readable.', 'Climbing from a leaf to the root.'),
    N(9, 'Swaps the entry with its bigger parent.', 'The smaller value moves up a level.', 'Destructuring assignment swaps two slots in one line.', 'A temporary variable does the same in three lines.', 'Swapping two entries of an array.'),
    N(10, 'Moves i up to the parent slot.', 'The entry may still be smaller than its new parent.', 'A plain assignment; the while test runs again.', 'Recursion would also work but adds a call per level.', 'Any loop that climbs a tree.'),
    N(13, 'Adds the first value of every list to the heap.', 'The overall smallest value must be one of the list heads.', 'Each entry records its list li and position 0.', 'Building the heap in one pass (heapify) is O(k) instead of O(k log k); both are tiny here.', 'Seeding a k-way merge.'),
    N(14, 'Repeats while any list still has a value waiting.', 'Each round outputs exactly one value.', 'The heap is empty only when every list has been read to its end.', 'Counting the N values instead works but is less direct.', 'Draining a priority queue.'),
    N(15, 'Reads the root: the smallest waiting value and where it came from.', 'The root is the smallest head of all the lists, so it is next in the output.', 'Array destructuring pulls the three parts of the entry apart.', 'Reading heap[0][0], heap[0][1] separately is the same but noisier.', 'Unpacking a priority-queue entry.'),
    N(16, 'Appends that value to the output.', 'No waiting value is smaller, so it belongs next.', 'push adds at the end of out.', 'Linking nodes instead of pushing values is the linked-list form of the same step.', 'Emitting merge results in order.'),
    N(17, 'Removes the last entry of the heap array.', 'The heap shrinks by one; that last entry needs a new home.', 'pop() removes and returns the final slot.', 'Splicing slot 0 would shift every entry and break the tree.', 'Remove-minimum on a binary heap.'),
    N(18, 'Checks whether any entries are left.', 'If the heap is empty there is nothing to repair.', 'heap.length > 0 after the pop.', 'Without the check the last entry would be put back into an empty heap.', 'Guarding the final removal from a heap.'),
    N(19, 'Puts the removed last entry at the root.', 'This keeps the tree shape complete; order is fixed next.', 'A plain assignment into slot 0.', 'Any other slot would leave a hole in the tree.', 'Remove-minimum on a binary heap.'),
    N(20, 'Starts the sift-down at the root.', 'The entry just placed at the root is probably too big for it.', 'j is the index of the sinking entry.', 'Rebuilding the heap would cost O(k) instead of O(log k).', 'Every remove-minimum on a binary heap.'),
    N(21, 'Loops until the sinking entry finds its place.', 'How many levels it falls is not known in advance.', 'for (;;) runs until the break below.', 'A while (true) loop is the same thing written another way.', 'Loops whose exit test sits mid-body.'),
    N(22, 'Works out the two child slots of j.', 'The sinking entry must be compared with both children.', 'Left child is 2j + 1, right child is one further along.', 'A pointer-based tree would store children explicitly instead.', 'Array-backed binary trees and heaps.'),
    N(23, 'Assumes slot j holds the smallest of j and its children.', 'The two checks below replace m if a child is smaller.', 'm is an index, so the swap can use it directly.', 'Comparing the children first is equivalent but needs more branches.', 'Finding the smallest of a few candidates.'),
    N(24, 'Moves m to the left child if it exists and is smaller.', 'A smaller child must rise above the sinking entry.', 'l < heap.length guards against reading past the end.', 'Without the guard less() would read from undefined and throw.', 'Bounds-checked child access in a heap.'),
    N(25, 'Moves m to the right child if it exists and is smaller still.', 'Only the smaller of the two children may rise.', 'It compares with heap[m], which may already be the left child.', 'Swapping with the left child alone could break order with the right one.', 'Bounds-checked child access in a heap.'),
    N(26, 'Stops when no child is smaller than the entry at j.', 'Heap order now holds along this whole path.', 'm === j means neither check moved m.', 'A loop condition could do this, but m is only known mid-body.', 'Ending a sift-down early.'),
    N(27, 'Swaps the sinking entry with its smaller child.', 'The child rises, so its own subtree stays in order.', 'Destructuring assignment swaps two slots in one line.', 'A temporary variable does the same in three lines.', 'Swapping two entries of an array.'),
    N(28, 'Moves j down to the child slot.', 'The entry may still be bigger than its new children.', 'A plain assignment; the loop goes round again.', 'Recursion would also work but adds a call per level.', 'Any loop that walks down a tree.'),
    N(31, 'Adds the next value of the same list, if it has one.', 'That list\'s new head is now a candidate for the next output.', 'pos + 1 is the following position; with linked nodes this is the node\'s next pointer.', 'Adding all values up front would make the heap N big instead of k.', 'Refilling a k-way merge from the source just consumed.'),
    mkReturn(33, 'Returns the merged list.'),
  ],
  complexity: { time: 'O(N log k)', space: 'O(k) for the heap', reason: 'Each of the N values enters and leaves a heap holding at most one entry per list (k entries), so each move costs about log k swaps.' },
  run({ lists }, t) {
    const heap: Head[] = [];
    const out: number[] = [];
    const nextPos = lists.map(() => 0);
    const waiting = () => lists.map((l, li) => `list ${S(li)}: ${l.slice(nextPos[li] ?? 0).join(', ') || 'used up'}`);
    const pic: Pic = (hl) => heapViz(heap.map(headKey), hl, waiting(), out);
    t.emit('init', 2, `Start an empty heap; it will hold at most one value from each of the ${S(lists.length)} lists.`, pic([]), [['heap', []], ['out', []]]);
    t.emit('less', 3, 'Define less: entries compare by their value only.', pic([]), [['k', lists.length]]);
    t.emit('add', 4, 'Define add: push an entry and sift it up.', pic([]), [['k', lists.length]]);
    for (const [li, list] of lists.entries()) {
      nextPos[li] = 1;
      t.emit('seed', 13, `Add the head of list ${S(li)}, which is ${S(list[0])}.`, pic([]), [['li', li]]);
      pushUp(heap, [list[0] ?? 0, li, 0], headKey, t, UP_369, pic);
    }
    for (;;) {
      t.emit('more', 14, heap.length > 0 ? `${S(heap.length)} head(s) are waiting in the heap.` : 'The heap is empty: every list has been used up.', pic([]), [['size', heap.length]]);
      if (heap.length === 0) break;
      const [value, li, pos] = heap[0] ?? ([0, 0, 0] as Head);
      t.emit('root', 15, `The smallest head is ${S(value)}, from list ${S(li)} at position ${S(pos)}.`, pic([0]), [['value', value], ['li', li], ['pos', pos]]);
      out.push(value);
      t.emit('out', 16, `Append ${S(value)} to the output: ${out.join(', ')}.`, pic([0]), [['out', [...out]]]);
      const last: Head = heap.pop() ?? [0, 0, 0];
      t.emit('pop', 17, `Remove the last heap entry (value ${S(last[0])}).`, pic([]), [['size', heap.length]]);
      t.emit('left', 18, heap.length > 0 ? `${S(heap.length)} entr${heap.length === 1 ? 'y remains' : 'ies remain'}, so the heap must be repaired.` : 'The heap is now empty; nothing to repair.', pic([]), [['size', heap.length]]);
      if (heap.length > 0) {
        heap[0] = last;
        t.emit('top', 19, `Move the entry with value ${S(last[0])} to the root.`, pic([0]), [['heap', heap.map(headKey)]]);
        siftDown(heap, headKey, t, DOWN_369, pic);
      }
      const list = lists[li] ?? [];
      if (pos + 1 < list.length) {
        nextPos[li] = pos + 2;
        t.emit('refill', 31, `List ${S(li)} has another value, ${S(list[pos + 1])}: add it.`, pic([]), [['li', li], ['pos', pos + 1]]);
        pushUp(heap, [list[pos + 1] ?? 0, li, pos + 1], headKey, t, UP_369, pic);
      } else {
        t.emit('done', 31, `List ${S(li)} is used up, so nothing replaces ${S(value)}.`, pic([]), [['li', li]]);
      }
    }
    t.emit('return', 33, `The merged list is ${out.join(', ')}.`, heapViz([], [], [], out), [['answer', [...out]]]);
    return out;
  },
  oracle({ lists }) {
    // Counting over the allowed value range: independent of every listing.
    const count = new Map<number, number>();
    for (const l of lists) for (const x of l) count.set(x, (count.get(x) ?? 0) + 1);
    const res: number[] = [];
    for (let v = -99; v <= 99; v++) for (let c = 0; c < (count.get(v) ?? 0); c++) res.push(v);
    return res;
  },
  format: (o) => o.join(', '),
  teaching: {
    statement: 'You are given several lists, each already in ascending order. Combine them into a single list in ascending order that contains every value from every list, repeats included.',
    inputFormat: '2 to 4 lists, one per line, each with 1 to 4 whole numbers from -99 to 99 in ascending order; 10 numbers in total.',
    outputFormat: 'All the numbers in one ascending list.',
    intuition: 'The next value of the answer is always the smallest of the lists\' current heads. A min-heap keeps those k heads and hands out the smallest in O(log k); when a head is used, the same list\'s next value takes its place.',
    bruteForce: 'Gather everything and sort: O(N log N). Folding the lists in one at a time with a two-pointer merge (the better approach) uses their order but recopies early values, about O(N · k).',
    optimal: 'Seed a min-heap with each list\'s first value, tagged with its list and position. Repeatedly take the root into the output and push that list\'s next value, if any. O(N log k) time and O(k) heap space.',
    edgeCases: ['Lists of one value each.', 'Negative values and the same value in several lists.', 'One list much longer than the others, which keeps refilling the heap after the rest are used up.'],
    mistakes: ['Pushing every value into the heap at the start, which makes it N big instead of k.', 'Forgetting which list a value came from, so the right next value cannot be added.', 'Comparing heap entries as whole arrays instead of by value.'],
    hints: ['Which values could possibly be the smallest of everything that is left?', 'After you take a head, what single value becomes a new candidate?', 'What does each heap entry need to remember besides its value?'],
    interview: 'Expect to give the heap solution with O(N log k), and to mention the divide-and-conquer alternative (merge lists in pairs, O(N log k) with no heap). With linked lists, "position + 1" becomes the node\'s next pointer and the output can reuse the nodes.',
  },
  examples: [
    { name: 'Three lists', raw: { lists: '1, 4, 9\n2, 3, 10\n5, 6' }, why: 'Values interleave across all three lists.' },
    { name: 'Negatives, repeats', raw: { lists: '-7, 0\n-7, 2, 2' }, why: 'The same value in two lists and repeats within one.' },
    { name: 'Single values', raw: { lists: '8\n3' }, why: 'The smallest lists: one value each.' },
    { name: 'Four lists', raw: { lists: '1, 2, 3\n4\n5, 6\n0, 7' }, why: 'Four heads make a two-level heap, so sift-downs reach both children.' },
  ],
  generate(rand) {
    const k = randInt(rand, 2, 4);
    const hi = rand() < 0.4 ? 5 : 99;
    let budget = 10 - k;
    const lines: string[] = [];
    for (let li = 0; li < k; li++) {
      const extra = Math.min(budget, randInt(rand, 0, 3));
      budget -= extra;
      const l = Array.from({ length: 1 + extra }, () => randInt(rand, -hi, hi)).sort((a, b) => a - b);
      lines.push(l.join(', '));
    }
    return { lists: lines.join('\n') };
  },
};

// ───────────────────────────── 370. Replace elements by their rank ─────────────────────────────

interface NumsIn {
  readonly nums: number[];
}

function hashViz(values: ReadonlyArray<number>, table: ReadonlyArray<readonly [string, string]>, more: { marks?: Record<string, number> | undefined; highlight?: number[] | undefined; hot?: string | null | undefined; found?: boolean | null | undefined } = {}): Viz {
  return {
    kind: 'hash',
    values: [...values],
    marks: more.marks ?? {},
    highlight: more.highlight ?? [],
    table: table.map(([key, value]) => ({ key, value })),
    hot: more.hot ?? null,
    found: more.found ?? null,
  };
}

const rankFn: LineNote = N(1, 'Declares solve, which replaces every value by its rank.', 'The playground and the tests call solve with the parsed input object.', 'The input is destructured into nums; a new array of ranks is returned.', 'Overwriting nums in place is possible but loses the original values.', 'Coordinate compression: turning big or sparse values into small indices.');

const rankBrute: Approach<NumsIn, number[]> = {
  key: 'brute',
  name: 'Count the distinct smaller values for each element',
  idea: 'For every element, scan the whole list and collect the distinct values smaller than it; its rank is that count plus one. Simple, but every element rescans everything: O(n²).',
  listing: `function solve({ nums }) {
  const out = [];
  for (const x of nums) {
    const smaller = new Set();
    for (const y of nums) {
      if (y < x) smaller.add(y);
    }
    out.push(smaller.size + 1);
  }
  return out;
}`,
  syntaxLines: [7, 9, 11],
  notes: [
    rankFn,
    N(2, 'Starts the list of ranks, one per element, in input order.', 'The answer keeps the same positions as the input.', 'An empty array that the loop fills.', 'new Array(n) then writing by index works the same.', 'Building a result array element by element.'),
    N(3, 'Takes each element x in turn.', 'Every element needs its own rank.', 'for...of walks nums from left to right.', 'An index loop works the same; only the value is needed.', 'Per-element queries over a list.'),
    N(4, 'Starts an empty set of the values smaller than x.', 'A set keeps each smaller value once, so repeats are not double counted.', 'new Set() stores distinct values.', 'Counting with a plain counter would count repeated smaller values twice.', 'Counting distinct items.'),
    N(5, 'Scans every element y of the list.', 'Any of them might be smaller than x.', 'A nested for...of over the same array.', 'This full rescan for every x is the O(n²) cost.', 'All-pairs comparisons.'),
    N(6, 'Adds y to the set when it is smaller than x.', 'Only strictly smaller values push the rank up.', 'Set.add ignores a value that is already present.', 'Using <= would count x itself and its equals.', 'Filtering into a set.'),
    N(8, 'Records x\'s rank: the number of distinct smaller values, plus one.', 'The smallest value has no smaller ones and gets rank 1.', 'smaller.size is the count of distinct values below x.', 'Nothing simpler once the set is built.', 'Dense ranking, as in competition tables with ties.'),
    N(10, 'Returns the ranks in input order.', 'Each position holds the rank of the value that was there.', 'A plain return of out.', 'Nothing else to compute.', 'Returning a transformed array.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'For each of the n elements the inner loop scans all n values; the set holds up to n − 1 of them.' },
  run({ nums }, t) {
    const out: number[] = [];
    t.emit('init', 2, 'No ranks yet; one will be added per element.', arrayViz(nums), [['out', []]]);
    for (const [i, x] of nums.entries()) {
      t.emit('take', 3, `Find the rank of ${S(x)} (slot ${S(i)}).`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['x', x]]);
      const smaller = new Set<number>();
      t.emit('set', 4, `Start an empty set of values smaller than ${S(x)}.`, arrayViz(nums, { marks: { i } }), [['smaller', []]]);
      for (const [j, y] of nums.entries()) {
        t.emit('scan', 5, `Compare with slot ${S(j)}: ${S(y)}.`, arrayViz(nums, { marks: { i, j }, highlight: [j] }), [['y', y]]);
        const below = y < x;
        const isNew = below && !smaller.has(y);
        if (below) smaller.add(y);
        t.emit('test', 6, !below ? `${S(y)} is not smaller than ${S(x)}: skip it.` : isNew ? `${S(y)} < ${S(x)}: add it to the set.` : `${S(y)} < ${S(x)}, but it is already in the set.`, arrayViz(nums, { marks: { i, j }, highlight: [i, j] }), [['smaller', [...smaller]]]);
      }
      out.push(smaller.size + 1);
      t.emit('rank', 8, `${S(smaller.size)} distinct value(s) are smaller, so ${S(x)} has rank ${S(smaller.size + 1)}.`, arrayViz(nums, { marks: { i }, settled: [i] }), [['out', [...out]]]);
    }
    t.emit('return', 10, `The ranks are ${out.join(', ')}.`, arrayViz(out), [['answer', [...out]]]);
    return out;
  },
};

export const replaceByRank: AlgorithmDef<NumsIn, number[]> = {
  id: 'replace-by-rank',
  title: 'Replace elements by their rank',
  source: credit(1002, 'Replace Elements by Their Rank', 370, 'replace-elements-by-their-rank'),
  family: 'heap',
  catalogueIds: ['t1002'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -99 to 99, commas between. Up to 10.' }],
  limits: '1–10 numbers, each from -99 to 99. (The original allows 100,000 values up to a billion in size.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -99, hi: 99 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  optimalName: 'Sort a copy, number the distinct values, look each one up',
  approaches: [rankBrute],
  listing: `function solve({ nums }) {
  const sorted = nums.slice().sort((a, b) => a - b);
  const rank = new Map();
  for (const x of sorted) {
    if (!rank.has(x)) rank.set(x, rank.size + 1);
  }
  return nums.map((x) => rank.get(x));
}`,
  syntaxLines: [6, 8],
  notes: [
    rankFn,
    N(2, 'Sorts a copy of the values from smallest to largest.', 'In sorted order the distinct values appear in rank order.', 'slice() copies; the comparator a − b sorts numbers ascending.', 'A min-heap popping every value gives the same order in O(n log n) too; a sort is simpler.', 'Ranking, percentiles, coordinate compression.'),
    N(3, 'Starts an empty map from value to rank.', 'Each distinct value needs one rank, found later in O(1).', 'A Map keeps numbers as keys without turning them into text.', 'A plain object would convert -5 to the string "-5", which works but blurs types.', 'Lookup tables built once, read many times.'),
    N(4, 'Walks the sorted values from smallest to largest.', 'Each new distinct value seen here gets the next rank.', 'for...of over the sorted copy.', 'Removing duplicates first with a Set is equivalent.', 'Assigning ids in order.'),
    N(5, 'Gives a value the next rank the first time it appears.', 'Equal values must share one rank, and ranks must have no gaps.', 'rank.size + 1 is one more than the number of distinct values already ranked.', 'Using the sorted index + 1 instead would leave gaps after repeats.', 'Dense ranking and coordinate compression.'),
    N(7, 'Replaces every original value by its rank, in the original order.', 'The answer keeps each value\'s position.', 'map builds a new array; rank.get(x) is an O(1) lookup.', 'Sorting index pairs would also work but needs more bookkeeping.', 'Translating values through a lookup table.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The sort costs n log n comparisons; building the map and the lookups are one pass each. The sorted copy and the map hold up to n values.' },
  run({ nums }, t) {
    const sorted = nums.slice().sort((a, b) => a - b);
    const rank = new Map<number, number>();
    const table = () => [...rank.entries()].map(([k, v]) => [S(k), S(v)] as const);
    t.emit('sort', 2, `Sorted copy: ${sorted.join(', ')}.`, hashViz(sorted, table()), [['sorted', [...sorted]]]);
    t.emit('map', 3, 'Start an empty map from value to rank.', hashViz(sorted, table()), [['rank', '{}']]);
    for (const [i, x] of sorted.entries()) {
      t.emit('next', 4, `Next sorted value: ${S(x)}.`, hashViz(sorted, table(), { marks: { i }, highlight: [i] }), [['x', x]]);
      const seen = rank.has(x);
      if (!seen) rank.set(x, rank.size + 1);
      t.emit('assign', 5, seen ? `${S(x)} already has rank ${S(rank.get(x))}: equal values share it.` : `${S(x)} is new: it gets rank ${S(rank.get(x))}.`, hashViz(sorted, table(), { marks: { i }, highlight: [i], hot: S(x), found: seen }), [['size', rank.size]]);
    }
    const out: number[] = [];
    for (const [i, x] of nums.entries()) {
      out.push(rank.get(x) ?? 0);
      t.emit('lookup', 7, `Slot ${S(i)} holds ${S(x)}, whose rank is ${S(rank.get(x))}.`, hashViz(nums, table(), { marks: { i }, highlight: [i], hot: S(x), found: true }), [['out', [...out]]]);
    }
    t.emit('return', 7, `The ranks, in the original order, are ${out.join(', ')}.`, hashViz(out, table()), [['answer', [...out]]]);
    return out;
  },
  oracle({ nums }) {
    // Walk the whole allowed range upwards and number the values that occur.
    const present = new Set(nums);
    const r = new Map<number, number>();
    for (let v = -99; v <= 99; v++) if (present.has(v)) r.set(v, r.size + 1);
    return nums.map((x) => r.get(x) ?? 0);
  },
  format: (o) => o.join(', '),
  teaching: {
    statement: 'Replace each value in a list by its rank: the smallest value has rank 1, the next larger distinct value rank 2, and so on. Equal values share a rank, and ranks have no gaps. Keep the values in their original positions.',
    inputFormat: 'A list of 1 to 10 whole numbers, each from -99 to 99.',
    outputFormat: 'A list of the same length: the rank of the value at each position.',
    intuition: 'A value\'s rank is one more than the number of distinct values below it. Sorting puts the distinct values in rank order, so numbering them once and looking each element up answers every position.',
    bruteForce: 'For each element, scan the list and count the distinct smaller values: O(n²) time.',
    optimal: 'Sort a copy, walk it giving each new distinct value the next rank in a map, then map every original value to its rank: O(n log n) time, O(n) space. A min-heap that pops values smallest first does the same job in the same time.',
    edgeCases: ['A single value: its rank is 1.', 'All values equal: every rank is 1.', 'Negative values rank below positive ones as usual.', 'Repeats followed by larger values: the next rank follows straight on, with no gap.'],
    mistakes: ['Using the sorted position + 1 as the rank, which leaves gaps after repeated values.', 'Sorting the input itself and losing the original order of the answer.', 'Sorting numbers without a comparator, which compares them as text.'],
    hints: ['What is the rank of the smallest value?', 'If you list the distinct values in order, what is the rank of the third one?', 'How can each original value find its rank in O(1)?'],
    interview: 'This is coordinate compression. Give the sort-and-map solution with O(n log n), point out the dense-rank tie rule (no gaps), and mention it is the first step of many range and counting problems.',
  },
  examples: [
    { name: 'Repeats', raw: { nums: '38, -5, 12, 38, 7' }, why: 'Both 38s share rank 4, and negative -5 is rank 1.' },
    { name: 'Single', raw: { nums: '9' }, why: 'The smallest case: one value has rank 1.' },
    { name: 'All equal', raw: { nums: '3, 3, 3' }, why: 'Every value is the smallest, so every rank is 1.' },
    { name: 'Negatives', raw: { nums: '-20, -40, -30, -10' }, why: 'All negative and distinct: ranks follow the order of the values.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 4 : 99;
    return { nums: Array.from({ length: n }, () => randInt(rand, -hi, hi)).join(', ') };
  },
};

// ───────────────────────────── 371. Task scheduler ─────────────────────────────

interface TasksIn {
  readonly tasks: string[];
  readonly n: number;
}

/** A letter table as the variables panel prints it: "A: 2, B: 1". */
const mapText = (m: ReadonlyMap<string, number>) => `{ ${[...m].map(([c, v]) => `${c}: ${S(v)}`).join(', ')} }`;

function parseTasks(raw: string | undefined) {
  const text = (raw ?? '').replace(/[\s,]+/g, '').toUpperCase();
  if (text === '') return err('tasks', 'Enter at least one task letter, e.g. "A, A, B".');
  const bad = [...text].find((c) => !/^[A-F]$/.test(c));
  if (bad !== undefined) return err('tasks', `"${bad}" is not a task letter from A to F.`);
  if (text.length > 10) return err('tasks', `${S(text.length)} tasks is over the limit of 10.`);
  return { ok: true as const, input: [...text] };
}

const tsFn: LineNote = N(1, 'Declares solve, which returns the fewest time units needed to run every task.', 'The playground and the tests call solve with the parsed input object.', 'The input is destructured into tasks (letters) and n, the cooldown between equal tasks.', 'A class with a schedule method would add nothing for one question.', 'CPU and job scheduling with cooldowns or rate limits.');
const countNote = (line: number): LineNote => N(line, 'Counts how many times each task letter appears.', 'Only how many of each task there are matters, not their order in the input.', 'count[c] || 0 treats a letter seen for the first time as 0 before adding one.', 'An array of 26 counters indexed by letter works the same.', 'Frequency counting before any greedy choice.');

const tsBrute: Approach<TasksIn, number> = {
  key: 'brute',
  name: 'Simulate time unit by unit',
  idea: 'Step through time one unit at a time. In each unit run the ready task with the most copies left (or stay idle if none is ready), and remember when that task may run again. It is correct, but it walks every unit, idle ones included, and rescans every task letter each time.',
  listing: `function solve({ tasks, n }) {
  const count = {}, ready = {};
  for (const c of tasks) count[c] = (count[c] || 0) + 1;
  let left = tasks.length, time = 0;
  while (left > 0) {
    let pick = null;
    for (const c in count) {
      if (count[c] > 0 && (ready[c] || 0) <= time) {
        if (pick === null || count[c] > count[pick]) pick = c;
      }
    }
    if (pick !== null) {
      count[pick]--;
      ready[pick] = time + n + 1;
      left--;
    }
    time++;
  }
  return time;
}`,
  syntaxLines: [10, 11, 16, 18, 20],
  notes: [
    tsFn,
    N(2, 'Starts two tables: copies left per task, and the earliest time each task may run.', 'The simulation needs both to decide what can run now.', 'Plain objects keyed by letter; a missing ready time means "ready now".', 'Two Maps would work the same way.', 'State tables in step-by-step simulations.'),
    countNote(3),
    N(4, 'Sets the number of task copies still to run and the clock to 0.', 'The loop ends when nothing is left; the clock is the answer.', 'left starts at the total number of tasks.', 'Summing count every round would also tell when to stop, but more slowly.', 'Counters for a simulation loop.'),
    N(5, 'Runs one time unit per round while tasks remain.', 'Each unit either runs one task or is idle.', 'left > 0 is checked before every unit.', 'Jumping straight over idle stretches is faster (the heap version does that).', 'Discrete-time simulations.'),
    N(6, 'Starts this unit with no task chosen.', 'If nothing is ready, pick stays null and the unit is idle.', 'null means "nothing chosen yet".', 'An empty string would also work but reads less clearly.', 'Choosing the best candidate in a scan.'),
    N(7, 'Looks at every task letter.', 'Any letter with copies left might be the best choice now.', 'for...in walks the keys of count in the order letters first appeared.', 'Keeping the candidates in a max-heap avoids this full scan.', 'Scanning a small table of candidates.'),
    N(8, 'Considers a letter only if copies remain and its cooldown is over.', 'A task cannot run again until n units after its last run.', '(ready[c] || 0) <= time is true when the letter has never run or its wait has passed.', 'Removing letters from the table when finished would shorten the scan.', 'Rate limits and cooldown checks.'),
    N(9, 'Keeps the ready letter with the most copies left.', 'Running the most frequent task first leaves the fewest idle units at the end.', 'A strict > keeps the first-seen letter among equals.', 'Picking any ready letter can leave extra idle units for the big task later.', 'Greedy choice by remaining workload.'),
    N(12, 'Checks whether some task could run in this unit.', 'If none is ready, the unit is idle and only the clock moves.', 'pick !== null means the scan found a candidate.', 'Nothing simpler; idling is part of the answer.', 'Handling an empty choice in a simulation.'),
    N(13, 'Uses one copy of the chosen task.', 'One copy fewer is left to schedule.', 'The -- operator subtracts one in place.', 'Nothing simpler.', 'Consuming work from a queue of counts.'),
    N(14, 'Records when this task may run again.', 'Equal tasks need n other units (or idle units) between them.', 'time + n + 1 is the first unit after the cooldown.', 'Storing the last run time and adding n later is the same idea.', 'Cooldowns, retries with back-off, rate limits.'),
    N(15, 'Lowers the count of copies still to run.', 'The loop stops once every copy has run.', 'The -- operator subtracts one in place.', 'Nothing simpler.', 'Tracking remaining work.'),
    N(17, 'Moves the clock on by one unit.', 'Each round of the loop is one unit of time, busy or idle.', 'time++ adds one.', 'Nothing simpler.', 'Advancing a simulation clock.'),
    N(19, 'Returns the number of units the schedule took.', 'The clock stopped right after the last task ran.', 'A plain return of time.', 'Nothing else to compute.', 'Returning a simulation\'s result.'),
  ],
  complexity: { time: 'O(T · k)', space: 'O(k)', reason: 'The loop runs once per time unit (T units, idle ones included), and each unit scans all k distinct letters; the two tables hold k entries.' },
  run({ tasks, n }, t) {
    const count = new Map<string, number>();
    const ready = new Map<string, number>();
    const plan: string[] = [];
    const pic = (hot: string | null = null, found: boolean | null = null) =>
      hashViz([...count.values()], [...count.entries()].map(([c, v]) => [c, `${S(v)} left, ready at ${S(ready.get(c) ?? 0)}`] as const), { hot, found });
    t.emit('init', 2, 'Start the count table and the ready-time table, both empty.', pic(), [['count', '{}']]);
    for (const c of tasks) {
      count.set(c, (count.get(c) ?? 0) + 1);
      t.emit('count', 3, `Count ${c}: now ${S(count.get(c))}.`, pic(c, true), [['count', mapText(count)]]);
    }
    let left = tasks.length;
    let time = 0;
    t.emit('start', 4, `${S(left)} task(s) to run; the clock starts at 0.`, pic(), [['left', left], ['time', time]]);
    for (;;) {
      t.emit('unit', 5, left > 0 ? `Time ${S(time)}: ${S(left)} task(s) still to run.` : `Every task has run; the schedule took ${S(time)} units.`, pic(), [['left', left], ['time', time]]);
      if (left === 0) break;
      let pick: string | null = null;
      t.emit('none', 6, `Nothing chosen yet for time ${S(time)}.`, pic(), [['pick', null]]);
      for (const [c, v] of count) {
        t.emit('look', 7, `Consider task ${c}.`, pic(c), [['c', c]]);
        const r = ready.get(c) ?? 0;
        const ok = v > 0 && r <= time;
        t.emit('ready', 8, v === 0 ? `${c} has no copies left.` : ok ? `${c} has ${S(v)} left and is ready (ready at ${S(r)}).` : `${c} is cooling down until time ${S(r)}.`, pic(c, ok), [['c', c]]);
        if (ok) {
          const better = pick === null || v > (count.get(pick) ?? 0);
          const before = pick;
          if (better) pick = c;
          t.emit('best', 9, better ? (before === null ? `${c} is the first ready task: pick it for now.` : `${c} has more left than ${before}: pick ${c}.`) : `${c} has no more left than ${S(pick)}: keep ${S(pick)}.`, pic(c, ok), [['pick', pick]]);
        }
      }
      t.emit('run?', 12, pick !== null ? `Run ${pick} at time ${S(time)}.` : `No task is ready: time ${S(time)} is idle.`, pic(pick), [['pick', pick]]);
      if (pick !== null) {
        count.set(pick, (count.get(pick) ?? 0) - 1);
        t.emit('use', 13, `${pick} now has ${S(count.get(pick))} copy(ies) left.`, pic(pick, true), [['count', mapText(count)]]);
        ready.set(pick, time + n + 1);
        t.emit('cool', 14, `${pick} may run again at time ${S(time + n + 1)}.`, pic(pick, true), [['ready', mapText(ready)]]);
        left--;
        t.emit('left', 15, `${S(left)} task(s) still to run.`, pic(pick, true), [['left', left]]);
      }
      plan.push(pick ?? 'idle');
      time++;
      t.emit('tick', 17, `The clock moves to ${S(time)}. Schedule so far: ${plan.join(' ')}.`, pic(), [['time', time], ['schedule', plan.join(' ')]]);
    }
    t.emit('return', 19, `The schedule takes ${S(time)} units: ${plan.join(' ')}.`, pic(), [['answer', time]]);
    return time;
  },
};

export const taskScheduler: AlgorithmDef<TasksIn, number> = {
  id: 'task-scheduler',
  title: 'Task scheduler',
  source: credit(54, 'Task Scheduler', 371, 'task-scheduler'),
  family: 'heap',
  catalogueIds: ['t0054'],
  fields: [
    { name: 'tasks', label: 'Tasks', hint: 'Task letters from A to F, with or without commas. Up to 10.' },
    { name: 'n', label: 'Cooldown n', hint: 'Units that must pass between two runs of the same task: 0 to 4.' },
  ],
  limits: '1–10 tasks, letters A to F; cooldown n from 0 to 4. (The original allows 10,000 tasks, letters A to Z and n up to 100.)',
  parse(raw) {
    const tasks = parseTasks(raw['tasks']);
    if (!tasks.ok) return tasks;
    const n = intValue(raw['n'], 'n', 0, 4);
    if (!n.ok) return n;
    return { ok: true, input: { tasks: tasks.input, n: n.input } };
  },
  optimalName: 'Count the most frequent task and use the frame formula',
  approaches: [tsBrute],
  listing: `function solve({ tasks, n }) {
  const count = {};
  for (const c of tasks) count[c] = (count[c] || 0) + 1;
  const most = Math.max(...Object.values(count));
  let tied = 0;
  for (const c in count) {
    if (count[c] === most) tied++;
  }
  const frame = (most - 1) * (n + 1) + tied;
  return Math.max(tasks.length, frame);
}`,
  syntaxLines: [8, 11],
  notes: [
    tsFn,
    N(2, 'Starts an empty table of copies per task letter.', 'The answer depends only on these counts and on n.', 'A plain object keyed by letter.', 'An array of 26 counters is equivalent.', 'Frequency tables.'),
    countNote(3),
    N(4, 'Finds the largest count, the most frequent task.', 'That task needs the most spacing, so it shapes the whole schedule.', 'Object.values lists the counts; Math.max with spread picks the biggest.', 'A loop with a running maximum does the same without the spread.', 'Finding a bottleneck.'),
    N(5, 'Starts counting the letters that share that largest count.', 'Each of them adds one more slot after the last frame.', 'tied starts at 0 and grows in the loop below.', 'Filtering Object.values and taking length is a one-line alternative.', 'Counting ties for a maximum.'),
    N(6, 'Looks at every task letter.', 'Any of them might tie with the most frequent one.', 'for...in walks the keys of count.', 'for...of over Object.values(count) works the same.', 'Scanning a small table.'),
    N(7, 'Counts a letter when it has the largest count.', 'All of the most frequent tasks run in the final, partial frame.', 'A strict equality with most.', 'Nothing simpler.', 'Counting ties for a maximum.'),
    N(9, 'Works out the length of the tightest schedule the most frequent task allows.', 'It needs most − 1 full gaps of n + 1 units, then one unit for each task tied for most.', '(most − 1) frames of width n + 1, plus tied units at the end.', 'Simulating the schedule gives the same number but takes a step per unit.', 'Lower bounds from a bottleneck resource.'),
    N(10, 'Returns the larger of the frame length and the number of tasks.', 'If there are enough other tasks to fill every gap, no unit is idle and the answer is just the task count.', 'Math.max of the two lower bounds; the greedy schedule reaches it.', 'Either bound alone is wrong on some inputs.', 'Combining two lower bounds that are both reachable.'),
  ],
  complexity: { time: 'O(T + k)', space: 'O(k)', reason: 'One pass over the T tasks to count them, then two passes over the k distinct letters; the table has k entries.' },
  run({ tasks, n }, t) {
    const count = new Map<string, number>();
    const pic = (hot: string | null = null, found: boolean | null = null) => hashViz([...count.values()], [...count.entries()].map(([c, v]) => [c, S(v)] as const), { hot, found });
    t.emit('init', 2, 'Start an empty table of copies per task.', pic(), [['count', '{}']]);
    for (const c of tasks) {
      count.set(c, (count.get(c) ?? 0) + 1);
      t.emit('count', 3, `Count ${c}: now ${S(count.get(c))}.`, pic(c, true), [['count', mapText(count)]]);
    }
    const most = Math.max(...count.values());
    t.emit('most', 4, `The most frequent task appears ${S(most)} time(s).`, pic(), [['most', most]]);
    let tied = 0;
    t.emit('tied', 5, 'Now count the tasks that appear that many times.', pic(), [['tied', tied]]);
    for (const [c, v] of count) {
      t.emit('look', 6, `Consider task ${c}, which appears ${S(v)} time(s).`, pic(c), [['c', c]]);
      if (v === most) tied++;
      t.emit('tie', 7, v === most ? `${c} ties for the most: tied = ${S(tied)}.` : `${c} appears fewer than ${S(most)} times: not counted.`, pic(c, v === most), [['tied', tied]]);
    }
    const frame = (most - 1) * (n + 1) + tied;
    t.emit('frame', 9, `(${S(most)} − 1) × (${S(n)} + 1) + ${S(tied)} = ${S(frame)} units are forced by the most frequent task(s).`, pic(), [['frame', frame]]);
    const ans = Math.max(tasks.length, frame);
    t.emit('return', 10, ans === frame && frame > tasks.length ? `${S(frame)} > ${S(tasks.length)} tasks, so idle units are needed: the answer is ${S(ans)}.` : `The ${S(tasks.length)} tasks fill every gap, so no unit is idle: the answer is ${S(ans)}.`, pic(), [['answer', ans]]);
    return ans;
  },
  oracle({ tasks, n }) {
    // Round by round: each round runs up to n + 1 different tasks, the ones with the most copies left.
    const counts = [...new Set(tasks)].map((c) => tasks.filter((x) => x === c).length);
    let time = 0;
    for (;;) {
      counts.sort((a, b) => b - a);
      let ran = 0;
      for (let i = 0; i < counts.length && ran < n + 1; i++) {
        if ((counts[i] ?? 0) > 0) {
          counts[i] = (counts[i] ?? 0) - 1;
          ran++;
        }
      }
      if (counts.every((c) => c === 0)) return time + ran;
      time += n + 1;
    }
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A processor must run a list of tasks, each named by a letter; each task takes one time unit. Two runs of the same task must be at least n units apart, and the processor may stay idle. Return the fewest units needed to run every task (the order is up to you).',
    inputFormat: '1 to 10 task letters from A to F, and a cooldown n from 0 to 4.',
    outputFormat: 'One number: the fewest time units, idle units included.',
    intuition: 'The most frequent task sets the pace: its copies must be n + 1 units apart, which makes most − 1 full frames plus a last partial frame holding every task tied for most. Other tasks fill the gaps; if there are more than enough, no unit is idle and the answer is simply the number of tasks.',
    bruteForce: 'Simulate unit by unit, each time running the ready task with the most copies left (or idling): O(T · k) for T units and k distinct letters. Keeping the ready tasks in a max-heap and the cooling ones in a queue gives O(T log k), still one step per unit.',
    optimal: 'Count the tasks, find the largest count most and the number tied that share it, and return max(number of tasks, (most − 1) · (n + 1) + tied). O(T) time for the count and O(1) more, with O(k) space.',
    edgeCases: ['n = 0: no cooldown, so the answer is the number of tasks.', 'A single task: the answer is 1.', 'Several tasks tied for the most copies: each adds one unit to the last frame.', 'Enough different tasks to fill every gap: no idle units at all.'],
    mistakes: ['Forgetting the max with the number of tasks, which undercounts when no idle units are needed.', 'Using most · (n + 1) instead of (most − 1) · (n + 1) + tied, which adds a trailing idle stretch that never happens.', 'In a simulation, running any ready task instead of the one with the most copies left, which can add idle units.'],
    hints: ['Which task is hardest to fit in?', 'Draw that task\'s copies with n blanks between them. How long is that picture?', 'When do the other tasks fit into the blanks without making the schedule longer?'],
    interview: 'Show the frame picture for the formula, explain why the answer is the max of the two bounds, and mention the max-heap plus cooldown-queue simulation, which also produces the actual schedule when it is asked for.',
  },
  examples: [
    { name: 'Idle units', raw: { tasks: 'A, A, A, B, C', n: '2' }, why: 'A three times with cooldown 2 forces idle units: 7, not 5.' },
    { name: 'No cooldown', raw: { tasks: 'B, A, B', n: '0' }, why: 'n = 0: every unit runs a task, so the answer is 3.' },
    { name: 'Gaps filled', raw: { tasks: 'C, C, D, D, E', n: '1' }, why: 'The frame formula gives 4, but there are 5 tasks: no idle units, answer 5.' },
    { name: 'Single task', raw: { tasks: 'F', n: '4' }, why: 'The smallest case: one task takes one unit whatever n is.' },
    { name: 'Two tied', raw: { tasks: 'A, A, B, B', n: '3' }, why: 'A and B tie for most, so the last frame holds both: 6 units.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, 10);
    const letters = 'ABCDEF'.slice(0, randInt(rand, 1, 6));
    const tasks = Array.from({ length: len }, () => letters[randInt(rand, 0, letters.length - 1)] ?? 'A');
    return { tasks: tasks.join(', '), n: S(randInt(rand, 0, 4)) };
  },
};
