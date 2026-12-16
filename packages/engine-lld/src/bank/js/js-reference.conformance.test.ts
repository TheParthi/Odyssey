/**
 * L-1 / L-2 proof: every LLD problem has a JavaScript reference that a learner could have
 * written, and the scenario judge accepts it; a planted wrong implementation is rejected.
 *
 * - `lNN-<slug>.js` is the problem's reference classes ported to plain JavaScript: the same class
 *   names, the same behaviour, and a top-level `function simulate(script)`.
 * - `lNN-<slug>.bad.js` is the same program with one realistic design bug (named in its first
 *   line). The judge must fail it on at least one scenario: if it passed, the scenarios would be
 *   too weak to catch that bug, and this test says so.
 *
 * The runner here is a plain `new Function` call (tests run in Node). In the browser the same
 * source runs in learner-js's sandboxed runtime; the judge itself never runs code.
 */

import { describe, expect, it } from 'vitest';
import { extractClasses } from '@odyssey/learner-js';
import { LLD_BANK, LLD_SOURCE_TEXT } from '../index.js';
import { judgeScenarios, type Runner } from '../../judge.js';
import { LLD_CONTRACTS } from './contracts.js';

const files = import.meta.glob<string>('./*.js', { query: '?raw', import: 'default', eager: true });

const fileFor = (id: string, bad: boolean): [string, string] | undefined => {
  const nn = id.slice(4);
  const hit = Object.entries(files).find(([p]) => p.startsWith(`./l${nn}-`) && p.endsWith(bad ? '.bad.js' : '.js') && (bad || !p.endsWith('.bad.js')));
  return hit;
};

/** Runs `source` and calls its `simulate` on a fresh copy of each script. */
export function nodeRunner(source: string): Runner {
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
  [/\bimport\b|\bexport\b|\brequire\s*\(/, 'modules (the program must be one self-contained file)'],
  [/\beval\s*\(|\bnew\s+Function\b/, 'eval / Function'],
  [/\bMath\.random\b|\bDate\.now\b|\bnew\s+Date\s*\(\s*\)/, 'non-deterministic values'],
  [/\bconsole\./, 'console output (simulate returns its output)'],
  [/:\s*(string|number|boolean|void)\b[^'"`]*[=;,)]/, 'a TypeScript annotation'],
];

/** Class names the TypeScript reference declares (interfaces and type aliases are not classes). */
const tsClasses = (src: string): string[] => [...src.matchAll(/^(?:export\s+)?(?:abstract\s+)?class\s+(\w+)/gm)].map((m) => m[1] ?? '').sort();

describe('every LLD problem has a JavaScript reference, a planted bug and a contract', () => {
  for (const p of LLD_BANK) {
    describe(p.id, () => {
      const ref = fileFor(p.id, false);
      const bad = fileFor(p.id, true);

      it('has its files and its contract', () => {
        expect(ref, `${p.id}: no lNN-<slug>.js reference`).toBeDefined();
        expect(bad, `${p.id}: no lNN-<slug>.bad.js planted bug`).toBeDefined();
        const c = LLD_CONTRACTS[p.id];
        expect(c, `${p.id}: no contract`).toBeDefined();
        expect(c?.ops.length).toBeGreaterThan(0);
        // Every op the cases use is described by the contract.
        const used = new Set<string>();
        for (const s of [...p.cases.map((x) => x.input), ...p.invalid.map((x) => x.input), p.sample] as unknown[]) {
          if (Array.isArray(s)) for (const o of s) if (o !== null && typeof o === 'object' && 'op' in o) used.add(String((o as { op: unknown }).op));
        }
        for (const op of used) expect(c?.ops.map((o) => o.op), `${p.id}: op "${op}" not in the contract`).toContain(op);
      });

      it('the JavaScript reference is plain, deterministic JavaScript with the same classes', () => {
        if (ref === undefined) return expect.fail('missing reference');
        for (const [re, what] of FORBIDDEN) expect(re.test(ref[1]), `${ref[0]} uses ${what}`).toBe(false);
        const ex = extractClasses(ref[1]);
        expect(ex.ok, ex.ok ? '' : `${ref[0]} does not parse: ${ex.message} at line ${String(ex.line)}`).toBe(true);
        if (ex.ok) expect(ex.classes.map((c) => c.name).sort()).toEqual(tsClasses(LLD_SOURCE_TEXT[p.id] ?? ''));
      });

      it('the judge accepts the JavaScript reference on every case and invalid script', async () => {
        if (ref === undefined) return expect.fail('missing reference');
        const report = await judgeScenarios(p, nodeRunner(ref[1]));
        const failed = report.results.filter((r) => r.status !== 'pass').map((r) => `${r.name}: ${r.status} ${JSON.stringify(r.firstDiff ?? r.error ?? r.got)}`);
        expect(failed).toEqual([]);
        expect(report.total).toBe(p.cases.length + p.invalid.length);
      });

      it('the judge rejects the planted bug', async () => {
        if (bad === undefined) return expect.fail('missing planted bug');
        expect(bad[1].split('\n')[0], 'first line must be // Planted bug: …').toMatch(/^\/\/ Planted bug: .{15,}/);
        expect(bad[1]).not.toBe(ref?.[1]);
        const report = await judgeScenarios(p, nodeRunner(bad[1]));
        expect(report.passed, `${p.id}: the planted bug passed every scenario`).toBeLessThan(report.total);
      });
    });
  }
});
