import { describe, expect, it } from 'vitest';
import { ALGORITHMS, compileListing } from '@odyssey/engine-dsa/algo';
import { runCounted, runTraced } from './index.js';

/**
 * Instrumentation must not change what code does. Every DSA reference listing (optimal and each
 * slower approach) is run plain and instrumented — counted on the examples plus generated inputs,
 * traced on the examples — and the formatted answers must be identical.
 *
 * These listings are real code written by others, in many styles, so they are a far wider corpus
 * than hand-written unit tests. A listing whose plain run itself fails is skipped (nothing to compare).
 */

const GENERATED = 2;
const SHARDS = 4;

function rand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

for (let shard = 0; shard < SHARDS; shard++) {
  describe(`instrumented DSA listings give the same answers (shard ${String(shard + 1)} of ${String(SHARDS)})`, () => {
    it('counted and traced runs equal plain runs', () => {
      let compared = 0;
      const mismatches: string[] = [];
      ALGORITHMS.forEach((def, i) => {
        if (i % SHARDS !== shard) return;
        const listings = [def.listing, ...(def.approaches ?? []).map((a) => a.listing)];
        const r = rand(i + 1);
        const raws = [...def.examples.map((e) => e.raw), ...Array.from({ length: GENERATED }, () => def.generate(r))];
        raws.forEach((raw, k) => {
          const p = def.parse(raw);
          if (!p.ok) return;
          for (const listing of listings) {
            let plain: string;
            try {
              plain = def.format(compileListing(listing)(structuredClone(p.input)) as never);
            } catch {
              continue;
            }
            const counted = runCounted(listing, 'solve', [structuredClone(p.input)], 50_000_000);
            const c = counted.kind === 'ok' ? def.format(counted.value as never) : `${counted.kind}: ${'message' in counted ? counted.message : ''}`;
            if (c !== plain) mismatches.push(`${def.id} counted input ${String(k)}: ${c.slice(0, 120)} ≠ ${plain.slice(0, 120)}`);
            compared++;
            if (k < def.examples.length) {
              const traced = runTraced(listing, 'solve', [structuredClone(p.input)], 200_000);
              if (traced.kind === 'budget') continue; // a long example: recording stops by design
              const t = traced.kind === 'ok' ? def.format(traced.value as never) : `${traced.kind}: ${traced.message}`;
              if (t !== plain) mismatches.push(`${def.id} traced input ${String(k)}: ${t.slice(0, 120)} ≠ ${plain.slice(0, 120)}`);
              compared++;
            }
          }
        });
      });
      expect(mismatches).toEqual([]);
      expect(compared).toBeGreaterThan(1000);
    }, 600_000);
  });
}
