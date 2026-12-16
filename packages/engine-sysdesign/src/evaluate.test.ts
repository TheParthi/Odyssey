import { describe, expect, it } from 'vitest';
import { check } from './check.js';
import { evaluate, evaluationAssumptions } from './evaluate.js';
import { inject } from './failures.js';
import { analyse, type Design } from './model.js';

/**
 * Arithmetic checks, worked by hand in the comments. Like model.test.ts, these prove the numbers
 * follow from the stated assumptions; they say nothing about any real system.
 */

const base: Design = {
  entry: 'client',
  arrivalRate: 100,
  components: [
    { id: 'client', kind: 'client', label: 'Clients', replicas: 1, serviceMs: 0 },
    { id: 'svc', kind: 'service', label: 'Service', replicas: 2, serviceMs: 10, availability: 0.99, costPerReplica: 10 },
    { id: 'db', kind: 'database', label: 'Database', replicas: 1, serviceMs: 5, availability: 0.99, costPerReplica: 100 },
  ],
  links: [
    { from: 'client', to: 'svc' },
    { from: 'svc', to: 'db' },
  ],
};

const comp = (d: Design, id: string) => {
  const e = evaluate(d).components.find((x) => x.id === id);
  if (e === undefined) throw new Error(id);
  return e;
};

describe('evaluate(): the stated model, extended', () => {
  it('states its extra assumptions in words', () => {
    const text = evaluationAssumptions().join(' ');
    expect(text).toContain('1 − (1 − a)^r');
    expect(text).toContain('illustrative');
    expect(text).toContain('Replication lag is not modelled');
  });

  it('agrees with analyse() on load and utilisation for a design analyse() understands', () => {
    const a = analyse(base);
    for (const l of a.loads) {
      const e = comp(base, l.id);
      expect(e.rps).toBe(l.rps);
      expect(e.utilisation).toBe(l.utilisation);
      expect(e.latencyMs).toBe(l.latencyMs);
    }
  });

  it('expected latency adds the path: svc 100 rps on 200 capacity → u 0.5 → 20 ms; db u 0.5 → 10 ms; total 30 ms', () => {
    expect(evaluate(base).latencyMs).toBe(30);
    // A 2 ms hop on each of the two synchronous links adds 4 ms.
    expect(evaluate(base, { hopMs: 2 }).latencyMs).toBe(34);
  });

  it('availability multiplies along the path and combines replicas: (1 − 0.01²) × 0.99', () => {
    expect(evaluate(base).availability).toBeCloseTo((1 - 0.01 ** 2) * 0.99, 10);
  });

  it('a link share is the chance the request takes it: a 10% miss path only costs 10% of the db', () => {
    const d: Design = { ...base, links: [{ from: 'client', to: 'svc' }, { from: 'svc', to: 'db', share: 0.1 }] };
    const e = evaluate(d);
    // db sees 10 rps on 200 capacity → u 0.05 → 5/(0.95) ≈ 5.263 ms; svc 20 ms; 20 + 0.1 × 5.263.
    expect(e.latencyMs).toBeCloseTo(20.5, 1);
    expect(e.availability).toBeCloseTo((1 - 0.01 ** 2) * (0.9 + 0.1 * 0.99), 10);
  });

  it('costs instances × unit cost: 2 × 10 + 1 × 100 = 120', () => {
    expect(evaluate(base).monthlyCost).toBe(120);
  });

  it('names a single-instance component every request crosses as a single point of failure, and not a replicated one', () => {
    expect(evaluate(base).singlePointsOfFailure).toEqual(['db']);
  });

  it('read replicas take a share of reads; writes stay on the primary', () => {
    const d: Design = { ...base, components: base.components.map((c) => (c.id === 'db' ? { ...c, readReplicas: 3, readShare: 0.9 } : c)) };
    const db = comp(d, 'db');
    // 100 rps: 10 writes + 90 reads over 4 instances (22.5 each). Primary 32.5/200, replicas 67.5/600.
    expect(db.utilisation).toBe(0.163);
    expect(db.instances).toBe(4);
    expect(evaluate(d).singlePointsOfFailure).toEqual([]);
    expect(db.availability).toBeCloseTo(0.1 * 0.99 + 0.9 * (1 - 0.01 ** 4), 10);
  });

  it('an async hand-off ends the request: the consumer still gets the load but adds no latency or failure', () => {
    const d: Design = {
      entry: 'client',
      arrivalRate: 100,
      components: [
        { id: 'client', kind: 'client', label: 'Clients', replicas: 1, serviceMs: 0 },
        { id: 'q', kind: 'queue', label: 'Queue', replicas: 1, serviceMs: 1, availability: 1, maxBacklog: 1000 },
        { id: 'w', kind: 'worker', label: 'Workers', replicas: 1, serviceMs: 20, availability: 0.5 },
      ],
      links: [{ from: 'client', to: 'q' }, { from: 'q', to: 'w', async: true }],
    };
    const e = evaluate(d);
    // Queue: 100 rps on 1000 capacity → u 0.1 → 1/0.9 ≈ 1.1 ms; the worker is not on the request path.
    expect(e.latencyMs).toBe(1.1);
    expect(e.availability).toBe(1);
    // Workers take 50/s, 100 arrive: backlog grows 50/s and 1000 fill in 20 s.
    expect(e.backlogs).toEqual([{ queue: 'q', consumer: 'w', inRate: 100, outRate: 50, growthPerSecond: 50, secondsToFull: 20 }]);
  });

  it('finds the breaking point: the svc saturates at 200 rps, the db at 200 rps', () => {
    expect(evaluate(base).breakingPointRps).toBe(200);
  });

  it('refuses loops with a warning instead of iterating', () => {
    const d: Design = { ...base, links: [...base.links, { from: 'db', to: 'svc' }] };
    expect(evaluate(d).warnings.join(' ')).toContain('loop');
  });
});

