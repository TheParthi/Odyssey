import { lldBank, judgeScenarios, toRunResult, type RunResult } from '@odyssey/engine-lld';
import { loadPyodide } from 'pyodide';
import { beforeAll, describe, expect, it } from 'vitest';
import { PythonEngine, type PyodideLike } from '../../../../ide/runners/python/pythonCore.js';
import { pythonProgram } from './runners.js';
import pythonReference from '../../../../../../../packages/engine-lld/src/bank/python/l01-vending-machine/ref/simulation.py?raw';

/**
 * LLD in Python through the real CPython (Pyodide, from node_modules) and the same PythonEngine the
 * worker uses: the program the LLD page builds (learner files + odyssey.py + C's hidden harness as
 * main.py), one run per scenario with the script as input, judged by engine-lld's judgeScenarios.
 */
const SLOW = 120_000;
const DIR_URL = new URL('../../../../../../../node_modules/pyodide/', import.meta.url);
const nodeModule = (name: string) => import(/* @vite-ignore */ name) as Promise<Record<string, unknown>>;

let engine: PythonEngine;

describe('LLD practice in Python (real Pyodide in Node)', () => {
  beforeAll(async () => {
    const url = (await nodeModule('node:url')) as unknown as { fileURLToPath(u: URL): string };
    const dir = url.fileURLToPath(DIR_URL).replace(/\\/g, '/');
    engine = await PythonEngine.create(async () => (await loadPyodide({ indexURL: dir, jsglobals: {}, stdout: () => undefined, stderr: () => undefined })) as unknown as PyodideLike);
  }, SLOW);

  async function judge(source: string) {
    const problem = lldBank.LLD_BANK.find((p) => p.id === 'lld-01');
    if (problem === undefined) throw new Error('no lld-01');
    const c = engine.check(pythonProgram([{ name: 'simulation.py', content: source }]));
    if (!c.ok) throw new Error(JSON.stringify(c.messages));
    expect(c.entry).toBe('main.py');
    const results = new Map<unknown, RunResult>();
    for (const s of [...problem.cases.map((x) => x.input as unknown), ...problem.invalid.map((x) => x.input as unknown)]) {
      results.set(s, toRunResult(engine.run(c.entry, JSON.stringify(s))));
    }
    return judgeScenarios(problem, (s) => results.get(s) ?? { ok: false, error: 'did not run' });
  }

  it('the lld-01 Python reference passes every scenario, including the must-refuse ones', async () => {
    const report = await judge(pythonReference);
    const bad = report.results.filter((r) => r.status !== 'pass').map((r) => `${r.name}: ${r.status} ${r.error ?? ''}`);
    expect(bad).toEqual([]);
    expect(report.passed).toBe(report.total);
    expect(report.results.some((r) => r.kind === 'invalid')).toBe(true);
  }, SLOW);

  it('a broken design fails with a real differing output', async () => {
    const broken = pythonReference.replace(/return f"balance \{[^}]+\}"/, 'return "balance 0"');
    expect(broken).not.toBe(pythonReference);
    const report = await judge(broken);
    expect(report.passed).toBeLessThan(report.total);
    expect(report.results.some((r) => r.status === 'wrong')).toBe(true);
  }, SLOW);
});
