import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

/** A change from the source database's log; `lsn` (log sequence number) is gap-free from `startLsn`. */
export type Change =
  | { readonly lsn: number; readonly op: 'upsert'; readonly key: string; readonly value: string }
  | { readonly lsn: number; readonly op: 'delete'; readonly key: string };

export interface CdcInput {
  readonly startLsn: number;
  /** Changes as they arrive from the network: possibly out of order and duplicated. */
  readonly arrivals: ReadonlyArray<Change>;
}

export interface CdcOutput {
  readonly table: Readonly<Record<string, string>>;
  /** LSNs in the order they were applied. */
  readonly appliedOrder: ReadonlyArray<number>;
  /** The next LSN the replica is waiting for. */
  readonly nextLsn: number;
  /** LSNs held back because an earlier one has not arrived. */
  readonly buffered: ReadonlyArray<number>;
}

export function solve(input: CdcInput, rec: Recorder): CdcOutput {
  const table: Record<string, string> = {};
  const buffer = new Map<number, Change>();
  const appliedOrder: number[] = [];
  let next = input.startLsn;
  for (const c of input.arrivals) {
    if (!Number.isInteger(c.lsn)) throw new Error('lsn must be a whole number');
    if (c.lsn < next || buffer.has(c.lsn)) { rec.step(`lsn ${String(c.lsn)} is a duplicate → ignored`, { next }); continue; }
    buffer.set(c.lsn, c);
    let ready = buffer.get(next);
    while (ready !== undefined) {
      if (ready.op === 'upsert') table[ready.key] = ready.value;
      else delete table[ready.key];
      appliedOrder.push(ready.lsn);
      buffer.delete(next);
      next++;
      ready = buffer.get(next);
    }
    rec.step(`lsn ${String(c.lsn)} arrived; applied through ${String(next - 1)}; waiting for ${String(next)}${buffer.size > 0 ? `, holding ${[...buffer.keys()].sort((a, b) => a - b).join(', ')}` : ''}`, { table: { ...table }, next, buffered: [...buffer.keys()] });
  }
  return { table, appliedOrder, nextLsn: next, buffered: [...buffer.keys()].sort((a, b) => a - b) };
}

const up = (lsn: number, key: string, value: string): Change => ({ lsn, op: 'upsert', key, value });
const del = (lsn: number, key: string): Change => ({ lsn, op: 'delete', key });

