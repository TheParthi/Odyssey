import { ALGORITHM_BY_ID, growthForeign, judgeForeign, traceForeign, type AlgorithmDef, type ProgramRunner } from '@odyssey/engine-dsa/algo';
import { loadPyodide } from 'pyodide';
import { beforeAll, describe, expect, it } from 'vitest';
import { PythonEngine, type PyodideLike } from './pythonCore.js';

/**
 * B's DSA Python harness, judged through Odyssey's own Python core on real Pyodide (the same core
 * the browser worker uses). Correct solutions must pass every example and hidden test.
 */
const SLOW = 150_000;
const DIR_URL = new URL('../../../../../../node_modules/pyodide/', import.meta.url);
const nodeModule = (name: string) => import(/* @vite-ignore */ name) as Promise<Record<string, unknown>>;
let engine: PythonEngine;

const runner: ProgramRunner = {
  run: async (files, inputs) => {
    const c = engine.check(files);
    if (!c.ok) return { kind: 'compile-error', messages: c.messages, compileMs: 0 };
    return { kind: 'ran', messages: [], compileMs: 0, runs: inputs.map((i) => engine.run(c.entry, i)) };
  },
};

const SOLUTIONS: Record<string, string> = {
  kadane: 'def solve(nums):\n    best = cur = nums[0]\n    for x in nums[1:]:\n        cur = max(x, cur + x)\n        best = max(best, cur)\n    return best\n',
  'two-sum':
    'def solve(nums, target):\n    seen = {}\n    for j, x in enumerate(nums):\n        if target - x in seen:\n            return [seen[target - x], j]\n        if x not in seen:\n            seen[x] = j\n    return []\n',
};

describe('DSA Python through the real Pyodide core', () => {
  beforeAll(async () => {
    const url = (await nodeModule('node:url')) as unknown as { fileURLToPath(u: URL): string };
    const dir = url.fileURLToPath(DIR_URL).replace(/\\/g, '/');
    engine = await PythonEngine.create(async () => (await loadPyodide({ indexURL: dir, jsglobals: {}, stdout: () => undefined, stderr: () => undefined })) as unknown as PyodideLike);
  }, SLOW);

  for (const [id, source] of Object.entries(SOLUTIONS)) {
    it(`${id}: a correct Python solution passes every test`, async () => {
      const def = ALGORITHM_BY_ID.get(id) as unknown as AlgorithmDef<unknown, unknown>;
      const r = await judgeForeign(def, 'python', source, runner, { timeoutMs: 5000 });
      if (r.kind !== 'judged') throw new Error(JSON.stringify(r).slice(0, 400));
      expect(r.passed, JSON.stringify(r.failure?.shrunk ?? null).slice(0, 300)).toBe(r.total);
      console.log(`${id}: ${String(r.passed)}/${String(r.total)}`);
    }, SLOW);
  }

  it('own-code trace and counted growth work under Pyodide (sys.settrace)', async () => {
    const def = ALGORITHM_BY_ID.get('two-sum') as unknown as AlgorithmDef<unknown, unknown>;
    const raw = def.examples[0]?.raw ?? {};
    const t = await traceForeign(def, 'python', SOLUTIONS['two-sum'] ?? '', runner, raw);
    if (t.kind !== 'ok') throw new Error(JSON.stringify(t).slice(0, 400));
    expect(t.steps.length).toBeGreaterThan(3);
    expect(t.steps.every((s) => s.line >= 1 && s.line <= 8)).toBe(true);
    const g = await growthForeign(def, 'python', SOLUTIONS['two-sum'] ?? '', runner);
    console.log(`trace steps ${String(t.steps.length)}; growth ${g.kind}${g.kind === 'measured' ? `: ${g.verdict}` : ''}`);
    expect(['measured', 'too-narrow']).toContain(g.kind);
  }, SLOW);

  it('a syntax error is reported in solution.py', async () => {
    const def = ALGORITHM_BY_ID.get('kadane') as unknown as AlgorithmDef<unknown, unknown>;
    const r = await judgeForeign(def, 'python', 'def solve(nums):\n    return (\n', runner);
    expect(r.kind).toBe('compile-error');
    expect(r.kind === 'compile-error' && r.messages.some((m) => m.file === 'solution.py')).toBe(true);
  }, SLOW);
});
