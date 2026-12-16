/**
 * The Java and C++ references, compiled for real and judged with the same scenarios as JavaScript.
 *
 * For every folder under `bank/java/lNN-slug/` and `bank/cpp/lNN-slug/`:
 * - `ref/` is the problem's reference design in that language (with `Simulation.java` /
 *   `simulation.cpp` as the entry point). Compiled together with the harness, run once per
 *   scenario with the script on standard input, turned into a RunResult by `toRunResult`, and
 *   judged by `judgeScenarios`: every scenario must pass.
 * - `bad/` holds files that replace their namesakes in `ref/`, each starting with a
 *   `// Planted bug: …` line. The judge must fail that program on at least one scenario.
 *
 * Java is compiled with the local JDK (`javac --release 11`) and C++ with @yowasp/clang (the
 * toolchain the browser uses, with its flags) and run under node:wasi. When a toolchain is not on
 * this machine, its tests are skipped and say so; they are never reported as passed.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, openSync, closeSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { LLD_BANK } from '../bank/index.js';
import { judgeScenarios, type RunResult } from '../judge.js';
import { LLD_CONTRACTS } from '../bank/js/contracts.js';
import { LLD_HARNESS, toRunResult, type ProgramOutcome } from './index.js';
import { lldStarter } from './starters.js';
import { LLD_CHANGES } from '../bank/js/v2/changes.js';
import { changedProblem, designDelta } from '../change.js';
import { readJava } from '../java.js';
import { readCpp } from '../cpp.js';
import { readPy } from '../python.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const bankDir = join(here, '..', 'bank');

interface Program {
  readonly id: string;
  readonly folder: string;
  readonly ref: Record<string, string>;
  readonly bad: Record<string, string>;
}

const readFolder = (dir: string): Record<string, string> => {
  if (!existsSync(dir)) return {};
  return Object.fromEntries(readdirSync(dir).map((f) => [f, readFileSync(join(dir, f), 'utf8')]));
};

const programs = (lang: 'java' | 'cpp' | 'python'): Program[] => {
  const root = join(bankDir, lang);
  if (!existsSync(root)) return [];
  return readdirSync(root)
    .filter((d) => /^l\d\d-/.test(d))
    .sort()
    .map((d) => ({ id: `lld-${d.slice(1, 3)}`, folder: d, ref: readFolder(join(root, d, 'ref')), bad: readFolder(join(root, d, 'bad')) }));
};

// ---- Java, with the local JDK --------------------------------------------------------------

const findJdkBin = (): string | null => {
  const candidates: string[] = [];
  if (process.env.JAVA_HOME) candidates.push(join(process.env.JAVA_HOME, 'bin'));
  const ms = 'C:/Program Files/Microsoft';
  if (existsSync(ms)) for (const d of readdirSync(ms).filter((x) => x.startsWith('jdk-')).sort().reverse()) candidates.push(join(ms, d, 'bin'));
  for (const c of candidates) if (existsSync(join(c, process.platform === 'win32' ? 'javac.exe' : 'javac'))) return c;
  const onPath = spawnSync('javac', ['-version'], { encoding: 'utf8' });
  return onPath.status === 0 ? '' : null;
};
const jdk = findJdkBin();
const exe = (name: string): string => (jdk === '' || jdk === null ? name : join(jdk, name));

/** Compiles the files with the Java harness; returns a runner that runs Main once per script. */
const javaProgram = (files: Record<string, string>): ((script: unknown) => RunResult) => {
  const dir = mkdtempSync(join(tmpdir(), 'odyssey-java-'));
  const src = join(dir, 'src');
  const out = join(dir, 'out');
  mkdirSync(src);
  mkdirSync(out);
  const all = { ...Object.fromEntries([...LLD_HARNESS.java.provided, ...LLD_HARNESS.java.hidden].map((f) => [f.name, f.content])), ...files };
  for (const [name, content] of Object.entries(all)) writeFileSync(join(src, name), content);
  const c = spawnSync(exe('javac'), ['--release', '11', '-encoding', 'UTF-8', '-d', out, ...Object.keys(all).map((n) => join(src, n))], { encoding: 'utf8' });
  if (c.status !== 0) throw new Error(`javac failed:\n${c.stderr}${c.stdout}`);
  return (script) => {
    const r = spawnSync(exe('java'), ['-Xss8m', '-cp', out, 'Main'], { input: JSON.stringify(script), encoding: 'utf8', timeout: 20_000 });
    const o: ProgramOutcome = { stdout: r.stdout ?? '', stderr: r.stderr ?? '', exitCode: r.status, timedOut: r.error !== undefined && /ETIMEDOUT/.test(String(r.error)), fault: null };
    return toRunResult(o);
  };
};

