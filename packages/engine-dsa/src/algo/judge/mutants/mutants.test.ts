import { describe, expect, it } from 'vitest';
import { ALGORITHM_BY_ID } from '../../registry.js';
import type { AlgorithmDef } from '../../types.js';
import { measureGrowth } from '../growth.js';
import { judge } from '../judge.js';
import { rawSize } from '../shrink.js';
import { MUTANT_GROUPS } from './index.js';
import type { Mutant } from './types.js';

/**
 * The proof the judge is trustworthy: hand-written wrong variants of reference listings, across
 * every family. A wrong answer must be failed, and the failing input it shows must be valid and no
 * larger than the hidden test that first caught it. A right-but-slow variant must pass the judge
 * and must not be called optimal by the growth measurement.
 */

function apply(def: AlgorithmDef<unknown, unknown>, m: Mutant): string {
  const which = m.listing ?? 'optimal';
  const base = which === 'optimal' ? def.listing : def.approaches?.find((a) => a.key === which)?.listing;
  if (base === undefined) throw new Error(`${m.id} has no ${which} listing`);
  const count = base.split(m.from).length - 1;
  if (count !== 1) throw new Error(`${m.id}: "${m.from}" occurs ${String(count)} times in the ${which} listing, not once`);
  return base.replace(m.from, m.to);
}

const all = Object.entries(MUTANT_GROUPS).flatMap(([group, ms]) => ms.map((m, k) => [`${group} ${String(k + 1)}: ${m.id} (${m.bug})`, m] as const));

describe('mutant suite', () => {
  it('covers at least 100 problems across every family', () => {
    const ids = new Set(all.map(([, m]) => m.id));
    expect(ids.size).toBeGreaterThanOrEqual(100);
    const families = new Set([...ids].map((id) => ALGORITHM_BY_ID.get(id)?.family));
    for (const a of ALGORITHM_BY_ID.values()) expect(families.has(a.family), `no mutant in family ${a.family}`).toBe(true);
  });
});

describe.each(all)('%s', (_name, m) => {
  it(m.what, () => {
    const def = ALGORITHM_BY_ID.get(m.id) as unknown as AlgorithmDef<unknown, unknown> | undefined;
    if (def === undefined) throw new Error(`no problem ${m.id}`);
    const src = apply(def, m);
    const r = judge(def, src);
    if (r.kind === 'compile-error') throw new Error(`mutant does not compile: ${r.message}`);
    if (m.bug === 'wrong-complexity') {
      expect(r.failure, 'a right-but-slow variant must still pass').toBeNull();
      const g = measureGrowth(def, src);
      expect(g.kind).toBe('measured');
      // The one verdict that means "as fast as the optimal". (A bare /like the optimal/ also matched
      // "…like the brute force (…), not like the optimal solution", rejecting exactly the slowdowns this catches.)
      if (g.kind === 'measured') {
        expect(g.verdict).not.toMatch(/^Your steps grow like the optimal solution's/);
        // And not on wording alone: the fitted growth itself is steeper than the optimal's.
        const l = g.learner;
        expect(l, 'the slow variant must finish on enough sizes to fit').not.toBeNull();
        if (l !== null) {
          // Like for like: the optimal fitted over the sizes the slow variant finished; or the slow variant
          // ran out of steps at a size where the optimal used a tenth of the budget or less.
          const o = g.optimalOnYourSizes ?? g.optimal;
          const steeper = g.outOfBudgetAt !== null || (l.shape === 'exponential' && o.shape !== 'exponential') || l.exponent >= o.exponent + 0.35;
          expect(steeper, `${l.label} against the optimal's ${o.label}`).toBe(true);
        }
      }
      return;
    }
    expect(r.failure, 'the judge must fail a wrong answer').not.toBeNull();
    if (r.failure === null) return;
    const { first, shrunk } = r.failure;
    expect(shrunk.status).not.toBe('pass');
    expect(def.parse(shrunk.raw).ok).toBe(true);
    expect(rawSize(shrunk.raw)).toBeLessThanOrEqual(rawSize(first.raw));
  });
});
