import { err, randInt } from '../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../types.js';
import { arrayViz } from '../viz.js';
import { N, credit } from './maths/kit.js';

type Op = { readonly type: 'push'; readonly value: number } | { readonly type: 'pop' };

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 14;

function parseOps(raw: string | undefined): Parsed<Op[]> {
  const parts = (raw ?? '')
    .split(/[\n,]+/)
    .map((p) => p.trim().toLowerCase())
    .filter((p) => p.length > 0);
  if (parts.length === 0) return err('ops', 'Enter at least one operation, e.g. "push 5, push 3, pop".');
  if (parts.length > MAX_OPS) return err('ops', `${String(parts.length)} operations is over the limit of ${String(MAX_OPS)}.`);
  const ops: Op[] = [];
  for (const p of parts) {
    if (p === 'pop') {
      ops.push({ type: 'pop' });
      continue;
    }
    const m = /^push\s+(\d+)$/.exec(p);
    if (m === null) return err('ops', `"${p}" is not "push <number>" or "pop".`);
    const value = Number(m[1]);
    if (value > 99) return err('ops', `${String(value)} is over 99.`);
    ops.push({ type: 'push', value });
  }
  return { ok: true, input: ops };
}

const listing = `function solve({ ops }) {
  const heap = [], out = [];
  for (const op of ops) {
    if (op.type === 'push') {
      heap.push(op.value);
      let i = heap.length - 1;
      while (i > 0 && heap[(i - 1) >> 1] > heap[i]) {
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
          if (l < heap.length && heap[l] < heap[m]) m = l;
          if (r < heap.length && heap[r] < heap[m]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
    }
  }
  return out;
}`;

const opText = (o: Op) => (o.type === 'push' ? `push ${String(o.value)}` : 'pop');

