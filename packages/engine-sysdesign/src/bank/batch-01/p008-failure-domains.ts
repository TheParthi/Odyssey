import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface DomainsInput {
  readonly hosts: ReadonlyArray<{ readonly name: string; readonly rack: string; readonly zone: string }>;
  /** Each service lists the hosts its replicas run on. */
  readonly services: ReadonlyArray<{ readonly name: string; readonly hosts: ReadonlyArray<string> }>;
}

export type DomainKind = 'host' | 'rack' | 'zone';

export interface SinglePoint {
  readonly kind: DomainKind;
  readonly domain: string;
  /** Services that lose every replica when this domain fails, sorted. */
  readonly takesDown: ReadonlyArray<string>;
}

const ORDER: ReadonlyArray<DomainKind> = ['host', 'rack', 'zone'];

export function solve(input: DomainsInput, rec: Recorder): ReadonlyArray<SinglePoint> {
  const byName = new Map(input.hosts.map((h) => [h.name, h]));
  if (byName.size !== input.hosts.length) throw new Error('Two hosts share a name');
  for (const s of input.services) {
    if (s.hosts.length === 0) throw new Error(`${s.name} has no replicas`);
    for (const h of s.hosts) if (!byName.has(h)) throw new Error(`${s.name} runs on unknown host ${h}`);
  }
  const found: SinglePoint[] = [];
  for (const kind of ORDER) {
    const domains = [...new Set(input.hosts.map((h) => h[kind === 'host' ? 'name' : kind]))].sort();
    for (const domain of domains) {
      const inDomain = (host: string) => { const h = byName.get(host); return h !== undefined && (kind === 'host' ? h.name : h[kind]) === domain; };
      const takesDown = input.services.filter((s) => s.hosts.every(inDomain)).map((s) => s.name).sort();
      rec.step(`If ${kind} ${domain} fails: ${takesDown.length === 0 ? 'every service keeps a replica' : `${takesDown.join(', ')} lose every replica`}`, { kind, domain, takesDown });
      if (takesDown.length > 0) found.push({ kind, domain, takesDown });
    }
  }
  return found;
}

const hosts: DomainsInput['hosts'] = [
  { name: 'h1', rack: 'r1', zone: 'z1' },
  { name: 'h2', rack: 'r1', zone: 'z1' },
  { name: 'h3', rack: 'r2', zone: 'z1' },
  { name: 'h4', rack: 'r3', zone: 'z2' },
];

