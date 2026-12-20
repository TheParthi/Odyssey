// Regression tests for audit defects D-003, D-004, D-005, D-020, D-023, D-024 and D-025 (Batch 4, 20 Dec 2026).
import { describe, expect, it } from 'vitest';
import { analyse, estimate } from '../model.js';
import { BANK } from '../bank/index.js';
import { Recorder } from '../bank/types.js';
import { vary } from './types.js';
import { INTERVIEW } from './index.js';

const byId = (id: string) => {
  const p = INTERVIEW.find((x) => x.id === id);
  if (p === undefined) throw new Error(`no prompt ${id}`);
  return p;
};
const text = (id: string) => [...byId(id).capacity.assumptions, ...byId(id).capacity.derived].join(' ');

describe('D-003: sdi-08 sample cadence matches 10,000 samples per host per day', () => {
  it('the stated cadence gives about 10,000 samples a day, and the old one gave 864,000', () => {
    const p = byId('sdi-08');
    expect(p.capacity.input.requestsPerUserPerDay).toBe(10_000);
    expect(text('sdi-08')).toContain('one sample every 8.6 s');
    expect(text('sdi-08')).not.toContain('100 series every 10 s');
    expect(86_400 / 8.64).toBeCloseTo(10_000, 6);
    expect(7 * 24 * 60).toBe(10_080); // 7 series once a minute, within 1% of 10,000
    expect(100 * (86_400 / 10)).toBe(864_000); // the old parenthesis
    expect(estimate(p.capacity.input).dailyRequests).toBe(17_280_000_000);
  });
});

describe('D-004: sdi-14 upload rate separates average and peak', () => {
  it('0.1% of 100,000/s average is 100/s, of 200,000/s peak is 200/s', () => {
    const p = byId('sdi-14');
    const e = estimate(p.capacity.input);
    expect(e.averageRps * 0.001).toBeCloseTo(100, 6);
    expect(e.peakRps * 0.001).toBeCloseTo(200, 6);
    expect(text('sdi-14')).toContain('~100 videos/s on average, ~200/s at peak');
    expect(text('sdi-14')).not.toContain('~100 videos/s at peak');
  });
});

describe('D-005: bytes per request is named for what the checker computes', () => {
  // Independent figures: requests/day × bytes per request.
  const cases = [
    { id: 'sdi-14', bytes: 864_000_000 * 10 * 2000, says: '17 TB/day of API responses served' },
    { id: 'sdi-16', bytes: 86_400_000 * 50 * 20000, says: '86 TB/day served' },
    { id: 'sdi-17', bytes: 4_320_000 * 100 * 2000, says: '864 GB/day of responses served' },
    { id: 'sdi-18', bytes: 216_000_000 * 20 * 5000, says: '21.6 TB/day of API responses served' },
  ];
  for (const c of cases)
    it(`${c.id}: the prose names the checker's daily figure as data served, not storage`, () => {
      expect(estimate(byId(c.id).capacity.input).dailyStorageBytes).toBeCloseTo(c.bytes, 0);
      expect(text(c.id)).toContain(c.says);
      expect(text(c.id)).toContain('transfer, not storage');
    });
});

describe('D-020: sdi-01 exercise answer is strictly under 80% utilisation', () => {
  const p = byId('sdi-01');
  const util = (replicas: number) => {
    const a = analyse(vary(p.architecture, { components: { app: { replicas } } }));
    const app = a.loads.find((x) => x.id === 'app');
    if (app === undefined) throw new Error('no app');
    return app.utilisation;
  };
  it('15 replicas run at exactly 80%, 16 at 75%, and the check says 16', () => {
    expect(util(15)).toBeCloseTo(0.8, 3);
    expect(util(16)).toBeCloseTo(0.75, 3);
    const ex = p.exercises.find((x) => x.task.includes('under 80%'));
    expect(ex?.check).toContain('so 16 replicas');
    expect(p.architecture.components.find((x) => x.id === 'app')?.replicas).toBe(16);
  });
});

describe('D-023: sdi-16 tile traffic uses the 80% tile share', () => {
  it('4.32 B requests × 0.8 × 20 KB ≈ 69 TB/day', () => {
    const p = byId('sdi-16');
    const daily = estimate(p.capacity.input).dailyRequests;
    expect(daily).toBe(4_320_000_000);
    expect(p.architecture.links.find((x) => x.from === 'gw' && x.to === 'tiles')?.share).toBe(0.8);
    expect((daily * 0.8 * 20_000) / 1e12).toBeCloseTo(69.12, 2);
    expect(text('sdi-16')).toContain('~69 TB/day of tile traffic');
  });
});

const bank = (id: string) => {
  const p = BANK.find((x) => x.id === id);
  if (p === undefined) throw new Error(`no bank problem ${id}`);
  return p;
};

describe('D-024: sd-035 pseudocode uses the case outcome names', () => {
  it('every outcome the cases expect appears in the pseudocode, and no dlq-* name does', () => {
    const p = bank('sd-035');
    const pseudo = p.pseudocode.join('\n');
    expect(pseudo).not.toMatch(/dlq-/);
    const outcomes = new Set(p.cases.flatMap((c) => (c.expected as ReadonlyArray<{ outcome: string }>).map((x) => x.outcome)));
    for (const o of outcomes) expect(pseudo).toContain(o);
  });
});

describe('D-025: promised refusals and behaviours have cases', () => {
  const refuses = (id: string, name: string, msg: string) => {
    const p = bank(id);
    const bad = p.invalid.find((x) => x.name === name);
    expect(bad, `${id} ${name}`).toBeDefined();
    if (bad === undefined) return;
    expect(bad.error).toBe(msg);
    expect(() => p.solve(bad.input, new Recorder())).toThrow(msg);
  };
  it('sd-082 refuses a message id sent twice', () => refuses('sd-082', 'message sent twice', 'sent twice'));
  it('sd-047 refuses a stored zero vector', () => refuses('sd-047', 'stored zero vector', 'blank is all zeros'));
  it('sd-145 refuses a parent cycle that the root walk never reaches', () => refuses('sd-145', 'parent cycle', 'Cycle'));
  it('sd-095 has a vote-no case: aborted at once, later messages ignored', () => {
    const p = bank('sd-095');
    const c = p.cases.find((x) => x.name === 'participant votes no');
    expect(c?.expected).toEqual({ final: 'aborted', history: ['init', 'aborted'] });
    if (c === undefined) return;
    expect(p.solve(c.input, new Recorder())).toEqual(c.expected);
  });
});
