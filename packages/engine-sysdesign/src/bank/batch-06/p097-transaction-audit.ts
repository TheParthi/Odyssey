import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface AuditInput {
  readonly txns: ReadonlyArray<{ readonly id: string; readonly participants: ReadonlyArray<string> }>;
  readonly records: ReadonlyArray<{ readonly txn: string; readonly participant: string; readonly outcome: 'commit' | 'abort' }>;
}

export interface AuditOutput {
  readonly committed: ReadonlyArray<string>;
  readonly aborted: ReadonlyArray<string>;
  /** Some participants committed and others aborted: an atomicity violation. */
  readonly mixed: ReadonlyArray<string>;
  /** No disagreement yet, but some participant has no recorded outcome. */
  readonly incomplete: ReadonlyArray<string>;
}

export function solve(input: AuditInput, rec: Recorder): AuditOutput {
  const outcomes = new Map<string, Map<string, 'commit' | 'abort'>>();
  for (const t of input.txns) outcomes.set(t.id, new Map());
  for (const r of input.records) {
    const m = outcomes.get(r.txn);
    if (m === undefined) throw new Error(`Record for unknown transaction ${r.txn}`);
    const prev = m.get(r.participant);
    if (prev !== undefined && prev !== r.outcome) throw new Error(`Conflicting records for ${r.txn}/${r.participant}`);
    m.set(r.participant, r.outcome);
  }
  const out = { committed: [] as string[], aborted: [] as string[], mixed: [] as string[], incomplete: [] as string[] };
  for (const t of [...input.txns].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    const m = outcomes.get(t.id) ?? new Map<string, 'commit' | 'abort'>();
    const seen = new Set(t.participants.map((p) => m.get(p)).filter((x) => x !== undefined));
    const missing = t.participants.filter((p) => !m.has(p));
    const cls = seen.size > 1 ? 'mixed' : missing.length > 0 ? 'incomplete' : seen.has('commit') ? 'committed' : 'aborted';
    out[cls].push(t.id);
    rec.step(`${t.id}: outcomes {${[...seen].join(', ')}}, missing [${missing.join(', ')}] → ${cls}`, { txn: t.id, cls });
  }
  return out;
}

const txns = [
  { id: 't1', participants: ['a', 'b'] },
  { id: 't2', participants: ['a', 'b'] },
  { id: 't3', participants: ['a', 'b'] },
  { id: 't4', participants: ['a', 'b'] },
];
const records = [
  { txn: 't1', participant: 'a', outcome: 'commit' as const },
  { txn: 't1', participant: 'b', outcome: 'commit' as const },
  { txn: 't2', participant: 'a', outcome: 'abort' as const },
  { txn: 't2', participant: 'b', outcome: 'abort' as const },
  { txn: 't3', participant: 'a', outcome: 'commit' as const },
  { txn: 't3', participant: 'b', outcome: 'abort' as const },
  { txn: 't4', participant: 'a', outcome: 'commit' as const },
];

