import { describe, expect, it } from 'vitest';
import type { Tagged } from '@odyssey/contracts';
import { curated, derived, label, modelled } from './construct.js';
import { reconcile } from './reconcile.js';
import { mintReal } from './mint.js';

// ADR-0011 requires every conformance assertion to be PAIRED with a negative test that
// proves the assertion can fail. A suite that only asserts what works is vacuous.

describe('the tagged union cannot be bypassed (ADR-0008 V1)', () => {
  it('narrows before exposing .value', () => {
    const t: Tagged<number> = derived(40, 'the GROUP BY stage');
    // @ts-expect-error — V1: `.engine` exists only on the `real` arm, so reading it off the
    // union is a type error. If this line ever compiles, V1 has regressed.
    const leak: string = t.engine;
    expect(leak).toBeUndefined();
  });

  it('refuses a real claim with no witness', () => {
    expect(() => mintReal(1, '', '2026-12-05T00:00:00Z')).toThrow(/name the engine/);
  });

  it('refuses an unexplained model', () => {
    expect(() => modelled(1, '')).toThrow(/lie by omission/);
  });
});

describe('label() gives every provenance a text channel (ADR-0013 §3)', () => {
  const cases: ReadonlyArray<Tagged<number>> = [
    mintReal(5000, 'stub@0.0.0', '2026-12-05T00:00:00Z'),
    derived(40, 'the GROUP BY stage', 'Aggregate: 40'),
    modelled(3, 'the engine does not expose this stage'),
    curated(22685, 'dataset v2 manifest', null),
  ];

  it('produces a non-empty label and attribution for all four values', () => {
    for (const c of cases) {
      const l = label(c);
      expect(l.label.length).toBeGreaterThan(0);
      expect(l.attribution.length).toBeGreaterThan(0);
    }
  });

  it('gives the four values four DISTINCT labels, so colour is never the only channel', () => {
    const labels = new Set(cases.map((c) => label(c).label));
    expect(labels.size).toBe(4);
  });

  it('names the source of a curated value, and does not claim a reviewer it has not got', () => {
    const unreviewed = label(curated(1, 'staffing-v2 manifest', null)).attribution;
    expect(unreviewed).toMatch(/staffing-v2 manifest/);
    expect(unreviewed).toMatch(/not reviewed yet/);

    // The negative pair: with a reviewer, the attribution says so and stops saying it has none.
    const reviewed = label(curated(1, 'staffing-v2 manifest', 'P. Sanjeev')).attribution;
    expect(reviewed).toMatch(/reviewed by P\. Sanjeev/);
    expect(reviewed).not.toMatch(/not reviewed yet/);
  });
});

describe("S4's refusal rule (ADR-0008 §5)", () => {
  const plan = [
    { nodeType: 'Seq Scan on employees', actualRows: 5000 },
    { nodeType: 'Aggregate', actualRows: 40 },
  ];

  it('SHOWS a stage that reconciles with a plan node', () => {
    const r = reconcile({ stageLabel: 'GROUP BY', stageRows: 40, planNodes: plan });
    expect(r.decision).toBe('show');
    if (r.decision !== 'show') throw new Error('unreachable');
    expect(r.rows.provenance).toBe('derived');
    if (r.rows.provenance !== 'derived') throw new Error('unreachable');
    expect(r.rows.reconciledWith).toBe('Aggregate: 40');
  });

  it('REFUSES a stage no plan node produced — the negative pair', () => {
    const r = reconcile({ stageLabel: 'WHERE', stageRows: 2143, planNodes: plan });
    expect(r.decision).toBe('refuse');
    if (r.decision !== 'refuse') throw new Error('unreachable');
    expect(r.reason).toMatch(/never existed as a separate step/);
  });

  it('refuses rather than inventing when the plan is empty', () => {
    expect(reconcile({ stageLabel: 'FROM', stageRows: 1, planNodes: [] }).decision).toBe('refuse');
  });
});
