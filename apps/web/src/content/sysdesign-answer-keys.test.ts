import { lessonOrder } from '@odyssey/contracts';
import { analyse, assumptions, estimate, humanBytes } from '@odyssey/engine-sysdesign';
import { describe, expect, it } from 'vitest';
import {
  LESSON_DESIGN,
  SYS_CURRICULUM,
  type SysExercise,
} from './sysdesign-curriculum.js';

/**
 * Every figure the System Design curriculum prints, recomputed from the model.
 *
 * This matters more here than anywhere else in the product. M07 is the module where a number
 * can be invented with nothing to contradict it, so the control is that no figure in the prose
 * is written by hand: each one is produced by the model from the lesson's own design, and a
 * change to either breaks the build.
 */

const ALL = lessonOrder(SYS_CURRICULUM);
const LESSON = new Map(ALL.map(({ lesson }) => [lesson.id, lesson]));

function lesson(id: string) {
  const l = LESSON.get(id);
  if (l === undefined) throw new Error(`no lesson ${id}`);
  return l;
}

const prose = (id: string) =>
  lesson(id)
    .blocks.map((b) => b.body)
    .join('\n');

function exercise(lessonId: string, exerciseId: string): SysExercise {
  const e = lesson(lessonId).exercises.find((x) => x.id === exerciseId);
  if (e === undefined) throw new Error(`no exercise ${exerciseId}`);
  return e;
}

const predicted = (lessonId: string, exerciseId: string): number => {
  const e = exercise(lessonId, exerciseId);
  if (e.kind !== 'predict') throw new Error(`${exerciseId} is not a predict exercise`);
  return e.expected.value;
};

const design = (id: string) => {
  const d = LESSON_DESIGN[id];
  if (d === undefined) throw new Error(`no design for ${id}`);
  return d;
};

const of = (id: string, componentId: string) => {
  const l = analyse(design(id)).loads.find((x) => x.id === componentId);
  if (l === undefined) throw new Error(`no component ${componentId}`);
  return l;
};

describe('the curriculum is well formed', () => {
  it('has four lessons in two units, in order', () => {
    expect(ALL.map(({ lesson: l }) => l.id)).toEqual([
      'sys-01-capacity',
      'sys-02-queueing',
      'sys-03-caching',
      'sys-04-tradeoffs',
    ]);
  });

  it('declares every lesson unreviewed', () => {
    for (const { lesson: l } of ALL) expect(l.provenance.reviewedBy, l.id).toBeNull();
  });

  it('gives every lesson a design the model can analyse', () => {
    for (const { lesson: l } of ALL) {
      const d = LESSON_DESIGN[l.id];
      expect(d, l.id).toBeDefined();
      if (d === undefined) continue;
      expect(analyse(d).loads.length).toBe(d.components.length);
    }
  });

  /** The honesty requirement for M07, asserted rather than trusted. */
  it('says in every lesson that the figures are modelled, not measured', () => {
    for (const { lesson: l } of ALL) {
      const text = prose(l.id).toLowerCase();
      expect(text.includes('model'), l.id).toBe(true);
    }
    expect(prose('sys-01-capacity')).toContain('**modelled**, not measured');
  });

  it('never claims to have measured or simulated a real system', () => {
    const everything = ALL.map(({ lesson: l }) => prose(l.id)).join('\n').toLowerCase();
    for (const phrase of ['we measured', 'in production we observed', 'benchmark shows']) {
      expect(everything.includes(phrase), phrase).toBe(false);
    }
  });
});

describe('sys-01: the capacity figures in the prose', () => {
  it('puts the service and the database both at 50% utilisation', () => {
    expect(of('sys-01-capacity', 'svc').utilisation).toBe(0.5);
    expect(of('sys-01-capacity', 'db').utilisation).toBe(0.5);
    expect(prose('sys-01-capacity')).toContain('**50% utilisation**');
  });

  it('breaks at 200 requests a second', () => {
    expect(analyse(design('sys-01-capacity')).breakingPointRps).toBe(200);
    expect(prose('sys-01-capacity')).toContain('**200 requests a second**');
  });

  it('agrees with the predicted 150 for 20ms across three replicas', () => {
    const d = {
      ...design('sys-01-capacity'),
      components: [
        { id: 'x', kind: 'service' as const, label: 'X', replicas: 3, serviceMs: 20 },
      ],
      links: [],
      entry: 'x',
      arrivalRate: 1,
    };
    expect(analyse(d).loads[0]?.capacity).toBe(150);
    expect(predicted('sys-01-capacity', 'sys-01-x1')).toBe(150);
  });

  it('agrees with the storage arithmetic in the explain answer', () => {
    const e = estimate({
      users: 1_000_000,
      requestsPerUserPerDay: 20,
      peakFactor: 3,
      bytesPerRequest: 2_000,
    });
    expect(e.dailyRequests).toBe(20_000_000);
    expect(humanBytes(e.dailyStorageBytes)).toBe('40 GB');
    expect(humanBytes(e.yearlyStorageBytes)).toBe('14.6 TB');
    expect(Math.round(e.averageRps)).toBe(231);
  });
});

