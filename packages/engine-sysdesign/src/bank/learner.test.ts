/**
 * S-6 proof, on all 150 implementation problems.
 *
 * - The reference `solve`, run as a learner's solve (input only, a fresh copy each time), passes
 *   every case and refuses every invalid input with the stated text.
 * - The starter (`return null`) passes nothing that expects a value.
 * - Three planted wrong solutions are caught wherever they can be: every output perturbed (a
 *   number changed, a list item changed, a flag flipped); refusals swallowed; one answer
 *   hard-coded for every input. Where a mutant cannot differ (no invalid inputs; every case has
 *   the same expected output) it is counted as not applicable, never as caught.
 */

import { describe, expect, it } from 'vitest';
import { BANK } from './index.js';
import { judgeSolve, sameJson, sdContract, type SdRunner } from './learner.js';
import { Recorder, type BankProblem } from './types.js';

type P = BankProblem<never, never>;

const reference =
  (p: P): SdRunner =>
  (input) => {
    try {
      return { ok: true, output: (p.solve as unknown as (i: unknown, r: Recorder) => unknown)(structuredClone(input), new Recorder(100_000)) };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  };

/** A different value of the same shape. */
function perturb(v: unknown): unknown {
  if (typeof v === 'number') return Number.isFinite(v) ? v * 1.5 + 1 : 0;
  if (typeof v === 'string') return `${v}x`;
  if (typeof v === 'boolean') return !v;
  if (v === null || v === undefined) return 0;
  if (Array.isArray(v)) return v.length === 0 ? [0] : [...v.slice(0, -1), perturb(v[v.length - 1])];
  if (typeof v === 'object') {
    const keys = Object.keys(v);
    if (keys.length === 0) return { odyssey: 1 };
    const k = keys[0] as string;
    return { ...(v as Record<string, unknown>), [k]: perturb((v as Record<string, unknown>)[k]) };
  }
  return 0;
}

const mutants: ReadonlyArray<{ name: string; make: (p: P) => SdRunner | null }> = [
  {
    name: 'perturbs every output',
    make: (p) => async (input) => {
      const r = await reference(p)(input);
      return r.ok ? { ok: true, output: perturb(r.output) } : r;
    },
  },
  {
    name: 'never refuses (returns null instead of throwing)',
    make: (p) =>
      p.invalid.length === 0
        ? null
        : async (input) => {
            const r = await reference(p)(input);
            return r.ok ? r : { ok: true, output: null };
          },
  },
  {
    name: 'hard-codes the first case’s answer',
    make: (p) => {
      const first = p.cases[0]?.expected;
      if (p.cases.every((c) => sameJson(c.expected, first))) return null;
      return async (input) => {
        const r = await reference(p)(input);
        return r.ok ? { ok: true, output: structuredClone(first) } : r;
      };
    },
  },
];

const tally = { problems: 0, references: 0, mutants: 0, caught: 0, notApplicable: 0 };

describe('the 150 implementation problems: the learner contract and judge', () => {
  it('has all 150', () => expect(BANK.length).toBe(150));
  for (const p of BANK)
    describe(p.id, () => {
      it('the reference, run as a learner’s solve, passes everything', async () => {
        tally.problems += 1;
        const r = await judgeSolve(p, reference(p));
        expect(r.results.filter((x) => x.status !== 'pass').map((x) => `${x.name}: ${x.status} ${JSON.stringify(x.firstDiff ?? x.error ?? '')}`)).toEqual([]);
        expect(r.total).toBe(p.cases.length + p.invalid.length);
        tally.references += 1;
      });
      it('the contract states input, output, comparison and refusals, and the starter runs nowhere near a pass', async () => {
        const c = sdContract(p);
        expect(c.input).toBe(p.input);
        expect(c.refusalTexts).toEqual(p.invalid.map((x) => x.error));
        expect(c.starter).toContain('function solve(input)');
        const r = await judgeSolve(p, () => ({ ok: true, output: null }));
        const expectsNull = p.cases.filter((x) => x.expected === null).length;
        expect(r.results.filter((x) => x.kind !== 'invalid' && x.status === 'pass').length).toBe(expectsNull);
      });
      for (const m of mutants)
        it(`planted: ${m.name}`, async () => {
          const run = m.make(p);
          if (run === null) {
            tally.notApplicable += 1;
            return;
          }
          tally.mutants += 1;
          const r = await judgeSolve(p, run);
          const failed = r.results.filter((x) => x.status !== 'pass');
          expect(failed.length, `${p.id}: "${m.name}" passed every case`).toBeGreaterThan(0);
          tally.caught += 1;
        });
    });
  it('reports the tally', () => {
    console.log(`S-6: ${String(tally.problems)} problems, references passing ${String(tally.references)}; planted wrong solutions ${String(tally.mutants)}, caught ${String(tally.caught)}, not applicable ${String(tally.notApplicable)}`);
    expect(tally.caught).toBe(tally.mutants);
  });
});

describe('the failing-case detail', () => {
  it('names the first differing place', async () => {
    const p = BANK[0] as P;
    const first = p.cases[0];
    if (first === undefined) return;
    const r = await judgeSolve(p, async (input) => {
      const x = await reference(p)(input);
      return x.ok ? { ok: true, output: perturb(x.output) } : x;
    });
    const bad = r.results.find((x) => x.status === 'wrong');
    expect(bad?.firstDiff?.path).toBeDefined();
  });
});

describe('the shape rule', () => {
  it('a tolerance never lets null, a string or a missing key pass for a number', async () => {
    const p = BANK.find((x) => x.equal !== undefined && x.cases.some((c) => c.expected === 0)) as P;
    const zero = p.cases.find((c) => c.expected === 0);
    expect(zero).toBeDefined();
    for (const bad of [null, '0', false, [0]]) {
      const r = await judgeSolve({ ...p, cases: [zero as P['cases'][number]], invalid: [] }, () => ({ ok: true, output: bad }));
      expect(r.results[0]?.status, JSON.stringify(bad)).toBe('wrong');
    }
  });
});
