import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type ReplicaOp =
  | { readonly op: 'write'; readonly session: string }
  | { readonly op: 'read'; readonly session: string }
  | { readonly op: 'replicate'; readonly replica: string; readonly lsn: number };

export interface ReplicaInput { readonly replicas: ReadonlyArray<string>; readonly ops: ReadonlyArray<ReplicaOp> }

export function solve(input: ReplicaInput, rec: Recorder): ReadonlyArray<string> {
  let primary = 0;
  const applied = new Map(input.replicas.map((r) => [r, 0]));
  const reads = new Map(input.replicas.map((r) => [r, 0]));
  const floor = new Map<string, number>();
  return input.ops.map((o) => {
    let out: string;
    if (o.op === 'write') {
      primary++;
      floor.set(o.session, primary);
      out = `write@${String(primary)}`;
    } else if (o.op === 'replicate') {
      const cur = applied.get(o.replica);
      if (cur === undefined) throw new Error(`Unknown replica ${o.replica}`);
      if (o.lsn < cur || o.lsn > primary) throw new Error(`Replica ${o.replica} cannot move to LSN ${String(o.lsn)}`);
      applied.set(o.replica, o.lsn);
      out = `${o.replica}@${String(o.lsn)}`;
    } else {
      const need = floor.get(o.session) ?? 0;
      const ok = input.replicas.filter((r) => (applied.get(r) ?? 0) >= need)
        .sort((a, b) => (reads.get(a) ?? 0) - (reads.get(b) ?? 0) || (a < b ? -1 : 1));
      const pick = ok[0];
      if (pick === undefined) { out = 'primary'; floor.set(o.session, primary); }
      else { reads.set(pick, (reads.get(pick) ?? 0) + 1); floor.set(o.session, Math.max(need, applied.get(pick) ?? 0)); out = pick; }
    }
    rec.step(`${o.op} ${'session' in o ? o.session : o.replica} → ${out}`, { primary, applied: [...applied] });
    return out;
  });
}

const ops: ReplicaOp[] = [
  { op: 'write', session: 's1' },
  { op: 'read', session: 's2' },
  { op: 'replicate', replica: 'r1', lsn: 1 },
  { op: 'read', session: 's1' },
  { op: 'read', session: 's2' },
  { op: 'write', session: 's2' },
  { op: 'read', session: 's2' },
  { op: 'replicate', replica: 'r2', lsn: 2 },
  { op: 'read', session: 's1' },
  { op: 'read', session: 's1' },
];

