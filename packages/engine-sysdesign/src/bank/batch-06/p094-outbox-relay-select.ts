import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface OutboxRow {
  readonly id: string;
  /** Commit time of the business transaction that wrote the row. */
  readonly at: number;
  readonly status: 'pending' | 'published';
}

export interface RelaySelectInput {
  readonly rows: ReadonlyArray<OutboxRow>;
  readonly limit: number;
}

export function solve(input: RelaySelectInput, rec: Recorder): ReadonlyArray<string> {
  if (!Number.isInteger(input.limit) || input.limit < 1) throw new Error('limit must be a whole number ≥ 1');
  const pending = input.rows.filter((r) => r.status === 'pending');
  rec.step(`${String(pending.length)} of ${String(input.rows.length)} rows are still pending`, { pending: pending.map((r) => r.id) });
  const ordered = [...pending].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const batch = ordered.slice(0, input.limit).map((r) => r.id);
  rec.step(`Oldest first, ties by id, at most ${String(input.limit)}: [${batch.join(', ')}]`, { batch });
  return batch;
}

const rows: OutboxRow[] = [
  { id: 'e1', at: 10, status: 'published' },
  { id: 'e5', at: 13, status: 'pending' },
  { id: 'e4', at: 12, status: 'pending' },
  { id: 'e2', at: 11, status: 'pending' },
  { id: 'e3', at: 12, status: 'pending' },
];

export const p094: BankProblem<RelaySelectInput, ReadonlyArray<string>> = {
  id: 'sd-094',
  source: { number: 94, title: 'Select Events for an Outbox Relay', section: 'Distributed Transactions', topics: ['Transactional Outbox', 'Distributed Transactions', 'Sorting', 'Filtering'], difficulty: 'Easy', access: 'free' },
  credit: credit(94, 'Select Events for an Outbox Relay', 'Distributed Transactions'),
  statement:
    'A service writes business changes and an "outbox" row in the same database transaction. A relay process repeatedly picks the next batch to publish: the pending rows, oldest first (ties by id), at most `limit`. Return the ids of the batch.',
  scenario: 'An order service must save an order and announce "order created" on a message bus. Writing both in one database transaction and letting a relay publish later avoids the case where one succeeds and the other does not.',
  requirements: ['Only pending rows.', 'Order by time, then id.', 'At most limit rows.'],
  constraints: ['Selection only; publishing and marking rows are separate steps.'],
  input: '{ rows: [{ id, at, status }], limit }',
  output: 'string[] — ids to publish next',
  concepts: ['transactional outbox', 'dual-write problem', 'polling relay', 'at-least-once publishing'],
  prerequisites: ['Problem 93'],
  intuition: 'The outbox table is a to-do list inside the database. The relay works through it oldest first.',
  algorithm: ['Keep pending rows.', 'Sort by time, then id.', 'Take the first limit.'],
  pseudocode: ['SELECT id FROM outbox WHERE status = pending ORDER BY at, id LIMIT :limit'],
  solve,
  code: [
    { src: "const pending = input.rows.filter((r) => r.status === 'pending');", what: 'Unpublished rows only.', why: 'Selecting by status, not by "after the last time", also catches rows that committed late.', how: 'A filter on status.' },
    { src: 'const ordered = [...pending].sort((a, b) => a.at - b.at', what: 'Oldest first.', why: 'Consumers mostly see events in commit order.', how: 'By time, ties by id so the order is stable.' },
    { src: '.slice(0, input.limit)', what: 'Bounded batch.', why: 'Keeps each relay round short and memory small.', how: 'First limit rows.', alternative: 'Log-based change data capture reads the database log instead of polling a table.' },
    { src: 'rec.step(`Oldest first, ties by id', what: 'Shows the chosen batch.', why: 'Makes the selection visible step by step.', how: 'Records ids in order.' },
  ],
  sample: { rows, limit: 3 },
  cases: [
    { name: 'next three', kind: 'example', input: { rows, limit: 3 }, expected: ['e2', 'e3', 'e4'], why: 'e1 is done; e3 and e4 tie on time, so by id.' },
    { name: 'limit larger than backlog', kind: 'edge', input: { rows, limit: 10 }, expected: ['e2', 'e3', 'e4', 'e5'], why: 'Returns what exists.' },
    { name: 'a row that committed late with an old time', kind: 'failure', input: { rows: [{ id: 'e1', at: 10, status: 'published' }, { id: 'e2', at: 11, status: 'published' }, { id: 'e0', at: 5, status: 'pending' }], limit: 5 }, expected: ['e0'], why: 'A relay that only looked "after time 11" would lose e0 forever; filtering on status catches it.' },
  ],
  invalid: [{ name: 'zero limit', input: { rows, limit: 0 }, error: 'limit must be', why: 'Selects nothing forever.' }],
  failureScenarios: ['Two relays select the same batch and publish twice — use row locks (SKIP LOCKED) or one relay per partition.', 'Relay crashes after publishing, before marking: the batch is published again (at-least-once).'],
  alternatives: [
    { name: 'Change data capture', tradeoff: 'No polling load; more infrastructure.' },
    { name: 'Publish inside the transaction', tradeoff: 'Simple; message and data can disagree on failure.' },
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', note: 'A database index on (status, at, id) makes it O(limit).' },
  mistakes: ['Selecting by "time > last seen".', 'Unstable ordering on ties.', 'Unbounded batches.'],
  hints: ['Which rows still need publishing?', 'In which order?', 'How many at once?'],
  practice: ['Write the SQL with SKIP LOCKED for two relays.', 'What index supports this query?'],
  assessment: [
    { competency: 'conceptual', prompt: 'Why write the outbox row in the same transaction as the business change?', answer: 'So that either both are saved or neither is; the event can then be published reliably later.', why: 'Dual-write problem.' },
    { competency: 'predictive', prompt: 'Pending at times 7 (id b), 7 (id a), 9; limit 2. Batch?', options: ['a, b', 'b, a', 'a, 9'], answer: 0, why: 'Ties by id.' },
  ],
};
