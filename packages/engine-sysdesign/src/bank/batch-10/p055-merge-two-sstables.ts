import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type Entry = readonly [string, number | null];

export interface MergeInput {
  readonly newer: ReadonlyArray<Entry>;
  readonly older: ReadonlyArray<Entry>;
  readonly bottommost: boolean;
}

export interface MergeOutput {
  readonly entries: ReadonlyArray<Entry>;
  readonly comparisons: number;
}

export function solve(input: MergeInput, rec: Recorder): MergeOutput {
  for (const [name, t] of [['newer', input.newer], ['older', input.older]] as const) {
    t.forEach(([k], j) => { if (j > 0 && (t[j - 1]?.[0] ?? '') >= k) throw new Error(`${name} must be sorted with unique keys`); });
  }
  const out: Entry[] = [];
  const emit = (e: Entry): void => { if (!(e[1] === null && input.bottommost)) out.push(e); };
  let i = 0;
  let j = 0;
  let comparisons = 0;
  while (i < input.newer.length && j < input.older.length) {
    const a = input.newer[i];
    const b = input.older[j];
    if (a === undefined || b === undefined) break;
    comparisons++;
    if (a[0] < b[0]) { emit(a); i++; } else if (b[0] < a[0]) { emit(b); j++; } else { emit(a); i++; j++; }
    rec.step(`compare ${a[0]} | ${b[0]} → ${a[0] <= b[0] ? `newer ${a[0]}` : `older ${b[0]}`}${a[0] === b[0] ? ' (older copy discarded)' : ''}`, { i, j, comparisons });
  }
  for (; i < input.newer.length; i++) { const e = input.newer[i]; if (e !== undefined) emit(e); }
  for (; j < input.older.length; j++) { const e = input.older[j]; if (e !== undefined) emit(e); }
  return { entries: out, comparisons };
}

const newer: Entry[] = [['b', 20], ['d', null], ['f', 60]];
const older: Entry[] = [['a', 1], ['b', 2], ['c', 3], ['d', 4]];

export const p055: BankProblem<MergeInput, MergeOutput> = {
  id: 'sd-055',
  source: { number: 55, title: 'Compact Two SSTables', section: 'Databases', topics: ['LSM Trees', 'SSTables', 'Two Pointers'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(55, 'Compact Two SSTables', 'Databases'),
  statement:
    'Merge a newer and an older SSTable (each sorted, unique keys) in one pass with two pointers: emit the smaller key; on equal keys emit the newer entry and skip the older. Tombstones (null) are dropped only when bottommost. ' +
    'Return the merged entries and the number of key comparisons made.',
  scenario: 'Compaction must stream through files far bigger than memory. Two pointers read each file once, front to back.',
  requirements: ['Single pass, O(1) extra memory besides output.', 'Newer wins on ties.', 'Tombstone rule as in problem 54.'],
  constraints: ['Comparisons counted only while both tables have entries.'],
  input: '{ newer, older, bottommost }',
  output: '{ entries, comparisons }',
  concepts: ['two-pointer merge', 'streaming compaction', 'sequential I/O', 'tombstones'],
  prerequisites: ['Merge step of merge sort'],
  intuition: 'Like merging two sorted decks of cards: always take the smaller top card; if both tops show the same key, keep the newer and throw the older away.',
  algorithm: ['While both have entries: compare heads.', 'Emit smaller (or newer on tie), advance.', 'Copy the rest.'],
  pseudocode: ['while i < n and j < m:', '  if a[i] < b[j]: emit a[i++]', '  elif b[j] < a[i]: emit b[j++]', '  else: emit a[i++]; j++'],
  solve,
  code: [
    { src: 'const emit = (e: Entry): void => { if (!(e[1] === null && input.bottommost)) out.push(e); };', what: 'Output with the tombstone rule.', why: 'Deletes can be forgotten only at the bottom.', how: 'Skips null values when bottommost.' },
    { src: 'if (a[0] < b[0]) { emit(a); i++; }', what: 'Newer head is smaller.', why: 'Output must stay sorted.', how: 'Advance newer.' },
    { src: 'else { emit(a); i++; j++; }', what: 'Same key in both.', why: 'The newer write supersedes the older one.', how: 'Emit newer, skip both.', alternative: 'With k tables, a min-heap of heads generalises this (problem 54).' },
    { src: 'for (; i < input.newer.length; i++)', what: 'Copies the leftovers.', why: 'Once one side is empty no comparisons are needed.', how: 'Straight copy.' },
  ],
  sample: { newer, older, bottommost: true },
  cases: [
    { name: 'merge to the bottom', kind: 'example', input: { newer, older, bottommost: true }, expected: { entries: [['a', 1], ['b', 20], ['c', 3], ['f', 60]], comparisons: 4 }, why: 'd was deleted; f follows after older runs out.' },
    { name: 'one side empty', kind: 'edge', input: { newer: [], older, bottommost: false }, expected: { entries: older, comparisons: 0 }, why: 'A copy.' },
    { name: 'upper-level merge keeps the tombstone', kind: 'failure', input: { newer, older, bottommost: false }, expected: { entries: [['a', 1], ['b', 20], ['c', 3], ['d', null], ['f', 60]], comparisons: 4 }, why: 'An older d may still live further down.' },
  ],
  invalid: [{ name: 'duplicate key', input: { newer: [['a', 1], ['a', 2]], older: [], bottommost: true }, error: 'sorted with unique keys', why: 'Not an SSTable.' }],
  failureScenarios: ['Taking the older entry on ties brings back stale data.', 'Dropping tombstones above the bottom resurrects deletes (the failure case shows them kept).'],
  alternatives: [
    { name: 'Hash-map merge (problem 54)', tradeoff: 'Simple; needs memory for every key.' },
    { name: 'Sort the concatenation', tradeoff: 'Simple; O(n log n) and random access.' },
  ],
  complexity: { time: 'O(n + m)', space: 'O(1) besides output', note: '' },
  mistakes: ['Emitting both entries for an equal key.', 'Advancing only one pointer on a tie.', 'Forgetting the leftovers.'],
  hints: ['Which head is smaller?', 'What if both heads have the same key?', 'What is left at the end?'],
  practice: ['Count comparisons when newer has all keys smaller than older.', 'Extend to three tables.'],
  assessment: [
    { competency: 'predictive', prompt: 'newer [x=5], older [x=1, y=2]. Output?', options: ['x=5, y=2', 'x=1, y=2', 'x=5, x=1, y=2'], answer: 0, why: 'Newer wins on x.' },
    { competency: 'conceptual', prompt: 'Why is a two-pointer merge suited to compaction?', answer: 'It reads each file once sequentially with constant memory, which works for files larger than RAM.', why: 'Streaming.' },
  ],
};