export const p037: BankProblem<CdcInput, CdcOutput> = {
  id: 'sd-037',
  source: { number: 37, title: 'Apply Ordered CDC Changes', section: 'Communication Patterns', topics: ['Change Data Capture', 'Versioning', 'Tombstones'], difficulty: 'Medium', access: 'free' },
  credit: credit(37, 'Apply Ordered CDC Changes', 'Communication Patterns'),
  statement:
    'A replica consumes change-data-capture (CDC) events from a database log. Each has a gap-free log sequence number (LSN) starting at startLsn; events can arrive out of order or twice. ' +
    'Apply changes strictly in LSN order: hold early arrivals in a buffer until every earlier LSN has been applied, ignore duplicates, upsert or delete rows. Return the table, the order applied, the next LSN awaited and anything still buffered.',
  scenario: 'A search index is fed from the orders database. Two updates to the same order arrive swapped; applying them as they come leaves the index showing the older status forever.',
  requirements: ['Never apply LSN n before n − 1.', 'An LSN below the next expected, or already buffered, is a duplicate.', 'Delete removes the row.'],
  constraints: ['LSNs are gap-free in the source; a missing one is late, not absent.'],
  input: '{ startLsn, arrivals: (upsert { lsn, key, value } | delete { lsn, key })[] }',
  output: '{ table, appliedOrder, nextLsn, buffered }',
  concepts: ['change data capture', 'log sequence numbers', 'reorder buffers', 'head-of-line blocking'],
  prerequisites: ['Problem 44 (versioned invalidation)'],
  intuition: 'The source log already has the right order; the replica only has to restore it. Hold anything early, release runs as soon as the gap fills.',
  algorithm: ['Ignore duplicates.', 'Buffer the arrival.', 'While the buffer holds the next LSN, apply it and advance.'],
  pseudocode: ['if lsn < next or lsn in buffer: ignore', 'buffer[lsn] = c', 'while next in buffer: apply(buffer.pop(next)); next++'],
  solve,
  code: [
    { src: 'if (c.lsn < next || buffer.has(c.lsn))', what: 'Duplicate detection.', why: 'At-least-once delivery repeats events; re-applying an old upsert would undo later changes.', how: 'Anything already applied is below `next`; anything waiting is in the buffer.' },
    { src: 'let ready = buffer.get(next);', what: 'Is the event the replica needs available?', why: 'Order is the whole point.', how: 'The buffer is keyed by LSN.' },
    { src: 'else delete table[ready.key];', what: 'Applies a delete.', why: 'Rows removed in the source must disappear in the replica.', how: 'Order guarantees a later re-insert is not lost.' },
    { src: 'next++;', what: 'Advances the expected LSN.', why: 'Lets the loop release a whole run of buffered changes at once.', how: 'Gap-free numbering makes +1 correct.', alternative: 'Per-key versions (problem 44) avoid global ordering and its head-of-line blocking, but lose cross-row ordering (e.g. a transaction touching two rows).' },
  ],
  sample: { startLsn: 1, arrivals: [up(1, 'o1', 'placed'), up(3, 'o1', 'shipped'), up(2, 'o1', 'paid'), up(3, 'o1', 'shipped'), del(4, 'o1')] },
  cases: [
    { name: 'swapped updates restored to order', kind: 'example', input: { startLsn: 1, arrivals: [up(1, 'o1', 'placed'), up(3, 'o1', 'shipped'), up(2, 'o1', 'paid')] }, expected: { table: { o1: 'shipped' }, appliedOrder: [1, 2, 3], nextLsn: 4, buffered: [] }, why: 'Applying 3 before 2 would end at "paid".' },
    { name: 'duplicates ignored, delete applied', kind: 'edge', input: { startLsn: 10, arrivals: [up(10, 'k', 'a'), up(10, 'k', 'a'), del(11, 'k')] }, expected: { table: {}, appliedOrder: [10, 11], nextLsn: 12, buffered: [] }, why: 'The repeat of 10 is skipped.' },
    { name: 'a lost event blocks everything after it', kind: 'failure', input: { startLsn: 1, arrivals: [up(1, 'a', 'x'), up(3, 'b', 'y'), up(4, 'c', 'z')] }, expected: { table: { a: 'x' }, appliedOrder: [1], nextLsn: 2, buffered: [3, 4] }, why: 'Head-of-line blocking: the replica waits for 2; monitoring should alert on a growing buffer.' },
  ],
  invalid: [{ name: 'fractional lsn', input: { startLsn: 1, arrivals: [up(1.5, 'a', 'x')] }, error: 'lsn', why: 'LSNs are integers here.' }],
  failureScenarios: ['A lost event stalls the replica indefinitely; it needs a timeout that triggers a resync from a snapshot.', 'An unbounded buffer exhausts memory while waiting.'],
  alternatives: [
    { name: 'Partition by key, order per partition', tradeoff: 'Kafka-style: order only within a key, so one stuck key does not block others.' },
    { name: 'Per-row versions with last-writer-wins', tradeoff: 'No buffer and no blocking; transactions spanning rows may be seen half-applied.' },
  ],
  complexity: { time: 'O(1) amortised per arrival', space: 'O(buffered)', note: 'Each change is buffered and applied once.' },
  mistakes: ['Applying in arrival order.', 'Treating a buffered LSN arriving again as new.', 'Skipping a gap instead of waiting.'],
  hints: ['What number should come next?', 'What do you do with one that is early?', 'When the missing one arrives, how many can you apply?'],
  practice: ['Add a "resync at lsn N with snapshot S" event that clears the buffer below N.', 'Change to per-key ordering and compare the failure case.'],
  assessment: [
    { competency: 'predictive', prompt: 'next = 5; arrivals 7, 6, 5. After the last arrival, nextLsn?', options: ['5', '6', '8', '7'], answer: 2, why: '5 releases 6 and 7.' },
    { competency: 'conceptual', prompt: 'What is head-of-line blocking here?', answer: 'One missing event stops every later event from being applied, even for unrelated rows.', why: 'Cost of total order.' },
  ],
};
