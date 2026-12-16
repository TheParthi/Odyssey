/**
 * L-6 proof: every LLD problem has one runnable requirement change.
 *
 * Layout: `v2/lNN-<slug>.js` is the original JavaScript reference extended with the change;
 * `v2/lNN-<slug>.bad.js` is that v2 program with one planted bug (named on its first line).
 * `changes-bN.ts` holds the LldChange records; `changes.ts` merges them into LLD_CHANGES.
 *
 * For every problem: the change text is the problem's own requirementChanges[index].change; the v2
 * reference passes the v2 scenarios AND the original ones; the original reference fails at least
 * one v2 scenario (so the scenarios really need the change); the v2 planted bug is caught; and
 * designDelta on the two references shows something added or changed and something left alone.
 */

import { describe, expect, it } from 'vitest';
import { LLD_BANK } from '../../index.js';
import { judgeScenarios, type Runner } from '../../../judge.js';
import { changedProblem, designDelta } from '../../../change.js';
import { readJs } from '../../../js.js';
import { LLD_CHANGES } from './changes.js';

const v1 = import.meta.glob<string>('../*.js', { query: '?raw', import: 'default', eager: true });
const v2 = import.meta.glob<string>('./*.js', { query: '?raw', import: 'default', eager: true });

const pick = (files: Record<string, string>, prefix: string, nn: string, bad: boolean): string | undefined =>
  Object.entries(files).find(([p]) => p.startsWith(`${prefix}l${nn}-`) && (bad ? p.endsWith('.bad.js') : !p.endsWith('.bad.js')))?.[1];

function runner(source: string): Runner {
  const simulate = new Function(`${source}\n;return typeof simulate === 'function' ? simulate : undefined;`)() as ((s: unknown) => unknown) | undefined;
  if (simulate === undefined) throw new Error('the program defines no function simulate(script)');
  return (script) => {
    try {
      return { ok: true, output: simulate(structuredClone(script)) };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  };
}

const FORBIDDEN: ReadonlyArray<[RegExp, string]> = [
  [/\bimport\b|\bexport\b|\brequire\s*\(/, 'modules'],
  [/\beval\s*\(|\bnew\s+Function\b/, 'eval / Function'],
  [/\bMath\.random\b|\bDate\.now\b|\bnew\s+Date\s*\(\s*\)/, 'non-deterministic values'],
  [/\bconsole\./, 'console output'],
];

const failures = (r: Awaited<ReturnType<typeof judgeScenarios>>): string[] =>
  r.results.filter((x) => x.status !== 'pass').map((x) => `${x.name}: ${x.status} ${JSON.stringify(x.firstDiff ?? x.error ?? x.got)}`);

describe('every LLD problem has a runnable requirement change (L-6)', () => {
  it('covers all problems', () => {
    expect(Object.keys(LLD_CHANGES).sort()).toEqual(LLD_BANK.map((p) => p.id).sort());
  });

  for (const p of LLD_BANK) {
    describe(p.id, () => {
      const nn = p.id.slice(4);
      const ch = LLD_CHANGES[p.id];
      const orig = pick(v1, '../', nn, false);
      const ref = pick(v2, './', nn, false);
      const bad = pick(v2, './', nn, true);

      it('the change is one of the problem\'s own requirement changes, with scenarios and ops', () => {
        if (ch === undefined) return expect.fail(`${p.id}: no LldChange`);
        expect(ch.id).toBe(p.id);
        expect(ch.change).toBe(p.requirementChanges[ch.index]?.change);
        expect(ch.cases.length + ch.invalid.length).toBeGreaterThan(0);
        const used = new Set<string>();
        for (const s of [...ch.cases.map((x) => x.input), ...ch.invalid.map((x) => x.input)] as unknown[])
          if (Array.isArray(s)) for (const o of s) if (o !== null && typeof o === 'object' && 'op' in o) used.add(String((o as { op: unknown }).op));
        for (const op of used) expect(ch.ops.map((o) => o.op), `${p.id}: op "${op}" not in the change's ops`).toContain(op);
      });

      it('the v2 reference is plain JavaScript and passes the v2 and the original scenarios', async () => {
        if (ch === undefined || ref === undefined) return expect.fail(`${p.id}: missing change or v2 reference`);
        for (const [re, what] of FORBIDDEN) expect(re.test(ref), `${p.id} v2 uses ${what}`).toBe(false);
        expect(failures(await judgeScenarios(changedProblem(p, ch), runner(ref))), 'v2 scenarios').toEqual([]);
        expect(failures(await judgeScenarios(p, runner(ref))), 'original scenarios').toEqual([]);
      });

      it('the original reference fails at least one v2 scenario', async () => {
        if (ch === undefined || orig === undefined) return expect.fail('missing');
        const r = await judgeScenarios(changedProblem(p, ch), runner(orig));
        expect(r.passed, `${p.id}: the original passes every v2 scenario, so they do not need the change`).toBeLessThan(r.total);
      });

      it('the v2 planted bug is caught by the v2 scenarios', async () => {
        if (ch === undefined || bad === undefined) return expect.fail(`${p.id}: missing v2 planted bug`);
        expect(bad.split('\n')[0]).toMatch(/^\/\/ Planted bug: .{15,}/);
        const r = await judgeScenarios(changedProblem(p, ch), runner(bad));
        expect(r.passed, `${p.id}: the v2 planted bug passed every v2 scenario`).toBeLessThan(r.total);
      });

      it('designDelta between the two references shows the change and what it left alone', () => {
        if (orig === undefined || ref === undefined) return expect.fail('missing');
        const a = readJs(orig);
        const b = readJs(ref);
        if (!a.ok || !b.ok) return expect.fail('a reference does not parse');
        const d = designDelta(a.classes, b.classes);
        expect(d.added + d.changed, `${p.id}: no class added or changed`).toBeGreaterThan(0);
        expect(d.removed).toBe(0);
        if (a.classes.length > 1) expect(d.unchanged, `${p.id}: every class changed`).toBeGreaterThan(0);
      });
    });
  }
});
