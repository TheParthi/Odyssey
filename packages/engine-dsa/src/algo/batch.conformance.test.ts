import { describe, expect, it } from 'vitest';
import { ALL_BATCHES } from './batches.js';
import { batchConformance, shard } from './conformance.suites.js';
import { ALGORITHMS } from './registry.js';
import type { AlgorithmDef } from './types.js';

/**
 * The problem-bank batches, held to the same rules as `algo.conformance.test.ts` holds the
 * registry — whether or not a batch has been wired into `ALGORITHMS` yet — plus the rule the
 * batches add: every problem credits its source and links it, and says the link is unchecked.
 *
 * The checks are deliberately the registry test's, repeated: this file must pass on its own
 * before a batch is offered for the shared registry.
 *
 * Sharded: this file checks part 1 of 6; `batch.conformance.2.test.ts` … `batch.conformance.6.test.ts` check the rest
 * (see `conformance.suites.ts`).
 */

const BATCHES = ALL_BATCHES as unknown as ReadonlyArray<AlgorithmDef<unknown, unknown>>;

batchConformance(shard(BATCHES, 0, 6));

describe('batches', () => {
  it('ids and catalogue ids are unique across the registry and every batch', () => {
    const all = [...new Set([...ALGORITHMS, ...BATCHES] as ReadonlyArray<AlgorithmDef<unknown, unknown>>)];
    expect(new Set(all.map((a) => a.id)).size).toBe(all.length);
    const cat = all.flatMap((a) => a.catalogueIds);
    expect(new Set(cat).size).toBe(cat.length);
  });
});
