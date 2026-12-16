import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface SplitInput {
  /** The leaf's keys, sorted ascending, no duplicates. */
  readonly keys: ReadonlyArray<number>;
  /** Most keys a node may hold. */
  readonly maxKeys: number;
  readonly insert: number;
}

export type SplitOutput =
  | { readonly split: false; readonly node: ReadonlyArray<number> }
  | { readonly split: true; readonly left: ReadonlyArray<number>; readonly promoted: number; readonly right: ReadonlyArray<number> };

export function solve(input: SplitInput, rec: Recorder): SplitOutput {
  const { keys, maxKeys, insert } = input;
  if (!Number.isInteger(maxKeys) || maxKeys < 2) throw new Error('maxKeys must be a whole number ≥ 2');
  if (keys.length > maxKeys) throw new Error('The leaf already holds more keys than allowed');
  for (let i = 1; i < keys.length; i++) if ((keys[i] ?? 0) <= (keys[i - 1] ?? 0)) throw new Error('keys must be sorted ascending without duplicates');
  if (keys.includes(insert)) throw new Error(`${String(insert)} is already in the leaf`);
  let lo = 0;
  let hi = keys.length;
  while (lo < hi) { const mid = (lo + hi) >>> 1; if ((keys[mid] ?? 0) < insert) lo = mid + 1; else hi = mid; }
  const all = [...keys.slice(0, lo), insert, ...keys.slice(lo)];
  rec.step(`Binary search puts ${String(insert)} at position ${String(lo)}: [${all.join(', ')}]`, { all });
  if (all.length <= maxKeys) { rec.step('Still within maxKeys: no split', { node: all }); return { split: false, node: all }; }
  const mid = Math.floor(all.length / 2);
  const out = { split: true as const, left: all.slice(0, mid), promoted: all[mid] ?? 0, right: all.slice(mid + 1) };
  rec.step(`Overflow (${String(all.length)} > ${String(maxKeys)}): promote the middle key ${String(out.promoted)} to the parent; left [${out.left.join(', ')}], right [${out.right.join(', ')}]`, out);
  return out;
}

