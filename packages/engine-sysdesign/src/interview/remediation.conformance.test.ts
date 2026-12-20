// Regression tests for audit defects D-001, D-002, D-016, D-017 and D-018 (quality audit, 19 Dec 2026).
import { describe, expect, it } from 'vitest';
import { analyse, estimate } from '../model.js';
import { INTERVIEW } from './index.js';

const byId = (id: string) => {
  const p = INTERVIEW.find((x) => x.id === id);
  if (p === undefined) throw new Error(`no prompt ${id}`);
  return p;
};
const GB = 1e9;

describe('D-001 / D-002: stored bytes per request are write share × write size', () => {
  // Independent figures: requests/day × 5% writes × 300 B per write.
  const cases = [
    { id: 'sdi-10', users: 17_280_000, perUser: 50, gbPerDay: 12.96 },
    { id: 'sdi-11', users: 216_000_000, perUser: 20, gbPerDay: 64.8 },
  ];
  for (const c of cases) {
    it(`${c.id}: the checker's daily storage matches the stated prose`, () => {
      const p = byId(c.id);
      expect(p.capacity.input.users).toBe(c.users);
      expect(p.capacity.input.requestsPerUserPerDay).toBe(c.perUser);
      expect(p.capacity.input.bytesPerRequest).toBe(0.05 * 300);
      const independent = c.users * c.perUser * 0.05 * 300;
      expect(independent / GB).toBeCloseTo(c.gbPerDay, 6);
      expect(estimate(p.capacity.input).dailyStorageBytes).toBeCloseTo(independent, 0);
      // The old input (300 B for every request) gave 20 times as much: a learner using the prose was marked wrong.
      expect(estimate({ ...p.capacity.input, bytesPerRequest: 300 }).dailyStorageBytes / independent).toBeCloseTo(20, 6);
    });
  }
});

describe('D-016: sdi-15 experiments split the gateway traffic into exactly 100%', () => {
  const p = byId('sdi-15');
  for (const d of [{ name: 'architecture', design: p.architecture }, ...p.experiments.map((e) => ({ name: e.name, design: e.design }))]) {
    it(d.name, () => {
      const out = d.design.links.filter((x) => x.from === 'gw').reduce((s, x) => s + (x.share ?? 1), 0);
      expect(out).toBeCloseTo(1, 9);
      // What enters the gateway leaves it, no more.
      const a = analyse(d.design);
      const into = (id: string) => a.loads.find((c) => c.id === id)?.rps ?? 0;
      expect(into('location') + into('match')).toBeCloseTo(into('gw'), 6);
    });
  }
  it('the concert experiment still saturates matching first', () => {
    const e = p.experiments.find((x) => x.name.startsWith('Concert'));
    expect(e?.design.links.find((x) => x.from === 'gw' && x.to === 'location')?.share).toBe(0.8);
    expect(e?.design.links.find((x) => x.from === 'gw' && x.to === 'match')?.share).toBe(0.2);
  });
});

describe('D-017: sdi-15 keeps the driver lock in the durable trip store', () => {
  const p = byId('sdi-15');
  it('the trip store enforces one active trip per driver and one trip per request', () => {
    const trip = p.dataModel.find((e) => e.entity === 'trip');
    expect(trip?.store).toMatch(/Relational database with a unique index on driver where status is active, and on request_id/);
    expect(trip?.fields).toContain('request_id (unique)');
  });
  it('no part of the design locks a driver in the ephemeral geo index', () => {
    const geo = p.dataModel.find((e) => e.entity === 'driver_location');
    expect(geo?.store).toMatch(/In-memory/);
    const text = JSON.stringify([p.deepDives, p.reliability, p.flows, p.components]);
    expect(text).not.toMatch(/conditional write on driver status/i);
    expect(text).not.toMatch(/takes a lock on the driver/i);
    expect(p.reliability.find((r) => r.failure === 'Geo index node lost')?.handling).toMatch(/driver locks are not lost/);
    expect(p.reliability.find((r) => r.failure.startsWith('Driver accepts twice'))?.handling).toMatch(/unique active-trip index/);
  });
});

describe('D-018: sdi-10 path segments hold the stated fan-out', () => {
  const p = byId('sdi-10');
  const WIDTH = 6;
  const capacity = 36 ** WIDTH - 1; // base-36, index 0 unused
  it('declares 6-character base-36 segments', () => {
    const c = p.dataModel.find((e) => e.entity === 'comment');
    expect(c?.fields.join(' ')).toMatch(/fixed-width 6-character base-36 segments, e\.g\. 000001\.000007/);
  });
  it('capacity per parent covers the stated "hundreds of thousands of comments", where 4 decimal digits do not', () => {
    expect(p.statement).toMatch(/hundreds of thousands of comments/);
    expect(10 ** 4 - 1).toBe(9_999);
    expect(9_999).toBeLessThan(100_000);
    expect(capacity).toBe(2_176_782_335);
    expect(capacity).toBeGreaterThanOrEqual(999_999);
  });
  it('boundary children around 9 999 and far past it encode as fixed-width, order-preserving segments', () => {
    const seg = (n: number) => n.toString(36).toUpperCase().padStart(WIDTH, '0');
    const ns = [1, 9_998, 9_999, 10_000, 10_001, 99_999, 100_000, 999_999, 1_000_000, capacity];
    const segs = ns.map(seg);
    for (const s of segs) expect(s).toHaveLength(WIDTH);
    expect([...segs].sort()).toEqual(segs);
    expect(seg(capacity)).toBe('ZZZZZZ');
    expect((capacity + 1).toString(36).length).toBe(WIDTH + 1);
  });
  it('the exercise uses the declared width', () => {
    const ex = p.exercises.find((e) => e.task.includes('3rd reply'));
    expect(ex?.check).toBe('000004.000012.000003');
    for (const part of (ex?.check ?? '').split('.')) expect(part).toHaveLength(WIDTH);
  });
});