describe('check(): verdicts with their evidence', () => {
  // At 150 rps: svc u 0.75 → 40 ms, db u 0.75 → 20 ms, so 60 ms expected.
  const targets = { peakRps: 150, latencyMs: 70, availability: 0.98, monthlyCost: 200 };

  it('meets every target with the evidence that decided it', () => {
    const r = check(base, targets);
    const by = Object.fromEntries(r.verdicts.map((v) => [v.target, v]));
    expect(r.provenance).toBe('modelled');
    expect(by['capacity']?.status).toBe('met');
    expect(by['capacity']?.evidence['breakingPointRps']).toBe(200);
    expect(by['latency']?.status).toBe('met');
    expect(by['availability']?.status).toBe('met');
    expect(by['cost']?.status).toBe('met');
    // The single database is still reported as a reliability risk.
    expect(r.verdicts.some((v) => v.target === 'reliability' && v.component === 'db')).toBe(true);
  });

  it('a design that cannot carry the peak fails capacity and names where it breaks', () => {
    const r = check(base, { ...targets, peakRps: 250 });
    const cap = r.verdicts.find((v) => v.target === 'capacity');
    expect(cap?.status).toBe('not-met');
    expect(cap?.says).toContain('breaks at about 200');
    expect(r.verdicts.find((v) => v.target === 'latency')?.status).toBe('not-met');
  });

  it('every kind of target can fail', () => {
    const r = check(base, { peakRps: 190, latencyMs: 10, availability: 0.9999, monthlyCost: 50, capabilities: [{ kind: 'cache', why: 'read-heavy' }] });
    const status = (t: string) => r.verdicts.find((v) => v.target === t)?.status;
    expect(status('capacity')).toBe('at-risk');
    expect(status('latency')).toBe('not-met');
    expect(status('availability')).toBe('not-met');
    expect(status('cost')).toBe('not-met');
    expect(status('capability')).toBe('not-met');
  });
});

describe('inject(): the failure lab changes one stated assumption', () => {
  it('losing one of two service instances halves its capacity', () => {
    const d = inject(base, { kind: 'lose-instance', component: 'svc' });
    expect(comp(d, 'svc').capacity).toBe(100);
    expect(check(base, { peakRps: 150, latencyMs: 1000, availability: 0 }).verdicts[0]?.status).toBe('met');
    expect(check(d, { peakRps: 150, latencyMs: 1000, availability: 0 }).verdicts[0]?.status).toBe('not-met');
  });

  it('a component down makes every request through it fail', () => {
    expect(evaluate(inject(base, { kind: 'down', component: 'db' })).availability).toBe(0);
  });

  it('a cold cache sends every read to the store behind it', () => {
    const d: Design = {
      entry: 'client',
      arrivalRate: 100,
      components: [
        { id: 'client', kind: 'client', label: 'Clients', replicas: 1, serviceMs: 0 },
        { id: 'cache', kind: 'cache', label: 'Cache', replicas: 1, serviceMs: 1, hitRate: 0.9 },
        { id: 'db', kind: 'database', label: 'Database', replicas: 1, serviceMs: 5 },
      ],
      links: [{ from: 'client', to: 'cache' }, { from: 'cache', to: 'db', share: 0.1 }],
    };
    expect(comp(d, 'db').rps).toBe(10);
    expect(comp(inject(d, { kind: 'cache-cold', component: 'cache' }), 'db').rps).toBe(100);
  });

  it('refuses an unknown component', () => {
    expect(() => inject(base, { kind: 'down', component: 'nope' })).toThrow('No component');
  });
});