export const p008: BankProblem<DomainsInput, ReadonlyArray<SinglePoint>> = {
  id: 'sd-008',
  source: { number: 8, title: 'Audit Failure Domains', section: 'Core Concepts', topics: ['Single Point of Failure', 'Failure Domains', 'Reliability'], difficulty: 'Medium', access: 'free' },
  credit: credit(8, 'Audit Failure Domains', 'Core Concepts'),
  statement:
    'Hosts sit in racks, racks in zones. Each service runs replicas on a list of hosts. For every host, rack and zone, find the services that would lose all their replicas if that one domain failed. ' +
    'Report each such domain (hosts first, then racks, then zones, each sorted by name) with the services it takes down.',
  scenario: 'A team says its payment service is "redundant: three replicas". An audit wants to know whether those replicas could all vanish in a single rack power cut or zone outage.',
  requirements: ['Check hosts, racks and zones.', 'A service is taken down only if every one of its replicas is inside the failed domain.', 'Omit domains that take nothing down.', 'Refuse unknown hosts, duplicate host names and services without replicas.'],
  constraints: ['One failure at a time.', 'The hierarchy is strict: a host belongs to one rack, a rack to one zone.'],
  input: '{ hosts: [{ name, rack, zone }], services: [{ name, hosts: string[] }] }',
  output: '[{ kind: host | rack | zone, domain, takesDown: string[] }]',
  concepts: ['failure domain', 'single point of failure', 'anti-affinity placement', 'blast radius'],
  prerequisites: ['Problem 1 (series and parallel availability)'],
  intuition: 'Replicas only help if they can fail separately. Three replicas in one rack are one replica as far as a rack failure is concerned.',
  algorithm: ['Index hosts by name and validate.', 'For each level (host, rack, zone) and each domain at that level:', 'collect services whose every replica is inside the domain.', 'Keep domains with at least one such service.'],
  pseudocode: ['for kind in [host, rack, zone]:', '  for d in domains(kind):', '    down = [s for s in services if all(host in d for host in s.hosts)]', '    if down: report(kind, d, down)'],
  solve,
  code: [
    { src: "const ORDER: ReadonlyArray<DomainKind> = ['host', 'rack', 'zone'];", what: 'The levels to check, smallest first.', why: 'A fixed order makes the report deterministic and reads from narrow to wide blast radius.', how: 'Iterated by the outer loop.' },
    { src: "const domains = [...new Set(input.hosts.map((h) => h[kind === 'host' ? 'name' : kind]))].sort();", what: 'Every distinct domain at this level.', why: 'Each is a separate thing that can fail.', how: 'Reads the host’s name, rack or zone; a Set removes duplicates; sort fixes the order.' },
    { src: 'const takesDown = input.services.filter((s) => s.hosts.every(inDomain)).map((s) => s.name).sort();', what: 'Services entirely inside the failed domain.', why: 'Those have no surviving replica.', how: '`every` is true only when all replicas are inside; an empty list is refused earlier so it cannot be vacuously true.', alternative: 'Count surviving replicas against a quorum (e.g. 2 of 3 needed) — stricter, and closer to how consensus systems fail.' },
    { src: 'if (takesDown.length > 0) found.push({ kind, domain, takesDown });', what: 'Keeps only real single points of failure.', why: 'The audit is a to-do list; harmless domains are noise.', how: 'Domains are still traced, so the learner sees the safe ones too.' },
  ],
  sample: { hosts, services: [{ name: 'payments', hosts: ['h1', 'h2', 'h3'] }, { name: 'search', hosts: ['h3', 'h4'] }, { name: 'cron', hosts: ['h4'] }] },
  cases: [
    { name: 'redundant on paper, one zone in practice', kind: 'example', input: { hosts, services: [{ name: 'payments', hosts: ['h1', 'h2', 'h3'] }, { name: 'search', hosts: ['h3', 'h4'] }] }, expected: [{ kind: 'zone', domain: 'z1', takesDown: ['payments'] }], why: 'Three replicas, three hosts, two racks — but one zone.' },
    { name: 'replicas sharing a rack', kind: 'example', input: { hosts, services: [{ name: 'queue', hosts: ['h1', 'h2'] }] }, expected: [{ kind: 'rack', domain: 'r1', takesDown: ['queue'] }, { kind: 'zone', domain: 'z1', takesDown: ['queue'] }], why: 'Both replicas are in r1, so the rack and its zone are single points.' },
    { name: 'a single replica', kind: 'edge', input: { hosts, services: [{ name: 'cron', hosts: ['h4'] }] }, expected: [{ kind: 'host', domain: 'h4', takesDown: ['cron'] }, { kind: 'rack', domain: 'r3', takesDown: ['cron'] }, { kind: 'zone', domain: 'z2', takesDown: ['cron'] }], why: 'One replica is exposed at every level.' },
    { name: 'well spread', kind: 'edge', input: { hosts, services: [{ name: 'api', hosts: ['h1', 'h4'] }] }, expected: [], why: 'Replicas in different zones survive any single failure.' },
    { name: 'zone outage hits two services', kind: 'failure', input: { hosts, services: [{ name: 'b', hosts: ['h2', 'h3'] }, { name: 'a', hosts: ['h1', 'h3'] }] }, expected: [{ kind: 'zone', domain: 'z1', takesDown: ['a', 'b'] }], why: 'Both survive any rack failure but share a zone.' },
  ],
  invalid: [
    { name: 'unknown host', input: { hosts, services: [{ name: 'x', hosts: ['h9'] }] }, error: 'unknown host h9', why: 'A typo would otherwise hide a risk.' },
    { name: 'no replicas', input: { hosts, services: [{ name: 'ghost', hosts: [] }] }, error: 'no replicas', why: '`every` on an empty list would wrongly say "survives nothing".' },
  ],
  failureScenarios: [
    'Shared dependencies outside the hierarchy (one power feed, one top-of-rack switch for two racks, one DNS provider) create failure domains the model does not list.',
    'Surviving replicas may not have the capacity to carry the full load once the others are gone.',
  ],
  alternatives: [
    { name: 'Placement rules at deploy time (anti-affinity)', tradeoff: 'Prevents the problem instead of auditing it; constrains scheduling and may leave capacity unused.' },
    { name: 'Chaos testing', tradeoff: 'Actually fails a rack or zone and watches; finds hidden dependencies, at real risk.' },
  ],
  complexity: { time: 'O(D · S · r) for D domains, S services, r replicas each', space: 'O(H)', note: 'Small inputs; clarity over speed.' },
  mistakes: ['Counting replicas instead of distinct failure domains.', 'Checking hosts only.', 'Treating an empty replica list as safe.'],
  hints: ['Pick one rack. Imagine it gone.', 'Which services had all their replicas there?', 'Repeat for every host, rack and zone.'],
  practice: ['Move one payments replica so that no single domain takes it down. Which host?', 'Change the rule to "fewer than 2 replicas survive" and re-run the audit.'],
  assessment: [
    { competency: 'diagnostic', prompt: 'Three replicas on three hosts in one rack. What is the single point of failure?', options: ['Each host', 'The rack (and its zone)', 'Nothing', 'The service code'], answer: 1, why: 'All replicas share the rack.' },
    { competency: 'independent', prompt: 'Design a placement for a 3-replica service across 2 zones with 2 racks each that survives any single rack or zone failure.', answer: 'Spread across both zones and at least two racks, e.g. z1/r1, z1/r2, z2/r3; a zone failure leaves at least one replica.', why: 'Applies the audit to a design.' },
  ],
};
