import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type Entry = readonly [string, number | null];

export interface CompactInput {
  /** SSTables from oldest to newest; each sorted by key with unique keys; null = tombstone. */
  readonly tables: ReadonlyArray<ReadonlyArray<Entry>>;
  /** True when no older data exists below this level, so tombstones can be dropped. */
  readonly bottommost: boolean;
}

export interface CompactOutput {
  readonly entries: ReadonlyArray<Entry>;
  readonly overwritten: number;
  readonly droppedTombstones: number;
}

export function solve(input: CompactInput, rec: Recorder): CompactOutput {
  const latest = new Map<string, number | null>();
  let overwritten = 0;
  input.tables.forEach((t, i) => {
    t.forEach(([k], j) => { if (j > 0 && (t[j - 1]?.[0] ?? '') >= k) throw new Error(`Table ${String(i)} must be sorted with unique keys`); });
    for (const [k, v] of t) {
      if (latest.has(k)) overwritten++;
      latest.set(k, v);
    }
    rec.step(`Apply table ${String(i)} (newer wins) → ${String(latest.size)} keys`, { keys: latest.size });
  });
  let droppedTombstones = 0;
  const entries: Entry[] = [];
  for (const k of [...latest.keys()].sort()) {
    const v = latest.get(k) ?? null;
    if (v === null && input.bottommost) { droppedTombstones++; continue; }
    entries.push([k, v]);
  }
  rec.step(`Output ${String(entries.length)} entries; ${String(droppedTombstones)} tombstone(s) dropped`, { droppedTombstones });
  return { entries, overwritten, droppedTombstones };
}

const tables: Entry[][] = [
  [['a', 1], ['b', 2], ['c', 3]],
  [['b', null], ['d', 4]],
  [['a', 9], ['e', null]],
];

export const p054: BankProblem<CompactInput, CompactOutput> = {
  id: 'sd-054',
  source: { number: 54, title: 'Compact Multiple SSTables', section: 'Databases', topics: ['LSM Trees', 'SSTables', 'Hash Map'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(54, 'Compact Multiple SSTables', 'Databases'),
  statement:
    'An LSM tree compacts several sorted string tables (SSTables) into one. Tables are given oldest to newest; for each key the newest value wins; null is a tombstone (a delete). Tombstones may be dropped only when compacting into the bottommost level; otherwise they must be kept. ' +
    'Return the merged sorted entries, how many older values were overwritten, and how many tombstones were dropped. Each input table must be sorted with unique keys.',
  scenario: 'A write-heavy time-series store keeps appending small files. Compaction merges them so reads touch fewer files and deleted data finally frees space.',
  requirements: ['Newest wins.', 'Tombstones dropped only at the bottom.', 'Sorted output.'],
  constraints: ['Whole tables fit in memory (a hash map), unlike real streaming merges.'],
  input: '{ tables: [key, value | null][][], bottommost }',
  output: '{ entries, overwritten, droppedTombstones }',
  concepts: ['log-structured merge trees', 'tombstones', 'compaction levels', 'space vs write amplification'],
  prerequisites: ['Problem 55 (two-table merge)'],
  intuition: 'Replay tables in age order into a map; the last write per key survives. A tombstone must survive too, unless nothing older exists anywhere that it could be hiding.',
  algorithm: ['Validate each table.', 'Apply oldest → newest into a map.', 'Sort keys; drop tombstones only if bottommost.'],
  pseudocode: ['for t in tables (old → new): for k, v in t: latest[k] = v', 'out = [(k, v) for k in sorted(latest) if not (v is null and bottommost)]'],
  solve,
  code: [
    { src: 'if (latest.has(k)) overwritten++;', what: 'Counts superseded values.', why: 'Shows the space compaction reclaims.', how: 'A newer table has the same key.' },
    { src: 'latest.set(k, v);', what: 'Newer value wins.', why: 'Tables are applied oldest first.', how: 'Overwrite in the map.' },
    { src: 'for (const k of [...latest.keys()].sort()) {', what: 'Sorted output.', why: 'An SSTable must be sorted for binary search and merging.', how: 'Sort the key set.' },
    { src: 'if (v === null && input.bottommost) { droppedTombstones++; continue; }', what: 'Tombstone garbage collection.', why: 'Dropping a tombstone above older data would bring the deleted value back.', how: 'Only at the bottom level.', alternative: 'Tombstones can also carry a timestamp and be dropped after a grace period (Cassandra’s gc_grace).' },
  ],
  sample: { tables, bottommost: true },
  cases: [
    { name: 'bottommost compaction', kind: 'example', input: { tables, bottommost: true }, expected: { entries: [['a', 9], ['c', 3], ['d', 4]], overwritten: 2, droppedTombstones: 2 }, why: 'b and e were deleted.' },
    { name: 'no tables', kind: 'edge', input: { tables: [], bottommost: true }, expected: { entries: [], overwritten: 0, droppedTombstones: 0 }, why: 'Nothing to merge.' },
    { name: 'compacting an upper level', kind: 'failure', input: { tables, bottommost: false }, expected: { entries: [['a', 9], ['b', null], ['c', 3], ['d', 4], ['e', null]], overwritten: 2, droppedTombstones: 0 }, why: 'Older levels may still hold b and e; dropping the tombstones here would resurrect them.' },
  ],
  invalid: [{ name: 'unsorted table', input: { tables: [[['b', 1], ['a', 2]]], bottommost: true }, error: 'sorted with unique keys', why: 'Not an SSTable.' }],
  failureScenarios: ['Dropping tombstones above the bottom resurrects deleted data.', 'Compaction falling behind writes makes reads check ever more files.'],
  alternatives: [
    { name: 'Size-tiered compaction', tradeoff: 'Lower write amplification; more space and read cost.' },
    { name: 'Leveled compaction', tradeoff: 'Better reads and space; more rewriting.' },
  ],
  complexity: { time: 'O(N log N)', space: 'O(N)', note: 'A k-way streaming merge (heap) needs only O(k) memory.' },
  mistakes: ['Applying tables newest first.', 'Always dropping tombstones.', 'Forgetting to sort.'],
  hints: ['In what order do you apply the tables?', 'What is a tombstone protecting?', 'Is anything older below?'],
  practice: ['Rewrite with a k-way heap merge.', 'Add sequence numbers instead of table order.'],
  assessment: [
    { competency: 'predictive', prompt: 'Old [x=1], new [x=null], bottommost. Output?', options: ['[]', '[x=null]', '[x=1]'], answer: 0, why: 'Deleted and nothing older.' },
    { competency: 'conceptual', prompt: 'Why must non-bottom compactions keep tombstones?', answer: 'Older copies of the key may exist in lower levels, and only the tombstone stops them from being read again.', why: 'Resurrection.' },
  ],
};
