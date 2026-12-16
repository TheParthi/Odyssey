import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type PitrRecord =
  | { readonly lsn: number; readonly txn: string; readonly type: 'set'; readonly key: string; readonly value: number }
  | { readonly lsn: number; readonly txn: string; readonly type: 'del'; readonly key: string }
  | { readonly lsn: number; readonly txn: string; readonly type: 'commit'; readonly time: number };

export interface PitrInput {
  /** Base backup and the log position it includes. */
  readonly base: ReadonlyArray<readonly [string, number]>;
  readonly baseLsn: number;
  readonly wal: ReadonlyArray<PitrRecord>;
  /** Restore every transaction that committed at or before this time. */
  readonly target: number;
}

export interface PitrOutput {
  readonly state: ReadonlyArray<readonly [string, number]>;
  readonly applied: ReadonlyArray<string>;
}

export function solve(input: PitrInput, rec: Recorder): PitrOutput {
  let prev = input.baseLsn;
  const commitTime = new Map<string, number>();
  for (const r of input.wal) {
    if (r.lsn <= prev) throw new Error('WAL records must have increasing LSNs after the base backup');
    prev = r.lsn;
    if (r.type === 'commit') commitTime.set(r.txn, r.time);
  }
  const include = (txn: string): boolean => (commitTime.get(txn) ?? Infinity) <= input.target;
  const state = new Map(input.base);
  const applied = new Set<string>();
  for (const r of input.wal) {
    if (r.type === 'commit' || !include(r.txn)) continue;
    if (r.type === 'set') state.set(r.key, r.value);
    else state.delete(r.key);
    applied.add(r.txn);
    rec.step(`LSN ${String(r.lsn)} ${r.txn} ${r.type} ${r.key} (committed at ${String(commitTime.get(r.txn))} ≤ ${String(input.target)})`, { state: [...state] });
  }
  for (const [t, at] of commitTime) if (at > input.target) rec.step(`${t} committed at ${String(at)} > target: not replayed`, { t });
  return { state: [...state].sort(([a], [b]) => (a < b ? -1 : 1)), applied: [...applied].sort() };
}

const wal: PitrRecord[] = [
  { lsn: 11, txn: 'T1', type: 'set', key: 'b', value: 2 },
  { lsn: 12, txn: 'T2', type: 'set', key: 'a', value: 5 },
  { lsn: 13, txn: 'T1', type: 'commit', time: 102 },
  { lsn: 14, txn: 'T2', type: 'commit', time: 150 },
  { lsn: 15, txn: 'T3', type: 'del', key: 'a' },
  { lsn: 16, txn: 'T3', type: 'commit', time: 170 },
];

export const p057: BankProblem<PitrInput, PitrOutput> = {
  id: 'sd-057',
  source: { number: 57, title: 'Replay WAL to a Point in Time', section: 'Databases', topics: ['Write-Ahead Log', 'Point-in-Time Recovery', 'Checkpoints', 'Transactions'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(57, 'Replay WAL to a Point in Time', 'Databases'),
  statement:
    'Restore a database to a moment in time: start from a base backup (which already contains everything up to baseLsn), then replay archived WAL records in LSN order, applying the changes of exactly those transactions whose commit time is ≤ target. Uncommitted or later-committed transactions are skipped entirely. ' +
    'Return the restored state (sorted) and the transactions applied.',
  scenario: 'At 16:40 someone ran a DELETE without a WHERE clause. The team restores last night’s backup and replays the log up to 16:39.',
  requirements: ['Whole transactions only.', 'LSN order.', 'Records must follow the base backup.'],
  constraints: ['Commit time decides inclusion, not record time.'],
  input: '{ base, baseLsn, wal, target }',
  output: '{ state, applied }',
  concepts: ['base backup + log archive', 'point-in-time recovery', 'transaction atomicity in replay', 'recovery targets'],
  prerequisites: ['Problem 51', 'Problem 120'],
  intuition: 'The backup is a starting photo; the log is a film of every change after it. Play the film, but only the scenes whose transaction finished before the moment you want.',
  algorithm: ['Scan the WAL for commit times.', 'Replay set/del of transactions committed ≤ target, in LSN order.'],
  pseudocode: ['commit = {txn: time}', 'for r in wal: if r is change and commit[r.txn] <= target: apply r'],
  solve,
  code: [
    { src: 'if (r.lsn <= prev) throw new Error', what: 'Log continuity.', why: 'Records already in the backup or out of order would corrupt the result.', how: 'Strictly after baseLsn and increasing.' },
    { src: 'const include = (txn: string): boolean => (commitTime.get(txn) ?? Infinity) <= input.target;', what: 'Which transactions to replay.', why: 'Atomicity: all of a transaction or none.', how: 'Never-committed transactions are excluded.' },
    { src: "if (r.type === 'set') state.set(r.key, r.value);", what: 'Re-applies a write.', why: 'Rebuilds the state as it was.', how: 'In LSN order.' },
    { src: 'else state.delete(r.key);', what: 'Re-applies a delete.', why: 'Deletes are changes too.', how: 'Removes the key.', alternative: 'Some systems stop at a named restore point or an LSN instead of a time.' },
  ],
  sample: { base: [['a', 1]], baseLsn: 10, wal, target: 120 },
  cases: [
    { name: 'restore to 120', kind: 'example', input: { base: [['a', 1]], baseLsn: 10, wal, target: 120 }, expected: { state: [['a', 1], ['b', 2]], applied: ['T1'] }, why: 'T2’s write at LSN 12 is skipped: T2 committed at 150.' },
    { name: 'before any commit', kind: 'edge', input: { base: [['a', 1]], baseLsn: 10, wal, target: 50 }, expected: { state: [['a', 1]], applied: [] }, why: 'Just the backup.' },
    { name: 'undo an accidental delete', kind: 'failure', input: { base: [['a', 1]], baseLsn: 10, wal, target: 165 }, expected: { state: [['a', 5], ['b', 2]], applied: ['T1', 'T2'] }, why: 'T3 deleted a at 170; recovering to 165 keeps it — but anything good committed after 165 is lost too.' },
  ],
  invalid: [{ name: 'record already in the backup', input: { base: [], baseLsn: 10, wal: [{ lsn: 9, txn: 'T', type: 'commit', time: 1 }], target: 5 }, error: 'increasing LSNs', why: 'Would apply twice.' }],
  failureScenarios: ['Restoring before a bad change also discards good changes made after it (the failure case).', 'A gap in the archived WAL makes recovery stop early.'],
  alternatives: [
    { name: 'Delayed replica', tradeoff: 'Instant access to an hour-old copy; costs a server.' },
    { name: 'Logical backups only', tradeoff: 'Simple; restore only to backup times.' },
  ],
  complexity: { time: 'O(WAL records)', space: 'O(state + transactions)', note: '' },
  mistakes: ['Using record time instead of commit time.', 'Applying uncommitted changes.', 'Replaying records already in the backup.'],
  hints: ['When did each transaction commit?', 'Which are inside the target?', 'In what order are their changes applied?'],
  practice: ['Restore to exactly 150 and explain the boundary.', 'Add a second backup at LSN 14 and restore from it.'],
  assessment: [
    { competency: 'predictive', prompt: 'T9 writes at time 90 and commits at 130. Target 100: replayed?', options: ['no', 'yes'], answer: 0, why: 'Commit after the target.' },
    { competency: 'conceptual', prompt: 'Why are base backups plus WAL archives used instead of frequent full backups?', answer: 'Archived logs allow restoring to any moment between backups at the cost of only storing changes.', why: 'Granularity vs cost.' },
  ],
};
