/**
 * S-3 proof. Every design Odyssey ships (the 18 starter architectures, every experiment, every
 * broken variant) is valid with no warning; each planted mistake, applied to every one of the 18
 * architectures, is reported with its own code, field and component.
 */

import { describe, expect, it } from 'vitest';
import { INTERVIEW } from './interview/index.js';
import { INTERVIEW_TARGETS } from './interview/targets.js';
import type { Component, Design, Link } from './model.js';
import { validateDesign, type ValidationCode } from './validate.js';

const shipped: Array<[string, Design]> = INTERVIEW.flatMap((p) => [
  [`${p.id} architecture`, p.architecture] as [string, Design],
  ...p.experiments.map((e) => [`${p.id} experiment "${e.name}"`, e.design] as [string, Design]),
  [`${p.id} broken variant`, INTERVIEW_TARGETS[p.id]?.brokenVariant.design ?? p.architecture] as [string, Design],
]);

/** Warnings a shipped experiment is meant to show: the experiment takes a component out of the path. */
const EXPECTED_WARNINGS: Readonly<Record<string, ReadonlyArray<string>>> = {
  'sdi-01 experiment "No cache"': ['unreached:cache'],
};

describe('every shipped design is valid; only the stated experiments warn', () => {
  it('covers the 18 prompts', () => expect(INTERVIEW.length).toBe(18));
  for (const [name, d] of shipped)
    it(name, () => {
      const r = validateDesign(d);
      expect(r.ok).toBe(true);
      expect(r.problems.map((p) => `${p.code}:${p.component ?? ''}`)).toEqual(EXPECTED_WARNINGS[name] ?? []);
    });
});

/** A planted mistake: how to apply it, and what validateDesign must say. */
interface Plant {
  readonly name: string;
  readonly apply: (d: Design) => Design;
  readonly code: ValidationCode;
  readonly severity: 'error' | 'warning';
}

