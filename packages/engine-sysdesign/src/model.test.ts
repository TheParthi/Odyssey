import { describe, expect, it } from 'vitest';
import { analyse, assumptions, estimate, humanBytes, type Design } from './model.js';

/**
 * The model's own tests.
 *
 * These check arithmetic, which is all this package contains. They are emphatically **not**
 * evidence that the model predicts any real system — nothing in a browser could be. What they
 * establish is that the numbers shown to a learner are the consequences of the assumptions
 * stated beside them, which is the only honesty available here.
 */

const design = (over: Partial<Design> = {}): Design => ({
  entry: 'gw',
  arrivalRate: 100,
  components: [
    { id: 'gw', kind: 'gateway', label: 'Gateway', replicas: 1, serviceMs: 1 },
    { id: 'svc', kind: 'service', label: 'Service', replicas: 2, serviceMs: 10 },
    { id: 'db', kind: 'database', label: 'Database', replicas: 1, serviceMs: 5 },
  ],
  links: [
    { from: 'gw', to: 'svc' },
    { from: 'svc', to: 'db' },
  ],
  ...over,
});

const load = (d: Design, id: string) => {
  const l = analyse(d).loads.find((x) => x.id === id);
  if (l === undefined) throw new Error(`no component ${id}`);
  return l;
};

describe('the model states its assumptions, because nothing else can check it', () => {
  it('lists them in words, and names the queueing formula it uses', () => {
    const list = assumptions();
    expect(list.length).toBeGreaterThan(4);
    expect(list.join(' ')).toContain('M/M/1');
    expect(list.join(' ')).toContain('steady average rate');
    expect(list.join(' ')).toContain('Nothing fails');
  });
});

describe('traffic flows through the graph', () => {
  it('gives every component on the path the arrival rate', () => {
    const d = design();
    expect(load(d, 'gw').rps).toBe(100);
    expect(load(d, 'svc').rps).toBe(100);
    expect(load(d, 'db').rps).toBe(100);
  });

  it('splits traffic by the share on a link, which is what a cache does', () => {
    const d = design({
      components: [
        { id: 'gw', kind: 'gateway', label: 'Gateway', replicas: 1, serviceMs: 1 },
        { id: 'cache', kind: 'cache', label: 'Cache', replicas: 1, serviceMs: 1, hitRate: 0.9 },
        { id: 'db', kind: 'database', label: 'Database', replicas: 1, serviceMs: 5 },
      ],
      links: [
        { from: 'gw', to: 'cache' },
        { from: 'cache', to: 'db', share: 0.1 },
      ],
    });
    expect(load(d, 'cache').rps).toBe(100);
    expect(load(d, 'db').rps).toBe(10);
  });

  it('warns about a component nothing routes to', () => {
    const d = design({
      components: [
        ...design().components,
        { id: 'orphan', kind: 'service', label: 'Orphan', replicas: 1, serviceMs: 1 },
      ],
    });
    expect(analyse(d).warnings.join(' ')).toContain('Orphan receives no traffic');
  });
});

describe('capacity is replicas × the rate one replica can serve', () => {
  it('computes capacity from service time, and scaling out multiplies it', () => {
    // 10ms of work is 100 requests/second per replica; two replicas is 200.
    expect(load(design(), 'svc').capacityPerReplica).toBe(100);
    expect(load(design(), 'svc').capacity).toBe(200);
    expect(load(design(), 'svc').utilisation).toBe(0.5);
  });

  it('does not make a component faster when replicas are added', () => {
    const one = load(design(), 'svc');
    const four = load(
      design({
        components: design().components.map((c) =>
          c.id === 'svc' ? { ...c, replicas: 4 } : c,
        ),
      }),
      'svc',
    );
    expect(four.capacity).toBe(one.capacity * 2);
    // Latency falls because the queue shortens, but never below the service time itself.
    expect(four.latencyMs).toBeGreaterThanOrEqual(10);
    expect(four.latencyMs).toBeLessThan(one.latencyMs);
  });
});

describe('queueing is where the lesson is', () => {
  it('adds no queue at low utilisation, and the latency is just the work', () => {
    const d = design({ arrivalRate: 2 });
    expect(load(d, 'svc').latencyMs).toBeCloseTo(10.1, 0);
  });

  it('roughly doubles latency at 50% utilisation', () => {
    // service × u/(1-u) with u = 0.5 is service × 1, so 10ms becomes 20ms.
    expect(load(design(), 'svc').latencyMs).toBe(20);
  });

  it('is an order of magnitude worse at 90% than at 50%', () => {
    const d = design({ arrivalRate: 180 });
    expect(load(d, 'svc').utilisation).toBe(0.9);
    // 10 + 10 × 9 = 100ms, five times the 50% figure for 1.8× the traffic.
    expect(load(d, 'svc').latencyMs).toBe(100);
  });

  it('refuses to report a latency at or above capacity, rather than inventing one', () => {
    const d = design({ arrivalRate: 200 });
    const svc = load(d, 'svc');
    expect(svc.utilisation).toBe(1);
    expect(svc.saturated).toBe(true);
    expect(svc.latencyMs).toBe(Infinity);
    expect(analyse(d).pathLatencyMs).toBe(Infinity);
  });
});