const brute: Approach<In, number[]> = {
  key: 'brute',
  name: 'Unsorted list, scan for the minimum',
  idea: 'Keep the values in a plain list in arrival order. A push just appends, but every pop must scan the whole list for the smallest value and then remove it, so a pop costs O(n) instead of O(log n).',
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
        if (bag[k] < bag[m]) m = k;
      }
      out.push(bag[m]);
      bag.splice(m, 1);
    }
  }
  return out;
}`,
  syntaxLines: [8, 12, 15, 16, 18],
  notes: [
    N(1, 'Declares solve, which replays the push and pop operations.', 'A data structure is tested by the sequence of operations run on it.', 'Each op is either a push with a value or a pop.', 'One function over an operation list instead of a class, so the playground can call it.', 'Testing any data structure by replaying a log.'),
    N(2, 'Creates bag, an unsorted list of the values present, and the list of results.', 'The plainest possible store: values sit in the order they arrived.', 'Two empty array literals.', 'A heap or a sorted list would make finding the minimum cheaper.', 'A first, obviously correct version of a priority queue.'),
    N(3, 'Applies the operations in order.', 'Each pop depends on everything pushed and popped before it.', 'for...of reads each operation once.', 'An index loop works too; the index is never needed here.', 'Replaying a log of operations.'),
    N(4, 'Chooses the push path.', 'A push only has to store the value somewhere.', 'Checks the operation\'s type field.', 'Separate methods on a class would replace this branch.', 'Dispatching on an operation kind.'),
    N(5, 'Appends the value to the end of bag.', 'Order inside bag does not matter, so the cheapest place is the end.', 'push adds one slot at the end, which is O(1).', 'Keeping bag sorted would make pops cheap but pushes O(n).', 'Cheap inserts when reads can afford a scan.'),
    N(6, 'Handles a pop on an empty bag.', 'There is no minimum to remove.', 'Checked before any scan, so bag[0] is never read when empty.', 'Recording -1 rather than throwing; pushed values are never negative here.', 'Every pop or peek needs an empty check.'),
    N(7, 'Records -1 for the empty pop.', 'The results list needs one entry per pop.', 'bag is unchanged.', 'A sentinel value; null would be another reasonable choice.', 'Reporting "nothing" in a list of results.'),
    N(9, 'Guesses that the minimum is at index 0.', 'The scan below corrects the guess.', 'm holds an index, so the value can be removed afterwards.', 'Holding the index rather than the value avoids a second search.', 'Running minimum by index.'),
    N(10, 'Scans every other value in bag.', 'Without any order, any slot may hold the minimum.', 'k runs from 1 to the end: this is the O(n) cost of every pop.', 'A heap keeps the minimum at index 0 and avoids this scan.', 'Linear search for a minimum.'),
    N(11, 'Moves m to k when bag[k] is smaller.', 'It beats the best seen so far.', 'A strict < keeps the first of equal values.', 'Either equal value would give the same answer.', 'Running minimum.'),
    N(13, 'Records the minimum as this pop\'s answer.', 'A min-heap pop reports the smallest value present.', 'bag[m] is read before it is removed.', 'Nothing simpler: the scan already found it.', 'Reporting the result of a pop.'),
    N(14, 'Removes the minimum from bag.', 'It must not be found again by a later pop.', 'splice(m, 1) removes one slot and shifts the rest left, another O(n).', 'Swapping it with the last value and popping avoids the shift.', 'Removing from the middle of a list.'),
    N(17, 'Returns the values the pops removed, in order.', 'They are the observable behaviour of the structure.', 'Pushes produce no output; each pop produced one entry.', 'Returning the list rather than printing, so it can be checked.', 'Any operation-replay test.'),
  ],
  complexity: { time: 'O(1) per push, O(n) per pop', space: 'O(n)', reason: 'A push appends; a pop scans all n values for the minimum and splice shifts the slots after it. bag holds every value present.' },
  run({ ops }, t) {
    const bag: number[] = [];
    const out: number[] = [];
    const g = (k: number) => bag[k] ?? 0;
    t.emit('start', 2, 'bag starts empty; it will hold the values in arrival order, unsorted.', arrayViz(bag), [['bag', []], ['out', []]]);
    for (const op of ops) {
      t.emit('op', 3, `Next operation: ${opText(op)}.`, arrayViz(bag), [['op', opText(op)]]);
      if (op.type === 'push') {
        t.emit('is-push', 4, `It is a push of ${String(op.value)}.`, arrayViz(bag), [['op', opText(op)]]);
        bag.push(op.value);
        t.emit('append', 5, `Append ${String(op.value)} at the end of bag.`, arrayViz(bag, { highlight: [bag.length - 1] }), [['bag', [...bag]]]);
      } else if (bag.length === 0) {
        t.emit('pop-empty', 6, 'It is a pop, and bag is empty.', arrayViz(bag), [['bag', []]]);
        out.push(-1);
        t.emit('none', 7, 'Nothing to remove: record -1.', arrayViz(bag), [['out', [...out]]]);
      } else {
        t.emit('pop', 6, 'It is a pop, and bag is not empty.', arrayViz(bag), [['bag', [...bag]]]);
        let m = 0;
        t.emit('guess', 9, `Guess the minimum is ${String(g(0))} at index 0.`, arrayViz(bag, { marks: { m }, highlight: [0] }), [['m', m]]);
        for (let k = 1; k < bag.length; k++) {
          t.emit('scan', 10, `Look at ${String(g(k))} at index ${String(k)}.`, arrayViz(bag, { marks: { m, k }, highlight: [k] }), [['k', k]]);
          const smaller = g(k) < g(m);
          if (smaller) m = k;
          t.emit('compare', 11, smaller ? `${String(g(k))} is smaller: the minimum is now at index ${String(k)}.` : `${String(g(k))} is not smaller than ${String(g(m))}.`, arrayViz(bag, { marks: { m, k }, highlight: [k, m] }), [['m', m]]);
        }
        out.push(g(m));
        t.emit('take', 13, `The smallest value is ${String(g(m))}: record it.`, arrayViz(bag, { marks: { m }, highlight: [m] }), [['out', [...out]]]);
        bag.splice(m, 1);
        t.emit('remove', 14, 'Remove it from bag; the values after it shift left.', arrayViz(bag), [['bag', [...bag]]]);
      }
    }
    t.emit('done', 17, `All operations done. Values removed, in order: [${out.join(', ')}].`, arrayViz(bag), [['answer', [...out]]]);
    return out;
  },
};

export const minHeap: AlgorithmDef<In, number[]> = {
  id: 'min-heap',
  title: 'Implement a min-heap',
  source: credit(140, 'Implement Min Heap', 361, 'implement-min-heap'),
  family: 'heap',
  catalogueIds: ['t0140'],
  optimalName: 'Binary heap in an array (sift up, sift down)',
  approaches: [brute],
  fields: [{ name: 'ops', label: 'Operations', hint: '"push <number>" or "pop", separated by commas or new lines. Up to 14.', multiline: true }],
  limits: `1–${String(MAX_OPS)} operations; pushed values from 0 to 99.`,
  parse(raw) {
    const ops = parseOps(raw['ops']);
    if (!ops.ok) return ops;
    return { ok: true, input: { ops: ops.input } };
  },
  run({ ops }, t) {
    const heap: number[] = [];
    const out: number[] = [];
    let k = 0;
    const pic = (hl: number[] = []): Viz => ({ kind: 'heap', values: heap, highlight: hl, pending: ops.slice(k + 1).map(opText), output: out });
    const swap = (a: number, b: number) => {
      const x = heap[a] ?? 0;
      heap[a] = heap[b] ?? 0;
      heap[b] = x;
    };
    t.emit('start', 2, 'An empty heap, stored as an array: index i’s children are at 2i+1 and 2i+2, its parent at (i−1)>>1.', pic());
    for (k = 0; k < ops.length; k++) {
      const op = ops[k];
      if (op === undefined) break;
      t.emit('op', 3, `Next operation: ${opText(op)}.`, pic(), [['op', opText(op)]]);
      if (op.type === 'push') {
        t.emit('push', 4, `It is a push of ${String(op.value)}.`, pic(), [['op', opText(op)]]);
        heap.push(op.value);
        t.emit('append', 5, `Put ${String(op.value)} in the first free slot, index ${String(heap.length - 1)}, keeping the tree complete. It may now be smaller than its parent.`, pic([heap.length - 1]), [['heap', heap]]);
        let i = heap.length - 1;
        t.emit('sift-up', 6, `Start sifting up from index ${String(i)}.`, pic([i]), [['i', i]]);
        for (;;) {
          const p = (i - 1) >> 1;
          if (!(i > 0 && (heap[p] ?? 0) > (heap[i] ?? 0))) {
            t.emit('settled', 7, i === 0 ? `${String(heap[i])} reached the root: nothing above it.` : `Parent ${String(heap[p])} at index ${String(p)} is not larger than ${String(heap[i])}: the heap order holds again.`, pic(i === 0 ? [i] : [p, i]), [['i', i]]);
            break;
          }
          t.emit('compare', 7, `Parent ${String(heap[p])} at index ${String(p)} is larger than ${String(heap[i])} at ${String(i)}: the order is broken here.`, pic([p, i]), [['i', i]]);
          t.emit('parent', 8, `The parent of ${String(i)} is index ${String(p)}.`, pic([p, i]), [['i', i], ['p', p]]);
          swap(p, i);
          t.emit('swap', 9, `Swap them: ${String(heap[p])} moves up to index ${String(p)}.`, pic([p, i]), [['heap', heap]]);
          i = p;
          t.emit('move', 10, `Continue from index ${String(i)}.`, pic([i]), [['i', i]]);
        }
      } else if (heap.length === 0) {
        t.emit('pop-empty', 12, 'It is a pop, and the heap is empty.', pic(), [['heap', heap]]);
        out.push(-1);
        t.emit('none', 13, 'Nothing to remove: record -1.', pic(), [['out', out]]);
      } else {
        t.emit('pop', 12, `It is a pop, and the heap is not empty.`, pic([0]), [['heap', heap]]);
        out.push(heap[0] ?? -1);
        t.emit('take-min', 15, `The smallest value is always at the root: record ${String(heap[0])}.`, pic([0]), [['out', out]]);
        const last = heap.pop() ?? 0;
        t.emit('take-last', 16, `Remove the last slot (${String(last)}); it is the one slot that can go without breaking the shape.`, pic(), [['last', last]]);
        if (heap.length > 0) {
          t.emit('refill', 17, 'The heap is not empty, so the root slot needs filling.', pic(), [['last', last]]);
          heap[0] = last;
          t.emit('place', 18, `Put ${String(last)} at the root. It is probably too large for it.`, pic([0]), [['heap', heap]]);
          let i = 0;
          t.emit('sift-down', 19, 'Start sifting down from the root.', pic([0]), [['i', i]]);
          for (;;) {
            t.emit('loop', 20, `Look below index ${String(i)}.`, pic([i]), [['i', i]]);
            const l = 2 * i + 1;
            const r = 2 * i + 2;
            t.emit('children', 21, `Its children would be at ${String(l)} and ${String(r)}${l >= heap.length ? ' — neither exists' : r >= heap.length ? ' — only the left exists' : ''}.`, pic([i]), [['i', i], ['l', l], ['r', r]]);
            let m = i;
            t.emit('assume', 22, `Assume ${String(heap[i])} at ${String(i)} is the smallest of the three.`, pic([i]), [['m', m]]);
            if (l < heap.length) {
              if ((heap[l] ?? 0) < (heap[m] ?? 0)) m = l;
              t.emit('compare', 23, `Left child ${String(heap[l])}: ${m === l ? 'smaller, so it is the candidate' : 'not smaller'}.`, pic([i, l]), [['m', m]]);
            }
            if (r < heap.length) {
              const before = m;
              if ((heap[r] ?? 0) < (heap[m] ?? 0)) m = r;
              t.emit('compare', 24, `Right child ${String(heap[r])}: ${m === r ? `smaller than ${String(heap[before])}, so it is the candidate` : 'not smaller'}.`, pic([i, r]), [['m', m]]);
            }
            if (m === i) {
              t.emit('settled', 25, `${String(heap[i])} is not larger than its children: the heap order holds.`, pic([i]), [['m', m]]);
              break;
            }
            swap(m, i);
            t.emit('swap', 26, `Swap with the smaller child: ${String(heap[i])} moves up to ${String(i)}.`, pic([i, m]), [['heap', heap]]);
            i = m;
            t.emit('move', 27, `Continue from index ${String(i)}.`, pic([i]), [['i', i]]);
          }
        }
      }
    }
    t.emit('done', 32, `All operations done. Values removed, in order: [${out.join(', ')}].`, pic());
    return out;
  },
  oracle({ ops }) {
    // A sorted array instead of a heap: insert in place, remove from the front.
    const sorted: number[] = [];
    const out: number[] = [];
    for (const op of ops) {
      if (op.type === 'push') {
        let at = 0;
        while (at < sorted.length && (sorted[at] ?? 0) <= op.value) at++;
        sorted.splice(at, 0, op.value);
      } else {
        out.push(sorted.length === 0 ? -1 : (sorted.shift() ?? -1));
      }
    }
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  listing,
  syntaxLines: [11, 14, 28, 29, 30, 31, 33],
  notes: [
    { line: 1, what: 'Declares the function and takes the list of operations.', why: 'A heap is a data structure, so the test of one is a sequence of operations on it.', how: 'Each op is `{ type: "push", value }` or `{ type: "pop" }`.', choice: 'Running a script of operations instead of a class, so the playground can call one function; the body is the same code a class’s methods would hold.', when: 'Testing any data structure by replaying operations.' },
    { line: 2, what: 'Creates the heap array and the list of removed values.', why: 'A binary heap is a complete binary tree, and a complete tree packs perfectly into an array — no pointers needed.', how: 'Index i’s children are 2i+1 and 2i+2; its parent is (i−1)>>1.', choice: 'An array rather than node objects: no wasted memory, and the parent of a slot is arithmetic instead of a stored reference.', when: 'Priority queues: schedulers, Dijkstra, merging sorted lists, top-k.' },
    { line: 3, what: 'Applies the operations in order.', why: 'Each pop’s answer depends on everything pushed and popped before it.', how: 'One pass over the list.', choice: 'A `for…of` loop, because the index of the operation is never needed.', when: 'Replaying a log of operations.' },
    { line: 4, what: 'Chooses the push path.', why: 'Push and pop restore the heap order in opposite directions.', how: 'Checks the operation’s type.', choice: 'Branching on a type field; a class would have separate methods instead.', when: 'Dispatching on an operation kind.' },
    { line: 5, what: 'Places the new value in the first free slot.', why: 'That keeps the tree complete — every level full except the last, filled from the left.', how: 'Appends to the array. The order may now be broken between this slot and its parent.', choice: 'Appending then repairing upward is O(log n); inserting into sorted position would be O(n).', when: 'The first half of every heap insert.' },
    { line: 6, what: 'Starts at the new value’s index.', why: 'Only the path from here to the root can be out of order.', how: '`i` is the last index.', choice: 'Tracking an index rather than the value, because swaps move values between slots.', when: 'Sift-up, after every heap insert.' },
    { line: 7, what: 'Keeps going while the parent is larger.', why: 'A min-heap requires every parent ≤ its children; this is the one place that can be violated.', how: '`(i - 1) >> 1` is the parent index; stops at the root or when the order holds.', choice: '`>` rather than `>=`: equal values may stay where they are, which saves swaps.', when: 'Restoring order after an insert.' },
    { line: 8, what: 'Computes the parent’s index.', why: 'It is the slot to swap with.', how: '`>> 1` halves and rounds down, the same as `Math.floor((i - 1) / 2)` for these indices.', choice: 'A shift because it is the standard idiom; `Math.floor` reads more plainly and costs the same in practice.', when: 'Any array-stored tree.' },
    { line: 9, what: 'Swaps the value with its parent.', why: 'The smaller value moves up, fixing the order at this level.', how: 'Destructuring assignment swaps two slots without a temporary variable.', choice: 'A swap per level; a slightly faster version shifts parents down and writes the value once at the end.', when: 'Moving a value along a tree path.' },
    { line: 10, what: 'Moves up to the parent’s slot.', why: 'The value may still be smaller than its new parent.', how: 'At most log₂(n) moves before reaching the root.', choice: 'Iteration rather than recursion — the depth is small either way, but a loop has no call overhead.', when: 'Continuing a sift.' },
    { line: 12, what: 'Handles a pop on an empty heap.', why: 'There is no minimum to remove, and reading `heap[0]` would give undefined.', how: 'Checked before any work is done.', choice: 'Recording -1 rather than throwing; values pushed here are 0 or more, so -1 cannot be confused with a real value.', when: 'Every pop or peek needs an empty check.' },
    { line: 13, what: 'Records -1 for the empty pop.', why: 'The answer list must have one entry per pop.', how: 'The heap is unchanged.', choice: 'A sentinel value; `null` would be another reasonable choice.', when: 'Reporting "nothing" in a list of results.' },
    { line: 15, what: 'Records the root as the removed value.', why: 'In a min-heap the root is always the smallest value.', how: 'Reading index 0 is O(1).', choice: 'This is the reason to use a heap: the minimum is always one read away.', when: 'Every peek and every pop of a heap.' },
    { line: 16, what: 'Removes the last slot and keeps its value.', why: 'Removing the last slot is the only removal that keeps the tree complete.', how: '`pop` shortens the array by one.', choice: 'Moving the last value to the root, rather than shifting the whole array, keeps pop O(log n).', when: 'The first half of every heap removal.' },
    { line: 17, what: 'Checks whether anything is left.', why: 'If the heap had one value, there is no root left to fill.', how: 'Skips the sift-down when empty.', choice: 'A guard rather than writing into an empty array, which would add a slot back.', when: 'Edge case of a one-element heap.' },
    { line: 18, what: 'Puts the last value at the root.', why: 'The root slot is empty and the shape must stay complete.', how: 'That value is usually large, so the order is broken at the top.', choice: 'This plus sift-down is the standard O(log n) removal.', when: 'The second half of every heap pop.' },
    { line: 19, what: 'Starts at the root.', why: 'The only possible violation is between the root and its children.', how: '`i` is the slot being fixed.', choice: 'Tracking the index of the moving value.', when: 'Sift-down, after every heap pop.' },
    { line: 20, what: 'Repeats until the value settles.', why: 'Each pass fixes one level and moves the problem down one level.', how: 'Ends through the `break` on line 25.', choice: 'An endless `for (;;)` with one exit reads more simply than a compound loop condition here.', when: 'Loops whose exit is decided in the middle.' },
    { line: 21, what: 'Computes the two children’s indices.', why: 'The value must be compared with both.', how: 'They may be past the end of the array, which means the child does not exist.', choice: 'Computing both up front keeps the comparisons below uniform.', when: 'Any array-stored binary tree.' },
    { line: 22, what: 'Assumes the current slot is the smallest.', why: 'If neither child is smaller, nothing needs to move.', how: '`m` will hold the index of the smallest of the three.', choice: 'Finding the minimum of three before swapping, so the swap is always with the smaller child.', when: 'Picking the best of a few candidates.' },
    { line: 23, what: 'Compares with the left child, if it exists.', why: 'A smaller child must move up.', how: 'Updates `m` if the left child is smaller.', choice: 'Checking `l < heap.length` first so a missing child is never read.', when: 'Bounds-checked comparison.' },
    { line: 24, what: 'Compares with the right child, if it exists.', why: 'Swapping with the larger child would put a larger value above the smaller one — a new violation.', how: 'Compares against the current best, not against the parent.', choice: 'Comparing with `heap[m]` is what selects the smaller of the two children.', when: 'Sift-down in any binary heap.' },
    { line: 25, what: 'Stops if the value is no larger than its children.', why: 'The order now holds everywhere.', how: 'Leaves the loop.', choice: 'Stopping early is what makes pop O(log n) at worst and often less.', when: 'Ending a sift in either direction.' },
    { line: 26, what: 'Swaps the value with its smaller child.', why: 'The smaller child can be a parent of the other child; the value moves down one level.', how: 'Same swap idiom as line 9.', choice: 'One swap per level; the shift-and-write-once trick works here too.', when: 'Moving a value down a tree path.' },
    { line: 27, what: 'Follows the value down.', why: 'It may still be larger than its new children.', how: 'At most log₂(n) moves.', choice: 'Iteration again, for the same reason as line 10.', when: 'Continuing a sift.' },
    { line: 32, what: 'Returns the removed values in order.', why: 'They are the observable behaviour of the heap.', how: 'Pushes produce no output; each pop produces one value or -1.', choice: 'Returning the list rather than printing, so it can be checked.', when: 'Any operation-replay test.' },
  ],
  complexity: { time: 'O(log n) per push or pop', space: 'O(n)', reason: 'Sift-up and sift-down each walk one root-to-leaf path, and a complete tree with n values has height ⌊log₂ n⌋. The array holds the n values.' },
  teaching: {
    statement: 'Build a min-heap: a collection that accepts numbers (push) and removes and reports the smallest one present (pop). Process a list of operations and report, in order, what each pop removed — or -1 if the heap was empty at the time.',
    inputFormat: 'A list of operations, each "push x" or "pop".',
    outputFormat: 'The values removed by the pops, in order.',
    intuition: 'Keep the values in a tree where every parent is no larger than its children: the smallest is then always at the top. Store the tree in an array so the shape is free.',
    bruteForce: 'Keep a sorted array (O(n) per push) or an unsorted one and scan for the minimum on each pop (O(n) per pop).',
    optimal: 'A binary heap: push appends and sifts up, pop moves the last value to the root and sifts down. Both O(log n).',
    edgeCases: ['A pop on an empty heap records -1.', 'Pushing equal values: either may come out first; the value is the same.', 'Popping the only value leaves an empty heap with no sift-down.'],
    mistakes: ['Swapping with the larger child during sift-down.', 'Forgetting that a missing right child is past the end of the array.', 'Moving the root out and shifting the whole array left, which is O(n).'],
    hints: ['Where is the smallest value kept, always?', 'After adding a value at the bottom, which single path can be out of order?', 'When the root is removed, which slot can disappear without changing the tree’s shape?'],
    interview: 'Draw the array and the tree side by side, state the index formulas, and do one push and one pop. Mention `heapify` in O(n) for building from a list, and that most languages ship a heap (`PriorityQueue`, `heapq`).',
  },
  examples: [
    { name: 'Push and pop mixed', raw: { ops: 'push 5, push 3, push 8, pop, push 1, pop, pop' }, why: '3 sifts above 5; 1 sifts to the root; pops come out 3, 1, 5.' },
    { name: 'Pop on empty', raw: { ops: 'pop, push 2, pop' }, why: 'The first pop has nothing to remove.' },
    { name: 'Sift-down with two children', raw: { ops: 'push 1, push 4, push 2, push 7, push 5, push 3, pop, pop' }, why: 'After the first pop, 3 lands at the root and must choose between children 4 and 2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_OPS);
    const ops: string[] = [];
    for (let k = 0; k < n; k++) ops.push(rand() < 0.6 ? `push ${String(randInt(rand, 0, 40))}` : 'pop');
    return { ops: ops.join(', ') };
  },
};