describe.skipIf(jdk === null)('Java references (local JDK, javac --release 11)', () => {
  const list = programs('java');
  it('has at least the worked example', () => expect(list.length).toBeGreaterThan(0));
  for (const p of list) {
    const problem = LLD_BANK.find((x) => x.id === p.id);
    describe(`${p.id} (${p.folder})`, () => {
      it('the reference compiles and passes every scenario', async () => {
        expect(problem, `${p.id} is not in the bank`).toBeDefined();
        if (problem === undefined) return;
        const report = await judgeScenarios(problem, javaProgram(p.ref));
        const failed = report.results.filter((r) => r.status !== 'pass').map((r) => `${r.name}: ${r.status} ${JSON.stringify(r.firstDiff ?? r.error ?? r.got ?? '')}`);
        expect(failed).toEqual([]);
      }, 240_000);
      it('the planted bug is caught by at least one scenario', async () => {
        if (problem === undefined) return;
        const bugs = Object.values(p.bad);
        expect(bugs.length, 'no bad/ files').toBeGreaterThan(0);
        for (const b of bugs) expect(b.startsWith('// Planted bug: ')).toBe(true);
        const report = await judgeScenarios(problem, javaProgram({ ...p.ref, ...p.bad }));
        expect(report.results.some((r) => r.status !== 'pass')).toBe(true);
      }, 240_000);
    });
  }
});

// ---- C++, with @yowasp/clang and node:wasi -------------------------------------------------

/** The same flags as the browser's C++ runner (apps/web/src/ide/runners/cpp/cppCore.ts). */
const CXX_FLAGS = ['-std=c++20', '-O2', '-fno-exceptions', '-Wall', '-fno-caret-diagnostics', '-D_LIBCPP_HARDENING_MODE=_LIBCPP_HARDENING_MODE_FAST', '-Wl,-z,stack-size=8388608', '-Wl,--stack-first'];

type Tree = { [name: string]: Tree | string | Uint8Array };
interface Yowasp {
  readonly commands: { readonly 'clang++': (args: string[] | null, files?: Tree, options?: Record<string, unknown>) => Promise<Tree> | Tree | undefined };
}

// The toolchain is the web app's dependency, hoisted into the root node_modules; this test only
// borrows it, so the engine itself does not depend on it.
const YOWASP = '@yowasp/clang';
const loadYowasp = async (): Promise<Yowasp | null> => {
  try {
    return (await import(/* @vite-ignore */ YOWASP)) as Yowasp;
  } catch {
    return null;
  }
};
const yowasp = process.env.ODYSSEY_SKIP_CPP === '1' ? null : await loadYowasp();

