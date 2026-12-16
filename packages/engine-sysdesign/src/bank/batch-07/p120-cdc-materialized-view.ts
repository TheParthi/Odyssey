import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface CdcEvent {
  readonly lsn: number;
  readonly op: 'insert' | 'update' | 'delete';
  readonly key: string;
  readonly value?: number;
}

export interface CdcInput {
  /** The view as last saved, and the log position it reflects. */
  readonly view: ReadonlyArray<readonly [string, number]>;
  readonly appliedLsn: number;
  readonly events: ReadonlyArray<CdcEvent>;
}

export interface CdcOutput {
  readonly view: ReadonlyArray<readonly [string, number]>;
  readonly appliedLsn: number;
  readonly skipped: number;
}

export function solve(input: CdcInput, rec: Recorder): CdcOutput {
  const view = new Map(input.view);
  let applied = input.appliedLsn;
  let skipped = 0;
  let prev = -Infinity;
  for (const e of input.events) {
    if (e.lsn <= prev) throw new Error('Events must arrive in increasing LSN order');
    prev = e.lsn;
    if (e.lsn <= applied) {
      skipped++;
      rec.step(`LSN ${String(e.lsn)} ≤ applied ${String(applied)}: already in the view, skipped`, { skipped });
      continue;
    }
    if (e.op === 'delete') view.delete(e.key);
    else view.set(e.key, e.value ?? 0);
    applied = e.lsn;
    rec.step(`LSN ${String(e.lsn)} ${e.op} ${e.key}${e.op === 'delete' ? '' : ` = ${String(e.value ?? 0)}`}`, { view: [...view], applied });
  }
  return { view: [...view].sort(([a], [b]) => (a < b ? -1 : 1)), appliedLsn: applied, skipped };
}

const events: CdcEvent[] = [
  { lsn: 1, op: 'insert', key: 'a', value: 1 },
  { lsn: 2, op: 'insert', key: 'b', value: 2 },
  { lsn: 3, op: 'update', key: 'a', value: 5 },
  { lsn: 4, op: 'delete', key: 'b' },
];

export const p120: BankProblem<CdcInput, CdcOutput> = {
  id: 'sd-120',
  source: { number: 120, title: 'Replay CDC into a Materialized View', section: 'Big Data Processing', topics: ['ETL', 'Change Data Capture', 'Idempotency'], difficulty: 'Medium', access: 'free' },
  credit: credit(120, 'Replay CDC into a Materialized View', 'Big Data Processing'),
  statement:
    'Change data capture (CDC) emits insert/update/delete events with increasing log sequence numbers (LSNs). A materialized view stores key → value plus the last applied LSN. Apply events in order, skipping any with LSN ≤ the applied LSN; insert and update are upserts, deleting a missing key is a no-op. ' +
    'Return the view sorted by key, the new applied LSN and how many events were skipped.',
  scenario: 'A search index is kept in sync with the orders database through CDC. When the indexer crashes and replays from an earlier offset, nothing may be applied twice.',
  requirements: ['Skip LSN ≤ applied.', 'Upsert semantics.', 'Refuse out-of-order events.'],
  constraints: ['View and applied LSN are saved together (atomically).'],
  input: '{ view: [key, value][], appliedLsn, events: [{ lsn, op, key, value? }] }',
  output: '{ view, appliedLsn, skipped }',
  concepts: ['change data capture', 'log positions', 'idempotent replay', 'materialized views'],
  prerequisites: ['Problem 37 (ordered CDC)', 'Problem 98'],
  intuition: 'The view remembers how far into the log it has read. Anything before that point is already reflected and must be skipped.',
  algorithm: ['For each event in order: skip if lsn ≤ applied.', 'Apply as upsert or delete.', 'Advance applied.'],
  pseudocode: ['for e in events:', '  if e.lsn <= applied: skip', '  apply(e); applied = e.lsn'],
  solve,
  code: [
    { src: 'if (e.lsn <= prev) throw new Error', what: 'Requires log order.', why: 'Applying an older change after a newer one would roll data back.', how: 'Strictly increasing LSNs.' },
    { src: 'if (e.lsn <= applied) {', what: 'Idempotent replay.', why: 'Replays after a crash must not double-apply.', how: 'Compare with the saved position.' },
    { src: "if (e.op === 'delete') view.delete(e.key);", what: 'Applies a delete event.', why: 'Deleting a missing key is harmless, which also makes replays safe.', how: 'Map delete.' },
    { src: 'else view.set(e.key, e.value ?? 0);', what: 'Applies inserts and updates.', why: 'An update for a key the view has not seen (e.g. after a partial snapshot) still lands.', how: 'Insert and update are the same operation.', alternative: 'Keeping the source row’s version per key lets out-of-order sources be merged safely.' },
  ],
  sample: { view: [], appliedLsn: 0, events },
  cases: [
    { name: 'build from empty', kind: 'example', input: { view: [], appliedLsn: 0, events }, expected: { view: [['a', 5]], appliedLsn: 4, skipped: 0 }, why: 'b was inserted then deleted.' },
    { name: 'replay after a crash', kind: 'failure', input: { view: [['a', 1], ['b', 2]], appliedLsn: 2, events }, expected: { view: [['a', 5]], appliedLsn: 4, skipped: 2 }, why: 'LSNs 1–2 are skipped; the result equals the clean run.' },
    { name: 'delete of a missing key', kind: 'edge', input: { view: [], appliedLsn: 0, events: [{ lsn: 7, op: 'delete', key: 'z' }] }, expected: { view: [], appliedLsn: 7, skipped: 0 }, why: 'A no-op that still advances the position.' },
  ],
  invalid: [{ name: 'out of order', input: { view: [], appliedLsn: 0, events: [{ lsn: 2, op: 'insert', key: 'a', value: 1 }, { lsn: 1, op: 'delete', key: 'a' }] }, error: 'increasing LSN', why: 'Order matters.' }],
  failureScenarios: ['Saving the view and the LSN separately lets a crash between them double-apply or lose events.', 'A log retention window shorter than the indexer’s downtime forces a full re-snapshot.'],
  alternatives: [
    { name: 'Periodic full rebuild', tradeoff: 'Simple; stale between rebuilds and expensive.' },
    { name: 'Dual writes from the application', tradeoff: 'No CDC; inconsistency on partial failure.' },
  ],
  complexity: { time: 'O(events + view log view)', space: 'O(view)', note: '' },
  mistakes: ['Applying replayed events again.', 'Treating update of a missing key as an error.', 'Storing position separately from data.'],
  hints: ['Where did the view stop last time?', 'What does an update to a missing key mean?', 'What is the final position?'],
  practice: ['Add an aggregate view: total of all values.', 'Make the view keep a per-key LSN instead of a global one.'],
  assessment: [
    { competency: 'predictive', prompt: 'applied = 10; events 9, 10, 11. How many applied?', options: ['1', '2', '3'], answer: 0, why: 'Only 11.' },
    { competency: 'conceptual', prompt: 'Why must the view and its applied LSN be saved atomically?', answer: 'Otherwise a crash between the two writes makes the position disagree with the data, causing double-applies or gaps on replay.', why: 'Exactly-once effect.' },
  ],
};
