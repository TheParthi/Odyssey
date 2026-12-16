import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface WalRecord { readonly lsn: number; readonly txn: string; readonly type: 'begin' | 'update' | 'commit' | 'abort' }

export interface WalUndoInput { readonly log: ReadonlyArray<WalRecord> }

export interface WalUndoOutput {
  readonly winners: ReadonlyArray<string>;
  readonly losers: ReadonlyArray<string>;
  /** LSNs of loser updates, newest first: the order recovery undoes them. */
  readonly undo: ReadonlyArray<number>;
}

export function solve(input: WalUndoInput, rec: Recorder): WalUndoOutput {
  const state = new Map<string, 'active' | 'committed' | 'aborted'>();
  const updates = new Map<string, number[]>();
  let last = -Infinity;
  for (const r of input.log) {
    if (r.lsn <= last) throw new Error('LSNs must increase');
    last = r.lsn;
    if (r.type === 'begin') { state.set(r.txn, 'active'); continue; }
    if (state.get(r.txn) !== 'active') throw new Error(`${r.txn}: ${r.type} at LSN ${String(r.lsn)} without an active transaction`);
    if (r.type === 'update') updates.set(r.txn, [...(updates.get(r.txn) ?? []), r.lsn]);
    else state.set(r.txn, r.type === 'commit' ? 'committed' : 'aborted');
  }
  rec.step(`Analysis pass: ${[...state].map(([t, s]) => `${t} ${s}`).join(', ')}`, { state: [...state] });
  const winners = [...state].filter(([, s]) => s === 'committed').map(([t]) => t).sort();
  const losers = [...state].filter(([, s]) => s === 'active').map(([t]) => t).sort();
  const undo = losers.flatMap((t) => updates.get(t) ?? []).sort((a, b) => b - a);
  rec.step(`Redo winners [${winners.join(', ')}]; undo loser updates newest first [${undo.join(', ')}]`, { winners, losers, undo });
  return { winners, losers, undo };
}

const r = (lsn: number, txn: string, type: WalRecord['type']): WalRecord => ({ lsn, txn, type });
const log = [r(1, 'T1', 'begin'), r(2, 'T1', 'update'), r(3, 'T2', 'begin'), r(4, 'T2', 'update'), r(5, 'T1', 'commit'), r(6, 'T3', 'begin'), r(7, 'T3', 'update'), r(8, 'T2', 'update'), r(9, 'T3', 'abort')];

export const p051: BankProblem<WalUndoInput, WalUndoOutput> = {
  id: 'sd-051',
  source: { number: 51, title: 'Find WAL Transactions to Undo', section: 'Databases', topics: ['Write-Ahead Log', 'Durability', 'Crash Recovery'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(51, 'Find WAL Transactions to Undo', 'Databases'),
  statement:
    'After a crash the database reads its write-ahead log (begin, update, commit, abort records with increasing LSNs). Transactions with a commit record are winners (their changes are kept); transactions that began but have neither commit nor abort are losers (their changes must be undone); an abort record means the rollback already finished. ' +
    'Return winners, losers (sorted) and the loser update LSNs in undo order (newest first).',
  scenario: 'The power fails mid-afternoon. On restart, the database must keep every transfer it acknowledged and erase every half-done one.',
  requirements: ['Classify from the log alone.', 'Undo newest first.', 'Reject malformed logs.'],
  constraints: ['No checkpoints or compensation records modelled.'],
  input: '{ log: [{ lsn, txn, type }] }',
  output: '{ winners, losers, undo }',
  concepts: ['write-ahead logging', 'redo/undo recovery', 'winners and losers', 'commit = durable log record'],
  prerequisites: ['Problem 93'],
  intuition: 'A transaction is committed exactly when its commit record reached the log. Anything without one never happened, so its writes are rolled back, last write first.',
  algorithm: ['Analysis: track each transaction’s state and its updates.', 'Losers = still active.', 'Undo their updates in descending LSN.'],
  pseudocode: ['for r in log: update state / collect updates', 'losers = active txns; undo = sort(updates of losers, desc)'],
  solve,
  code: [
    { src: "if (state.get(r.txn) !== 'active') throw new Error", what: 'Validates the log.', why: 'An update or commit without a begin means corruption.', how: 'Requires an active transaction.' },
    { src: "if (r.type === 'update') updates.set(r.txn, [...(updates.get(r.txn) ?? []), r.lsn]);", what: 'Remembers each update.', why: 'Losers’ updates are what undo must reverse.', how: 'Per transaction.' },
    { src: "const losers = [...state].filter(([, s]) => s === 'active')", what: 'Finds losers.', why: 'No commit record means the transaction never committed.', how: 'Still active at the end of the log.' },
    { src: 'const undo = losers.flatMap((t) => updates.get(t) ?? []).sort((a, b) => b - a);', what: 'Undo order.', why: 'Later writes may depend on earlier ones, so reverse them first.', how: 'Descending LSN across all losers.', alternative: 'ARIES writes compensation log records while undoing so a crash during recovery does not repeat work.' },
  ],
  sample: { log },
  cases: [
    { name: 'one of each', kind: 'example', input: { log }, expected: { winners: ['T1'], losers: ['T2'], undo: [8, 4] }, why: 'T3 already aborted.' },
    { name: 'empty log', kind: 'edge', input: { log: [] }, expected: { winners: [], losers: [], undo: [] }, why: 'Nothing to recover.' },
    { name: 'commit record not flushed', kind: 'failure', input: { log: log.filter((x) => x.lsn !== 5) }, expected: { winners: [], losers: ['T1', 'T2'], undo: [8, 4, 2] }, why: 'If T1 was acknowledged before its commit record hit disk, the client was lied to — flush the log before acknowledging.' },
  ],
  invalid: [{ name: 'update without begin', input: { log: [r(1, 'T9', 'update')] }, error: 'without an active transaction', why: 'Corrupt log.' }],
  failureScenarios: ['Acknowledging a commit before the log is flushed loses committed work (the failure case).', 'Long-running losers make recovery slow.'],
  alternatives: [
    { name: 'Shadow paging', tradeoff: 'No undo log; expensive copying.' },
    { name: 'Redo-only logging (no-steal)', tradeoff: 'No undo; uncommitted pages must stay in memory.' },
  ],
  complexity: { time: 'O(log length + u log u)', space: 'O(transactions + updates)', note: '' },
  mistakes: ['Treating aborted as losers again.', 'Undoing oldest first.', 'Trusting data pages over the log.'],
  hints: ['Which transactions have a commit record?', 'Which have no ending at all?', 'In which order are their writes reversed?'],
  practice: ['Add a checkpoint record listing active transactions and start analysis there.', 'Add compensation records.'],
  assessment: [
    { competency: 'predictive', prompt: 'T5 has begin and two updates (LSN 20, 31). Undo order?', options: ['31, 20', '20, 31'], answer: 0, why: 'Newest first.' },
    { competency: 'conceptual', prompt: 'What makes a transaction committed?', answer: 'Its commit record being durably written to the log.', why: 'WAL rule.' },
  ],
};