const cppProgram = async (y: Yowasp, files: Record<string, string>): Promise<(script: unknown) => Promise<RunResult>> => {
  const tree: Tree = Object.fromEntries([...LLD_HARNESS.cpp.provided, ...LLD_HARNESS.cpp.hidden].map((f) => [f.name, f.content]));
  Object.assign(tree, files);
  const sources = Object.keys(tree).filter((n) => n.endsWith('.cpp'));
  let stderr = '';
  const dec = new TextDecoder();
  const sink = (b: Uint8Array | null): void => {
    stderr += b === null ? '' : dec.decode(b);
  };
  let out: Tree | undefined;
  try {
    out = (await y.commands['clang++']([...CXX_FLAGS, ...sources, '-o', 'program.wasm'], tree, { stdout: sink, stderr: sink })) ?? undefined;
  } catch (e) {
    throw new Error(`clang++ failed:\n${stderr}\n${String(e)}`);
  }
  const wasm = out?.['program.wasm'];
  if (!(wasm instanceof Uint8Array)) throw new Error(`clang++ produced no program:\n${stderr}`);
  const module = await WebAssembly.compile(wasm);
  const { WASI } = await import('node:wasi');
  return async (script) => {
    const dir = mkdtempSync(join(tmpdir(), 'odyssey-cpp-'));
    writeFileSync(join(dir, 'in'), JSON.stringify(script));
    const fin = openSync(join(dir, 'in'), 'r');
    const fout = openSync(join(dir, 'out'), 'w');
    const ferr = openSync(join(dir, 'err'), 'w');
    let exitCode: number | null = 0;
    let fault: string | null = null;
    try {
      const wasi = new WASI({ version: 'preview1', args: ['program'], env: {}, stdin: fin, stdout: fout, stderr: ferr, returnOnExit: true });
      const instance = await WebAssembly.instantiate(module, wasi.getImportObject() as WebAssembly.Imports);
      exitCode = wasi.start(instance);
    } catch (e) {
      fault = `Runtime fault: ${e instanceof Error ? e.message : String(e)}`;
      exitCode = null;
    } finally {
      closeSync(fin);
      closeSync(fout);
      closeSync(ferr);
    }
    const o: ProgramOutcome = { stdout: readFileSync(join(dir, 'out'), 'utf8'), stderr: readFileSync(join(dir, 'err'), 'utf8'), exitCode, timedOut: false, fault };
    rmSync(dir, { recursive: true, force: true });
    return toRunResult(o);
  };
};

describe.skipIf(yowasp === null)('C++ references (@yowasp/clang, the browser flags, node:wasi)', () => {
  const list = programs('cpp');
  it('has at least the worked example', () => expect(list.length).toBeGreaterThan(0));
  for (const p of list) {
    const problem = LLD_BANK.find((x) => x.id === p.id);
    describe(`${p.id} (${p.folder})`, () => {
      it('the reference compiles and passes every scenario', async () => {
        expect(problem, `${p.id} is not in the bank`).toBeDefined();
        if (problem === undefined || yowasp === null) return;
        const report = await judgeScenarios(problem, await cppProgram(yowasp, p.ref));
        const failed = report.results.filter((r) => r.status !== 'pass').map((r) => `${r.name}: ${r.status} ${JSON.stringify(r.firstDiff ?? r.error ?? r.got ?? '')}`);
        expect(failed).toEqual([]);
      }, 240_000);
      it('the planted bug is caught by at least one scenario', async () => {
        if (problem === undefined || yowasp === null) return;
        const bugs = Object.values(p.bad);
        expect(bugs.length, 'no bad/ files').toBeGreaterThan(0);
        for (const b of bugs) expect(b.startsWith('// Planted bug: ')).toBe(true);
        const report = await judgeScenarios(problem, await cppProgram(yowasp, { ...p.ref, ...p.bad }));
        expect(report.results.some((r) => r.status !== 'pass')).toBe(true);
      }, 240_000);
    });
  }
});

// ---- The starters: they compile, and every scenario fails as TODO ---------------------------

const firstScript = (id: string): unknown => LLD_BANK.find((x) => x.id === id)?.cases[0]?.input;

describe.skipIf(jdk === null)('Java starters compile with the harness and stop at TODO', () => {
  for (const c of Object.values(LLD_CONTRACTS)) {
    it(c.id, () => {
      const s = lldStarter(c, 'java');
      const r = javaProgram({ [s.name]: s.content })(firstScript(c.id));
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toMatch(/^TODO: /);
    }, 60_000);
  }
});

describe.skipIf(yowasp === null)('C++ starters compile with the harness and stop at TODO', () => {
  for (const c of Object.values(LLD_CONTRACTS)) {
    it(c.id, async () => {
      if (yowasp === null) return;
      const s = lldStarter(c, 'cpp');
      const r = await (await cppProgram(yowasp, { [s.name]: s.content }))(firstScript(c.id));
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toMatch(/^TODO: /);
    }, 60_000);
  }
});