export const p046: BankProblem<SplitInput, SplitOutput> = {
  id: 'sd-046',
  source: { number: 46, title: 'Promote a Key During a B-Tree Split', section: 'Databases', topics: ['B-Trees', 'Indexing', 'Binary Search'], difficulty: 'Medium', access: 'free' },
  credit: credit(46, 'Promote a Key During a B-Tree Split', 'Databases'),
  statement:
    'Insert a key into a sorted B-tree leaf that may hold at most maxKeys keys. Find its position with binary search. If the leaf still fits, return it. If it overflows, split it: the key at index floor(n / 2) of the n keys moves up to the parent, ' +
    'the keys before it form the left leaf and the keys after it the right leaf.',
  scenario: 'A database index page is full and a new order id arrives. The engine must split the page and tell the parent which key now separates the two halves — the operation that keeps every lookup a few page reads deep.',
  requirements: ['Binary search for the insert position.', 'Split only when over maxKeys.', 'Promote the key at floor(n / 2); it appears in neither half.', 'Refuse duplicates and unsorted input.'],
  constraints: ['Leaf only; propagating the split upward is the practice exercise.'],
  input: '{ keys, maxKeys, insert }',
  output: '{ split: false, node } | { split: true, left, promoted, right }',
  concepts: ['B-tree pages', 'node split', 'separator keys', 'balanced height'],
  prerequisites: ['Binary search'],
  intuition: 'A full page splits in two and pushes one key up as the signpost: everything smaller goes left, everything larger goes right.',
  algorithm: ['Validate.', 'Binary-search the position and insert.', 'If within the limit, done.', 'Else split around the middle and promote it.'],
  pseudocode: ['i = lower_bound(keys, x); all = keys[:i] + [x] + keys[i:]', 'if len(all) <= max: return all', 'm = len(all) // 2', 'return all[:m], all[m], all[m+1:]'],
  solve,
  code: [
    { src: 'while (lo < hi) { const mid = (lo + hi) >>> 1; if ((keys[mid] ?? 0) < insert) lo = mid + 1; else hi = mid; }', what: 'Finds the insert position.', why: 'Pages hold many keys; binary search keeps the in-page work logarithmic.', how: 'Lower bound: the first key not smaller than the new one.' },
    { src: 'if (all.length <= maxKeys)', what: 'No overflow, no split.', why: 'Most inserts end here, which is why B-trees are cheap to update.', how: 'Returns the enlarged leaf.' },
    { src: 'const mid = Math.floor(all.length / 2);', what: 'Chooses the separator.', why: 'Splitting in the middle keeps both halves at least half full.', how: 'For an even count the right half is one key shorter.', alternative: 'B+-trees copy (not move) the separator up and keep all keys in leaves, so range scans walk only leaves.' },
    { src: 'promoted: all[mid] ?? 0', what: 'The key that moves to the parent.', why: 'The parent needs it to route searches to the correct half.', how: 'It is removed from both halves.' },
  ],
  sample: { keys: [10, 20, 30, 40], maxKeys: 4, insert: 25 },
  cases: [
    { name: 'overflow splits around 25', kind: 'example', input: { keys: [10, 20, 30, 40], maxKeys: 4, insert: 25 }, expected: { split: true, left: [10, 20], promoted: 25, right: [30, 40] }, why: 'Five keys; the middle one goes up.' },
    { name: 'room left', kind: 'edge', input: { keys: [10, 20], maxKeys: 3, insert: 5 }, expected: { split: false, node: [5, 10, 20] }, why: 'Insert at the front, no split.' },
    { name: 'even count after insert', kind: 'edge', input: { keys: [1, 2, 3], maxKeys: 3, insert: 4 }, expected: { split: true, left: [1, 2], promoted: 3, right: [4] }, why: 'floor(4 / 2) = 2.' },
    { name: 'sequential inserts always split the right edge', kind: 'failure', input: { keys: [1, 2, 3, 4], maxKeys: 4, insert: 5 }, expected: { split: true, left: [1, 2], promoted: 3, right: [4, 5] }, why: 'Monotonic keys leave half-empty pages behind; some engines split unevenly for this case.' },
  ],
  invalid: [{ name: 'duplicate key', input: { keys: [1, 2], maxKeys: 3, insert: 2 }, error: 'already in the leaf', why: 'Unique index.' }],
  failureScenarios: ['Monotonically increasing keys (auto-increment ids) always split the rightmost page and leave others half full.', 'A split must be crash-safe: half-written pages are why engines log page changes (WAL).'],
  alternatives: [
    { name: 'LSM tree', tradeoff: 'No in-place page splits; writes are sequential, reads may check several files.' },
    { name: 'Right-biased split for sequential keys', tradeoff: 'Keeps pages full for append-only workloads; worse for random inserts.' },
  ],
  complexity: { time: 'O(log m) search + O(m) copy', space: 'O(m)', note: 'm = keys per page.' },
  mistakes: ['Keeping the promoted key in a half as well (in a plain B-tree).', 'Splitting before the page is actually over the limit.', 'Linear search in large pages.'],
  hints: ['Where does the new key go in sorted order?', 'Is the page now too big?', 'Which key should the parent use to tell the halves apart?'],
  practice: ['The parent is also full: carry the promoted key up and split the parent too.', 'Insert 1..20 into an empty tree with maxKeys 3 and count the splits.'],
  assessment: [
    { competency: 'predictive', prompt: 'Leaf [5, 15, 25], maxKeys 3, insert 20. Promoted key?', options: ['15', '20', '25', 'no split'], answer: 1, why: '[5, 15, 20, 25] → index 2 is 20.' },
    { competency: 'conceptual', prompt: 'Why do splits keep a B-tree’s height low?', answer: 'Height grows only when the root splits, and each level multiplies fan-out, so millions of keys fit in 3–4 levels.', why: 'Balanced growth.' },
  ],
};
