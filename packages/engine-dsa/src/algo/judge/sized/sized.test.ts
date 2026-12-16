import { describe, expect, it } from 'vitest';
import { seeded } from '../../inputs.js';
import { ALGORITHM_BY_ID } from '../../registry.js';
import type { AlgorithmDef } from '../../types.js';
import { compileCounted } from '../count.js';
import { measureGrowth } from '../growth.js';
import { DEFAULT_SIZES, SIZED_GROUPS } from './index.js';

/**
 * Sized inputs must be real inputs for their problem, only larger. Checked three ways:
 * - at the smallest size, the optimal listing's answer equals the oracle's;
 * - at every size where the problem's brute-force listing finishes, its answer equals the optimal's;
 * - the optimal listing finishes inside the growth budget at every size.
 * Then growth with them is measured, never "too narrow".
 */

type Def = AlgorithmDef<unknown, unknown>;
const BUDGET = { steps: 500_000, ms: 1_000 };

for (const [group, list] of Object.entries(SIZED_GROUPS)) {
  describe.each(list.map((s) => [s.id, s] as const))(`${group} %s`, (id, sized) => {
    it('builds valid, larger inputs that the optimal listing handles inside the budget', () => {
      const d = ALGORITHM_BY_ID.get(id) as unknown as Def | undefined;
      if (d === undefined) throw new Error(`no problem ${id}`);
      const optimal = compileCounted(d.listing);
      const bruteSrc = d.approaches?.find((a) => a.key === 'brute')?.listing;
      const brute = bruteSrc === undefined ? null : compileCounted(bruteSrc);
      const sizes = sized.sizes ?? DEFAULT_SIZES;
      const rand = seeded(0x51e ^ id.length);
      let bruteCompared = 0;
      sizes.forEach((n, i) => {
        for (let k = 0; k < 2; k++) {
          const input = sized.make(rand, n);
          const o = optimal.run(structuredClone(input), BUDGET);
          expect(o.ok, `optimal at n=${String(n)}: ${JSON.stringify(o)}`).toBe(true);
          if (!o.ok) return;
          if (i === 0) expect(d.format(o.output), `oracle at n=${String(n)}`).toBe(d.format(d.oracle(structuredClone(input))));
          const b = brute?.run(structuredClone(input), BUDGET);
          if (b?.ok === true) {
            bruteCompared++;
            expect(d.format(b.output), `brute vs optimal at n=${String(n)}`).toBe(d.format(o.output));
          }
        }
      });
      expect(bruteSrc === undefined || bruteCompared > 0, 'the brute force should finish at least at the smallest size').toBe(true);
      const g = measureGrowth(d, d.listing);
      expect(g.kind).toBe('measured');
    }, 30_000);
  });
}

describe('sized inputs coverage', () => {
  it('covers at least 150 problems in sorting/searching, DP, graph and two-pointer families', () => {
    const ids = new Set(Object.values(SIZED_GROUPS).flat().map((s) => s.id));
    expect(ids.size).toBe(Object.values(SIZED_GROUPS).flat().length);
    expect(ids.size).toBeGreaterThanOrEqual(150);
  });
});
