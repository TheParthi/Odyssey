import { describe, expect, it } from 'vitest';
import { ALGORITHMS } from '../registry.js';
import type { AlgorithmDef } from '../types.js';
import { judge } from './judge.js';
import { traceLearner } from './trace-learner.js';

/**
 * The judge's own proof: every reference listing in the bank — the optimal one and each slower
 * approach — passes the judge on every example and on hidden generated tests. That shows the
 * step-counting rewrite and the built-in charges change no answer, and that every problem's
 * generator, parse, oracle and format work together as the judge uses them.
 *
 * And the learner-trace path never traces wrongly: given the optimal listing as if a learner had
 * written it, it either refuses with a line number, or its trace finishes and agrees with the
 * oracle on the first example.
 */

const HIDDEN = 6;

describe.each(ALGORITHMS.map((a) => [a.id, a as unknown as AlgorithmDef<unknown, unknown>] as const))('%s', (_id, def) => {
  it('every reference listing passes the judge', () => {
    const listings: [string, string][] = [['optimal', def.listing], ...(def.approaches ?? []).map((a): [string, string] => [a.key, a.listing])];
    for (const [key, listing] of listings) {
      const r = judge(def, listing, { hidden: HIDDEN });
      expect(r.kind, key).toBe('judged');
      if (r.kind !== 'judged') continue;
      expect(r.failure, `${key}: ${r.failure?.first.status ?? ''} ${r.failure?.first.message ?? ''}`).toBeNull();
      expect(r.passed, key).toBe(r.total);
    }
  });

  it('traces the listing as learner code correctly, or refuses it with a line', () => {
    const ex = def.examples[0];
    if (ex === undefined) throw new Error('no example');
    const r = traceLearner(def, def.listing, ex.raw);
    if (!r.ok) {
      expect('refused' in r, JSON.stringify(r)).toBe(true);
      return;
    }
    expect(r.trace.truncated, r.threw ?? '').toBe(false);
    expect(r.agrees).toBe(true);
  });
});
