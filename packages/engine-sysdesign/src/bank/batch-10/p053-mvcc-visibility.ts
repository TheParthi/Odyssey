import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface MvccInput {
  /** The reading transaction’s own id. */
  readonly me: number;
  /** Snapshot taken when the reader started: ids ≥ xmax had not started; ids in active were running. */
  readonly snapshot: { readonly xmax: number; readonly active: ReadonlyArray<number> };
  /** Current status of every transaction id mentioned. */
  readonly status: Readonly<Record<string, 'committed' | 'aborted' | 'in-progress'>>;
  /** Row versions: created by xmin, deleted/replaced by xmax (or null). */
  readonly versions: ReadonlyArray<{ readonly id: string; readonly xmin: number; readonly xmax: number | null }>;
}

export function solve(input: MvccInput, rec: Recorder): ReadonlyArray<string> {
  const active = new Set(input.snapshot.active);
  const seenCommitted = (x: number): boolean => {
    const s = input.status[String(x)];
    if (s === undefined) throw new Error(`Unknown transaction ${String(x)}`);
    return s === 'committed' && x < input.snapshot.xmax && !active.has(x);
  };
  const out: string[] = [];
  for (const v of input.versions) {
    const created = v.xmin === input.me || seenCommitted(v.xmin);
    const deleted = v.xmax !== null && (v.xmax === input.me || seenCommitted(v.xmax));
    const visible = created && !deleted;
    if (visible) out.push(v.id);
    rec.step(`${v.id} (xmin ${String(v.xmin)}, xmax ${String(v.xmax)}): created ${created ? 'visible' : 'not visible'}, deletion ${deleted ? 'visible' : 'not visible'} → ${visible ? 'SEE' : 'skip'}`, { id: v.id, visible });
  }
  return out;
}

const status = { '5': 'committed', '7': 'committed', '8': 'committed', '9': 'aborted', '10': 'in-progress', '12': 'committed' } as const;
const versions = [
  { id: 'v1', xmin: 5, xmax: 8 },
  { id: 'v2', xmin: 8, xmax: 7 },
  { id: 'v3', xmin: 7, xmax: null },
  { id: 'v4', xmin: 9, xmax: null },
  { id: 'v5', xmin: 12, xmax: null },
  { id: 'v6', xmin: 10, xmax: null },
  { id: 'v7', xmin: 5, xmax: 10 },
];

