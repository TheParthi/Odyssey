import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type LeaseOp =
  | { readonly op: 'acquire'; readonly client: string; readonly t: number }
  | { readonly op: 'renew'; readonly client: string; readonly token: number; readonly t: number }
  | { readonly op: 'release'; readonly client: string; readonly token: number; readonly t: number }
  | { readonly op: 'write'; readonly token: number; readonly t: number };

export interface LeaseInput { readonly ttl: number; readonly ops: ReadonlyArray<LeaseOp> }

export function solve(input: LeaseInput, rec: Recorder): ReadonlyArray<string> {
  if (!(input.ttl > 0)) throw new Error('Lease ttl must be positive');
  let holder: { client: string; token: number; until: number } | null = null;
  let issued = 0;
  let storageMax = 0;
  return input.ops.map((o) => {
    let out: string;
    const live = holder !== null && o.t < holder.until ? holder : null;
    if (o.op === 'acquire') {
      if (live !== null) out = 'busy';
      else { issued++; holder = { client: o.client, token: issued, until: o.t + input.ttl }; out = `granted ${String(issued)}`; }
    } else if (o.op === 'renew') {
      if (live === null || live.client !== o.client || live.token !== o.token) out = 'lost lease';
      else { live.until = o.t + input.ttl; out = `renewed until ${String(live.until)}`; }
    } else if (o.op === 'release') {
      if (live !== null && live.client === o.client && live.token === o.token) { holder = null; out = 'released'; } else out = 'not holder';
    } else if (o.token < storageMax) out = `rejected (stale token ${String(o.token)} < ${String(storageMax)})`;
    else { storageMax = o.token; out = 'accepted'; }
    rec.step(`t=${String(o.t)} ${o.op} → ${out}`, { issued, storageMax });
    return out;
  });
}

const ops: LeaseOp[] = [
  { op: 'acquire', client: 'A', t: 0 },
  { op: 'acquire', client: 'B', t: 5 },
  { op: 'write', token: 1, t: 6 },
  { op: 'acquire', client: 'B', t: 12 },
  { op: 'write', token: 2, t: 13 },
  { op: 'write', token: 1, t: 14 },
  { op: 'renew', client: 'A', token: 1, t: 15 },
  { op: 'renew', client: 'B', token: 2, t: 15 },
];