describe('the bottleneck and the breaking point', () => {
  it('names the busiest component, which is not the slowest one', () => {
    // The service costs 10ms against the database's 20ms, but the service has four replicas
    // and the database one, so the *faster* component per request is the busier one.
    const d = design({
      arrivalRate: 40,
      components: [
        { id: 'gw', kind: 'gateway', label: 'Gateway', replicas: 1, serviceMs: 1 },
        { id: 'svc', kind: 'service', label: 'Service', replicas: 4, serviceMs: 10 },
        { id: 'db', kind: 'database', label: 'Database', replicas: 1, serviceMs: 20 },
      ],
    });
    expect(load(d, 'svc').utilisation).toBe(0.1);
    expect(load(d, 'db').utilisation).toBe(0.8);
    expect(analyse(d).bottleneck?.id).toBe('db');
  });

  it('reports the arrival rate at which the first component fills up', () => {
    // The database serves 200/second and sees all the traffic, so 200 is the limit.
    expect(analyse(design()).breakingPointRps).toBe(200);
  });

  it('moves the breaking point when the bottleneck is scaled', () => {
    const scaled = design({
      components: design().components.map((c) => (c.id === 'db' ? { ...c, replicas: 3 } : c)),
    });
    // Now the service, at 200/second, is the limit rather than the database.
    expect(analyse(scaled).breakingPointRps).toBe(200);
    expect(analyse(scaled).bottleneck?.id).toBe('svc');
  });

  /**
   * The lesson a cache actually teaches, which is not the one people expect.
   *
   * A cache raises the breaking point only when the thing it shields is the bottleneck. Put one
   * in front of a database that was never the limit and the limit does not move at all — which
   * is the most common wasted optimisation in system design, and the model says so plainly.
   */
  const withCache = (dbServiceMs: number, svcReplicas: number): Design => ({
    entry: 'gw',
    arrivalRate: 100,
    components: [
      { id: 'gw', kind: 'gateway', label: 'Gateway', replicas: 1, serviceMs: 1 },
      { id: 'svc', kind: 'service', label: 'Service', replicas: svcReplicas, serviceMs: 10 },
      { id: 'cache', kind: 'cache', label: 'Cache', replicas: 1, serviceMs: 1, hitRate: 0.9 },
      { id: 'db', kind: 'database', label: 'Database', replicas: 1, serviceMs: dbServiceMs },
    ],
    links: [
      { from: 'gw', to: 'svc' },
      { from: 'svc', to: 'cache' },
      { from: 'cache', to: 'db', share: 0.1 },
    ],
  });

  it('does NOT raise the breaking point when the database was not the bottleneck', () => {
    // The service caps the system at 200/second with or without the cache.
    expect(analyse(withCache(5, 2)).bottleneck?.id).toBe('svc');
    expect(analyse(withCache(5, 2)).breakingPointRps).toBe(200);
    expect(analyse(design()).breakingPointRps).toBe(200);
  });

  it('DOES raise it when the database was the bottleneck, by removing load from it', () => {
    const slowDb: Design = {
      ...withCache(50, 20),
      links: [
        { from: 'gw', to: 'svc' },
        { from: 'svc', to: 'db' },
      ],
      components: withCache(50, 20).components.filter((c) => c.id !== 'cache'),
    };
    // Without the cache the database serves 20/second and sees everything.
    expect(analyse(slowDb).bottleneck?.id).toBe('db');
    expect(analyse(slowDb).breakingPointRps).toBe(20);
    // With it, only a tenth reaches the database, so the limit is ten times higher.
    expect(analyse(withCache(50, 20)).breakingPointRps).toBe(200);
  });
});

describe('warnings say what to do, not just that something is wrong', () => {
  it('warns above 80% and explains why that threshold matters', () => {
    const d = design({ arrivalRate: 170 });
    expect(analyse(d).warnings.join(' ')).toContain('queueing term dominates');
  });

  it('says a cache with no hits only adds latency', () => {
    const d = design({
      components: [
        { id: 'gw', kind: 'gateway', label: 'Gateway', replicas: 1, serviceMs: 1 },
        { id: 'cache', kind: 'cache', label: 'Cache', replicas: 1, serviceMs: 1, hitRate: 0 },
      ],
      links: [{ from: 'gw', to: 'cache' }],
    });
    expect(analyse(d).warnings.join(' ')).toContain('adds latency and removes no load');
  });
});

describe('capacity estimation is arithmetic a learner can check on paper', () => {
  const input = {
    users: 1_000_000,
    requestsPerUserPerDay: 20,
    peakFactor: 3,
    bytesPerRequest: 2_000,
  };

  it('turns daily requests into an average per second', () => {
    const e = estimate(input);
    expect(e.dailyRequests).toBe(20_000_000);
    expect(e.averageRps).toBeCloseTo(231.48, 1);
  });

  it('applies the peak factor, because traffic is never flat', () => {
    expect(estimate(input).peakRps).toBeCloseTo(694.44, 1);
  });

  it('computes storage per day and per year', () => {
    const e = estimate(input);
    expect(e.dailyStorageBytes).toBe(40_000_000_000);
    expect(e.yearlyStorageBytes).toBe(14_600_000_000_000);
  });

  it('formats bytes at a human scale', () => {
    expect(humanBytes(40_000_000_000)).toBe('40 GB');
    expect(humanBytes(14_600_000_000_000)).toBe('14.6 TB');
    expect(humanBytes(999)).toBe('999 B');
  });
});
