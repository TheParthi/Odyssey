import { err, intList, intValue, randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * The heaps step of the Odyssey sheet, theory and implementation (positions 359–365, except
 * 361, which upgrades the older `min-heap` problem in algorithms/min-heap.ts).
 *
 * Heaps are drawn with the `heap` picture (the array and its tree side by side). Where the
 * original accepts any valid heap, the answer is checked the same way here: `format` reports
 * whether the array is a valid heap and which values it holds, so two different valid heaps of
 * the same values print the same answer.
 */

const S = String;
const list = (a: ReadonlyArray<number>) => `[${a.join(', ')}]`;

/** The heap picture: the array as a tree, the touched slots highlighted. */
function hv(values: ReadonlyArray<number>, highlight: ReadonlyArray<number> = [], output: ReadonlyArray<number> = [], pending: ReadonlyArray<string> = []): Viz {
  return { kind: 'heap', values: [...values], highlight: [...highlight], pending: [...pending], output: [...output] };
}

function swapIn(a: number[], i: number, j: number): void {
  const x = a[i] ?? 0;
  a[i] = a[j] ?? 0;
  a[j] = x;
}

/** Whether every parent is in order with its children: `≤` for a min-heap, `≥` for a max-heap. */
function heapOk(a: ReadonlyArray<number>, kind: 'min' | 'max'): boolean {
  for (let j = 1; j < a.length; j++) {
    const p = a[Math.floor((j - 1) / 2)] ?? 0;
    const c = a[j] ?? 0;
    if (kind === 'min' ? p > c : p < c) return false;
  }
  return true;
}

/** The first parent/child pair out of min-heap order, for a parse error. */
function minHeapError(a: ReadonlyArray<number>): string | null {
  for (let j = 1; j < a.length; j++) {
    const p = Math.floor((j - 1) / 2);
    if ((a[p] ?? 0) > (a[j] ?? 0)) return `This is not a min-heap: index ${S(p)} holds ${S(a[p])}, which is larger than its child ${S(a[j])} at index ${S(j)}.`;
  }
  return null;
}

/** A min-heap built from random values, for the generators (a simple sift-up per value). */
function randomMinHeap(rand: () => number, n: number, hi: number): number[] {
  const h: number[] = [];
  for (let k = 0; k < n; k++) {
    h.push(randInt(rand, -hi, hi));
    let i = h.length - 1;
    while (i > 0 && (h[(i - 1) >> 1] ?? 0) > (h[i] ?? 0)) {
      swapIn(h, i, (i - 1) >> 1);
      i = (i - 1) >> 1;
    }
  }
  return h;
}

function heapList(raw: string | undefined, needMinHeap: boolean): Parsed<number[]> {
  const nums = intList(raw, 'nums', { min: 1, max: 10, lo: -99, hi: 99 });
  if (!nums.ok) return nums;
  if (needMinHeap) {
    const e = minHeapError(nums.input);
    if (e !== null) return err('nums', e);
  }
  return nums;
}

/** Checker-style answer for "any valid heap of these values is correct". */
function verdict(kind: 'min' | 'max') {
  return (o: ReadonlyArray<number>): string => {
    const sorted = [...o].sort((x, y) => x - y);
    return heapOk(o, kind)
      ? `A valid ${kind}-heap. Root: ${S(o[0])}. Values it holds, ascending: ${sorted.join(', ')}.`
      : `Not a valid ${kind}-heap: ${list(o)}.`;
  };
}

// ───────────────────────────── 359. Heapify ─────────────────────────────

interface HeapifyIn {
  readonly nums: number[];
  readonly ind: number;
  readonly val: number;
}

const heapifyBrute: Approach<HeapifyIn, number[]> = {
  key: 'brute',
  name: 'Rebuild the whole heap',
  idea: 'Write the new value in, then forget that only one slot changed: rebuild the entire heap bottom-up, sifting down from every parent. It always works, but it visits every parent, O(n), to fix a problem that lives on one path of length O(log n).',
  listing: `function solve({ nums, ind, val }) {
  const a = nums.slice();
  a[ind] = val;
  for (let s = (a.length >> 1) - 1; s >= 0; s--) {
    let i = s;
    for (;;) {
      const l = 2 * i + 1, r = 2 * i + 2;
      let m = i;
      if (l < a.length && a[l] < a[m]) m = l;
      if (r < a.length && a[r] < a[m]) m = r;
      if (m === i) break;
      [a[m], a[i]] = [a[i], a[m]];
      i = m;
    }
  }
  return a;
}`,
  syntaxLines: [14, 15, 17],
  notes: [
    N(1, 'Declares solve, which repairs a min-heap after one slot changes value.', 'The playground and the tests call solve with the heap, the index and the new value.', 'The input object is destructured into nums, ind and val.', 'Changing nums in place, as the original does, works the same; a copy keeps the input readable.', 'Any priority-queue update such as lowering a task\'s priority.'),
    N(2, 'Makes a working copy of the heap array.', 'The caller\'s array stays as it was, so the playground can show both.', 'slice() with no arguments copies every slot.', 'Editing nums directly saves the copy when the caller does not need it.', 'Defensive copies before changing an array.'),
    N(3, 'Writes the new value into slot ind.', 'That is the change the heap has to absorb.', 'A plain assignment; the order around that slot may now be broken.', 'There is no cheaper way to make the change itself.', 'Updating a key inside a priority queue.'),
    N(4, 'Visits every parent slot, from the last parent back to the root.', 'Rebuilding from the bottom means every subtree below s is already a heap when s is fixed.', 'The last parent is at (n >> 1) − 1; leaves have no children to check.', 'Only the path through ind can be broken, so this loop does far more work than needed.', 'Building a heap from an arbitrary array.'),
    N(5, 'Starts the sift-down at slot s.', 'The value at s may be larger than a child and need to sink.', 'i follows the value as it moves down.', 'Tracking the index rather than the value, because swaps move values.', 'Every sift-down in a binary heap.'),
    N(6, 'Repeats until the value at i is in order with its children.', 'Each pass moves the value down one level at most.', 'The loop ends through the break on line 11.', 'An endless loop with one exit reads more simply than a compound condition.', 'Loops whose exit is decided in the middle.'),
    N(7, 'Computes the indices of the two children of i.', 'The value must be compared with both of them.', 'Left is 2i + 1 and right is 2i + 2; either may be past the end.', 'Computing both first keeps the two comparisons below alike.', 'Any binary tree stored in an array.'),
    N(8, 'Assumes slot i holds the smallest of the three.', 'If neither child is smaller, nothing needs to move.', 'm will end up holding the index of the smallest value.', 'Picking the minimum of three first guarantees the swap is with the smaller child.', 'Choosing the best of a few candidates.'),
    N(9, 'Moves the candidate to the left child if it exists and is smaller.', 'A smaller child must rise above the value at i.', 'The bounds check comes first so a missing child is never read.', 'A strict < means a tie leaves the value where it is, saving a swap.', 'Bounds-checked comparison in array trees.'),
    N(10, 'Moves the candidate to the right child if it beats the current best.', 'Comparing with a[m], not a[i], is what picks the smaller of two children.', 'The same bounds check as the left child.', 'Swapping with the larger child would create a new violation one level down.', 'Sift-down in every binary heap.'),
    N(11, 'Stops when the value at i is no larger than its children.', 'The subtree under s is a heap again.', 'break leaves the inner loop; the outer loop moves to the next parent.', 'Stopping early is what keeps each sift short.', 'Ending a sift in either direction.'),
    N(12, 'Swaps the value at i with its smaller child.', 'The smaller child becomes the parent, fixing this level.', 'Destructuring assignment swaps both slots at once.', 'A temporary variable does the same in three lines.', 'Moving a value along a path in a tree.'),
    N(13, 'Follows the value down to the child\'s slot.', 'It may still be larger than its new children.', 'At most log₂ n moves for one sift.', 'Iteration rather than recursion: the depth is small, but a loop has no call cost.', 'Continuing a sift-down.'),
    N(16, 'Returns the rebuilt heap.', 'Every parent is now no larger than its children.', 'The copy made on line 2 is returned.', 'Returning nothing and changing nums in place is the original contract.', 'The end of a heap repair.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n) for the copy', reason: 'The rebuild sifts down from every one of the n/2 parents; the standard sum over levels makes that O(n), even though only one path was ever out of order.' },
  run({ nums, ind, val }, t) {
    const a = nums.slice();
    const n = a.length;
    const g = (k: number) => a[k] ?? 0;
    t.emit('copy', 2, `Work on a copy of the heap: ${list(a)}.`, hv(a), [['a', [...a]]]);
    a[ind] = val;
    t.emit('set', 3, `Write ${S(val)} into index ${S(ind)}. The order around that slot may now be broken.`, hv(a, [ind]), [['a', [...a]]]);
    for (let s = (n >> 1) - 1; ; s--) {
      t.emit('parent', 4, s >= 0 ? `Rebuild step: sift down from parent slot ${S(s)} (value ${S(g(s))}).` : 'Every parent slot has been sifted: the rebuild is complete.', hv(a, s >= 0 ? [s] : []), [['s', s]]);
      if (s < 0) break;
      let i = s;
      t.emit('start', 5, `Follow the value ${S(g(i))} starting at index ${S(i)}.`, hv(a, [i]), [['i', i]]);
      for (;;) {
        t.emit('loop', 6, `Check the value ${S(g(i))} at index ${S(i)} against its children.`, hv(a, [i]), [['i', i]]);
        const l = 2 * i + 1;
        const r = 2 * i + 2;
        t.emit('children', 7, `Children would be at ${S(l)} and ${S(r)}${l >= n ? ', and neither exists' : r >= n ? ', but only the left exists' : ''}.`, hv(a, [i]), [['l', l], ['r', r]]);
        let m = i;
        t.emit('assume', 8, `Assume ${S(g(i))} at index ${S(i)} is the smallest of the three.`, hv(a, [i]), [['m', m]]);
        const lw = l < n && g(l) < g(m);
        if (lw) m = l;
        t.emit('left', 9, l >= n ? 'There is no left child to compare with.' : lw ? `Left child ${S(g(l))} is smaller: it is the candidate now.` : `Left child ${S(g(l))} is not smaller than ${S(g(m))}.`, hv(a, l < n ? [i, l] : [i]), [['m', m]]);
        const before = m;
        const rw = r < n && g(r) < g(m);
        if (rw) m = r;
        t.emit('right', 10, r >= n ? 'There is no right child to compare with.' : rw ? `Right child ${S(g(r))} is smaller than ${S(g(before))}: it is the candidate now.` : `Right child ${S(g(r))} is not smaller than ${S(g(m))}.`, hv(a, r < n ? [i, r] : [i]), [['m', m]]);
        if (m === i) {
          t.emit('settled', 11, `${S(g(i))} is no larger than its children: this subtree is a heap.`, hv(a, [i]), [['m', m]]);
          break;
        }
        swapIn(a, m, i);
        t.emit('swap', 12, `Swap: ${S(g(i))} rises to index ${S(i)}, ${S(g(m))} sinks to index ${S(m)}.`, hv(a, [i, m]), [['a', [...a]]]);
        i = m;
        t.emit('move', 13, `Keep following ${S(g(i))}, now at index ${S(i)}.`, hv(a, [i]), [['i', i]]);
      }
    }
    t.emit('return', 16, `The repaired heap is ${list(a)}.`, hv(a), [['answer', [...a]]]);
    return a;
  },
};

export const heapify: AlgorithmDef<HeapifyIn, number[]> = {
  id: 'heapify',
  title: 'Heapify: repair a min-heap after one change',
  source: credit(1021, 'Heapify Algorithm', 359, 'heapify-algorithm'),
  family: 'heap',
  catalogueIds: ['t1021'],
  optimalName: 'Sift up, then sift down, from the changed slot',
  approaches: [heapifyBrute],
  fields: [
    { name: 'nums', label: 'Min-heap', hint: 'A valid min-heap as an array (every parent ≤ its children), commas between. Up to 10 numbers.' },
    { name: 'ind', label: 'Index', hint: 'The 0-based slot whose value changes.' },
    { name: 'val', label: 'New value', hint: 'A whole number from -99 to 99.' },
  ],
  limits: '1–10 numbers from -99 to 99 that already form a min-heap; index from 0 to n − 1; new value from -99 to 99. (The original allows up to 10^5 numbers; ten keeps the tree readable.)',
  parse(raw) {
    const nums = heapList(raw['nums'], true);
    if (!nums.ok) return nums;
    const ind = intValue(raw['ind'], 'ind', 0, nums.input.length - 1);
    if (!ind.ok) return ind;
    const val = intValue(raw['val'], 'val', -99, 99);
    if (!val.ok) return val;
    return { ok: true, input: { nums: nums.input, ind: ind.input, val: val.input } };
  },
  listing: `function solve({ nums, ind, val }) {
  const a = nums.slice();
  a[ind] = val;
  let i = ind;
  while (i > 0 && a[(i - 1) >> 1] > a[i]) {
    const p = (i - 1) >> 1;
    [a[p], a[i]] = [a[i], a[p]];
    i = p;
  }
  for (;;) {
    const l = 2 * i + 1, r = 2 * i + 2;
    let m = i;
    if (l < a.length && a[l] < a[m]) m = l;
    if (r < a.length && a[r] < a[m]) m = r;
    if (m === i) break;
    [a[m], a[i]] = [a[i], a[m]];
    i = m;
  }
  return a;
}`,
  syntaxLines: [9, 18, 20],
  notes: [
    N(1, 'Declares solve, which repairs a min-heap after one slot changes value.', 'The playground and the tests call solve with the heap, the index and the new value.', 'The input object is destructured into nums, ind and val.', 'Changing nums in place, as the original does, works the same; a copy keeps the input readable.', 'Any priority-queue update such as lowering a task\'s priority.'),
    N(2, 'Makes a working copy of the heap array.', 'The caller\'s array stays as it was, so the playground can show both.', 'slice() with no arguments copies every slot.', 'Editing nums directly saves the copy when the caller does not need it.', 'Defensive copies before changing an array.'),
    N(3, 'Writes the new value into slot ind.', 'That is the change the heap has to absorb.', 'A plain assignment; the order around that slot may now be broken.', 'There is no cheaper way to make the change itself.', 'The decrease-key and increase-key operations of a priority queue.'),
    N(4, 'Starts at the slot that changed.', 'Only the path through this slot can be out of order: up to the root, or down to a leaf.', 'i follows the new value as it moves.', 'Tracking the index rather than the value, because swaps move values between slots.', 'Every targeted heap repair.'),
    N(5, 'Moves up while the parent is larger than the value at i.', 'A smaller new value may belong above its parent; that is the only violation it can cause upward.', '(i − 1) >> 1 is the parent index; the loop stops at the root or once the order holds.', 'A strict > leaves equal values in place, which saves swaps.', 'Sift-up after an insert or a decrease-key.'),
    N(6, 'Computes the parent\'s index.', 'It is the slot to swap with.', 'Shifting right by one halves and rounds down, like Math.floor((i − 1) / 2).', 'Math.floor reads more plainly and costs the same in practice.', 'Any array-stored binary tree.'),
    N(7, 'Swaps the value with its parent.', 'The smaller value rises, fixing the order at this level.', 'Destructuring assignment swaps both slots at once.', 'A temporary variable does the same in three lines.', 'Moving a value up a tree path.'),
    N(8, 'Continues from the parent\'s slot.', 'The value may still be smaller than its new parent.', 'At most log₂ n moves before reaching the root.', 'Iteration rather than recursion: the depth is small, but a loop has no call cost.', 'Continuing a sift-up.'),
    N(10, 'Repeats until the value at i is in order with its children.', 'A larger new value may belong below its children; if the value moved up, this loop ends at once.', 'The loop ends through the break on line 15.', 'Running sift-down unconditionally avoids a separate up-or-down branch: one of the two loops always does nothing.', 'Loops whose exit is decided in the middle.'),
    N(11, 'Computes the indices of the two children of i.', 'The value must be compared with both of them.', 'Left is 2i + 1 and right is 2i + 2; either may be past the end.', 'Computing both first keeps the two comparisons below alike.', 'Any binary tree stored in an array.'),
    N(12, 'Assumes slot i holds the smallest of the three.', 'If neither child is smaller, nothing needs to move.', 'm will end up holding the index of the smallest value.', 'Picking the minimum of three first guarantees the swap is with the smaller child.', 'Choosing the best of a few candidates.'),
    N(13, 'Moves the candidate to the left child if it exists and is smaller.', 'A smaller child must rise above the value at i.', 'The bounds check comes first so a missing child is never read.', 'A strict < means a tie leaves the value where it is, saving a swap.', 'Bounds-checked comparison in array trees.'),
    N(14, 'Moves the candidate to the right child if it beats the current best.', 'Comparing with a[m], not a[i], is what picks the smaller of two children.', 'The same bounds check as the left child.', 'Swapping with the larger child would create a new violation one level down.', 'Sift-down in every binary heap.'),
    N(15, 'Stops when the value at i is no larger than its children.', 'The whole array is a min-heap again.', 'break leaves the loop.', 'Stopping early is what makes the repair O(log n) at worst.', 'Ending a sift in either direction.'),
    N(16, 'Swaps the value at i with its smaller child.', 'The smaller child becomes the parent, fixing this level.', 'Destructuring assignment swaps both slots at once.', 'A temporary variable does the same in three lines.', 'Moving a value down a tree path.'),
    N(17, 'Follows the value down to the child\'s slot.', 'It may still be larger than its new children.', 'At most log₂ n moves before reaching a leaf.', 'Iteration again, for the same reason as line 8.', 'Continuing a sift-down.'),
    N(19, 'Returns the repaired heap.', 'Every parent is now no larger than its children.', 'The copy made on line 2 is returned.', 'Returning nothing and changing nums in place is the original contract.', 'The end of a heap repair.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(n) for the copy (O(1) in place)', reason: 'The value moves along one path only, up towards the root or down towards a leaf, and a complete tree of n values is about log₂ n levels tall.' },
  run({ nums, ind, val }, t) {
    const a = nums.slice();
    const n = a.length;
    const g = (k: number) => a[k] ?? 0;
    t.emit('copy', 2, `Work on a copy of the heap: ${list(a)}.`, hv(a), [['a', [...a]]]);
    a[ind] = val;
    t.emit('set', 3, `Write ${S(val)} into index ${S(ind)}. The order around that slot may now be broken.`, hv(a, [ind]), [['a', [...a]]]);
    let i = ind;
    t.emit('start', 4, `Start at index ${S(i)}, the slot that changed.`, hv(a, [i]), [['i', i]]);
    for (;;) {
      const p = (i - 1) >> 1;
      if (!(i > 0 && g(p) > g(i))) {
        t.emit('up-stop', 5, i === 0 ? 'Index 0 is the root: nothing above it, so no move up.' : `Parent ${S(g(p))} at index ${S(p)} is not larger than ${S(g(i))}: no move up.`, hv(a, i === 0 ? [0] : [p, i]), [['i', i]]);
        break;
      }
      t.emit('up-compare', 5, `Parent ${S(g(p))} at index ${S(p)} is larger than ${S(g(i))} at ${S(i)}: the value must rise.`, hv(a, [p, i]), [['i', i]]);
      t.emit('parent', 6, `The parent of index ${S(i)} is index ${S(p)}.`, hv(a, [p, i]), [['p', p]]);
      swapIn(a, p, i);
      t.emit('swap-up', 7, `Swap: ${S(g(p))} rises to index ${S(p)}, ${S(g(i))} drops to index ${S(i)}.`, hv(a, [p, i]), [['a', [...a]]]);
      i = p;
      t.emit('move-up', 8, `Continue upward from index ${S(i)}.`, hv(a, [i]), [['i', i]]);
    }
    for (;;) {
      t.emit('loop', 10, `Check the value ${S(g(i))} at index ${S(i)} against its children.`, hv(a, [i]), [['i', i]]);
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      t.emit('children', 11, `Children would be at ${S(l)} and ${S(r)}${l >= n ? ', and neither exists' : r >= n ? ', but only the left exists' : ''}.`, hv(a, [i]), [['l', l], ['r', r]]);
      let m = i;
      t.emit('assume', 12, `Assume ${S(g(i))} at index ${S(i)} is the smallest of the three.`, hv(a, [i]), [['m', m]]);
      const lw = l < n && g(l) < g(m);
      if (lw) m = l;
      t.emit('left', 13, l >= n ? 'There is no left child to compare with.' : lw ? `Left child ${S(g(l))} is smaller: it is the candidate now.` : `Left child ${S(g(l))} is not smaller than ${S(g(m))}.`, hv(a, l < n ? [i, l] : [i]), [['m', m]]);
      const before = m;
      const rw = r < n && g(r) < g(m);
      if (rw) m = r;
      t.emit('right', 14, r >= n ? 'There is no right child to compare with.' : rw ? `Right child ${S(g(r))} is smaller than ${S(g(before))}: it is the candidate now.` : `Right child ${S(g(r))} is not smaller than ${S(g(m))}.`, hv(a, r < n ? [i, r] : [i]), [['m', m]]);
      if (m === i) {
        t.emit('settled', 15, `${S(g(i))} is no larger than its children: the heap order holds everywhere.`, hv(a, [i]), [['m', m]]);
        break;
      }
      swapIn(a, m, i);
      t.emit('swap-down', 16, `Swap: ${S(g(i))} rises to index ${S(i)}, ${S(g(m))} sinks to index ${S(m)}.`, hv(a, [i, m]), [['a', [...a]]]);
      i = m;
      t.emit('move-down', 17, `Keep following ${S(g(i))}, now at index ${S(i)}.`, hv(a, [i]), [['i', i]]);
    }
    t.emit('return', 19, `The repaired heap is ${list(a)}.`, hv(a), [['answer', [...a]]]);
    return a;
  },
  oracle({ nums, ind, val }) {
    // Recursive repair: decide the direction once, then recurse along that one path.
    const a = [...nums];
    a[ind] = val;
    const up = (i: number): boolean => {
      if (i === 0) return false;
      const p = Math.floor((i - 1) / 2);
      if ((a[p] ?? 0) <= (a[i] ?? 0)) return false;
      swapIn(a, p, i);
      up(p);
      return true;
    };
    const down = (i: number): void => {
      let best = i;
      for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && (a[c] ?? 0) < (a[best] ?? 0)) best = c;
      if (best === i) return;
      swapIn(a, best, i);
      down(best);
    };
    if (!up(ind)) down(ind);
    return a;
  },
  format: list,
  teaching: {
    statement: 'You are given an array that forms a min-heap (every parent is no larger than its children), an index and a new value. Put the new value at that index and rearrange the array so it is a min-heap again, touching as little as possible. Return the repaired array.',
    inputFormat: 'A min-heap of 1 to 10 whole numbers, a 0-based index into it, and the new value for that slot.',
    outputFormat: 'The repaired min-heap as an array. Ties between equal children go to the left child, so the answer is unique.',
    intuition: 'Only one slot changed, so only one path can be out of order. A smaller value can only clash with the slots above it; a larger value can only clash with the slots below it. Move it in the one direction that needs fixing.',
    bruteForce: 'Write the value in and rebuild the whole heap bottom-up, sifting down from every parent. Correct, but O(n) for a change that affects one path.',
    optimal: 'Write the value in, sift it up while its parent is larger, then sift it down while a child is smaller. At most one of the two moves anything, so the cost is O(log n).',
    edgeCases: ['A single-value heap: the new value simply replaces it.', 'The new value equals the old one, or stays in order: nothing moves.', 'The changed slot is the root: it can only move down.', 'Equal children: the swap goes to the left one, and either would leave a valid heap.'],
    mistakes: ['Only sifting down, which leaves a smaller new value stuck under a larger parent.', 'Swapping with the larger child while sifting down, which breaks the order one level lower.', 'Reading a child index past the end of the array.'],
    hints: ['If the new value is smaller than before, which neighbours could it now be out of order with?', 'And if the new value is larger than before, which neighbours then?', 'Can both directions need fixing at once?'],
    interview: 'Say first that only one root-to-leaf path through the slot can break, then show both directions on a small tree. This operation is decrease-key / increase-key, the step Dijkstra and schedulers need from a priority queue.',
  },
  examples: [
    { name: 'Smaller value rises', raw: { nums: '2, 6, 4, 9, 7, 5, 8', ind: '4', val: '1' }, why: '1 replaces 7 deep in the tree and climbs past 6 and then 2 to the root.' },
    { name: 'Larger value sinks', raw: { nums: '-3, 0, 5, 2, 1, 7', ind: '0', val: '9' }, why: 'A large value at the root sinks, each time swapping with the smaller child (0, then 1).' },
    { name: 'Equal children', raw: { nums: '-5, -2, -2, 0', ind: '0', val: '4' }, why: 'Both children of the root hold -2: the tie goes to the left one.' },
    { name: 'Nothing to fix', raw: { nums: '1, 3, 3, 8', ind: '2', val: '2' }, why: '2 is still at least its parent 1 and has no children, so nothing moves.' },
    { name: 'Single value', raw: { nums: '5', ind: '0', val: '-4' }, why: 'The smallest heap: the root is replaced and there is nowhere to move.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const h = randomMinHeap(rand, n, rand() < 0.3 ? 5 : 60);
    const ind = randInt(rand, 0, n - 1);
    const r = rand();
    const val = r < 0.15 ? (h[ind] ?? 0) : randInt(rand, -99, 99);
    return { nums: h.join(', '), ind: S(ind), val: S(val) };
  },
};

// ─────────────── Shared: a traced sift-down (listing lines L … L + 7) ───────────────

/**
 * Mirrors the eight-line sift-down block used by several listings below:
 * L `for (;;) {`, L+1 children, L+2 `let m = i`, L+3 left test, L+4 right test,
 * L+5 `if (m === i) break`, L+6 swap, L+7 `i = m`. Only slots below `size` belong to the heap.
 */
function siftDownTraced(a: number[], start: number, size: number, kind: 'min' | 'max', L: number, t: Tracer, pic: (hl: number[]) => Viz, name = 'a'): void {
  const g = (k: number) => a[k] ?? 0;
  const beats = (x: number, y: number) => (kind === 'min' ? x < y : x > y);
  const word = kind === 'min' ? 'smaller' : 'larger';
  const most = kind === 'min' ? 'smallest' : 'largest';
  let i = start;
  for (;;) {
    t.emit('loop', L, `Check the value ${S(g(i))} at index ${S(i)} against its children.`, pic([i]), [['i', i]]);
    const l = 2 * i + 1;
    const r = 2 * i + 2;
    t.emit('children', L + 1, `Children would be at ${S(l)} and ${S(r)}${l >= size ? ', and neither is in the heap' : r >= size ? ', but only the left is in the heap' : ''}.`, pic([i]), [['l', l], ['r', r]]);
    let m = i;
    t.emit('assume', L + 2, `Assume ${S(g(i))} at index ${S(i)} is the ${most} of the three.`, pic([i]), [['m', m]]);
    const lw = l < size && beats(g(l), g(m));
    if (lw) m = l;
    t.emit('left', L + 3, l >= size ? 'There is no left child to compare with.' : lw ? `Left child ${S(g(l))} is ${word}: it is the candidate now.` : `Left child ${S(g(l))} is not ${word} than ${S(g(m))}.`, pic(l < size ? [i, l] : [i]), [['m', m]]);
    const before = m;
    const rw = r < size && beats(g(r), g(m));
    if (rw) m = r;
    t.emit('right', L + 4, r >= size ? 'There is no right child to compare with.' : rw ? `Right child ${S(g(r))} is ${word} than ${S(g(before))}: it is the candidate now.` : `Right child ${S(g(r))} is not ${word} than ${S(g(m))}.`, pic(r < size ? [i, r] : [i]), [['m', m]]);
    if (m === i) {
      t.emit('settled', L + 5, `${S(g(i))} is in order with its children: this subtree is a ${kind}-heap.`, pic([i]), [['m', m]]);
      return;
    }
    swapIn(a, m, i);
    t.emit('swap', L + 6, `Swap: ${S(g(i))} rises to index ${S(i)}, ${S(g(m))} sinks to index ${S(m)}.`, pic([i, m]), [[name, [...a]]]);
    i = m;
    t.emit('move', L + 7, `Keep following ${S(g(i))}, now at index ${S(i)}.`, pic([i]), [['i', i]]);
  }
}

/** Line notes for the same eight-line block. */
function siftDownNotes(L: number, kind: 'min' | 'max', breakWhat: string, name = 'a') {
  const smaller = kind === 'min' ? 'smaller' : 'larger';
  const larger = kind === 'min' ? 'larger' : 'smaller';
  const smallest = kind === 'min' ? 'smallest' : 'largest';
  const op = kind === 'min' ? '<' : '>';
  return [
    N(L, 'Repeats until the value at i is in order with its children.', 'Each pass moves the value down one level at most.', `The loop ends through the break on line ${S(L + 5)}.`, 'An endless loop with one exit reads more simply than a compound condition.', 'Loops whose exit is decided in the middle.'),
    N(L + 1, 'Computes the indices of the two children of i.', 'The value must be compared with both of them.', 'Left is 2i + 1 and right is 2i + 2; either may be outside the heap.', 'Computing both first keeps the two comparisons below alike.', 'Any binary tree stored in an array.'),
    N(L + 2, `Assumes slot i holds the ${smallest} of the three.`, 'If neither child beats it, nothing needs to move.', `m will end up holding the index of the ${smallest} value.`, `Picking the ${smallest} of three first guarantees the swap is with the right child.`, 'Choosing the best of a few candidates.'),
    N(L + 3, `Moves the candidate to the left child if it exists and is ${smaller}.`, `A ${smaller} child must rise above the value at i.`, 'The bounds check comes first so a missing child is never read.', `A strict ${op} means a tie leaves the value where it is, saving a swap.`, 'Bounds-checked comparison in array trees.'),
    N(L + 4, 'Moves the candidate to the right child if it beats the current best.', `Comparing with ${name}[m], not ${name}[i], is what picks the ${smaller} of two children.`, 'The same bounds check as the left child.', `Swapping with the ${larger} child would create a new violation one level down.`, 'Sift-down in every binary heap.'),
    N(L + 5, `Stops when the value at i is no ${larger} than its children.`, breakWhat, 'break leaves the inner loop.', 'Stopping early is what keeps each sift short.', 'Ending a sift in either direction.'),
    N(L + 6, `Swaps the value at i with its ${smaller} child.`, `The ${smaller} child becomes the parent, fixing this level.`, 'Destructuring assignment swaps both slots at once.', 'A temporary variable does the same in three lines.', 'Moving a value down a tree path.'),
    N(L + 7, 'Follows the value down to the child\'s slot.', 'It may still be out of order with its new children.', 'At most log₂ n moves for one sift.', 'Iteration rather than recursion: the depth is small, but a loop has no call cost.', 'Continuing a sift-down.'),
  ];
}

// ───────────────────────── 360. Build heap from an array ─────────────────────────

interface NumsIn {
  readonly nums: number[];
}

const numsInput = {
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -99 to 99, commas between. Up to 10.' }],
  limits: '1–10 numbers, each from -99 to 99. (The original allows up to 10^5; ten keeps the tree readable.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<NumsIn> {
    const nums = heapList(raw['nums'], false);
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
};

function genNums(rand: () => number): Record<string, string> {
  const n = randInt(rand, 1, 10);
  const hi = rand() < 0.35 ? 4 : 99;
  const vals = Array.from({ length: n }, () => randInt(rand, -hi, hi));
  const r = rand();
  if (r < 0.15) vals.sort((x, y) => x - y);
  else if (r < 0.3) vals.sort((x, y) => y - x);
  return { nums: vals.join(', ') };
}

const buildBrute: Approach<NumsIn, number[]> = {
  key: 'brute',
  name: 'Insert the values one at a time',
  idea: 'Start with an empty heap and push each value: append it at the end and sift it up past any larger parent. Each push can climb the full height of the tree, so n pushes cost O(n log n).',
  listing: `function solve({ nums }) {
  const h = [];
  for (const x of nums) {
    h.push(x);
    let i = h.length - 1;
    while (i > 0 && h[(i - 1) >> 1] > h[i]) {
      const p = (i - 1) >> 1;
      [h[p], h[i]] = [h[i], h[p]];
      i = p;
    }
  }
  return h;
}`,
  syntaxLines: [10, 11, 13],
  notes: [
    N(1, 'Declares solve, which turns a list of numbers into a min-heap.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so the list is called nums.', 'The original rearranges nums in place; building a new array is the plain way.', 'Loading a priority queue with a batch of values.'),
    N(2, 'Creates the heap array, empty at first.', 'Values are added to it one by one, keeping it a heap after every push.', 'An array literal that grows at the end.', 'Rearranging nums itself avoids the second array (the optimal approach does).', 'Any heap built from a stream of values.'),
    N(3, 'Takes the values in the order they were given.', 'Every value must end up in the heap.', 'for...of reads each value once.', 'The order does not matter for correctness, only for which valid heap comes out.', 'Feeding values into a structure one at a time.'),
    N(4, 'Appends the value in the first free slot.', 'That keeps the tree complete: every level full except the last, filled from the left.', 'push adds it at index h.length − 1.', 'Inserting it in sorted position instead would cost O(n) per value.', 'The first half of every heap insert.'),
    N(5, 'Starts at the new value\'s slot.', 'Only the path from here to the root can be out of order.', 'i is the last index of the heap.', 'Tracking the index rather than the value, because swaps move values.', 'Sift-up after every heap insert.'),
    N(6, 'Moves up while the parent is larger.', 'A min-heap needs every parent no larger than its children.', '(i − 1) >> 1 is the parent index; the loop stops at the root or once the order holds.', 'A strict > leaves equal values in place, which saves swaps.', 'Restoring order after an insert.'),
    N(7, 'Computes the parent\'s index.', 'It is the slot to swap with.', 'Shifting right by one halves and rounds down.', 'Math.floor((i − 1) / 2) reads more plainly and costs the same.', 'Any array-stored binary tree.'),
    N(8, 'Swaps the value with its parent.', 'The smaller value rises, fixing the order at this level.', 'Destructuring assignment swaps both slots at once.', 'A temporary variable does the same in three lines.', 'Moving a value up a tree path.'),
    N(9, 'Continues from the parent\'s slot.', 'The value may still be smaller than its new parent.', 'At most log₂ n moves before reaching the root.', 'Iteration rather than recursion: the depth is small either way.', 'Continuing a sift-up.'),
    N(12, 'Returns the finished heap.', 'Every value is in and every parent is no larger than its children.', 'The array h is returned.', 'Returning nothing and changing nums in place is the original contract.', 'The end of building a heap.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each of the n pushes may climb the whole height of the tree, about log₂ n levels; the heap is a second array of n values.' },
  run({ nums }, t) {
    const h: number[] = [];
    const g = (k: number) => h[k] ?? 0;
    let k = 0;
    const pic = (hl: number[]) => hv(h, hl, [], nums.slice(k + 1).map(S));
    t.emit('empty', 2, 'Start with an empty heap; the values waiting to go in are listed beside it.', hv(h, [], [], nums.map(S)), [['h', []]]);
    for (k = 0; k < nums.length; k++) {
      const x = nums[k] ?? 0;
      t.emit('next', 3, `Next value to insert: ${S(x)}.`, hv(h, [], [], nums.slice(k).map(S)), [['x', x]]);
      h.push(x);
      t.emit('append', 4, `Put ${S(x)} in the first free slot, index ${S(h.length - 1)}.`, pic([h.length - 1]), [['h', [...h]]]);
      let i = h.length - 1;
      t.emit('start', 5, `Start sifting up from index ${S(i)}.`, pic([i]), [['i', i]]);
      for (;;) {
        const p = (i - 1) >> 1;
        if (!(i > 0 && g(p) > g(i))) {
          t.emit('up-stop', 6, i === 0 ? `${S(g(i))} is at the root: nothing above it.` : `Parent ${S(g(p))} at index ${S(p)} is not larger than ${S(g(i))}: it stays.`, pic(i === 0 ? [0] : [p, i]), [['i', i]]);
          break;
        }
        t.emit('up-compare', 6, `Parent ${S(g(p))} at index ${S(p)} is larger than ${S(g(i))}: the order is broken.`, pic([p, i]), [['i', i]]);
        t.emit('parent', 7, `The parent of index ${S(i)} is index ${S(p)}.`, pic([p, i]), [['p', p]]);
        swapIn(h, p, i);
        t.emit('swap', 8, `Swap: ${S(g(p))} rises to index ${S(p)}.`, pic([p, i]), [['h', [...h]]]);
        i = p;
        t.emit('move', 9, `Continue upward from index ${S(i)}.`, pic([i]), [['i', i]]);
      }
    }
    t.emit('return', 12, `Every value is in: the heap is ${list(h)}.`, hv(h), [['answer', [...h]]]);
    return h;
  },
};

export const buildHeap: AlgorithmDef<NumsIn, number[]> = {
  id: 'build-heap',
  title: 'Build a min-heap from an array',
  source: credit(960, 'Build heap from a given Array', 360, 'build-heap-from-a-given-array'),
  family: 'heap',
  catalogueIds: ['t0960'],
  optimalName: 'Bottom-up heapify',
  approaches: [buildBrute],
  ...numsInput,
  listing: `function solve({ nums }) {
  const a = nums.slice();
  for (let s = (a.length >> 1) - 1; s >= 0; s--) {
    let i = s;
    for (;;) {
      const l = 2 * i + 1, r = 2 * i + 2;
      let m = i;
      if (l < a.length && a[l] < a[m]) m = l;
      if (r < a.length && a[r] < a[m]) m = r;
      if (m === i) break;
      [a[m], a[i]] = [a[i], a[m]];
      i = m;
    }
  }
  return a;
}`,
  syntaxLines: [13, 14, 16],
  notes: [
    N(1, 'Declares solve, which turns a list of numbers into a min-heap.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so the list is called nums.', 'The original rearranges nums in place; a copy keeps the input readable.', 'Loading a priority queue with a batch of values.'),
    N(2, 'Makes a working copy of the numbers.', 'The copy is rearranged into a heap where it stands; no second heap is built.', 'slice() with no arguments copies every slot.', 'Working on nums directly saves the copy when the caller does not need it.', 'Defensive copies before changing an array.'),
    N(3, 'Visits every parent slot, from the last parent back to the root.', 'Leaves are already one-value heaps; going backwards means both subtrees of s are heaps before s is fixed.', 'The last parent is at (n >> 1) − 1, so half the slots are skipped as leaves.', 'Going forwards would fix a parent before its subtrees, and the result would not be a heap.', 'Building a heap, and the first phase of heap sort.'),
    N(4, 'Starts the sift-down at slot s.', 'The value at s may be larger than a child and need to sink.', 'i follows the value as it moves down.', 'Tracking the index rather than the value, because swaps move values.', 'Every sift-down in a binary heap.'),
    ...siftDownNotes(5, 'min', 'The subtree under s is a heap; the outer loop moves on to the next parent.'),
    N(15, 'Returns the finished heap.', 'Every parent slot has been sifted, so every parent is no larger than its children.', 'The rearranged copy is returned.', 'Returning nothing and changing nums in place is the original contract.', 'The end of building a heap.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n) for the copy (O(1) in place)', reason: 'Half the slots are leaves and are never sifted; a slot h levels above the bottom sifts at most h levels, and the sum over all levels is below 2n.' },
  run({ nums }, t) {
    const a = nums.slice();
    const n = a.length;
    const pic = (hl: number[]) => hv(a, hl);
    t.emit('copy', 2, `Work on a copy of the numbers: ${list(a)}.`, hv(a), [['a', [...a]]]);
    for (let s = (n >> 1) - 1; ; s--) {
      t.emit('parent', 3, s >= 0 ? `Sift down from parent slot ${S(s)} (value ${S(a[s])}). Everything below it is already a heap.` : 'Every parent slot has been sifted, down to the root.', hv(a, s >= 0 ? [s] : []), [['s', s]]);
      if (s < 0) break;
      t.emit('start', 4, `Follow the value ${S(a[s])} starting at index ${S(s)}.`, pic([s]), [['i', s]]);
      siftDownTraced(a, s, n, 'min', 5, t, pic);
    }
    t.emit('return', 15, `The array is now a min-heap: ${list(a)}.`, hv(a), [['answer', [...a]]]);
    return a;
  },
  oracle({ nums }) {
    // A list sorted ascending is always a min-heap: each parent comes before its children.
    return [...nums].sort((x, y) => x - y);
  },
  format: verdict('min'),
  teaching: {
    statement: 'Rearrange a list of whole numbers so it forms a min-heap: read as a complete binary tree (children of index i at 2i + 1 and 2i + 2), every parent must be no larger than its children. Many arrangements qualify; any of them is a correct answer.',
    inputFormat: 'A list of 1 to 10 whole numbers, each from -99 to 99.',
    outputFormat: 'The rearranged array. Odyssey checks it the way the original\'s judge does: it must be a valid min-heap holding exactly the given values. The answer line reports that check, the root and the values.',
    intuition: 'Leaves are already tiny heaps. Work backwards from the last parent: when a parent is reached, both of its subtrees are heaps, so sinking the parent\'s value into place makes its whole subtree a heap.',
    bruteForce: 'Insert the values one by one into an empty heap, sifting each up. O(n log n). Sorting the list also gives a valid min-heap in O(n log n).',
    optimal: 'Bottom-up heapify: sift down from every parent, last to first. Most slots sit near the bottom and sink only a level or two, so the total is O(n).',
    edgeCases: ['A single number is already a heap.', 'A list that is already a heap is left unchanged by the bottom-up build.', 'Duplicates: equal parent and child are allowed, and no swap is made for a tie.', 'Negative numbers order like any others.'],
    mistakes: ['Looping from the root downwards, which fixes a parent before its subtrees are heaps.', 'Sifting up from every slot and calling it O(n): that is the O(n log n) insertion build.', 'Starting the loop at n − 1 and wasting work on leaves (correct, just slower).'],
    hints: ['Which slots are already heaps on their own?', 'If both subtrees of a slot are heaps, what does one sift-down do?', 'Why do most sift-downs stay short?'],
    interview: 'Give both builds and their costs, then sketch why bottom-up is O(n): about n/4 nodes sink 1 level, n/8 sink 2, and so on. Mention that heap sort and heapq.heapify both use it.',
  },
  examples: [
    { name: 'Mixed values', raw: { nums: '9, 4, 7, 1, -2, 6, 5' }, why: 'Several parents must sink, and 9 at the root sinks two levels.' },
    { name: 'Descending', raw: { nums: '8, 6, 5, 3' }, why: 'Every parent starts larger than its children: the most swaps for its size.' },
    { name: 'Already a heap', raw: { nums: '-1, 2, 3' }, why: 'No parent needs to move in the bottom-up build.' },
    { name: 'Duplicates', raw: { nums: '3, 3, 1, 3' }, why: 'Equal values are never swapped; only 1 rises.' },
    { name: 'Single', raw: { nums: '4' }, why: 'One value has no parent slots to sift.' },
  ],
  generate: genNums,
};

// ───────────────────────────── 362. Max-heap ─────────────────────────────

type Op = { readonly type: 'push'; readonly value: number } | { readonly type: 'pop' };

interface OpsIn {
  readonly ops: Op[];
}

const MAX_OPS = 14;
const opText = (o: Op) => (o.type === 'push' ? `push ${S(o.value)}` : 'pop');

function parseOps(raw: string | undefined): Parsed<Op[]> {
  const parts = (raw ?? '')
    .split(/[\n,]+/)
    .map((p) => p.trim().toLowerCase())
    .filter((p) => p.length > 0);
  if (parts.length === 0) return err('ops', 'Enter at least one operation, for example "push 4, push 9, pop".');
  if (parts.length > MAX_OPS) return err('ops', `${S(parts.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const ops: Op[] = [];
  for (const p of parts) {
    if (p === 'pop') {
      ops.push({ type: 'pop' });
      continue;
    }
    const m = /^push\s+(\d+)$/.exec(p);
    if (m === null) return err('ops', `"${p}" is neither "push <number>" nor "pop".`);
    const value = Number(m[1]);
    if (value > 99) return err('ops', `${S(value)} is over 99.`);
    ops.push({ type: 'push', value });
  }
  return { ok: true, input: ops };
}

const maxBrute: Approach<OpsIn, number[]> = {
  key: 'brute',
  name: 'Unsorted list, scan for the maximum',
  idea: 'Keep the values in a plain list in arrival order. A push just appends, but every pop scans the whole list for the largest value and then removes it, so a pop costs O(n) instead of O(log n).',
  listing: `function solve({ ops }) {
  const bag = [], out = [];
  for (const op of ops) {
    if (op.type === 'push') {
      bag.push(op.value);
    } else if (bag.length === 0) {
      out.push(-1);
    } else {
      let m = 0;
      for (let k = 1; k < bag.length; k++) {
        if (bag[k] > bag[m]) m = k;
      }
      out.push(bag[m]);
      bag.splice(m, 1);
    }
  }
  return out;
}`,
  syntaxLines: [8, 12, 15, 16, 18],
  notes: [
    N(1, 'Declares solve, which replays the push and pop operations on a max-heap.', 'A data structure is tested by the sequence of operations run on it.', 'Each op is either a push with a value or a pop.', 'One function over an operation list instead of a class, so the playground can call it.', 'Testing any data structure by replaying a log.'),
    N(2, 'Creates bag, an unsorted list of the values present, and the list of results.', 'The plainest possible store: values sit in the order they arrived.', 'Two empty array literals.', 'A heap or a sorted list would make finding the maximum cheaper.', 'A first, obviously correct version of a priority queue.'),
    N(3, 'Applies the operations in order.', 'Each pop depends on everything pushed and popped before it.', 'for...of reads each operation once.', 'An index loop works too; the index is never needed here.', 'Replaying a log of operations.'),
    N(4, 'Chooses the push path.', 'A push only has to store the value somewhere.', 'Checks the operation\'s type field.', 'Separate methods on a class would replace this branch.', 'Dispatching on an operation kind.'),
    N(5, 'Appends the value to the end of bag.', 'Order inside bag does not matter, so the cheapest place is the end.', 'push adds one slot at the end, which is O(1).', 'Keeping bag sorted would make pops cheap but pushes O(n).', 'Cheap inserts when reads can afford a scan.'),
    N(6, 'Handles a pop on an empty bag.', 'There is no maximum to remove.', 'Checked before any scan, so bag[0] is never read when empty.', 'Recording -1 rather than throwing; pushed values are never negative here.', 'Every pop or peek needs an empty check.'),
    N(7, 'Records -1 for the empty pop.', 'The results list needs one entry per pop.', 'bag is left unchanged by this branch.', 'A sentinel value; null would be another reasonable choice.', 'Reporting "nothing" in a list of results.'),
    N(9, 'Guesses that the maximum is at index 0.', 'The scan below corrects the guess.', 'm holds an index, so the value can be removed afterwards.', 'Holding the index rather than the value avoids a second search.', 'Running maximum by index.'),
    N(10, 'Scans every other value in bag.', 'Without any order, any slot may hold the maximum.', 'k runs from 1 to the end: this is the O(n) cost of every pop.', 'A max-heap keeps the maximum at index 0 and avoids this scan.', 'Linear search for a maximum.'),
    N(11, 'Moves m to k when bag[k] is larger.', 'It beats the best seen so far.', 'A strict > keeps the first of equal values.', 'Either equal value would give the same answer.', 'Running maximum.'),
    N(13, 'Records the maximum as this pop\'s answer.', 'A max-heap pop reports the largest value present.', 'bag[m] is read before it is removed.', 'Nothing simpler: the scan already found it.', 'Reporting the result of a pop.'),
    N(14, 'Removes the maximum from bag.', 'It must not be found again by a later pop.', 'splice(m, 1) removes one slot and shifts the rest left, another O(n).', 'Swapping it with the last value and popping avoids the shift.', 'Removing from the middle of a list.'),
    N(17, 'Returns the values the pops removed, in order.', 'They are the observable behaviour of the structure.', 'Pushes produce no output; each pop produced one entry.', 'Returning the list rather than printing, so it can be checked.', 'Any operation-replay test.'),
  ],
  complexity: { time: 'O(1) per push, O(n) per pop', space: 'O(n)', reason: 'A push appends; a pop scans all n values for the maximum and splice shifts the slots after it. bag holds every value present.' },
  run({ ops }, t) {
    const bag: number[] = [];
    const out: number[] = [];
    const g = (k: number) => bag[k] ?? 0;
    t.emit('start', 2, 'bag starts empty; it will hold the values in arrival order, unsorted.', arrayViz(bag), [['bag', []], ['out', []]]);
    for (const op of ops) {
      t.emit('op', 3, `Next operation: ${opText(op)}.`, arrayViz(bag), [['op', opText(op)]]);
      if (op.type === 'push') {
        t.emit('is-push', 4, `It is a push of ${S(op.value)}.`, arrayViz(bag), [['op', opText(op)]]);
        bag.push(op.value);
        t.emit('append', 5, `Append ${S(op.value)} at the end of bag.`, arrayViz(bag, { highlight: [bag.length - 1] }), [['bag', [...bag]]]);
      } else if (bag.length === 0) {
        t.emit('pop-empty', 6, 'It is a pop, and bag is empty.', arrayViz(bag), [['bag', []]]);
        out.push(-1);
        t.emit('none', 7, 'Nothing to remove: record -1.', arrayViz(bag), [['out', [...out]]]);
      } else {
        t.emit('pop', 6, 'It is a pop, and bag is not empty.', arrayViz(bag), [['bag', [...bag]]]);
        let m = 0;
        t.emit('guess', 9, `Guess the maximum is ${S(g(0))} at index 0.`, arrayViz(bag, { marks: { m }, highlight: [0] }), [['m', m]]);
        for (let k = 1; k < bag.length; k++) {
          t.emit('scan', 10, `Look at ${S(g(k))} at index ${S(k)}.`, arrayViz(bag, { marks: { m, k }, highlight: [k] }), [['k', k]]);
          const larger = g(k) > g(m);
          if (larger) m = k;
          t.emit('compare', 11, larger ? `${S(g(k))} is larger: the maximum is now at index ${S(k)}.` : `${S(g(k))} is not larger than ${S(g(m))}.`, arrayViz(bag, { marks: { m, k }, highlight: [k, m] }), [['m', m]]);
        }
        out.push(g(m));
        t.emit('take', 13, `The largest value is ${S(g(m))}: record it.`, arrayViz(bag, { marks: { m }, highlight: [m] }), [['out', [...out]]]);
        bag.splice(m, 1);
        t.emit('remove', 14, 'Remove it from bag; the values after it shift left.', arrayViz(bag), [['bag', [...bag]]]);
      }
    }
    t.emit('done', 17, `All operations done. Values removed, in order: [${out.join(', ')}].`, arrayViz(bag), [['answer', [...out]]]);
    return out;
  },
};

export const maxHeap: AlgorithmDef<OpsIn, number[]> = {
  id: 'max-heap',
  title: 'Implement a max-heap',
  source: credit(158, 'Implement Max Heap', 362, 'implement-max-heap'),
  family: 'heap',
  catalogueIds: ['t0158'],
  optimalName: 'Binary heap in an array (sift up, sift down)',
  approaches: [maxBrute],
  fields: [{ name: 'ops', label: 'Operations', hint: '"push <number>" or "pop", separated by commas or new lines. Up to 14.', multiline: true }],
  limits: `1–${S(MAX_OPS)} operations; pushed values from 0 to 99. (The original also asks for size, isEmpty and changeKey; push and pop carry the heap logic.)`,
  parse(raw) {
    const ops = parseOps(raw['ops']);
    return ops.ok ? { ok: true, input: { ops: ops.input } } : ops;
  },
  listing: `function solve({ ops }) {
  const heap = [], out = [];
  for (const op of ops) {
    if (op.type === 'push') {
      heap.push(op.value);
      let i = heap.length - 1;
      while (i > 0 && heap[(i - 1) >> 1] < heap[i]) {
        const p = (i - 1) >> 1;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    } else if (heap.length === 0) {
      out.push(-1);
    } else {
      out.push(heap[0]);
      const last = heap.pop();
      if (heap.length > 0) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1, r = 2 * i + 2;
          let m = i;
          if (l < heap.length && heap[l] > heap[m]) m = l;
          if (r < heap.length && heap[r] > heap[m]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
    }
  }
  return out;
}`,
  syntaxLines: [11, 14, 28, 29, 30, 31, 33],
  notes: [
    N(1, 'Declares solve, which replays the push and pop operations on a max-heap.', 'A data structure is tested by the sequence of operations run on it.', 'Each op is either a push with a value or a pop.', 'One function over an operation list instead of a class; the bodies are what the class methods would hold.', 'Testing any data structure by replaying a log.'),
    N(2, 'Creates the heap array and the list of removed values.', 'A complete binary tree packs into an array with no gaps and no pointers.', 'Children of index i sit at 2i + 1 and 2i + 2; its parent at (i − 1) >> 1.', 'An array instead of node objects: no wasted memory, and parents are found by arithmetic.', 'Priority queues where the largest item is served first.'),
    N(3, 'Applies the operations in order.', 'Each pop depends on everything pushed and popped before it.', 'for...of reads each operation once.', 'An index loop works too; the index is never needed here.', 'Replaying a log of operations.'),
    N(4, 'Chooses the push path.', 'Push and pop repair the heap in opposite directions.', 'Checks the operation\'s type field.', 'Separate methods on a class would replace this branch.', 'Dispatching on an operation kind.'),
    N(5, 'Places the new value in the first free slot.', 'That keeps the tree complete: every level full except the last, filled from the left.', 'push appends it; the order with its parent may now be broken.', 'Appending then repairing upward is O(log n); a sorted insert would be O(n).', 'The first half of every heap insert.'),
    N(6, 'Starts at the new value\'s slot.', 'Only the path from here to the root can be out of order.', 'i is the last index of the heap.', 'Tracking the index rather than the value, because swaps move values.', 'Sift-up after every heap insert.'),
    N(7, 'Moves up while the parent is smaller.', 'A max-heap needs every parent no smaller than its children.', '(i − 1) >> 1 is the parent index; the loop stops at the root or once the order holds.', 'A strict < leaves equal values in place, which saves swaps.', 'Restoring order after an insert.'),
    N(8, 'Computes the parent\'s index.', 'It is the slot to swap with.', 'Shifting right by one halves and rounds down.', 'Math.floor((i − 1) / 2) reads more plainly and costs the same.', 'Any array-stored binary tree.'),
    N(9, 'Swaps the value with its parent.', 'The larger value rises, fixing the order at this level.', 'Destructuring assignment swaps both slots at once.', 'A temporary variable does the same in three lines.', 'Moving a value up a tree path.'),
    N(10, 'Continues from the parent\'s slot.', 'The value may still be larger than its new parent.', 'At most log₂ n moves before reaching the root.', 'Iteration rather than recursion: the depth is small either way.', 'Continuing a sift-up.'),
    N(12, 'Handles a pop on an empty heap.', 'There is no maximum to remove, and heap[0] would be undefined.', 'Checked before any work is done.', 'Recording -1 rather than throwing; pushed values are never negative here.', 'Every pop or peek needs an empty check.'),
    N(13, 'Records -1 for the empty pop.', 'The results list needs one entry per pop.', 'The heap is left unchanged by this branch.', 'A sentinel value; null would be another reasonable choice.', 'Reporting "nothing" in a list of results.'),
    N(15, 'Records the root as the removed value.', 'In a max-heap the root is always the largest value present.', 'Reading index 0 is O(1).', 'This one-read maximum is the whole reason to keep a heap.', 'Every peek and pop of a max-heap.'),
    N(16, 'Removes the last slot and keeps its value.', 'Removing the last slot is the only removal that keeps the tree complete.', 'pop shortens the array by one.', 'Shifting the whole array left instead would cost O(n).', 'The first half of every heap removal.'),
    N(17, 'Checks whether anything is left in the heap.', 'If the heap held one value, there is no root to refill.', 'Skips the sift-down when the heap is empty.', 'Writing into an empty array would add a slot back by mistake.', 'The one-element edge case of a heap pop.'),
    N(18, 'Puts the last value at the root.', 'The root slot is free and the shape must stay complete.', 'That value is usually small, so the order is broken at the top.', 'Moving the last value up plus a sift-down is the standard O(log n) removal.', 'The second half of every heap pop.'),
    N(19, 'Starts the sift-down at the root.', 'The only possible violation is between the root and its children.', 'i follows the moved value down.', 'Tracking the index rather than the value, because swaps move values.', 'Sift-down after every heap pop.'),
    ...siftDownNotes(20, 'max', 'The order now holds everywhere, so the pop is complete.', 'heap'),
    N(32, 'Returns the values the pops removed, in order.', 'They are the observable behaviour of the heap.', 'Pushes produce no output; each pop produced one value or -1.', 'Returning the list rather than printing, so it can be checked.', 'Any operation-replay test.'),
  ],
  complexity: { time: 'O(log n) per push or pop', space: 'O(n)', reason: 'Sift-up and sift-down each walk one root-to-leaf path, and a complete tree of n values is about log₂ n levels tall. The array holds the n values.' },
  run({ ops }, t) {
    const heap: number[] = [];
    const out: number[] = [];
    const g = (k: number) => heap[k] ?? 0;
    let k = 0;
    const pic = (hl: number[] = []): Viz => hv(heap, hl, out, ops.slice(k + 1).map(opText));
    t.emit('start', 2, 'An empty max-heap, stored as an array: index i has children at 2i + 1 and 2i + 2.', hv(heap, [], out, ops.map(opText)), [['heap', []]]);
    for (k = 0; k < ops.length; k++) {
      const op = ops[k];
      if (op === undefined) break;
      t.emit('op', 3, `Next operation: ${opText(op)}.`, pic(), [['op', opText(op)]]);
      if (op.type === 'push') {
        t.emit('is-push', 4, `It is a push of ${S(op.value)}.`, pic(), [['op', opText(op)]]);
        heap.push(op.value);
        t.emit('append', 5, `Put ${S(op.value)} in the first free slot, index ${S(heap.length - 1)}. It may be larger than its parent.`, pic([heap.length - 1]), [['heap', [...heap]]]);
        let i = heap.length - 1;
        t.emit('sift-up', 6, `Start sifting up from index ${S(i)}.`, pic([i]), [['i', i]]);
        for (;;) {
          const p = (i - 1) >> 1;
          if (!(i > 0 && g(p) < g(i))) {
            t.emit('up-stop', 7, i === 0 ? `${S(g(i))} reached the root: nothing above it.` : `Parent ${S(g(p))} at index ${S(p)} is not smaller than ${S(g(i))}: the order holds.`, pic(i === 0 ? [0] : [p, i]), [['i', i]]);
            break;
          }
          t.emit('up-compare', 7, `Parent ${S(g(p))} at index ${S(p)} is smaller than ${S(g(i))}: the order is broken here.`, pic([p, i]), [['i', i]]);
          t.emit('parent', 8, `The parent of index ${S(i)} is index ${S(p)}.`, pic([p, i]), [['p', p]]);
          swapIn(heap, p, i);
          t.emit('swap-up', 9, `Swap: ${S(g(p))} rises to index ${S(p)}.`, pic([p, i]), [['heap', [...heap]]]);
          i = p;
          t.emit('move-up', 10, `Continue upward from index ${S(i)}.`, pic([i]), [['i', i]]);
        }
      } else if (heap.length === 0) {
        t.emit('pop-empty', 12, 'It is a pop, and the heap is empty.', pic(), [['heap', []]]);
        out.push(-1);
        t.emit('none', 13, 'Nothing to remove: record -1.', pic(), [['out', [...out]]]);
      } else {
        t.emit('pop', 12, 'It is a pop, and the heap is not empty.', pic([0]), [['heap', [...heap]]]);
        out.push(g(0));
        t.emit('take-max', 15, `The largest value is always at the root: record ${S(g(0))}.`, pic([0]), [['out', [...out]]]);
        const last = heap.pop() ?? 0;
        t.emit('take-last', 16, `Remove the last slot (${S(last)}); it is the one slot that can go without changing the shape.`, pic(), [['last', last]]);
        if (heap.length > 0) {
          t.emit('refill', 17, 'The heap is not empty, so the root slot needs refilling.', pic(), [['last', last]]);
          heap[0] = last;
          t.emit('place', 18, `Put ${S(last)} at the root. It is probably too small for it.`, pic([0]), [['heap', [...heap]]]);
          t.emit('sift-down', 19, 'Start sifting down from the root.', pic([0]), [['i', 0]]);
          siftDownTraced(heap, 0, heap.length, 'max', 20, t, pic, 'heap');
        } else {
          t.emit('emptied', 17, 'That was the only value: the heap is now empty, nothing to sift.', pic(), [['heap', []]]);
        }
      }
    }
    t.emit('done', 32, `All operations done. Values removed, in order: [${out.join(', ')}].`, pic(), [['answer', [...out]]]);
    return out;
  },
  oracle({ ops }) {
    // A list kept sorted largest-first: insert in place, remove from the front.
    const desc: number[] = [];
    const out: number[] = [];
    for (const op of ops) {
      if (op.type === 'push') {
        const at = desc.findIndex((x) => x < op.value);
        desc.splice(at === -1 ? desc.length : at, 0, op.value);
      } else {
        out.push(desc.length === 0 ? -1 : (desc.shift() ?? -1));
      }
    }
    return out;
  },
  format: list,
  teaching: {
    statement: 'Build a max-heap: a collection that accepts numbers (push) and removes and reports the largest one present (pop). Process a list of operations and report, in order, what each pop removed, or -1 when the heap was empty at that moment.',
    inputFormat: 'A list of up to 14 operations, each "push x" (x from 0 to 99) or "pop".',
    outputFormat: 'The values removed by the pops, in order, with -1 for a pop on an empty heap.',
    intuition: 'Keep the values in a complete binary tree where every parent is at least as large as its children: the largest value is then always at the top. Store the tree in an array so its shape costs nothing.',
    bruteForce: 'An unsorted list with a scan for the maximum on every pop (O(n) per pop), or a sorted list (O(n) per push).',
    optimal: 'A binary max-heap: push appends and sifts up past smaller parents; pop moves the last value to the root and sifts it down towards the larger child. Both O(log n).',
    edgeCases: ['A pop on an empty heap records -1.', 'Popping the only value leaves an empty heap and needs no sift-down.', 'Equal values: either copy may come out first; the reported value is the same.'],
    mistakes: ['Swapping with the smaller child during sift-down, which puts a smaller value above a larger one.', 'Copying a min-heap and flipping only one of the comparisons.', 'Removing the root by shifting the whole array left, which is O(n).'],
    hints: ['Where is the largest value kept, always?', 'After a value is added at the bottom, which single path can be out of order?', 'Which slot can be removed without changing the tree\'s shape?'],
    interview: 'Point out that a max-heap is a min-heap with every comparison flipped, or a min-heap of negated values (the usual trick with Python\'s heapq). Then do one push and one pop on a drawn tree.',
  },
  examples: [
    { name: 'Push and pop mixed', raw: { ops: 'push 4, push 9, push 2, pop, push 11, pop, pop' }, why: '9 climbs above 4, 11 climbs to the root; the pops give 9, 11 and then 4.' },
    { name: 'Pops on empty', raw: { ops: 'pop, push 6, pop, pop' }, why: 'The first and last pops find nothing; the middle one empties the heap.' },
    { name: 'Sift-down chooses a child', raw: { ops: 'push 10, push 3, push 8, push 1, push 2, push 6, pop, pop' }, why: 'After each pop the moved value must pick the larger of two children to swap with.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_OPS);
    const ops: string[] = [];
    for (let q = 0; q < n; q++) ops.push(rand() < 0.6 ? `push ${S(randInt(rand, 0, 40))}` : 'pop');
    return { ops: ops.join(', ') };
  },
};

// ───────────────────── 363. Does an array represent a min-heap? ─────────────────────

const isMinBrute: Approach<NumsIn, boolean> = {
  key: 'brute',
  name: 'Compare every slot with all of its ancestors',
  idea: 'Take the definition at its widest: every value must be at least as large as every value above it on its path to the root. Checking each slot against all of its ancestors works, but it repeats comparisons the parent check already implies and costs O(n log n).',
  listing: `function solve({ nums }) {
  for (let j = 1; j < nums.length; j++) {
    let a = (j - 1) >> 1;
    while (a >= 0) {
      if (nums[a] > nums[j]) return false;
      a = a === 0 ? -1 : (a - 1) >> 1;
    }
  }
  return true;
}`,
  syntaxLines: [7, 8, 10],
  notes: [
    N(1, 'Declares solve, which says whether the array is a min-heap.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so the list is called nums.', 'Returning a boolean is the plainest answer to a yes-or-no question.', 'Validating a data structure\'s invariant.'),
    N(2, 'Visits every slot except the root.', 'The root has no ancestors, so there is nothing to compare it with.', 'j runs from 1 to the last index.', 'Starting at 0 would only add an empty pass.', 'Checking a property of every element.'),
    N(3, 'Starts at the parent of slot j.', 'The ancestors are reached by repeatedly stepping to the parent.', '(j − 1) >> 1 is the parent index.', 'Math.floor((j − 1) / 2) gives the same index.', 'Walking up an array-stored tree.'),
    N(4, 'Keeps going until it has passed the root.', 'Every ancestor of j must be checked, all the way to the top.', 'a becomes -1 after the root has been checked.', 'Most of these comparisons are implied by the parent checks; that is the waste.', 'Walking a path to the root.'),
    N(5, 'Answers false as soon as an ancestor is larger than nums[j].', 'In a min-heap nothing above a value may be larger than it.', 'A strict > so equal values are allowed.', 'Returning at the first failure skips the rest of the work.', 'Early exit on a broken invariant.'),
    N(6, 'Steps up to the next ancestor, or stops after the root.', 'The next value to compare is one level higher.', 'At the root, a is set to -1 so the loop ends.', 'In JavaScript (0 − 1) >> 1 is -1 anyway; the explicit test makes the stop obvious.', 'Moving to a parent in an array tree.'),
    N(9, 'Answers true when no ancestor was ever larger.', 'Every value is at least as large as everything above it.', 'Reached only after every slot and every ancestor passed.', 'Nothing simpler: no failure was found.', 'The success case of a full check.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(1)', reason: 'Each of the n slots is compared with all of its ancestors, and a slot has about log₂ n of them.' },
  run({ nums }, t) {
    const n = nums.length;
    const g = (k: number) => nums[k] ?? 0;
    for (let j = 1; ; j++) {
      t.emit('slot', 2, j < n ? `Check slot ${S(j)} (value ${S(g(j))}) against everything above it.` : 'Every slot has been checked.', hv(nums, j < n ? [j] : []), [['j', j]]);
      if (j >= n) break;
      let a = (j - 1) >> 1;
      t.emit('parent', 3, `Its parent is at index ${S(a)}.`, hv(nums, [a, j]), [['a', a]]);
      for (;;) {
        t.emit('walk', 4, a >= 0 ? `Compare with the ancestor at index ${S(a)}.` : `Passed the root: slot ${S(j)} is fine.`, hv(nums, a >= 0 ? [a, j] : [j]), [['a', a]]);
        if (a < 0) break;
        const bad = g(a) > g(j);
        t.emit('compare', 5, bad ? `${S(g(a))} at index ${S(a)} is larger than ${S(g(j))} below it: not a min-heap.` : `${S(g(a))} at index ${S(a)} is not larger than ${S(g(j))}.`, hv(nums, [a, j]), [['a', a]]);
        if (bad) return false;
        a = a === 0 ? -1 : (a - 1) >> 1;
        t.emit('up', 6, a >= 0 ? `Step up to index ${S(a)}.` : 'That was the root: no ancestors are left.', hv(nums, a >= 0 ? [a, j] : [j]), [['a', a]]);
      }
    }
    t.emit('return', 9, 'No value has a larger value anywhere above it: this is a min-heap.', hv(nums), [['answer', true]]);
    return true;
  },
};

export const isMinHeap: AlgorithmDef<NumsIn, boolean> = {
  id: 'is-min-heap',
  title: 'Check whether an array is a min-heap',
  source: credit(974, 'Check if an array represents a min heap', 363, 'check-if-an-array-represents-a-min-heap-'),
  family: 'heap',
  catalogueIds: ['t0974'],
  optimalName: 'Compare each parent with its children',
  approaches: [isMinBrute],
  ...numsInput,
  listing: `function solve({ nums }) {
  const n = nums.length;
  for (let i = 0; 2 * i + 1 < n; i++) {
    const l = 2 * i + 1, r = 2 * i + 2;
    if (nums[i] > nums[l]) return false;
    if (r < n && nums[i] > nums[r]) return false;
  }
  return true;
}`,
  syntaxLines: [7, 9],
  notes: [
    N(1, 'Declares solve, which says whether the array is a min-heap.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so the list is called nums.', 'Returning a boolean is the plainest answer to a yes-or-no question.', 'Validating a data structure\'s invariant.'),
    N(2, 'Stores the number of values.', 'It decides which children exist.', 'n is read once and reused in both checks.', 'Reading nums.length each time works the same.', 'Bounds for array-tree index arithmetic.'),
    N(3, 'Visits every slot that has at least a left child.', 'Only parents have something to be compared with; leaves pass automatically.', 'The loop runs while 2i + 1 is still inside the array, so about n / 2 times.', 'Looping over all n slots with bounds checks gives the same answer with more work.', 'Visiting the internal nodes of an array-stored tree.'),
    N(4, 'Computes the indices of the two children of i.', 'Each parent is compared with both of its children.', 'Left is 2i + 1 and right is 2i + 2.', 'Computing both first keeps the two checks alike.', 'Any binary tree stored in an array.'),
    N(5, 'Answers false if the parent is larger than its left child.', 'A min-heap needs every parent no larger than its children.', 'The left child always exists here because of the loop condition.', 'A strict > so equal values are allowed, as the original states.', 'Early exit on a broken invariant.'),
    N(6, 'Answers false if a right child exists and is smaller than the parent.', 'The same rule applies to the right child.', 'r < n is checked first so a missing child is never read.', 'Without the bounds check, nums[r] would be undefined and the comparison silently false.', 'Bounds-checked comparison in array trees.'),
    N(8, 'Answers true when every parent passed.', 'If each parent is no larger than its children, by chaining every ancestor is no larger than every descendant.', 'Reached only when the loop found no violation.', 'Nothing more to check: the local rule implies the global one.', 'The success case of a full check.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each of the about n / 2 parents is compared with at most two children, and nothing is stored.' },
  run({ nums }, t) {
    const n = nums.length;
    const g = (k: number) => nums[k] ?? 0;
    t.emit('n', 2, `There are ${S(n)} value(s); slots with a child are 0 to ${S(Math.max(0, (n >> 1) - 1))}${n < 2 ? ', but with one value there are none' : ''}.`, hv(nums), [['n', n]]);
    for (let i = 0; ; i++) {
      const has = 2 * i + 1 < n;
      t.emit('parent', 3, has ? `Slot ${S(i)} (value ${S(g(i))}) has a child: check it.` : `Slot ${S(i)} has no children, and neither does any later slot.`, hv(nums, has ? [i] : []), [['i', i]]);
      if (!has) break;
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      t.emit('children', 4, `Its children are at ${S(l)} and ${S(r)}${r >= n ? ', but only the left exists' : ''}.`, hv(nums, [i]), [['l', l], ['r', r]]);
      const badL = g(i) > g(l);
      t.emit('left', 5, badL ? `${S(g(i))} is larger than its left child ${S(g(l))}: not a min-heap.` : `${S(g(i))} is not larger than its left child ${S(g(l))}.`, hv(nums, [i, l]), [['i', i]]);
      if (badL) return false;
      const badR = r < n && g(i) > g(r);
      t.emit('right', 6, r >= n ? 'There is no right child to check.' : badR ? `${S(g(i))} is larger than its right child ${S(g(r))}: not a min-heap.` : `${S(g(i))} is not larger than its right child ${S(g(r))}.`, hv(nums, r < n ? [i, r] : [i]), [['i', i]]);
      if (badR) return false;
    }
    t.emit('return', 8, 'Every parent is no larger than its children: this is a min-heap.', hv(nums), [['answer', true]]);
    return true;
  },
  oracle({ nums }) {
    // Child-centred: every slot after the root must be at least its parent.
    return nums.every((x, j) => j === 0 || (nums[Math.floor((j - 1) / 2)] ?? 0) <= x);
  },
  format: (o) => (o ? 'true' : 'false'),
  teaching: {
    statement: 'Read a list of whole numbers as a complete binary tree (the children of index i are at 2i + 1 and 2i + 2). Decide whether it is a min-heap: every parent is no larger than each of its children. Equal values are allowed.',
    inputFormat: 'A list of 1 to 10 whole numbers, each from -99 to 99.',
    outputFormat: 'true if the array is a min-heap, false otherwise.',
    intuition: 'The heap rule is local. If every parent is no larger than its own children, then by following the chain every value is no larger than everything below it, so the parent check is enough.',
    bruteForce: 'Compare every slot with every ancestor on its path to the root: O(n log n), and most of the comparisons are implied by others.',
    optimal: 'Visit each parent (indices 0 to n/2 − 1) and compare it with its one or two children. Stop at the first violation. O(n) time, O(1) space.',
    edgeCases: ['A single value is always a min-heap.', 'Equal parent and child are allowed.', 'The last parent may have only a left child.', 'A violation deep in the tree, not at the root, must still be found.'],
    mistakes: ['Reading a right child past the end of the array, which gives undefined and hides a bug.', 'Using >= and rejecting equal values.', 'Checking only that the root is the minimum.'],
    hints: ['Which slots have children at all?', 'If each parent beats its own children, what follows for grandchildren?', 'What happens at the last parent when n is even?'],
    interview: 'State that the property is local and chains, so only n/2 parents need checking. Mention that a sorted array always passes but that a heap need not be sorted.',
  },
  examples: [
    { name: 'A min-heap with ties', raw: { nums: '1, 4, 2, 7, 4, 3' }, why: 'Index 1 and its right child both hold 4: equal values are allowed.' },
    { name: 'Broken deep down', raw: { nums: '0, 5, 3, 6, 4' }, why: 'The root is fine; the right child 4 of 5 breaks the rule.' },
    { name: 'Broken at the root', raw: { nums: '2, 1, 8' }, why: 'The very first comparison fails.' },
    { name: 'Single value', raw: { nums: '-7' }, why: 'No parents to check: the answer is true at once.' },
    { name: 'Negatives, one lone child', raw: { nums: '-9, -9, -1, -8' }, why: 'Index 1 has only a left child, and equal negatives are fine.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const h = randomMinHeap(rand, n, rand() < 0.4 ? 5 : 60);
    if (rand() < 0.5) {
      const k = randInt(rand, 0, n - 1);
      h[k] = randInt(rand, -60, 60);
    }
    return { nums: h.join(', ') };
  },
};

// ───────────────────── 364. Convert a min-heap into a max-heap ─────────────────────

const minHeapInput = {
  fields: [{ name: 'nums', label: 'Min-heap', hint: 'A valid min-heap as an array (every parent ≤ its children), commas between. Up to 10 numbers.' }],
  limits: '1–10 numbers from -99 to 99 that already form a min-heap. (The original allows up to 10^5; ten keeps the tree readable.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<NumsIn> {
    const nums = heapList(raw['nums'], true);
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
};

const toMaxBrute: Approach<NumsIn, number[]> = {
  key: 'brute',
  name: 'Insert the values one at a time into a new max-heap',
  idea: 'Ignore the old order and push every value into an empty max-heap, sifting each one up past smaller parents. Each push may climb the whole tree, so it costs O(n log n) and a second array.',
  listing: `function solve({ nums }) {
  const h = [];
  for (const x of nums) {
    h.push(x);
    let i = h.length - 1;
    while (i > 0 && h[(i - 1) >> 1] < h[i]) {
      const p = (i - 1) >> 1;
      [h[p], h[i]] = [h[i], h[p]];
      i = p;
    }
  }
  return h;
}`,
  syntaxLines: [10, 11, 13],
  notes: [
    N(1, 'Declares solve, which turns a min-heap into a max-heap.', 'The playground and the tests call solve with the parsed heap.', 'The input object is destructured so the array is called nums.', 'Building a new array is the plain way; the optimal version rearranges a copy in place.', 'Switching a priority queue from smallest-first to largest-first.'),
    N(2, 'Creates the new max-heap, empty at first.', 'Values are added to it one by one, keeping it a max-heap after every push.', 'An array literal that grows at the end.', 'Rearranging the given array instead avoids the second one.', 'Any heap built from a stream of values.'),
    N(3, 'Takes the values in the order the min-heap stores them.', 'Every value must end up in the new heap; the old order is not used.', 'for...of reads each value once.', 'Any order works; it only changes which valid max-heap comes out.', 'Feeding values into a structure one at a time.'),
    N(4, 'Appends the value in the first free slot.', 'That keeps the tree complete.', 'push adds it at index h.length − 1.', 'A sorted insert would cost O(n) per value.', 'The first half of every heap insert.'),
    N(5, 'Starts at the new value\'s slot.', 'Only the path from here to the root can be out of order.', 'i is the last index of the new heap.', 'Tracking the index rather than the value, because swaps move values.', 'Sift-up after every heap insert.'),
    N(6, 'Moves up while the parent is smaller.', 'A max-heap needs every parent no smaller than its children.', '(i − 1) >> 1 is the parent index; the loop stops at the root or once the order holds.', 'A strict < leaves equal values in place, which saves swaps.', 'Restoring order after an insert.'),
    N(7, 'Computes the parent\'s index.', 'It is the slot to swap with.', 'Shifting right by one halves and rounds down.', 'Math.floor((i − 1) / 2) reads more plainly and costs the same.', 'Any array-stored binary tree.'),
    N(8, 'Swaps the value with its parent.', 'The larger value rises, fixing the order at this level.', 'Destructuring assignment swaps both slots at once.', 'A temporary variable does the same in three lines.', 'Moving a value up a tree path.'),
    N(9, 'Continues from the parent\'s slot.', 'The value may still be larger than its new parent.', 'At most log₂ n moves before reaching the root.', 'Iteration rather than recursion: the depth is small either way.', 'Continuing a sift-up.'),
    N(12, 'Returns the new max-heap.', 'Every value is in and every parent is no smaller than its children.', 'The array h is returned.', 'Changing nums in place is the other common contract.', 'The end of building a heap.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each of the n pushes may climb the whole height of the tree, about log₂ n levels; the new heap is a second array of n values.' },
  run({ nums }, t) {
    const h: number[] = [];
    const g = (k: number) => h[k] ?? 0;
    let k = 0;
    const pic = (hl: number[]) => hv(h, hl, [], nums.slice(k + 1).map(S));
    t.emit('empty', 2, 'Start with an empty max-heap; the min-heap\'s values wait beside it.', hv(h, [], [], nums.map(S)), [['h', []]]);
    for (k = 0; k < nums.length; k++) {
      const x = nums[k] ?? 0;
      t.emit('next', 3, `Next value to insert: ${S(x)}.`, hv(h, [], [], nums.slice(k).map(S)), [['x', x]]);
      h.push(x);
      t.emit('append', 4, `Put ${S(x)} in the first free slot, index ${S(h.length - 1)}.`, pic([h.length - 1]), [['h', [...h]]]);
      let i = h.length - 1;
      t.emit('start', 5, `Start sifting up from index ${S(i)}.`, pic([i]), [['i', i]]);
      for (;;) {
        const p = (i - 1) >> 1;
        if (!(i > 0 && g(p) < g(i))) {
          t.emit('up-stop', 6, i === 0 ? `${S(g(i))} is at the root: nothing above it.` : `Parent ${S(g(p))} at index ${S(p)} is not smaller than ${S(g(i))}: it stays.`, pic(i === 0 ? [0] : [p, i]), [['i', i]]);
          break;
        }
        t.emit('up-compare', 6, `Parent ${S(g(p))} at index ${S(p)} is smaller than ${S(g(i))}: the order is broken.`, pic([p, i]), [['i', i]]);
        t.emit('parent', 7, `The parent of index ${S(i)} is index ${S(p)}.`, pic([p, i]), [['p', p]]);
        swapIn(h, p, i);
        t.emit('swap', 8, `Swap: ${S(g(p))} rises to index ${S(p)}.`, pic([p, i]), [['h', [...h]]]);
        i = p;
        t.emit('move', 9, `Continue upward from index ${S(i)}.`, pic([i]), [['i', i]]);
      }
    }
    t.emit('return', 12, `Every value is in: the max-heap is ${list(h)}.`, hv(h), [['answer', [...h]]]);
    return h;
  },
};

export const minToMaxHeap: AlgorithmDef<NumsIn, number[]> = {
  id: 'min-to-max-heap',
  title: 'Convert a min-heap into a max-heap',
  source: credit(824, 'Convert Min Heap to Max Heap', 364, 'convert-min-heap-to-max-heap'),
  family: 'heap',
  catalogueIds: ['t0824'],
  optimalName: 'Bottom-up max-heapify',
  approaches: [toMaxBrute],
  ...minHeapInput,
  listing: `function solve({ nums }) {
  const a = nums.slice();
  for (let s = (a.length >> 1) - 1; s >= 0; s--) {
    let i = s;
    for (;;) {
      const l = 2 * i + 1, r = 2 * i + 2;
      let m = i;
      if (l < a.length && a[l] > a[m]) m = l;
      if (r < a.length && a[r] > a[m]) m = r;
      if (m === i) break;
      [a[m], a[i]] = [a[i], a[m]];
      i = m;
    }
  }
  return a;
}`,
  syntaxLines: [13, 14, 16],
  notes: [
    N(1, 'Declares solve, which turns a min-heap into a max-heap.', 'The playground and the tests call solve with the parsed heap.', 'The input object is destructured so the array is called nums.', 'Rearranging nums in place works the same; a copy keeps the input readable.', 'Switching a priority queue from smallest-first to largest-first.'),
    N(2, 'Makes a working copy of the heap.', 'The copy is rearranged where it stands; no second heap is built.', 'slice() with no arguments copies every slot.', 'Working on nums directly saves the copy when the caller does not need it.', 'Defensive copies before changing an array.'),
    N(3, 'Visits every parent slot, from the last parent back to the root.', 'The min-heap order is no help for a max-heap, so the array is treated as unordered and rebuilt bottom-up.', 'The last parent is at (n >> 1) − 1; leaves are already one-value heaps.', 'Going forwards would fix a parent before its subtrees are heaps, which does not work.', 'Building any heap from an array, and the first phase of heap sort.'),
    N(4, 'Starts the sift-down at slot s.', 'The value at s may be smaller than a child and need to sink.', 'i follows the value as it moves down.', 'Tracking the index rather than the value, because swaps move values.', 'Every sift-down in a binary heap.'),
    ...siftDownNotes(5, 'max', 'The subtree under s is a max-heap; the outer loop moves on to the next parent.'),
    N(15, 'Returns the max-heap.', 'Every parent slot has been sifted, so every parent is no smaller than its children.', 'The rearranged copy is returned.', 'Changing nums in place is the other common contract.', 'The end of building a heap.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n) for the copy (O(1) in place)', reason: 'Half the slots are leaves and never sift; a slot h levels above the bottom sifts at most h levels, and the sum over all levels is below 2n.' },
  run({ nums }, t) {
    const a = nums.slice();
    const n = a.length;
    const pic = (hl: number[]) => hv(a, hl);
    t.emit('copy', 2, `Work on a copy of the min-heap: ${list(a)}. Its order is ignored from here on.`, hv(a), [['a', [...a]]]);
    for (let s = (n >> 1) - 1; ; s--) {
      t.emit('parent', 3, s >= 0 ? `Sift down from parent slot ${S(s)} (value ${S(a[s])}). Everything below it is already a max-heap.` : 'Every parent slot has been sifted, down to the root.', hv(a, s >= 0 ? [s] : []), [['s', s]]);
      if (s < 0) break;
      t.emit('start', 4, `Follow the value ${S(a[s])} starting at index ${S(s)}.`, pic([s]), [['i', s]]);
      siftDownTraced(a, s, n, 'max', 5, t, pic);
    }
    t.emit('return', 15, `The array is now a max-heap: ${list(a)}.`, hv(a), [['answer', [...a]]]);
    return a;
  },
  oracle({ nums }) {
    // A list sorted largest-first is always a max-heap: each parent comes before its children.
    return [...nums].sort((x, y) => y - x);
  },
  format: verdict('max'),
  teaching: {
    statement: 'You are given an array that is a min-heap. Rearrange it into a max-heap: read as a complete binary tree (children of index i at 2i + 1 and 2i + 2), every parent must be no smaller than its children. Many arrangements qualify; any of them is correct.',
    inputFormat: 'A min-heap of 1 to 10 whole numbers, each from -99 to 99.',
    outputFormat: 'The rearranged array. Odyssey checks it the way the original\'s judge does: it must be a valid max-heap holding exactly the given values. The answer line reports that check, the root and the values.',
    intuition: 'A min-heap\'s order says almost nothing useful about a max-heap; its root is even the worst possible root. So treat the array as unordered and run the ordinary bottom-up build with every comparison flipped.',
    bruteForce: 'Push every value into an empty max-heap, sifting each up: O(n log n). Sorting the array largest-first also gives a valid max-heap in O(n log n).',
    optimal: 'Bottom-up max-heapify on the array itself: sift down from every parent, last to first, always towards the larger child. O(n) time and no extra array.',
    edgeCases: ['A single value is already a max-heap.', 'All values equal: the array is both a min-heap and a max-heap, and nothing moves.', 'Two values: they simply swap.', 'Negative values order like any others.'],
    mistakes: ['Just reversing the array: a reversed min-heap is not always a max-heap.', 'Keeping the min-heap comparisons (<) in the sift-down.', 'Sifting from the root down to the last parent, which fixes parents before their subtrees.'],
    hints: ['Does the min-heap order help at all?', 'How would you build a max-heap from any array in linear time?', 'Which child should a sinking value swap with in a max-heap?'],
    interview: 'Say up front that the input order is irrelevant, so the task is "build a max-heap in O(n)". Walk through the bottom-up build and its O(n) argument, and note that reversing is a tempting but wrong shortcut.',
  },
  examples: [
    { name: 'Typical min-heap', raw: { nums: '1, 3, 6, 5, 9, 8' }, why: 'The smallest value starts at the root and has to sink to a leaf.' },
    { name: 'Negative values', raw: { nums: '-6, -4, -5, 0, -1' }, why: 'Negatives order like any others; 0 ends at the root.' },
    { name: 'All equal', raw: { nums: '2, 2, 2' }, why: 'Already a max-heap as well: no swaps.' },
    { name: 'Two values', raw: { nums: '0, 1' }, why: 'The only parent swaps with its one child.' },
    { name: 'Single', raw: { nums: '7' }, why: 'One value has no parent slots to sift.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    return { nums: randomMinHeap(rand, n, rand() < 0.35 ? 4 : 99).join(', ') };
  },
};

// ───────────────────────────── 365. Heap sort ─────────────────────────────

const upFrom = (from: number, n: number) => Array.from({ length: Math.max(0, n - from) }, (_, k) => from + k);

const heapSortBrute: Approach<NumsIn, number[]> = {
  key: 'brute',
  name: 'Scan for the maximum every round',
  idea: 'Heap sort\'s outer loop without the heap: each round, scan the unsorted front part for its largest value and swap it to the end of that part. Finding the maximum by a full scan costs O(n) per round, O(n²) in all.',
  listing: `function solve({ nums }) {
  const a = nums.slice();
  for (let end = a.length - 1; end > 0; end--) {
    let m = 0;
    for (let k = 1; k <= end; k++) {
      if (a[k] > a[m]) m = k;
    }
    [a[m], a[end]] = [a[end], a[m]];
  }
  return a;
}`,
  syntaxLines: [7, 9, 11],
  notes: [
    N(1, 'Declares solve, which returns the numbers in ascending order.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured; the caller\'s list is never changed.', 'Sorting the caller\'s array in place, as the original asks, works the same way.', 'Any sorting routine.'),
    N(2, 'Makes a working copy of the numbers.', 'The sort rearranges the copy, so the caller\'s list stays as it was.', 'slice() with no arguments copies the whole array.', 'Sorting in place saves the copy when the caller does not need the original.', 'Defensive copies before changing an array.'),
    N(3, 'Fills the slots from the back, one per round.', 'Slot end receives the largest value still unsorted; slots after it are final.', 'end runs from n − 1 down to 1; slot 0 is then right by elimination.', 'Filling from the front with minimums works equally well.', 'Building a sorted suffix.'),
    N(4, 'Guesses that the largest unsorted value is at index 0.', 'The scan below corrects the guess.', 'm holds an index, so the value can be swapped afterwards.', 'Holding the index rather than the value avoids a second search.', 'Running maximum by index.'),
    N(5, 'Scans the whole unsorted part, slots 1 to end.', 'Without any structure, any of them may be the largest.', 'k runs up to end inclusive: this is the O(n) cost per round.', 'A max-heap keeps the largest at index 0 and avoids this scan.', 'Linear search for a maximum.'),
    N(6, 'Moves m to k when a[k] is larger.', 'It beats the best seen so far.', 'A strict > keeps the first of equal values.', 'Either equal value would give the same sorted result.', 'Running maximum.'),
    N(8, 'Swaps the largest unsorted value into slot end.', 'That slot is now final: nothing unsorted is larger.', 'Destructuring assignment swaps both slots at once.', 'A temporary variable does the same in three lines.', 'Placing a value in its final sorted position.'),
    N(10, 'Returns the sorted copy.', 'Every slot from 1 to n − 1 was filled with the right value, so slot 0 is right too.', 'The copy made on line 2 is returned.', 'Returning nothing and sorting nums in place is the original contract.', 'The end of a sorting routine.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1) besides the copy', reason: 'n − 1 rounds, each scanning up to n values for the maximum; only two indices are kept.' },
  run({ nums }, t) {
    const a = nums.slice();
    const n = a.length;
    const g = (k: number) => a[k] ?? 0;
    t.emit('copy', 2, `Work on a copy of the numbers: ${list(a)}.`, arrayViz(a), [['a', [...a]]]);
    for (let end = n - 1; ; end--) {
      t.emit('round', 3, end > 0 ? `Find the largest of slots 0 to ${S(end)} and move it to slot ${S(end)}.` : 'Only slot 0 is left, and it must hold the smallest value.', arrayViz(a, { range: end > 0 ? [0, end] : null, settled: upFrom(Math.max(end, 0) + (end > 0 ? 1 : 0), n) }), [['end', end]]);
      if (end <= 0) break;
      let m = 0;
      t.emit('guess', 4, `Guess the largest is ${S(g(0))} at index 0.`, arrayViz(a, { marks: { m, end }, highlight: [0], settled: upFrom(end + 1, n) }), [['m', m]]);
      for (let k = 1; k <= end; k++) {
        t.emit('scan', 5, `Look at ${S(g(k))} at index ${S(k)}.`, arrayViz(a, { marks: { m, k, end }, highlight: [k], settled: upFrom(end + 1, n) }), [['k', k]]);
        const larger = g(k) > g(m);
        if (larger) m = k;
        t.emit('compare', 6, larger ? `${S(g(k))} is larger: the maximum is now at index ${S(k)}.` : `${S(g(k))} is not larger than ${S(g(m))}.`, arrayViz(a, { marks: { m, k, end }, highlight: [k, m], settled: upFrom(end + 1, n) }), [['m', m]]);
      }
      swapIn(a, m, end);
      t.emit('swap', 8, m === end ? `${S(g(end))} is already in slot ${S(end)}.` : `Swap ${S(g(end))} into slot ${S(end)}; it is final now.`, arrayViz(a, { highlight: [m, end], settled: upFrom(end, n) }), [['a', [...a]]]);
    }
    t.emit('return', 10, `The sorted list is ${list(a)}.`, arrayViz(a, { settled: upFrom(0, n) }), [['answer', [...a]]]);
    return a;
  },
};

export const heapSort: AlgorithmDef<NumsIn, number[]> = {
  id: 'heap-sort',
  title: 'Heap sort',
  source: credit(384, 'Heap Sort', 365, 'heap-sort'),
  family: 'heap',
  catalogueIds: ['t0384'],
  optimalName: 'Build a max-heap, then move the root to the back',
  approaches: [heapSortBrute],
  ...numsInput,
  listing: `function solve({ nums }) {
  const a = nums.slice();
  const sink = (i, size) => {
    for (;;) {
      const l = 2 * i + 1, r = 2 * i + 2;
      let m = i;
      if (l < size && a[l] > a[m]) m = l;
      if (r < size && a[r] > a[m]) m = r;
      if (m === i) break;
      [a[m], a[i]] = [a[i], a[m]];
      i = m;
    }
  };
  for (let s = (a.length >> 1) - 1; s >= 0; s--) sink(s, a.length);
  for (let end = a.length - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    sink(0, end);
  }
  return a;
}`,
  syntaxLines: [12, 13, 18, 20],
  notes: [
    N(1, 'Declares solve, which returns the numbers in ascending order.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured; the caller\'s list is never changed.', 'Sorting the caller\'s array in place, as the original asks, works the same way.', 'Any sorting routine.'),
    N(2, 'Makes a working copy of the numbers.', 'The heap and the sorted part both live inside this one array.', 'slice() with no arguments copies the whole array.', 'Sorting nums in place saves the copy when the caller does not need the original.', 'Defensive copies before changing an array.'),
    N(3, 'Defines sink, which sifts the value at i down within the first size slots.', 'Both phases need the same sift-down, with a heap that shrinks in the second phase.', 'size marks where the heap ends; slots from size on are the sorted part and are never touched.', 'A helper function avoids writing the eight-line sift twice.', 'Any heap whose array is shared with other data.'),
    ...siftDownNotes(4, 'max', 'The subtree under the starting slot is a max-heap again.'),
    N(14, 'Builds a max-heap from the whole array, bottom-up.', 'Phase one: the largest value must be at index 0 before anything can be moved out.', 'Sinks every parent from the last one, (n >> 1) − 1, back to the root.', 'Inserting values one by one would also build it, in O(n log n) instead of O(n).', 'Heap construction, as in build-heap.'),
    N(15, 'Moves the shrinking heap\'s boundary from the back to the front.', 'Phase two: each round places one value in its final slot at the end.', 'end is both the slot to fill and the new heap size.', 'Stopping at 1: when one value is left in the heap it is the smallest and already in place.', 'Repeated extract-max, as in a priority queue.'),
    N(16, 'Swaps the root, the largest heap value, into slot end.', 'Slot end is final now: no value still in the heap is larger.', 'Destructuring assignment swaps both slots at once; the old last value lands at the root.', 'This reuses the freed slot, so no output array is needed.', 'Moving the maximum out of a heap.'),
    N(17, 'Sinks the new root within the first end slots.', 'The value that moved to the root is usually small and breaks the heap order.', 'size = end, so the sorted part after the heap is left alone.', 'Re-running the whole build would cost O(n) per round instead of O(log n).', 'Repairing a heap after its root changes.'),
    N(19, 'Returns the sorted copy.', 'Every slot from the back was filled with the largest remaining value.', 'The copy made on line 2 is returned.', 'Returning nothing and sorting nums in place is the original contract.', 'The end of a sorting routine.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(1) besides the copy', reason: 'Building the heap is O(n); then n − 1 rounds each sink one value along a path of at most log₂ n levels. The heap lives inside the array itself.' },
  run({ nums }, t) {
    const a = nums.slice();
    const n = a.length;
    let size = n;
    const pic = (hl: number[]) => hv(a.slice(0, size), hl, a.slice(size));
    t.emit('copy', 2, `Work on a copy of the numbers: ${list(a)}.`, pic([]), [['a', [...a]]]);
    t.emit('define', 3, 'sink(i, size) sifts a value down inside the first size slots; it is used by both phases below.', pic([]), [['size', size]]);
    for (let s = (n >> 1) - 1; ; s--) {
      t.emit('build', 14, s >= 0 ? `Build phase: sink the value ${S(a[s])} at parent slot ${S(s)}.` : 'The build phase is done: the largest value is at the root.', pic(s >= 0 ? [s] : [0]), [['s', s]]);
      if (s < 0) break;
      siftDownTraced(a, s, n, 'max', 4, t, pic);
    }
    for (let end = n - 1; ; end--) {
      t.emit('round', 15, end > 0 ? `Sort phase: the heap holds slots 0 to ${S(end)}; its root goes to slot ${S(end)}.` : 'Only one value is left in the heap: it is the smallest, already in slot 0.', pic(end > 0 ? [0, end] : [0]), [['end', end]]);
      if (end <= 0) break;
      swapIn(a, 0, end);
      size = end;
      t.emit('swap', 16, `Swap: ${S(a[end])} moves to slot ${S(end)} and is final; ${S(a[0])} lands at the root.`, pic([0]), [['a', [...a]]]);
      t.emit('call', 17, `Sink ${S(a[0])} inside the first ${S(end)} slot(s).`, pic([0]), [['size', size]]);
      siftDownTraced(a, 0, end, 'max', 4, t, pic);
    }
    size = 0;
    t.emit('return', 19, `The sorted list is ${list(a)}.`, pic([]), [['answer', [...a]]]);
    return a;
  },
  oracle({ nums }) {
    // Insertion sort: independent of both listings.
    const out: number[] = [];
    for (const x of nums) {
      let at = out.length;
      while (at > 0 && (out[at - 1] ?? 0) > x) at--;
      out.splice(at, 0, x);
    }
    return out;
  },
  format: list,
  teaching: {
    statement: 'Sort a list of whole numbers into ascending order with heap sort: arrange the list into a max-heap, then repeatedly move the largest remaining value to the back of the unsorted part. Duplicates may appear.',
    inputFormat: 'A list of 1 to 10 whole numbers, each from -99 to 99.',
    outputFormat: 'The same numbers in ascending order.',
    intuition: 'A max-heap always shows its largest value at index 0. Swap it with the last heap slot, shrink the heap by one, and repair the root: the back of the array fills with values in their final places, largest first.',
    bruteForce: 'Selection-style: each round, scan the unsorted part for its maximum and swap it to the end. O(n²) because every scan is linear.',
    optimal: 'Build a max-heap bottom-up in O(n), then do n − 1 rounds of swap-root-to-end and sink, each O(log n). O(n log n) in every case, with O(1) extra space.',
    edgeCases: ['A single number is already sorted.', 'Duplicates: equal values may change relative order (heap sort is not stable), which does not change the printed result.', 'Already sorted or reversed input still costs O(n log n).', 'Negative numbers sort like any others.'],
    mistakes: ['Building a min-heap and expecting ascending order in place: that fills the back with the smallest values.', 'Sinking within the whole array instead of the shrinking heap, which pulls sorted values back in.', 'Building the heap top-down from index 0, which does not produce a heap.'],
    hints: ['Where is the largest value of a max-heap?', 'After moving it to the back, which slot breaks the heap order?', 'How do you stop the repair from touching the part that is already sorted?'],
    interview: 'Give the two phases and their costs, stress the guaranteed O(n log n) worst case and O(1) space, and mention that it is not stable and has poorer cache behaviour than quicksort, which is why libraries rarely use it alone (introsort falls back to it).',
  },
  examples: [
    { name: 'Mixed with duplicates', raw: { nums: '6, -3, 8, 0, 2, 8, -5' }, why: 'Both 8s must reach the back; negatives sink to the front.' },
    { name: 'Already sorted', raw: { nums: '1, 2, 3, 4, 5' }, why: 'Heap sort does not notice: the build still rearranges everything.' },
    { name: 'Reversed', raw: { nums: '9, 7, 4, 1' }, why: 'Already a max-heap, so the build phase makes no swaps.' },
    { name: 'Single', raw: { nums: '5' }, why: 'No parents to sink and no rounds to run.' },
  ],
  generate: genNums,
};
