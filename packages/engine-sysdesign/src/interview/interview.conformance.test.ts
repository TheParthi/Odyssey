import { describe, expect, it } from 'vitest';
import { analyse, estimate } from '../model.js';
import { INTERVIEW } from './index.js';

describe('interview prompts', () => {
  it('are numbered sdi-01.. in order with labels I1..', () => {
    INTERVIEW.forEach((p, i) => {
      expect(p.id).toBe(`sdi-${String(i + 1).padStart(2, '0')}`);
      expect(p.source.label).toBe(`I${String(i + 1)}`);
    });
  });

  for (const p of INTERVIEW) {
    describe(p.id, () => {
      it('credits the checklist and links free write-ups without claiming them', () => {
        expect(p.credit.basis).toBe('odyssey-own-design');
        expect(p.credit.opened).toBe(false);
        expect(p.credit.text).toContain(`Interview prompt ${p.source.label}, "${p.source.title}"`);
        expect(p.credit.links.length).toBeGreaterThanOrEqual(1);
        for (const link of p.credit.links) expect(link.url).toMatch(/^https:\/\//);
      });

      it('fills all 18 sections of brief §5', () => {
        expect(p.statement.length).toBeGreaterThan(80);
        expect(p.functional.length).toBeGreaterThanOrEqual(3);
        expect(p.nonFunctional.length).toBeGreaterThanOrEqual(3);
        expect(p.clarifying.length).toBeGreaterThanOrEqual(3);
        expect(p.capacity.assumptions.length).toBeGreaterThanOrEqual(2);
        expect(p.capacity.derived.length).toBeGreaterThanOrEqual(1);
        expect(p.api.length).toBeGreaterThanOrEqual(2);
        expect(p.dataModel.length).toBeGreaterThanOrEqual(2);
        expect(p.deepDives.length).toBeGreaterThanOrEqual(2);
        expect(p.flows.length).toBeGreaterThanOrEqual(2);
        for (const f of p.flows) expect(f.steps.length).toBeGreaterThanOrEqual(3);
        expect(p.scaling.length).toBeGreaterThanOrEqual(3);
        expect(p.reliability.length).toBeGreaterThanOrEqual(3);
        expect(p.security.length).toBeGreaterThanOrEqual(2);
        expect(p.tradeoffs.length).toBeGreaterThanOrEqual(2);
        expect(p.alternatives.length).toBeGreaterThanOrEqual(2);
        expect(p.evolution.length).toBeGreaterThanOrEqual(2);
        expect(p.rubric.length).toBeGreaterThanOrEqual(4);
        expect(p.experiments.length).toBeGreaterThanOrEqual(2);
        expect(p.exercises.length).toBeGreaterThanOrEqual(2);
      });

      it('states capacity numbers that match estimate()', () => {
        const e = estimate(p.capacity.input);
        expect({ averageRps: e.averageRps, peakRps: e.peakRps }).toEqual(p.capacity.expected);
      });

      it('describes every component of a starter design that is healthy under the model', () => {
        const ids = p.architecture.components.map((x) => x.id);
        expect(p.components.map((x) => x.id).sort()).toEqual([...ids].sort());
        for (const link of p.architecture.links) {
          expect(ids).toContain(link.from);
          expect(ids).toContain(link.to);
        }
        const a = analyse(p.architecture);
        expect(a.loads.filter((x) => x.saturated)).toEqual([]);
        expect(a.warnings.filter((w) => w.includes('receives no traffic'))).toEqual([]);
      });

      for (const ex of p.experiments) {
        it(`experiment "${ex.name}" shows what it claims`, () => {
          const a = analyse(ex.design);
          expect(a.bottleneck?.id).toBe(ex.expect.bottleneck);
          expect(a.loads.some((x) => x.saturated)).toBe(ex.expect.saturated);
        });
      }
    });
  }
});
