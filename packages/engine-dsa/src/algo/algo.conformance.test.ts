import { describe, expect, it } from 'vitest';
import { registryConformance, shard } from './conformance.suites.js';
import { ALGORITHMS } from './registry.js';

/**
 * The rules every algorithm in the problem bank is held to, checked on every one of them.
 *
 * Adding an algorithm to the registry enrols it here automatically; there is no list of
 * exemptions. What is checked is what the interface claims:
 *
 * - the traced implementation, the **listing the learner reads, executed**, and an independent
 *   oracle give the same answer — on every example and on 150 generated inputs each;
 * - the trace is deterministic, starts at step 0, numbers its steps consecutively, and every
 *   step points at a real, explained line of the listing;
 * - every meaningful listing line has all six parts of its explanation, and is reached by at
 *   least one example's trace (so no line is explained but never shown running);
 * - recorded steps cannot be changed after the fact;
 * - invalid input is refused with a field-named message, not run.
 *
 * Sharded: this file checks part 1 of 6; `algo.conformance.2.test.ts` … `algo.conformance.6.test.ts` check the rest
 * (see `conformance.suites.ts`).
 */

registryConformance(shard(ALGORITHMS, 0, 6));

describe('registry', () => {
  it('ids and catalogue ids are unique', () => {
    expect(new Set(ALGORITHMS.map((a) => a.id)).size).toBe(ALGORITHMS.length);
    const cat = ALGORITHMS.flatMap((a) => a.catalogueIds);
    expect(new Set(cat).size).toBe(cat.length);
  });
});
