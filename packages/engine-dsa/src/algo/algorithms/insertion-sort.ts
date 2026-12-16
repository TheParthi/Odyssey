import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef } from '../types.js';
import { credit } from './maths/kit.js';
import { insertionBrute } from './sorting/sorts.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  const a = nums.slice();
  for (let i = 1; i < a.length; i++) {
    const key = a[i];
    let j = i - 1;
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = key;
  }
  return a;
}`;

export const insertionSort: AlgorithmDef<In, number[]> = {
  id: 'insertion-sort',
  title: 'Insertion sort',
  source: credit(1013, 'Insertion Sorting', 86, 'insertion-sorting'),
  optimalName: 'Hold the number aside and shift',
  approaches: [insertionBrute],
  family: 'search-sort',
  catalogueIds: ['t1013'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers, commas between. Up to 12.' }],
  limits: '1–12 numbers from -99 to 99.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 12, lo: -99, hi: 99 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  run({ nums }, t) {
    const a = nums.slice();
    const prefix = (n: number) => Array.from({ length: n }, (_, k) => k);
    t.emit('copy', 2, `Work on a copy, so the caller's array is left as it was. The first element on its own is already a sorted prefix.`, arrayViz(a, { settled: [0] }), [['a', a]]);
    for (let i = 1; i < a.length; i++) {
      t.emit('next', 3, `i = ${String(i)}: indices 0–${String(i - 1)} are sorted; a[${String(i)}] is next.`, arrayViz(a, { marks: { i }, settled: prefix(i) }), [['i', i]]);
      const key = a[i] ?? 0;
      t.emit('take', 4, `Hold key = ${String(key)}. Its slot may be overwritten by the shifts that follow.`, arrayViz(a, { marks: { i }, highlight: [i], settled: prefix(i) }), [['i', i], ['key', key]]);
      let j = i - 1;
      t.emit('scan', 5, `Compare from the element just left of it, index ${String(j)}.`, arrayViz(a, { marks: { i, j }, highlight: [j], settled: prefix(i) }), [['i', i], ['key', key], ['j', j]]);
      while (j >= 0 && (a[j] ?? 0) > key) {
        a[j + 1] = a[j] ?? 0;
        t.emit('shift', 7, `${String(a[j])} > ${String(key)}, so shift it one place right, to index ${String(j + 1)}.`, arrayViz(a, { marks: { i, j }, highlight: [j, j + 1], settled: prefix(i) }), [['i', i], ['key', key], ['j', j]]);
        j--;
        t.emit('step', 8, `Move one place further left: j = ${String(j)}.`, arrayViz(a, { marks: j >= 0 ? { i, j } : { i }, highlight: j >= 0 ? [j] : [], settled: prefix(i) }), [['i', i], ['key', key], ['j', j]]);
      }
      t.emit('stop', 6, j < 0 ? `Reached the front: ${String(key)} is the smallest so far.` : `${String(a[j])} ≤ ${String(key)}, so the shifting stops here.`, arrayViz(a, { marks: j >= 0 ? { i, j } : { i }, settled: prefix(i) }), [['i', i], ['key', key], ['j', j]]);
      a[j + 1] = key;
      t.emit('place', 10, `Drop ${String(key)} into the gap at index ${String(j + 1)}. Indices 0–${String(i)} are now sorted.`, arrayViz(a, { highlight: [j + 1], settled: prefix(i + 1) }), [['i', i], ['key', key], ['j', j]]);
    }
    t.emit('done', 12, `Every element has been inserted into the sorted prefix: [${a.join(', ')}].`, arrayViz(a, { settled: prefix(a.length) }), [['a', a]]);
    return a;
  },
  oracle({ nums }) {
    return [...nums].sort((x, y) => x - y);
  },
  format: (o) => `[${o.join(', ')}]`,
  listing,
  syntaxLines: [9, 11, 13],
  notes: [
    { line: 1, what: 'Declares the sort over one array.', why: 'The playground passes `{ nums }`.', how: 'Returns a new sorted array.', choice: 'Returning a copy rather than sorting in place leaves the input unchanged for the caller.', when: 'Library-style functions that should not surprise their caller.' },
    { line: 2, what: 'Copies the input.', why: "So the shifts below do not change the caller's array.", how: '`slice()` with no arguments copies every element.', choice: 'Sorting in place saves O(n) memory and is the textbook version; a copy is the safer default when the caller did not ask for mutation.', when: 'When ownership of the data is unclear.' },
    { line: 3, what: 'Grows a sorted prefix one element at a time.', why: 'Before iteration i, indices 0..i−1 are sorted — the loop\'s invariant.', how: 'Starts at 1 because a one-element prefix is already sorted.', choice: 'Insertion sort rather than selection sort: it stops early on nearly sorted input, so it is O(n) there, and it is stable.', when: 'Small or nearly sorted arrays — production sorts switch to it below a few dozen elements.' },
    { line: 4, what: 'Holds the element being inserted.', why: 'Its slot will be overwritten by the first shift.', how: 'A plain copy of a[i].', choice: 'Shifting with a held key does one write per move; swapping neighbours does three.', when: 'Any "open a gap and drop it in" operation.' },
    { line: 5, what: 'Starts comparing just left of the key.', why: 'The sorted prefix is searched from its right end, nearest the key.', how: 'j starts at i − 1 and walks left.', choice: 'A linear walk rather than binary search: binary search finds the spot in O(log n) comparisons, but the shifting is still O(n), so it rarely pays.', when: 'Scanning back through recently placed items.' },
    { line: 6, what: 'Keeps going while there is an element and it is larger than the key.', why: 'Larger elements must move right to make room.', how: '`j >= 0` is tested first, so `a[-1]` is never compared.', choice: 'Strictly greater keeps equal elements in their original order — this is what makes the sort stable. `>=` would make it unstable.', when: 'Stable ordering matters when sorting records by one field after another.' },
    { line: 7, what: 'Shifts the larger element one place right.', why: 'Opens a gap for the key.', how: 'Overwrites a[j+1], which is the key\'s old slot or a value already copied right.', choice: 'One assignment per step; nothing is lost because the key is held in `key`.', when: 'Inserting into an array.' },
    { line: 8, what: 'Moves the comparison one place left.', why: 'To test the next element of the sorted prefix.', how: 'j decreases and may reach −1, which the loop test on line 6 handles.', choice: 'A decrement rather than recomputing the index keeps the walk O(1) per step.', when: 'Backward scans over an already-processed prefix.' },
    { line: 10, what: 'Places the key into the gap.', why: 'Everything left of j+1 is ≤ key and everything right of it is > key.', how: 'One write into the slot the shifts opened.', choice: 'Writing once at the end instead of swapping step by step.', when: 'Completing an insertion.' },
    { line: 12, what: 'Returns the sorted copy.', why: 'After the loop the whole array is the sorted prefix.', how: 'The same array object built on line 2.', choice: 'Returning the result makes the function usable in an expression.', when: 'Pure functions that build and return a new value.' },
  ],
  complexity: { time: 'O(n²) worst, O(n) on sorted input', space: 'O(n) here for the copy; O(1) extra when sorting in place', reason: 'The inner loop runs once per larger element to the key\'s left — the number of inversions — which is at most n(n−1)/2 and zero for sorted input.' },
  teaching: {
    statement: 'Sort a list of numbers into increasing order by taking each element in turn and inserting it into its place among the elements before it.',
    inputFormat: 'A list of whole numbers.',
    outputFormat: 'The same numbers in increasing order.',
    intuition: 'It is how most people sort a hand of cards: keep the cards you have looked at in order, and slide each new card left until it sits behind a smaller one.',
    bruteForce: 'Selection sort: repeatedly find the smallest remaining element — always O(n²) comparisons, even on sorted input.',
    optimal: 'For general input, O(n log n) sorts (merge, heap, quick) are better; insertion sort is the right choice for small or nearly sorted inputs, and it is stable.',
    edgeCases: ['Already sorted → no shifts at all.', 'Reverse sorted → the most shifts possible.', 'Duplicates keep their original order.', 'One element.'],
    mistakes: ['Losing the key by not saving it before shifting.', 'Testing `a[j] > key` before `j >= 0`.', 'Using `>=`, which breaks stability.'],
    hints: ['What is true about indices 0..i−1 before you look at index i?', 'Where must a[i] go in that sorted prefix?', 'How do you open a gap without losing a value?'],
    interview: 'Give the invariant, the stability argument and the adaptive O(n) best case, and say where it is used in practice: small runs inside hybrid sorts.',
  },
  examples: [
    { name: 'Unsorted', raw: { nums: '5, 2, 4, 6, 1, 3' }, why: 'Every kind of move: no shift, a short shift, a shift to the front.' },
    { name: 'Already sorted', raw: { nums: '1, 2, 3, 4' }, why: 'The inner loop never runs: n − 1 comparisons.' },
    { name: 'Reverse', raw: { nums: '4, 3, 2, 1' }, why: 'Every element shifts to the front: the worst case.' },
    { name: 'Duplicates', raw: { nums: '3, 1, 3, 2' }, why: 'The two 3s keep their order.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    return { nums: Array.from({ length: n }, () => randInt(rand, -15, 15)).join(', ') };
  },
};
