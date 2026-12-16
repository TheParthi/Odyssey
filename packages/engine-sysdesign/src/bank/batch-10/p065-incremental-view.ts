import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface Row { readonly region: string; readonly amount: number }

export type ChangeEvent =
  | { readonly offset: number; readonly op: 'insert'; readonly row: Row }
  | { readonly offset: number; readonly op: 'delete'; readonly row: Row }
  | { readonly offset: number; readonly op: 'update'; readonly before: Row; readonly after: Row };

export type ViewRow = readonly [string, number, number];

export interface ViewInput {
  /** Current view: [region, SUM(amount), COUNT(*)]. */
  readonly view: ReadonlyArray<ViewRow>;
  /** Highest change offset already folded into the view. */
  readonly checkpoint: number;
  readonly events: ReadonlyArray<ChangeEvent>;
}

export interface ViewOutput { readonly view: ReadonlyArray<ViewRow>; readonly checkpoint: number }

export function solve(input: ViewInput, rec: Recorder): ViewOutput {
  const groups = new Map(input.view.map(([g, s, c]) => [g, { sum: s, count: c }]));
  const apply = (row: Row, sign: 1 | -1): void => {
    const g = groups.get(row.region) ?? { sum: 0, count: 0 };
    const next = { sum: g.sum + sign * row.amount, count: g.count + sign };
    if (next.count < 0) throw new Error(`Delete from ${row.region} would make its count negative`);
    if (next.count === 0) groups.delete(row.region); else groups.set(row.region, next);
  };
  let checkpoint = input.checkpoint;
  let prev = -Infinity;
  for (const e of input.events) {
    if (e.offset <= prev) throw new Error('Change offsets must increase');
    prev = e.offset;
    if (e.offset <= checkpoint) { rec.step(`offset ${String(e.offset)} ≤ checkpoint ${String(checkpoint)}: already applied, skip`, { offset: e.offset }); continue; }
    if (e.op === 'insert') apply(e.row, 1);
    else if (e.op === 'delete') apply(e.row, -1);
    else { apply(e.before, -1); apply(e.after, 1); }
    checkpoint = e.offset;
    rec.step(`offset ${String(e.offset)} ${e.op} → ${[...groups].map(([g, v]) => `${g}=${String(v.sum)}/${String(v.count)}`).join(', ')}`, { checkpoint });
  }
  const view: ViewRow[] = [...groups].sort(([a], [b]) => (a < b ? -1 : 1)).map(([g, v]) => [g, v.sum, v.count]);
  return { view, checkpoint };
}

const events: ChangeEvent[] = [
  { offset: 3, op: 'insert', row: { region: 'north', amount: 60 } },
  { offset: 5, op: 'insert', row: { region: 'south', amount: 40 } },
  { offset: 6, op: 'update', before: { region: 'north', amount: 60 }, after: { region: 'south', amount: 70 } },
  { offset: 7, op: 'delete', row: { region: 'north', amount: 40 } },
];