export const p071: BankProblem<ReplicaInput, ReadonlyArray<string>> = {
  id: 'sd-071',
  source: { number: 71, title: 'Route Session-Consistent Replica Reads', section: 'Databases', topics: ['Read Replicas', 'Replication Lag', 'Consistency', 'Routing'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(71, 'Route Session-Consistent Replica Reads', 'Databases'),
  statement:
    'A primary assigns increasing log positions (LSNs) to writes; replicas apply them later. Route each read so its session never goes back in time: the chosen replica must have applied at least the session’s floor, which is raised by the session’s own writes (read-your-writes) and by the position of whatever it last read (monotonic reads). ' +
    'Among eligible replicas pick the one with the fewest reads so far, then by name; if none is eligible read from the primary. Output per op: "write@L", "replica@L" for replication, or the read’s target.',
  scenario: 'A user edits their profile and the page reloads from a replica that has not caught up — their change seems to vanish. Session-aware routing prevents that while still offloading most reads.',
  requirements: ['Read-your-writes and monotonic reads.', 'Least-loaded eligible replica.', 'Replicas move only forward and never past the primary.'],
  constraints: ['One primary; LSN starts at 0.'],
  input: '{ replicas, ops }',
  output: 'string[]',
  concepts: ['replication lag', 'session guarantees', 'read routing', 'LSN tokens'],
  prerequisites: ['Problem 84 (quorum reads)'],
  intuition: 'Give each session a bookmark: “I have seen up to here.” Only send it to copies that have read at least that far in the book.',
  algorithm: ['write: LSN++, raise the session floor.', 'replicate: advance a replica.', 'read: eligible = applied ≥ floor; pick least-loaded; raise floor to what was read.'],
  pseudocode: ['need = floor[s]', 'ok = [r for r in replicas if applied[r] >= need] sorted by (reads, name)', 'route = ok[0] or primary; floor[s] = max(need, lsn(route))'],
  solve,
  code: [
    { src: 'floor.set(o.session, primary);', what: 'Read-your-writes floor.', why: 'The session must see its own write on the next read.', how: 'Floor = the write’s LSN.' },
    { src: 'const ok = input.replicas.filter((r) => (applied.get(r) ?? 0) >= need)', what: 'Eligible replicas.', why: 'A replica behind the floor would show older data than the session already saw.', how: 'Applied LSN ≥ floor.' },
    { src: 'if (pick === undefined) { out = \'primary\'; floor.set(o.session, primary); }', what: 'Falls back to the primary.', why: 'The primary always has everything.', how: 'And the floor rises to the primary’s LSN.' },
    { src: 'floor.set(o.session, Math.max(need, applied.get(pick) ?? 0));', what: 'Monotonic reads.', why: 'Having seen LSN 2 on one replica, the next read must not land on one at LSN 1.', how: 'Raise the floor to what was read.', alternative: 'Pinning a session to one replica gives monotonic reads without tokens, but not failover.' },
  ],
  sample: { replicas: ['r1', 'r2'], ops },
  cases: [
    { name: 'mixed workload', kind: 'example', input: { replicas: ['r1', 'r2'], ops }, expected: ['write@1', 'r1', 'r1@1', 'r1', 'r2', 'write@2', 'primary', 'r2@2', 'r2', 'r2'], why: 'After reading r2 at LSN 2, s1 may not go back to r1 at LSN 1.' },
    { name: 'no replicas', kind: 'edge', input: { replicas: [], ops: [{ op: 'read', session: 'x' }] }, expected: ['primary'], why: 'Nothing else to read from.' },
    { name: 'lagging replicas push reads to the primary', kind: 'failure', input: { replicas: ['r1'], ops: [{ op: 'write', session: 's' }, { op: 'read', session: 's' }, { op: 'read', session: 's' }] }, expected: ['write@1', 'primary', 'primary'], why: 'While replicas lag, every writing session reads from the primary — heavy lag can overload it.' },
  ],
  invalid: [{ name: 'replica ahead of the primary', input: { replicas: ['r1'], ops: [{ op: 'replicate', replica: 'r1', lsn: 3 }] }, error: 'cannot move', why: 'Replicas only copy what exists.' }],
  failureScenarios: ['Large replication lag shifts read load back onto the primary (the failure case).', 'Losing the session token (new device) loses the guarantee.'],
  alternatives: [
    { name: 'Read everything from the primary', tradeoff: 'Always fresh; no read scaling.' },
    { name: 'Wait for the replica to catch up', tradeoff: 'Offloads the primary; adds latency.' },
  ],
  complexity: { time: 'O(R log R) per read', space: 'O(sessions + R)', note: 'R replicas.' },
  mistakes: ['Only tracking writes (breaks monotonic reads).', 'Routing by load alone.', 'Allowing replicas to move backwards.'],
  hints: ['What is the oldest data this session may see?', 'Which replicas are at least that new?', 'What did this read reveal?'],
  practice: ['Add a "wait" option that delays until a replica catches up.', 'Add per-replica lag metrics.'],
  assessment: [
    { competency: 'predictive', prompt: 'Session floor 5; replicas at 4 and 6. Where does it read?', options: ['the replica at 6', 'the replica at 4', 'the primary'], answer: 0, why: 'Only it is eligible.' },
    { competency: 'conceptual', prompt: 'What is the difference between read-your-writes and monotonic reads?', answer: 'Read-your-writes means seeing your own writes; monotonic reads means never seeing older data than you have already seen.', why: 'Session guarantees.' },
  ],
};
