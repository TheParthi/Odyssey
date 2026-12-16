import { judgeScenarios, lldBank, type RunResult } from '@odyssey/engine-lld';
import { describe, expect, it } from 'vitest';
import { joinFiles, where } from './files.js';
import { runJs } from './jsRun.js';

/**
 * The page's JavaScript runner against C's 47 JavaScript references and their planted bugs
 * (packages/engine-lld/src/bank/js). The runner is the same code the worker runs; only the thread
 * differs. Every reference must pass every scenario; every planted bug must fail at least one.
 */
const files = import.meta.glob<string>('../../../../../../../packages/engine-lld/src/bank/js/*.js', { query: '?raw', import: 'default', eager: true });
const fileFor = (id: string, bad: boolean): string | undefined =>
  Object.entries(files).find(([p]) => p.includes(`/l${id.slice(4)}-`) && (bad ? p.endsWith('.bad.js') : !p.endsWith('.bad.js')))?.[1];

async function judgeWith(problem: lldBank.LldProblem<never, never>, source: string) {
  const scripts = [...problem.cases.map((c) => c.input as unknown), ...problem.invalid.map((v) => v.input as unknown)];
  const job = runJs(source, scripts);
  if (job.kind !== 'ran') return { job, report: null };
  const byScript = new Map<unknown, RunResult>(scripts.map((s, i) => [s, job.runs[i] as RunResult]));
  const report = await judgeScenarios(problem, (s) => byScript.get(s) ?? { ok: false, error: 'not run' });
  return { job, report };
}

describe('the LLD practice runner, on every JavaScript reference', () => {
  it('finds a reference and a planted bug for all 47 problems', () => {
    expect(lldBank.LLD_BANK).toHaveLength(47);
    for (const p of lldBank.LLD_BANK) {
      expect(fileFor(p.id, false), p.id).toBeDefined();
      expect(fileFor(p.id, true), p.id).toBeDefined();
    }
  });

  for (const p of lldBank.LLD_BANK) {
    it(`${p.id}: the reference passes every scenario, the planted bug fails one, and the watching run agrees`, async () => {
      const good = await judgeWith(p, fileFor(p.id, false) ?? '');
      expect(good.report?.passed, `${p.id} reference`).toBe(good.report?.total);
      expect(good.job.kind === 'ran' && good.job.observation.status, `${p.id} observation`).toBe('shown');
      const bad = await judgeWith(p, fileFor(p.id, true) ?? '');
      expect(bad.report === null || bad.report.passed < bad.report.total, `${p.id} planted bug`).toBe(true);
    });
  }
});

describe('the runner on small programs', () => {
  it('reports a syntax error with its line', () => {
    const job = runJs('function simulate(script) {\n  return (;\n}\n', [[]]);
    expect(job).toMatchObject({ kind: 'compile-error', line: 2 });
  });

  it('reports the learner line of a runtime error, and their own printing apart', () => {
    const job = runJs("function simulate(script) {\n  console.log('hi', 1);\n  throw new TypeError('boom');\n}\n", [[]]);
    expect(job.kind).toBe('ran');
    if (job.kind !== 'ran') return;
    expect(job.runs[0]).toMatchObject({ ok: false, error: 'TypeError: boom', line: 3, printed: ['hi 1'] });
  });

  it('stops a loop that never ends at the step budget', () => {
    const job = runJs('function simulate(script) {\n  for (;;) {}\n}\n', [[]], 10_000);
    expect(job.kind === 'ran' && job.runs[0]).toMatchObject({ ok: false, budget: true });
    expect(job.kind === 'ran' && job.observation.status).toBe('not-shown');
  });

  it('says there is no simulate', () => {
    const job = runJs('class A {}\n', [[]]);
    expect(job).toMatchObject({ kind: 'compile-error' });
  });

  it('maps a joined line back to the learner file', () => {
    const j = joinFiles([
      { name: 'simulation.js', content: 'function simulate(s) {\n  return [];\n}\n' },
      { name: 'Shape.js', content: 'class Shape {}\n' },
    ]);
    expect(j.source.startsWith('class Shape {}')).toBe(true);
    expect(where(j, 1)).toBe('Shape.js:1');
    expect(where(j, 3)).toBe('simulation.js:2');
  });
});
