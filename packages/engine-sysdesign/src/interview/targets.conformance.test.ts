import { describe, expect, it } from 'vitest';
import { check, type Verdict } from '../check.js';
import { evaluate } from '../evaluate.js';
import { INTERVIEW } from './index.js';
import { INTERVIEW_TARGETS, KNOWN_GAPS } from './targets.js';

/**
 * Proves the SD-2 targets are honest in both directions: each prompt's reference design passes
 * its own targets, and a design with one realistic mistake fails the targets it should, so no
 * target is impossible to fail. Like every test in this package, this checks arithmetic over the
 * stated model; it says nothing about any real system.
 */

const JUDGED: ReadonlyArray<Verdict['target']> = ['capacity', 'latency', 'component-latency', 'availability', 'cost', 'capability'];

describe('interview targets', () => {
  it('has one entry per interview prompt and no extra ones', () => {
    expect(Object.keys(INTERVIEW_TARGETS).sort()).toEqual(INTERVIEW.map((p) => p.id).sort());
  });

  it('known gaps name real prompts and judged targets', () => {
    for (const g of KNOWN_GAPS) {
      expect(INTERVIEW.map((p) => p.id)).toContain(g.id);
      expect(JUDGED).toContain(g.target);
      expect(g.reason.length).toBeGreaterThan(20);
    }
  });

  for (const p of INTERVIEW) {
    const t = INTERVIEW_TARGETS[p.id];
    describe(p.id, () => {
      if (t === undefined) {
        it('has targets', () => {
          expect(t).toBeDefined();
        });
        return;
      }

      it('peak is the capacity plan’s own peak', () => {
        expect(t.targets.peakRps).toBe(p.capacity.expected.peakRps);
      });

      it('cost ceiling is the reference cost × 1.5, rounded up to the next 1 000', () => {
        const ref = evaluate(p.architecture).monthlyCost;
        expect(t.targets.monthlyCost).toBe(Math.ceil((ref * 1.5) / 1000) * 1000);
        expect(t.why.cost).toContain(String(ref));
      });

      it('capabilities name only kinds the reference design contains', () => {
        const kinds = new Set(p.architecture.components.map((x) => x.kind));
        for (const need of t.targets.capabilities ?? []) expect(kinds.has(need.kind)).toBe(true);
      });

      const ref = check(p.architecture, t.targets);
      for (const target of JUDGED) {
        const gap = KNOWN_GAPS.find((g) => g.id === p.id && g.target === target);
        if (gap !== undefined) {
          it.skip(`reference design meets its ${target} target — known gap: ${gap.reason}`, () => undefined);
          continue;
        }
        it(`reference design meets its ${target} target (met or at-risk, never not-met)`, () => {
          const failed = ref.verdicts.filter((v) => v.target === target && v.status === 'not-met').map((v) => v.says);
          expect(failed).toEqual([]);
        });
      }

      it(`broken variant "${t.brokenVariant.name}" fails ${t.brokenVariant.fails.join(', ')}`, () => {
        expect(t.brokenVariant.fails.length).toBeGreaterThan(0);
        const broken = check(t.brokenVariant.design, t.targets);
        for (const target of t.brokenVariant.fails) {
          const verdicts = broken.verdicts.filter((v) => v.target === target);
          expect(verdicts.length, `${target} has a verdict`).toBeGreaterThan(0);
          expect(verdicts.some((v) => v.status === 'not-met'), `${target} is not-met`).toBe(true);
        }
      });

      it('explains every number in more than 20 characters', () => {
        const texts = [t.why.peak, t.why.latency, t.why.availability, t.why.cost, t.brokenVariant.what,...(t.targets.capabilities ?? []).map((x) => x.why)];
        for (const s of texts) expect(s.length).toBeGreaterThan(20);
      });

      it('component budgets are labelled as Odyssey assumptions and name real components', () => {
        for (const b of t.targets.componentBudgets ?? []) {
          expect(b.why).toMatch(/^Assumed — Odyssey's budget: .{20,}/);
          expect(p.architecture.components.map((c) => c.id)).toContain(b.component);
          expect(b.ms).toBeGreaterThan(0);
        }
      });
    });
  }
});

describe('sdi-06: the prompt\'s "< 2 ms added" rule', () => {
  it('is split into component budgets that add up to exactly 2 ms (decided by d-user-b1 for the owner)', () => {
    const budgets = INTERVIEW_TARGETS['sdi-06']?.targets.componentBudgets ?? [];
    expect(budgets.map((b) => b.component).sort()).toEqual(['counters', 'limiter']);
    expect(budgets.reduce((s, b) => s + b.ms, 0)).toBeCloseTo(2, 10);
  });
});