export const p065: BankProblem<ViewInput, ViewOutput> = {
  id: 'sd-065',
  source: { number: 65, title: 'Maintain an Incremental Materialized View', section: 'Databases', topics: ['Materialized Views', 'Incremental Refresh', 'Checkpoints', 'Stream Processing'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(65, 'Maintain an Incremental Materialized View', 'Databases'),
  statement:
    'A materialized view stores SUM(amount) and COUNT(*) per region. Instead of recomputing it, apply a stream of change events (insert, delete, update with before/after images) in offset order. The view remembers a checkpoint: the highest offset already applied. Events at or below the checkpoint are redeliveries and must be skipped. ' +
    'A group whose count reaches 0 disappears. Return the view sorted by region and the new checkpoint.',
  scenario: 'A sales dashboard shows revenue per region. Recomputing over a billion orders every minute is too slow, so it folds in only the orders that changed.',
  requirements: ['Exactly-once effect despite redelivery.', 'Updates may move a row between groups.', 'Negative counts are refused.'],
  constraints: ['SUM and COUNT only (both can be undone by subtraction).'],
  input: '{ view: [region, sum, count][], checkpoint, events }',
  output: '{ view, checkpoint }',
  concepts: ['incremental view maintenance', 'change data capture', 'idempotent replay via checkpoints', 'invertible aggregates'],
  prerequisites: ['Problem 120 (CDC into a view)'],
  intuition: 'Each change is a small correction to the totals: add for inserts, subtract for deletes, both for updates. The checkpoint remembers how far you have read so a resend is not counted twice.',
  algorithm: ['Skip events at or below the checkpoint.', 'Apply +row / −row deltas.', 'Advance the checkpoint; drop empty groups.'],
  pseudocode: ['for e in events: if e.offset <= cp: continue', '  insert: +row; delete: −row; update: −before, +after', '  cp = e.offset'],
  solve,
  code: [
    { src: 'if (next.count < 0) throw new Error', what: 'Consistency check.', why: 'A delete for a row the view never saw means the stream and view have diverged.', how: 'Count cannot go below zero.' },
    { src: 'if (next.count === 0) groups.delete(row.region); else groups.set(row.region, next);', what: 'Removes empty groups.', why: 'A GROUP BY never returns a group with no rows.', how: 'Count drives existence, not the sum.' },
    { src: 'if (e.offset <= checkpoint) {', what: 'Idempotent replay.', why: 'After a crash the stream resends events; applying them twice would double-count.', how: 'Compare with the stored checkpoint.' },
    { src: 'else { apply(e.before, -1); apply(e.after, 1); }', what: 'Update as delete + insert.', why: 'The row may change both amount and region.', how: 'Undo the old image, apply the new one.', alternative: 'MIN/MAX are not invertible; they need the group’s rows or a full recompute when the current extreme is deleted.' },
  ],
  sample: { view: [['north', 100, 2]], checkpoint: 4, events },
  cases: [
    { name: 'insert, move and delete', kind: 'example', input: { view: [['north', 100, 2]], checkpoint: 4, events }, expected: { view: [['south', 110, 2]], checkpoint: 7 }, why: 'Offset 3 was already in the view; north empties.' },
    { name: 'no changes', kind: 'edge', input: { view: [['east', 5, 1]], checkpoint: 9, events: [] }, expected: { view: [['east', 5, 1]], checkpoint: 9 }, why: 'Nothing to fold in.' },
    { name: 'stream resent after a crash', kind: 'failure', input: { view: [['south', 110, 2]], checkpoint: 7, events }, expected: { view: [['south', 110, 2]], checkpoint: 7 }, why: 'Every event is a redelivery; without the checkpoint south would be counted twice.' },
  ],
  invalid: [{ name: 'delete from an empty group', input: { view: [], checkpoint: 0, events: [{ offset: 1, op: 'delete', row: { region: 'x', amount: 1 } }] }, error: 'count negative', why: 'View and stream disagree.' }],
  failureScenarios: ['Saving the view and the checkpoint separately: a crash between them double-applies or loses events.', 'Non-invertible aggregates force recomputation.'],
  alternatives: [
    { name: 'Full refresh on a schedule', tradeoff: 'Simple and always correct; slow and stale between runs.' },
    { name: 'Compute at query time', tradeoff: 'Always fresh; expensive reads.' },
  ],
  complexity: { time: 'O(events + groups log groups)', space: 'O(groups)', note: '' },
  mistakes: ['Re-applying redelivered events.', 'Keeping groups with count 0.', 'Treating an update as only the new row.'],
  hints: ['Which events are already in the view?', 'What does an update do to two groups?', 'When does a group vanish?'],
  practice: ['Add AVG using SUM and COUNT.', 'Add MAX and explain what a delete forces.'],
  assessment: [
    { competency: 'predictive', prompt: 'checkpoint 10; events at offsets 9 and 11. How many are applied?', options: ['1', '2', '0'], answer: 0, why: 'Only offset 11.' },
    { competency: 'conceptual', prompt: 'Why must the checkpoint be saved atomically with the view?', answer: 'Otherwise a crash between the two leaves them disagreeing, so events are applied twice or skipped.', why: 'Exactly-once.' },
  ],
};
