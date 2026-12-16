import { expect, it } from 'vitest';
import { ALGORITHMS } from '../registry.js';
import type { AlgorithmDef } from '../types.js';
import { discriminates, judgeTests } from './judge.js';

type Def = AlgorithmDef<unknown, unknown>;

/**
 * The visible tests must be able to say "no" to an untouched starter. If every visible test passes
 * for an empty solution (two-sum: an empty array "passes" the no-pair example), the learner sees a
 * partial pass their code did not earn. judgeTests keeps every teaching example and, only when none
 * of them discriminates, makes one of the problem's own hidden tests visible as well.
 */
it('every problem shows at least one test an empty solution fails', () => {
  let added = 0;
  const addedIds: string[] = [];
  const cannot: string[] = [];
  for (const a of ALGORITHMS) {
    const def = a as unknown as Def;
    const tests = judgeTests(def, 40);
    const visible = tests.filter((t) => t.visible);
    if (tests.some((t) => t.added === true)) {
      added++;
      addedIds.push(def.id);
    }
    if (!visible.some((t) => discriminates(def, t.raw))) cannot.push(def.id);
    // The teaching examples are all still there, still visible, in their order.
    expect(visible.slice(0, def.examples.length).map((t) => t.name), def.id).toEqual(def.examples.map((e) => e.name));
    // At most one test is ever added.
    expect(tests.filter((t) => t.added === true).length, def.id).toBeLessThanOrEqual(1);
  }
  console.log(`visible tests: ${String(ALGORITHMS.length)} problems; ${String(added)} needed an added visible test; ${String(cannot.length)} have no judged test an empty solution fails${cannot.length > 0 ? `: ${cannot.join(', ')}` : ''}`);
  if (added > 0) console.log(`added for: ${addedIds.join(', ')}`);
  expect(cannot).toEqual([]);
}, 600_000);

it('two-sum: the empty solution no longer sees only passes', () => {
  const def = ALGORITHMS.find((a) => a.id === 'two-sum') as unknown as Def;
  const visible = judgeTests(def, 40).filter((t) => t.visible);
  expect(visible.some((t) => discriminates(def, t.raw))).toBe(true);
});