export const p053: BankProblem<MvccInput, ReadonlyArray<string>> = {
  id: 'sd-053',
  source: { number: 53, title: 'Determine MVCC Row Visibility', section: 'Databases', topics: ['MVCC', 'Transactions', 'Snapshot Isolation'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(53, 'Determine MVCC Row Visibility', 'Databases'),
  statement:
    'Under snapshot isolation each row version records the transaction that created it (xmin) and the one that deleted or replaced it (xmax). A transaction counts as committed for a snapshot if it is committed now, its id is below the snapshot’s xmax, and it was not in the snapshot’s active list. ' +
    'A version is visible if its creator is the reader itself or committed-for-the-snapshot, and its deleter is neither. Return the visible version ids in input order.',
  scenario: 'A long report reads the accounts table while transfers keep committing. It must see the database exactly as it was when the report started — no half-applied transfers, no new rows mid-report.',
  requirements: ['Snapshot rules exactly as stated.', 'The reader sees its own writes and deletes.', 'Unknown transaction ids are refused.'],
  constraints: ['Postgres-like model, simplified (no subtransactions or hint bits).'],
  input: '{ me, snapshot: { xmax, active }, status, versions }',
  output: 'string[] — visible version ids',
  concepts: ['multi-version concurrency control', 'snapshots', 'readers never block writers', 'visibility rules'],
  prerequisites: ['Problem 51', 'Problem 56'],
  intuition: 'The snapshot is a photo of which transactions had finished. A version is in the photo if its creator had committed and its deleter had not.',
  algorithm: ['committedForSnapshot(x) = committed ∧ x < xmax ∧ x ∉ active.', 'created = xmin is me or committed-for-snapshot.', 'deleted likewise for xmax; visible = created ∧ ¬deleted.'],
  pseudocode: ['vis(x) = status[x] == committed and x < xmax and x not in active', 'see(v) = (v.xmin == me or vis(v.xmin)) and not (v.xmax and (v.xmax == me or vis(v.xmax)))'],
  solve,
  code: [
    { src: "return s === 'committed' && x < input.snapshot.xmax && !active.has(x);", what: 'Committed as far as this snapshot knows.', why: 'Transactions that commit after the snapshot must stay invisible.', how: 'Three conditions.' },
    { src: 'const created = v.xmin === input.me || seenCommitted(v.xmin);', what: 'Is the creation visible?', why: 'You see your own uncommitted writes, and others’ only once committed in your snapshot.', how: 'Own id or committed-for-snapshot.' },
    { src: 'const deleted = v.xmax !== null && (v.xmax === input.me || seenCommitted(v.xmax));', what: 'Is the deletion visible?', why: 'A deletion by a later or still-running transaction must not hide the row yet.', how: 'Same rule as creation.' },
    { src: 'const visible = created && !deleted;', what: 'The verdict.', why: 'Exactly one version of each logical row is visible to a snapshot.', how: 'Created and not yet deleted.', alternative: 'Lock-based isolation blocks readers instead of keeping old versions.' },
  ],
  sample: { me: 10, snapshot: { xmax: 10, active: [7] }, status, versions },
  cases: [
    { name: 'seven versions', kind: 'example', input: { me: 10, snapshot: { xmax: 10, active: [7] }, status, versions }, expected: ['v2', 'v6'], why: '7 was running at snapshot time, 9 aborted, 12 started later, 10 is me.' },
    { name: 'old committed row', kind: 'edge', input: { me: 100, snapshot: { xmax: 100, active: [] }, status: { '1': 'committed' }, versions: [{ id: 'r', xmin: 1, xmax: null }] }, expected: ['r'], why: 'Plainly visible.' },
    { name: 'update committed after the snapshot', kind: 'failure', input: { me: 10, snapshot: { xmax: 10, active: [] }, status: { '3': 'committed', '11': 'committed' }, versions: [{ id: 'old', xmin: 3, xmax: 11 }, { id: 'new', xmin: 11, xmax: null }] }, expected: ['old'], why: 'The report keeps seeing the old balance — correct for its snapshot, though it may surprise someone expecting “latest”.' },
  ],
  invalid: [{ name: 'unknown transaction', input: { me: 1, snapshot: { xmax: 5, active: [] }, status: {}, versions: [{ id: 'x', xmin: 2, xmax: null }] }, error: 'Unknown transaction', why: 'Cannot decide visibility.' }],
  failureScenarios: ['Long snapshots keep old versions alive, bloating tables until vacuum can remove them.', 'Snapshot isolation still allows write skew (two transactions each read and write different rows).'],
  alternatives: [
    { name: 'Two-phase locking', tradeoff: 'Serializable; readers and writers block each other.' },
    { name: 'Serializable snapshot isolation', tradeoff: 'Prevents write skew; aborts more transactions.' },
  ],
  complexity: { time: 'O(versions)', space: 'O(active)', note: '' },
  mistakes: ['Using current commit status without the snapshot.', 'Hiding the reader’s own writes.', 'Treating aborted creators as visible.'],
  hints: ['Was the creator committed when the snapshot was taken?', 'Was the deleter?', 'Is either the reader itself?'],
  practice: ['Add a second reader with snapshot xmax 13, active [] and recompute.', 'Explain write skew with two on-call doctors.'],
  assessment: [
    { competency: 'predictive', prompt: 'Snapshot xmax 20, active [15]. Version xmin 15 (now committed). Visible?', options: ['no', 'yes'], answer: 0, why: '15 was active at snapshot time.' },
    { competency: 'conceptual', prompt: 'Why do readers not block writers under MVCC?', answer: 'Writers create new versions instead of overwriting, so readers keep reading the versions their snapshot can see.', why: 'Multi-versioning.' },
  ],
};