export const p090: BankProblem<LeaseInput, ReadonlyArray<string>> = {
  id: 'sd-090',
  source: { number: 90, title: 'Implement a Lease Lock with Fencing Tokens', section: 'Distributed System Concepts', topics: ['Distributed Locks', 'Leases', 'Fencing Tokens'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(90, 'Implement a Lease Lock with Fencing Tokens', 'Distributed System Concepts'),
  statement:
    'A lock service grants leases: acquire at time t succeeds when no lease is live (a lease is live while t < until) and returns a new, increasing fencing token; the lease lasts ttl. renew extends the live lease of the same client and token; release frees it. ' +
    'Separately, the storage service accepts a write only if its token is ≥ the highest token it has accepted. Return each operation’s result.',
  scenario: 'A job holder pauses for a long garbage collection, its lease expires, another worker takes over — then the first wakes up and tries to write. The token stops it.',
  requirements: ['Leases expire on their own.', 'Tokens strictly increase per grant.', 'Storage enforces tokens, not the lock service.'],
  constraints: ['One lock; times in order.'],
  input: '{ ttl, ops }',
  output: 'string[]',
  concepts: ['leases', 'fencing tokens', 'process pauses', 'safety vs liveness'],
  prerequisites: ['Problem 79 (fencing tokens)'],
  intuition: 'A lease means nobody waits forever for a dead holder. But a holder cannot know it lost the lease, so the storage checks the token number and refuses anything older than it has seen.',
  algorithm: ['Live lease = holder with t < until.', 'acquire: grant if none live.', 'write: compare with the storage’s max token.'],
  pseudocode: ['acquire: if no live lease: token++, holder = (c, token, t + ttl)', 'write(tok): if tok < maxSeen: reject else maxSeen = tok'],
  solve,
  code: [
    { src: 'const live = holder !== null && o.t < holder.until ? holder : null;', what: 'Lease expiry.', why: 'A crashed holder must not block everyone forever.', how: 'Live only before until.' },
    { src: "else { issued++; holder = { client: o.client, token: issued, until: o.t + input.ttl }; out = `granted ${String(issued)}`; }", what: 'Grants with a new token.', why: 'Every new holder gets a larger number than all before.', how: 'Monotonic counter.' },
    { src: "if (live === null || live.client !== o.client || live.token !== o.token) out = 'lost lease';", what: 'Renew only your own live lease.', why: 'An expired holder must learn it lost the lock.', how: 'Client and token must match.' },
    { src: '} else if (o.token < storageMax) out = `rejected (stale token ${String(o.token)} < ${String(storageMax)})`;', what: 'Fencing at the storage.', why: 'The paused old holder still thinks it owns the lock.', how: 'Older tokens are refused.', alternative: 'Without storage cooperation, leases alone cannot be made safe against pauses.' },
  ],
  sample: { ttl: 10, ops },
  cases: [
    { name: 'takeover after expiry', kind: 'example', input: { ttl: 10, ops }, expected: ['granted 1', 'busy', 'accepted', 'granted 2', 'accepted', 'rejected (stale token 1 < 2)', 'lost lease', 'renewed until 25'], why: 'A’s lease ended at 10; once B has written with token 2, A’s late write is fenced off.' },
    { name: 'release and reacquire', kind: 'edge', input: { ttl: 10, ops: [{ op: 'acquire', client: 'A', t: 0 }, { op: 'release', client: 'A', token: 1, t: 1 }, { op: 'acquire', client: 'B', t: 2 }] }, expected: ['granted 1', 'released', 'granted 2'], why: 'No waiting for expiry.' },
    { name: 'paused holder writes late', kind: 'failure', input: { ttl: 10, ops: [{ op: 'acquire', client: 'A', t: 0 }, { op: 'acquire', client: 'B', t: 10 }, { op: 'write', token: 2, t: 11 }, { op: 'write', token: 1, t: 12 }] }, expected: ['granted 1', 'granted 2', 'accepted', 'rejected (stale token 1 < 2)'], why: 'Without the token check A would overwrite B’s data.' },
  ],
  invalid: [{ name: 'zero ttl', input: { ttl: 0, ops: [] }, error: 'positive', why: 'A lease must last some time.' }],
  failureScenarios: ['Storage that ignores tokens lets a paused holder corrupt data (the failure case).', 'Too short a ttl causes needless takeovers under load.'],
  alternatives: [
    { name: 'Consensus-backed lock with sessions (ZooKeeper, etcd)', tradeoff: 'Strong; still needs fencing at the resource.' },
    { name: 'Optimistic concurrency on the data', tradeoff: 'No lock at all; retries on conflict.' },
  ],
  complexity: { time: 'O(1) per op', space: 'O(1)', note: '' },
  mistakes: ['Trusting the holder to know its lease is valid.', 'Reusing tokens.', 'Fencing in the lock service instead of the storage.'],
  hints: ['When does A’s lease end?', 'What token does B get?', 'What has the storage already seen?'],
  practice: ['Add a write with token 3 before token 2 arrives.', 'Model clock skew between lock service and holder.'],
  assessment: [
    { competency: 'predictive', prompt: 'ttl 5, acquire at 0, acquire at 5. Second result?', options: ['granted 2', 'busy'], answer: 0, why: 'Live only while t < 5.' },
    { competency: 'conceptual', prompt: 'Why must the storage check fencing tokens?', answer: 'Only the storage sees writes in order; a paused client cannot know its lease expired.', why: 'Pauses.' },
  ],
};