export const p097: BankProblem<AuditInput, AuditOutput> = {
  id: 'sd-097',
  source: { number: 97, title: 'Audit Distributed Transaction Outcomes', section: 'Distributed Transactions', topics: ['Distributed Transactions', 'Reconciliation', 'Hash Map', 'Sorting'], difficulty: 'Medium', access: 'free' },
  credit: credit(97, 'Audit Distributed Transaction Outcomes', 'Distributed Transactions'),
  statement:
    'Each participant logs the outcome it applied for each distributed transaction. Given the transactions with their participant lists and all log records, classify each transaction (ids sorted): committed (all committed), aborted (all aborted), mixed (both outcomes present — an atomicity violation), incomplete (no disagreement, but some participant has no record). ' +
    'Mixed wins over incomplete. Refuse records for unknown transactions and contradictory records from one participant.',
  scenario: 'After a night of coordinator restarts, a payments team runs a reconciliation job to find transfers that were debited but not credited.',
  requirements: ['Four classes as defined.', 'Sorted ids in each class.', 'Duplicate identical records are fine.'],
  constraints: ['Records are trusted to be what each participant applied.'],
  input: '{ txns: [{ id, participants }], records: [{ txn, participant, outcome }] }',
  output: '{ committed, aborted, mixed, incomplete }',
  concepts: ['reconciliation', 'atomicity auditing', 'in-doubt transactions', 'grouping by key'],
  prerequisites: ['Problem 93'],
  intuition: 'Group records by transaction and look at the set of outcomes: one value is fine, two values is a violation, gaps mean still in doubt.',
  algorithm: ['Group outcomes by transaction and participant.', 'For each transaction: distinct outcomes and missing participants.', 'Classify.'],
  pseudocode: ['for r in records: out[r.txn][r.participant] = r.outcome', 'cls = mixed if |set| > 1 else incomplete if missing else (committed | aborted)'],
  solve,
  code: [
    { src: 'if (prev !== undefined && prev !== r.outcome) throw new Error', what: 'Catches a participant contradicting itself.', why: 'That is a logging bug, not a transaction outcome.', how: 'Same outcome twice is accepted.' },
    { src: 'const seen = new Set(t.participants.map((p) => m.get(p)).filter((x) => x !== undefined));', what: 'Distinct outcomes for the transaction.', why: 'Two values means atomicity failed.', how: 'Only from listed participants.' },
    { src: 'const missing = t.participants.filter((p) => !m.has(p));', what: 'Participants with no record.', why: 'They are in doubt or their log was lost.', how: 'Checks the map.' },
    { src: "const cls = seen.size > 1 ? 'mixed' : missing.length > 0 ? 'incomplete'", what: 'The classification.', why: 'A violation must be reported even if records are missing.', how: 'Mixed is checked first.', alternative: 'Comparing balances (debits vs credits) finds the same problems indirectly but cannot say which transaction caused them.' },
  ],
  sample: { txns, records },
  cases: [
    { name: 'four transactions', kind: 'example', input: { txns, records }, expected: { committed: ['t1'], aborted: ['t2'], mixed: ['t3'], incomplete: ['t4'] }, why: 'One of each class.' },
    { name: 'violation with a missing record', kind: 'failure', input: { txns: [{ id: 't5', participants: ['a', 'b', 'c'] }], records: [{ txn: 't5', participant: 'a', outcome: 'commit' }, { txn: 't5', participant: 'b', outcome: 'abort' }] }, expected: { committed: [], aborted: [], mixed: ['t5'], incomplete: [] }, why: 'Already broken, whatever c did.' },
    { name: 'no records yet', kind: 'edge', input: { txns: [{ id: 'x', participants: ['a'] }], records: [] }, expected: { committed: [], aborted: [], mixed: [], incomplete: ['x'] }, why: 'Everything in doubt.' },
  ],
  invalid: [{ name: 'record for unknown transaction', input: { txns: [], records: [{ txn: 'z', participant: 'a', outcome: 'commit' }] }, error: 'unknown transaction', why: 'Data from another system or a typo.' }],
  failureScenarios: ['Mixed outcomes from heuristic decisions made by operators on blocked participants.', 'Lost participant logs make transactions look permanently incomplete.'],
  alternatives: [
    { name: 'Balance reconciliation', tradeoff: 'Cheaper; less precise.' },
    { name: 'Avoid the need with sagas + idempotent compensations', tradeoff: 'Still needs auditing of compensations.' },
  ],
  complexity: { time: 'O(records + Σ participants + t log t)', space: 'O(records)', note: '' },
  mistakes: ['Reporting mixed as incomplete.', 'Ignoring self-contradicting records.', 'Forgetting participants with no record.'],
  hints: ['Group by transaction.', 'How many distinct outcomes?', 'Who is missing?'],
  practice: ['Add a "heuristic" flag per record and report who decided by hand.', 'Output which participants to fix for each mixed transaction.'],
  assessment: [
    { competency: 'predictive', prompt: 'Participants a, b, c; records a commit, c commit. Class?', options: ['committed', 'incomplete', 'mixed'], answer: 1, why: 'b is missing.' },
    { competency: 'diagnostic', prompt: 'A transfer shows a debit but no credit. Which class finds it?', answer: 'Mixed if the credit side recorded abort, or incomplete if it recorded nothing.', why: 'Applying the definitions.' },
  ],
};
