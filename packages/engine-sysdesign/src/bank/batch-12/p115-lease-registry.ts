import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type RegistryOp =
  | { readonly op: 'register'; readonly instance: string; readonly service: string; readonly t: number }
  | { readonly op: 'heartbeat'; readonly instance: string; readonly t: number }
  | { readonly op: 'deregister'; readonly instance: string; readonly t: number }
  | { readonly op: 'lookup'; readonly service: string; readonly t: number };

export interface RegistryInput { readonly ttl: number; readonly ops: ReadonlyArray<RegistryOp> }

export function solve(input: RegistryInput, rec: Recorder): ReadonlyArray<string> {
  if (!(input.ttl > 0)) throw new Error('ttl must be positive');
  const entries = new Map<string, { service: string; until: number }>();
  let lastT = -Infinity;
  return input.ops.map((o) => {
    if (o.t < lastT) throw new Error('Operations must be in time order');
    lastT = o.t;
    for (const [id, e] of entries) if (o.t >= e.until) entries.delete(id);
    let out: string;
    if (o.op === 'register') { entries.set(o.instance, { service: o.service, until: o.t + input.ttl }); out = 'ok'; }
    else if (o.op === 'heartbeat') {
      const e = entries.get(o.instance);
      if (e === undefined) out = 'expired: re-register';
      else { e.until = o.t + input.ttl; out = 'ok'; }
    } else if (o.op === 'deregister') out = entries.delete(o.instance) ? 'ok' : 'unknown';
    else out = [...entries].filter(([, e]) => e.service === o.service).map(([id]) => id).sort().join(',') || 'none';
    rec.step(`t=${String(o.t)} ${o.op} → ${out}`, { live: [...entries.keys()] });
    return out;
  });
}

const ops: RegistryOp[] = [
  { op: 'register', instance: 'a1', service: 'api', t: 0 },
  { op: 'register', instance: 'a2', service: 'api', t: 2 },
  { op: 'lookup', service: 'api', t: 5 },
  { op: 'heartbeat', instance: 'a1', t: 8 },
  { op: 'lookup', service: 'api', t: 12 },
  { op: 'heartbeat', instance: 'a2', t: 13 },
  { op: 'deregister', instance: 'a1', t: 14 },
  { op: 'lookup', service: 'api', t: 14 },
];

export const p115: BankProblem<RegistryInput, ReadonlyArray<string>> = {
  id: 'sd-115',
  source: { number: 115, title: 'Build a Lease-Based Service Registry', section: 'Microservices', topics: ['Service Discovery', 'Microservices', 'Leases'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(115, 'Build a Lease-Based Service Registry', 'Microservices'),
  statement:
    'Instances register under a service name and hold a lease of ttl time units, renewed by heartbeats. Before each operation, leases with t ≥ until are evicted. register → "ok"; heartbeat → "ok" or "expired: re-register" if the instance is no longer known; deregister → "ok" or "unknown"; lookup → live instance ids of the service, sorted and comma-joined, or "none".',
  scenario: 'Containers come and go every few minutes. Clients ask the registry where “api” lives; crashed containers must vanish from answers without anyone deregistering them.',
  requirements: ['Self-expiring entries.', 'Heartbeats only renew live leases.', 'Operations in time order.'],
  constraints: ['One ttl for all instances.'],
  input: '{ ttl, ops }',
  output: 'string[]',
  concepts: ['service discovery', 'leases and heartbeats', 'self-registration', 'stale endpoints'],
  prerequisites: ['Problem 77 (missed heartbeats)', 'Problem 90'],
  intuition: 'An entry is a promise that expires. Instances keep renewing it while alive; when they die, they stop renewing and the registry forgets them on its own.',
  algorithm: ['Evict expired leases.', 'Apply the operation.', 'Lookups list live instances.'],
  pseudocode: ['evict e where t >= e.until', 'heartbeat: if known: until = t + ttl else expired'],
  solve,
  code: [
    { src: 'for (const [id, e] of entries) if (o.t >= e.until) entries.delete(id);', what: 'Lease expiry.', why: 'Crashed instances never deregister themselves.', how: 'Evict at each operation.' },
    { src: "if (e === undefined) out = 'expired: re-register';", what: 'Late heartbeat.', why: 'After expiry clients may already have stopped routing to it; it must announce itself again.', how: 'Unknown instance.' },
    { src: 'else { e.until = o.t + input.ttl; out = \'ok\'; }', what: 'Renews a live lease.', why: 'Live instances keep their entry.', how: 'Extend from now.' },
    { src: "else out = [...entries].filter(([, e]) => e.service === o.service).map(([id]) => id).sort().join(',') || 'none';", what: 'Answers a lookup.', why: 'Clients need the current set of endpoints.', how: 'Live instances of the service.', alternative: 'Registries such as Consul add active health checks instead of trusting heartbeats alone.' },
  ],
  sample: { ttl: 10, ops },
  cases: [
    { name: 'renewal and expiry', kind: 'example', input: { ttl: 10, ops }, expected: ['ok', 'ok', 'a1,a2', 'ok', 'a1', 'expired: re-register', 'ok', 'none'], why: 'a2’s lease ended at 12.' },
    { name: 'unknown service', kind: 'edge', input: { ttl: 10, ops: [{ op: 'lookup', service: 'x', t: 0 }] }, expected: ['none'], why: 'Nothing registered.' },
    { name: 'long ttl keeps a dead instance', kind: 'failure', input: { ttl: 60, ops: [{ op: 'register', instance: 'x', service: 'api', t: 0 }, { op: 'lookup', service: 'api', t: 30 }] }, expected: ['ok', 'x'], why: 'x crashed at t=1 but is still handed to clients for up to a minute.' },
  ],
  invalid: [{ name: 'zero ttl', input: { ttl: 0, ops: [] }, error: 'positive', why: 'Leases must last.' }],
  failureScenarios: ['Long TTLs serve dead endpoints (the failure case).', 'Short TTLs evict healthy instances during GC pauses.'],
  alternatives: [
    { name: 'DNS-based discovery', tradeoff: 'Universal; caching delays updates.' },
    { name: 'Platform discovery (Kubernetes endpoints)', tradeoff: 'No client code; tied to the platform.' },
  ],
  complexity: { time: 'O(instances) per operation', space: 'O(instances)', note: 'A heap of expiries would avoid the scan.' },
  mistakes: ['Renewing an expired entry silently.', 'Never evicting.', 'Using t > until for expiry.'],
  hints: ['Which leases are still live?', 'Can an expired instance just heartbeat?', 'What does lookup return?'],
  practice: ['Add per-instance metadata (zone) and zone-aware lookups.', 'Add a grace period before eviction.'],
  assessment: [
    { competency: 'predictive', prompt: 'ttl 5, register at 0, lookup at 5. Listed?', options: ['no', 'yes'], answer: 0, why: 'Expired at 5.' },
    { competency: 'conceptual', prompt: 'Why use leases instead of explicit deregistration?', answer: 'Crashed instances cannot deregister, so entries must expire on their own.', why: 'Crash failures.' },
  ],
};