// ---- Python, with the local CPython (the browser runs the same files in Pyodide) --------------

const pythonExe = ((): string | null => {
  for (const exe of ['python', 'python3']) {
    const r = spawnSync(exe, ['--version'], { encoding: 'utf8' });
    if (r.status === 0 && /Python 3\.(1[0-9])/.test(`${r.stdout}${r.stderr}`)) return exe;
  }
  return null;
})();

/** Writes the files with the Python harness to a folder; returns a runner that runs the hidden main once per script. */
const pythonProgram = (files: Record<string, string>): ((script: unknown) => RunResult) => {
  const dir = mkdtempSync(join(tmpdir(), 'odyssey-py-'));
  const all = { ...Object.fromEntries([...LLD_HARNESS.python.provided, ...LLD_HARNESS.python.hidden].map((f) => [f.name, f.content])), ...files };
  for (const [name, content] of Object.entries(all)) writeFileSync(join(dir, name), content);
  return (script) => {
    const r = spawnSync(pythonExe ?? 'python', ['-E', '-s', '-X', 'utf8', 'lld_main.py'], { cwd: dir, input: JSON.stringify(script), encoding: 'utf8', timeout: 20_000 });
    const o: ProgramOutcome = { stdout: r.stdout ?? '', stderr: r.stderr ?? '', exitCode: r.status, timedOut: r.error !== undefined && /ETIMEDOUT/.test(String(r.error)), fault: null };
    return toRunResult(o);
  };
};

describe.skipIf(pythonExe === null)('Python references (local CPython 3.1x)', () => {
  const list = programs('python');
  it('has at least the worked example', () => expect(list.length).toBeGreaterThan(0));
  for (const p of list) {
    const problem = LLD_BANK.find((x) => x.id === p.id);
    describe(`${p.id} (${p.folder})`, () => {
      it('the reference passes every scenario', async () => {
        expect(problem, `${p.id} is not in the bank`).toBeDefined();
        if (problem === undefined) return;
        const report = await judgeScenarios(problem, pythonProgram(p.ref));
        const failed = report.results.filter((r) => r.status !== 'pass').map((r) => `${r.name}: ${r.status} ${JSON.stringify(r.firstDiff ?? r.error ?? r.got ?? '')}`);
        expect(failed).toEqual([]);
      }, 120_000);
      it('the planted bug is caught by at least one scenario', async () => {
        if (problem === undefined) return;
        const bugs = Object.values(p.bad);
        expect(bugs.length, 'no bad/ files').toBeGreaterThan(0);
        for (const b of bugs) expect(b.startsWith('# Planted bug: ')).toBe(true);
        const report = await judgeScenarios(problem, pythonProgram({ ...p.ref, ...p.bad }));
        expect(report.results.some((r) => r.status !== 'pass')).toBe(true);
      }, 120_000);
    });
  }
});

describe.skipIf(pythonExe === null)('Python starters run with the harness and stop at TODO', () => {
  for (const c of Object.values(LLD_CONTRACTS)) {
    it(c.id, () => {
      const s = lldStarter(c, 'python');
      const r = pythonProgram({ [s.name]: s.content })(firstScript(c.id));
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toMatch(/^TODO: /);
    }, 60_000);
  }
});

// ---- L-6 v2: the requirement change, ported to Java, C++ and Python ------------------------
//
// `bank/<lang>/v2/lNN-slug/{ref,bad}/` is that language's v1 port extended with the same change as
// `bank/js/v2/lNN-slug.js`. The v2 reference must pass the v2 scenarios (changedProblem with
// LLD_CHANGES) AND the original scenarios; the v2 planted bug must be caught by the v2 scenarios;
// and designDelta between the v1 and v2 references must show a class added or changed.