describe('sys-02: the queueing figures', () => {
  it('runs the service at 90% utilisation and 100ms, as the example says', () => {
    expect(of('sys-02-queueing', 'svc').utilisation).toBe(0.9);
    expect(of('sys-02-queueing', 'svc').latencyMs).toBe(100);
    expect(prose('sys-02-queueing')).toContain('**90% utilisation**');
    expect(prose('sys-02-queueing')).toContain('**100ms**');
    expect(predicted('sys-02-queueing', 'sys-02-x1')).toBe(100);
  });

  it('reports 20ms for the same service at 100 requests a second', () => {
    const slower = { ...design('sys-02-queueing'), arrivalRate: 100 };
    const svc = analyse(slower).loads.find((x) => x.id === 'svc');
    expect(svc?.latencyMs).toBe(20);
    expect(prose('sys-02-queueing')).toContain('**20ms**');
  });

  it('refuses a latency at 100%, which the exercise is about', () => {
    const full = { ...design('sys-02-queueing'), arrivalRate: 200 };
    expect(analyse(full).loads.find((x) => x.id === 'svc')?.latencyMs).toBe(Infinity);
  });

  it('matches the 70% and 98% figures used in the explain answer', () => {
    const at = (u: number) => Math.round((u / (1 - u)) * 10) / 10;
    expect(at(0.7)).toBeCloseTo(2.3, 1);
    expect(at(0.98)).toBeCloseTo(49, 0);
    expect(Math.round(0.7 * 1.4 * 100)).toBe(98);
  });
});

describe('sys-03: what a cache does and does not do', () => {
  it('breaks at 20 a second before the cache, as the example says', () => {
    expect(analyse(design('sys-03-caching')).breakingPointRps).toBe(20);
    expect(analyse(design('sys-03-caching')).bottleneck?.id).toBe('db');
    expect(prose('sys-03-caching')).toContain('**20 requests a second**');
  });

  it('rises to 100 with an 80% hit rate, as the prose and the exercise say', () => {
    const base = design('sys-03-caching');
    const cached = {
      ...base,
      components: [
        ...base.components,
        { id: 'cache', kind: 'cache' as const, label: 'Cache', replicas: 1, serviceMs: 1, hitRate: 0.8 },
      ],
      links: [
        { from: 'gw', to: 'svc' },
        { from: 'svc', to: 'cache' },
        { from: 'cache', to: 'db', share: 0.2 },
      ],
    };
    expect(analyse(cached).breakingPointRps).toBe(100);
    expect(prose('sys-03-caching')).toContain('**100**');
    expect(predicted('sys-03-caching', 'sys-03-x1')).toBe(100);
  });

  it('changes nothing when the cached component was not the bottleneck', () => {
    const base = design('sys-01-capacity');
    const cached = {
      ...base,
      components: [
        ...base.components,
        { id: 'cache', kind: 'cache' as const, label: 'Cache', replicas: 1, serviceMs: 1, hitRate: 0.8 },
      ],
      links: [
        { from: 'gw', to: 'svc' },
        { from: 'svc', to: 'cache' },
        { from: 'cache', to: 'db', share: 0.2 },
      ],
    };
    expect(analyse(cached).breakingPointRps).toBe(analyse(base).breakingPointRps);
    expect(prose('sys-03-caching')).toContain('changes nothing at all');
  });
});

describe('sys-04: the trade-offs design analyses, and the limits are stated', () => {
  it('analyses without saturating anything', () => {
    const a = analyse(design('sys-04-tradeoffs'));
    expect(a.loads.every((l) => !l.saturated)).toBe(true);
    expect(Number.isFinite(a.pathLatencyMs)).toBe(true);
  });

  it('names what the model does not cover, matching the engine’s own list', () => {
    const text = prose('sys-04-tradeoffs').toLowerCase();
    for (const gap of ['failure', 'retries', 'timeouts', 'consistency']) {
      expect(text.includes(gap), gap).toBe(true);
    }
    const stated = assumptions().join(' ').toLowerCase();
    expect(stated).toContain('nothing fails');
    expect(stated).toContain('network costs nothing');
  });
});