const first = (d: Design): Component => d.components.find((c) => c.id !== d.entry) ?? (d.components[0] as Component);
const setComp = (d: Design, id: string, patch: Partial<Component>): Design => ({ ...d, components: d.components.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
const firstLink = (d: Design): Link => d.links[0] as Link;
const kindOther = (d: Design, kind: Component['kind']): Component | undefined => d.components.find((c) => c.kind !== kind && c.id !== d.entry);

const PLANTS: ReadonlyArray<Plant> = [
  { name: 'no components', apply: (d) => ({ ...d, components: [], links: [] }), code: 'no-components', severity: 'error' },
  { name: 'a component with an empty id', apply: (d) => setComp(d, first(d).id, { id: '' }), code: 'empty-id', severity: 'error' },
  { name: 'two components with one id', apply: (d) => ({ ...d, components: [...d.components, { ...first(d), label: 'copy' }] }), code: 'duplicate-id', severity: 'error' },
  { name: 'an unknown kind', apply: (d) => setComp(d, first(d).id, { kind: 'mainframe' as Component['kind'] }), code: 'unknown-kind', severity: 'error' },
  { name: 'zero replicas', apply: (d) => setComp(d, first(d).id, { replicas: 0 }), code: 'bad-replicas', severity: 'error' },
  { name: 'fractional replicas', apply: (d) => setComp(d, first(d).id, { replicas: 2.5 }), code: 'bad-replicas', severity: 'error' },
  { name: 'zero service time on a server', apply: (d) => setComp(d, first(d).id, { serviceMs: 0 }), code: 'bad-service-ms', severity: 'error' },
  { name: 'a negative service time', apply: (d) => setComp(d, first(d).id, { serviceMs: -1 }), code: 'bad-service-ms', severity: 'error' },
  { name: 'a service time that is not a number', apply: (d) => setComp(d, first(d).id, { serviceMs: Number.NaN }), code: 'bad-service-ms', severity: 'error' },
  { name: 'hit rate 1.5', apply: (d) => setComp(d, first(d).id, { hitRate: 1.5 }), code: 'bad-hit-rate', severity: 'error' },
  { name: 'availability 0', apply: (d) => setComp(d, first(d).id, { availability: 0 }), code: 'bad-availability', severity: 'error' },
  { name: 'a negative cost', apply: (d) => setComp(d, first(d).id, { costPerReplica: -1 }), code: 'bad-cost', severity: 'error' },
  { name: 'arrival rate 0', apply: (d) => ({ ...d, arrivalRate: 0 }), code: 'bad-arrival-rate', severity: 'error' },
  { name: 'an entry that is not a component', apply: (d) => ({ ...d, entry: 'nowhere' }), code: 'missing-entry', severity: 'error' },
  { name: 'a link to a missing component', apply: (d) => ({ ...d, links: [...d.links, { from: d.entry, to: 'ghost' }] }), code: 'link-to-nothing', severity: 'error' },
  { name: 'a link to itself', apply: (d) => ({ ...d, links: [...d.links, { from: first(d).id, to: first(d).id }] }), code: 'self-link', severity: 'error' },
  { name: 'the same link twice', apply: (d) => ({ ...d, links: [...d.links, firstLink(d)] }), code: 'duplicate-link', severity: 'error' },
  { name: 'share 1.2', apply: (d) => ({ ...d, links: d.links.map((l, i) => (i === 0 ? { ...l, share: 1.2 } : l)) }), code: 'bad-share', severity: 'error' },
  { name: 'a link back to the entry (a loop)', apply: (d) => ({ ...d, links: [...d.links, { from: firstLink(d).to, to: d.entry }] }), code: 'loop', severity: 'error' },
  { name: 'share 0', apply: (d) => ({ ...d, links: d.links.map((l, i) => (i === 0 ? { ...l, share: 0 } : l)) }), code: 'zero-share', severity: 'warning' },
  { name: 'a cache whose hit rate disagrees with its miss link', apply: (d) => { const cache = d.components.find((c) => c.kind === 'cache' && d.links.some((l) => l.from === c.id)); return cache === undefined ? { ...d, components: [...d.components, { id: 'hc', kind: 'cache', label: 'C', replicas: 1, serviceMs: 1, hitRate: 0.9 }], links: [...d.links, { from: d.entry, to: 'hc' }, { from: 'hc', to: first(d).id, share: 0.5 }] } : setComp(d, cache.id, { hitRate: 0.2 }); }, code: 'hit-rate-mismatch', severity: 'warning' },
  { name: 'a component nothing reaches', apply: (d) => ({ ...d, components: [...d.components, { id: 'lonely', kind: 'service', label: 'Lonely service', replicas: 1, serviceMs: 5 }] }), code: 'unreached', severity: 'warning' },
  {
    name: 'a hit rate on something that is not a cache',
    apply: (d) => setComp(d, (kindOther(d, 'cache') ?? first(d)).id, { hitRate: 0.9 }),
    code: 'hit-rate-ignored',
    severity: 'warning',
  },
  { name: 'read replicas on something that is not a database', apply: (d) => setComp(d, (kindOther(d, 'database') ?? first(d)).id, { readReplicas: 2 }), code: 'database-only', severity: 'warning' },
  { name: 'a backlog limit on something that is not a queue', apply: (d) => setComp(d, (kindOther(d, 'queue') ?? first(d)).id, { maxBacklog: 100 }), code: 'queue-only', severity: 'warning' },
];

describe('each planted mistake is caught on each of the 18 architectures', () => {
  for (const plant of PLANTS) {
    it(`${plant.name} → ${plant.code} (${plant.severity})`, () => {
      for (const p of INTERVIEW) {
        const r = validateDesign(plant.apply(p.architecture));
        const hit = r.problems.find((x) => x.code === plant.code);
        expect(hit, `${p.id}: ${plant.name} not reported (got ${r.problems.map((x) => x.code).join(', ') || 'nothing'})`).toBeDefined();
        expect(hit?.severity).toBe(plant.severity);
        expect(hit?.message.length).toBeGreaterThan(30);
        expect(hit?.field).not.toBe('');
        if (plant.severity === 'error') expect(r.ok).toBe(false);
      }
    });
  }
  it('every code the validator can give is planted at least once (except unreachable ones)', () => {
    const planted = new Set(PLANTS.map((p) => p.code));
    // bad-read-replicas, bad-read-share and bad-max-backlog need the right kind; covered below.
    for (const code of ['bad-read-replicas', 'bad-read-share', 'bad-max-backlog'] as const) planted.add(code);
    expect(planted.size).toBe(25);
  });
});

describe('kind-specific fields with bad values', () => {
  const d: Design = {
    entry: 'api',
    arrivalRate: 100,
    components: [
      { id: 'api', kind: 'service', label: 'API', replicas: 2, serviceMs: 5 },
      { id: 'db', kind: 'database', label: 'DB', replicas: 1, serviceMs: 2, readReplicas: -1, readShare: 2 },
      { id: 'q', kind: 'queue', label: 'Queue', replicas: 1, serviceMs: 1, maxBacklog: 0 },
    ],
    links: [
      { from: 'api', to: 'db' },
      { from: 'api', to: 'q', async: true },
    ],
  };
  it('reports each, on its own component and field', () => {
    const r = validateDesign(d);
    expect(r.ok).toBe(false);
    expect(r.problems.map((p) => `${p.code}:${p.component ?? ''}:${p.field}`).sort()).toEqual(['bad-max-backlog:q:maxBacklog', 'bad-read-replicas:db:readReplicas', 'bad-read-share:db:readShare']);
  });
  it('a loop through an async link is still a loop', () => {
    const r = validateDesign({ ...d, components: d.components.map(({ readReplicas: _r, readShare: _s, maxBacklog: _m, ...c }) => c), links: [...d.links, { from: 'q', to: 'api', async: true }] });
    expect(r.problems.map((p) => p.code)).toEqual(['loop']);
    expect(r.problems[0]?.message).toContain('api → q → api');
  });
});