const programsV2 = (lang: 'java' | 'cpp' | 'python'): Program[] => {
  const root = join(bankDir, lang, 'v2');
  if (!existsSync(root)) return [];
  return readdirSync(root)
    .filter((d) => /^l\d\d-/.test(d))
    .sort()
    .map((d) => ({ id: `lld-${d.slice(1, 3)}`, folder: d, ref: readFolder(join(root, d, 'ref')), bad: readFolder(join(root, d, 'bad')) }));
};

const failuresOf = (report: Awaited<ReturnType<typeof judgeScenarios>>): string[] =>
  report.results.filter((r) => r.status !== 'pass').map((r) => `${r.name}: ${r.status} ${JSON.stringify(r.firstDiff ?? r.error ?? r.got ?? '')}`);

const asFiles = (files: Record<string, string>): Array<{ name: string; content: string }> => Object.entries(files).map(([name, content]) => ({ name, content }));

const V2_LANGS = [
  { lang: 'java' as const, title: 'Java v2 references (L-6 change)', skip: jdk === null, bugPrefix: '// Planted bug: ', read: readJava },
  { lang: 'cpp' as const, title: 'C++ v2 references (L-6 change)', skip: yowasp === null, bugPrefix: '// Planted bug: ', read: readCpp },
  { lang: 'python' as const, title: 'Python v2 references (L-6 change)', skip: pythonExe === null, bugPrefix: '# Planted bug: ', read: readPy },
];

const runnerFor = async (lang: 'java' | 'cpp' | 'python', files: Record<string, string>): Promise<(script: unknown) => RunResult | Promise<RunResult>> => {
  if (lang === 'java') return javaProgram(files);
  if (lang === 'python') return pythonProgram(files);
  if (yowasp === null) throw new Error('no C++ toolchain');
  return cppProgram(yowasp, files);
};

describe('v2 ports: coverage', () => {
  for (const { lang } of V2_LANGS)
    it(`${lang}: every LLD problem has a v2 port with ref/ and bad/`, () => {
      const have = programsV2(lang).filter((p) => Object.keys(p.ref).length > 0 && Object.keys(p.bad).length > 0).map((p) => p.id);
      expect(have.sort()).toEqual(LLD_BANK.map((p) => p.id).sort());
    });
});

for (const { lang, title, skip, bugPrefix, read } of V2_LANGS) {
  describe.skipIf(skip)(title, () => {
    for (const p of programsV2(lang)) {
      const problem = LLD_BANK.find((x) => x.id === p.id);
      const change = LLD_CHANGES[p.id];
      const v1 = programs(lang).find((x) => x.folder === p.folder);
      describe(`v2 ${p.id} (${p.folder})`, () => {
        it('the v2 reference passes the v2 scenarios and the original scenarios', async () => {
          if (problem === undefined || change === undefined) return expect.fail(`${p.id}: missing problem or change`);
          const run = await runnerFor(lang, p.ref);
          expect(failuresOf(await judgeScenarios(changedProblem(problem, change), run)), 'v2 scenarios').toEqual([]);
          expect(failuresOf(await judgeScenarios(problem, run)), 'original scenarios').toEqual([]);
        }, 240_000);
        it('the v2 planted bug is caught by the v2 scenarios', async () => {
          if (problem === undefined || change === undefined) return expect.fail('missing');
          const bugs = Object.values(p.bad);
          expect(bugs.length, 'no bad/ files').toBeGreaterThan(0);
          for (const b of bugs) expect(b.startsWith(bugPrefix)).toBe(true);
          const report = await judgeScenarios(changedProblem(problem, change), await runnerFor(lang, { ...p.ref, ...p.bad }));
          expect(report.passed).toBeLessThan(report.total);
        }, 240_000);
        it('designDelta from the v1 reference shows a class added or changed', () => {
          if (v1 === undefined) return expect.fail('no v1 port');
          const a = read(asFiles(v1.ref));
          const b = read(asFiles(p.ref));
          if (!a.ok || !b.ok) return expect.fail(`a reference does not parse: ${a.ok ? '' : a.message} ${b.ok ? '' : b.message}`);
          const d = designDelta(a.classes, b.classes);
          expect(d.added + d.changed).toBeGreaterThan(0);
        });
      });
    }
  });
}
