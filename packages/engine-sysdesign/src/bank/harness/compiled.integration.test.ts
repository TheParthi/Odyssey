/**
 * The Java, C++ and Python ports of the System Design implementation problems, built and run for
 * real and judged by `judgeSolve` on the problem's own cases and invalid inputs.
 *
 * For every folder `bank/{java,cpp,python}/sd-NNN/`:
 * - `ref/` is the port of the problem's reference `solve` (entry file Solution.java /
 *   solution.cpp / solution.py). Built with the harness, run once per case with the input on
 *   standard input (written by `stringifyInput`, so Infinity crosses as 1e999), turned into an
 *   SdRunResult by `toSdRunResult`: every case must pass and every invalid input be refused.
 * - `bad/` holds files that replace their namesakes in `ref/`, each starting with a
 *   `// Planted bug: …` (`# Planted bug: …` in Python) line. The judge must fail it on at least one case.
 *
 * Java: the local JDK (`javac --release 11`). C++: @yowasp/clang with the browser's flags, run
 * under node:wasi. Python: the local CPython (`python -E -s -X utf8`). When a toolchain is not on
 * this machine its tests are skipped and say so; they are never reported as passed.
 *
 * Uses Node, so it is excluded from the package's tsconfig (like engine-lld's).
 */

import { spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BANK } from '../index.js';
import { judgeSolve, type SdReport, type SdRunner, type SdRunResult } from '../learner.js';
import { SD_HARNESS, stringifyInput, toSdRunResult, type SdProgramOutcome } from './index.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const bankDir = join(here, '..');

type Lang = 'java' | 'cpp' | 'python';

interface Port {
  readonly id: string;
  readonly ref: Record<string, string>;
  readonly bad: Record<string, string>;
}

const readFolder = (dir: string): Record<string, string> => (existsSync(dir) ? Object.fromEntries(readdirSync(dir).map((f) => [f, readFileSync(join(dir, f), 'utf8')])) : {});

const ports = (lang: Lang): Port[] => {
  const root = join(bankDir, lang);
  if (!existsSync(root)) return [];
  return readdirSync(root)
    .filter((d) => /^sd-\d{3}$/.test(d))
    .sort()
    .map((d) => ({ id: d, ref: readFolder(join(root, d, 'ref')), bad: readFolder(join(root, d, 'bad')) }));
};

const harnessFiles = (lang: Lang): Record<string, string> => Object.fromEntries([...SD_HARNESS[lang].provided, ...SD_HARNESS[lang].hidden].map((f) => [f.name, f.content]));

const outcomeOf = (r: ReturnType<typeof spawnSync>): SdProgramOutcome => ({
  stdout: String(r.stdout ?? ''),
  stderr: String(r.stderr ?? ''),
  exitCode: r.status,
  timedOut: r.error !== undefined && /ETIMEDOUT/.test(String(r.error)),
  fault: null,
});

const failures = (report: SdReport): string[] => report.results.filter((r) => r.status !== 'pass').map((r) => `${r.name}: ${r.status} ${JSON.stringify(r.firstDiff ?? r.error ?? r.got ?? '')}`);

/** The two proofs for one language: every reference passes; every planted bug is caught. */
const proveLanguage = (lang: Lang, title: string, skip: boolean, build: (files: Record<string, string>) => Promise<SdRunner>, bugPrefix: string): void => {
  describe.skipIf(skip)(title, () => {
    const list = ports(lang);
    it('has at least the worked example', () => expect(list.length).toBeGreaterThan(0));
    for (const p of list) {
      const problem = BANK.find((x) => x.id === p.id);
      describe(p.id, () => {
        it('the reference passes every case and refuses every invalid input', async () => {
          expect(problem, `${p.id} is not in the bank`).toBeDefined();
          if (problem === undefined) return;
          const report = await judgeSolve(problem, await build(p.ref));
          expect(failures(report)).toEqual([]);
          expect(report.passed).toBe(problem.cases.length + problem.invalid.length);
        }, 240_000);
        it('the planted bug is caught by at least one case', async () => {
          if (problem === undefined) return;
          const bugs = Object.values(p.bad);
          expect(bugs.length, 'no bad/ files').toBeGreaterThan(0);
          for (const b of bugs) expect(b.startsWith(bugPrefix)).toBe(true);
          const report = await judgeSolve(problem, await build({ ...p.ref, ...p.bad }));
          expect(report.results.some((r) => r.status !== 'pass')).toBe(true);
        }, 240_000);
      });
    }
  });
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

const javaProgram = async (files: Record<string, string>): Promise<SdRunner> => {
  const dir = mkdtempSync(join(tmpdir(), 'odyssey-sd-java-'));
  const src = join(dir, 'src');
  const out = join(dir, 'out');
  mkdirSync(src);
  mkdirSync(out);
  const all = { ...harnessFiles('java'), ...files };
  for (const [name, content] of Object.entries(all)) writeFileSync(join(src, name), content);
  const c = spawnSync(exe('javac'), ['--release', '11', '-encoding', 'UTF-8', '-d', out, ...Object.keys(all).map((n) => join(src, n))], { encoding: 'utf8' });
  if (c.status !== 0) throw new Error(`javac failed:\n${c.stderr}${c.stdout}`);
  return (input): SdRunResult => toSdRunResult(outcomeOf(spawnSync(exe('java'), ['-Xss8m', '-cp', out, SD_HARNESS.java.main], { input: stringifyInput(input), encoding: 'utf8', timeout: 20_000 })));
};

proveLanguage('java', 'SD Java ports (local JDK, javac --release 11)', jdk === null, javaProgram, '// Planted bug: ');

// ---- C++, with @yowasp/clang and node:wasi -------------------------------------------------

/** The same flags as the browser's C++ runner (apps/web/src/ide/runners/cpp/cppCore.ts). */
const CXX_FLAGS = ['-std=c++20', '-O2', '-fno-exceptions', '-Wall', '-fno-caret-diagnostics', '-D_LIBCPP_HARDENING_MODE=_LIBCPP_HARDENING_MODE_FAST', '-Wl,-z,stack-size=8388608', '-Wl,--stack-first'];

type Tree = { [name: string]: Tree | string | Uint8Array };
interface Yowasp {
  readonly commands: { readonly 'clang++': (args: string[] | null, files?: Tree, options?: Record<string, unknown>) => Promise<Tree> | Tree | undefined };
}

// The toolchain is the web app's dependency, hoisted into the root node_modules; borrowed here.
const YOWASP = '@yowasp/clang';
const loadYowasp = async (): Promise<Yowasp | null> => {
  try {
    return (await import(/* @vite-ignore */ YOWASP)) as Yowasp;
  } catch {
    return null;
  }
};
const yowasp = process.env.ODYSSEY_SKIP_CPP === '1' ? null : await loadYowasp();

const cppProgram = async (files: Record<string, string>): Promise<SdRunner> => {
  if (yowasp === null) throw new Error('no C++ toolchain');
  const tree: Tree = { ...harnessFiles('cpp'), ...files };
  const sources = Object.keys(tree).filter((n) => n.endsWith('.cpp'));
  let stderr = '';
  const dec = new TextDecoder();
  const sink = (b: Uint8Array | null): void => {
    stderr += b === null ? '' : dec.decode(b);
  };
  let out: Tree | undefined;
  try {
    out = (await yowasp.commands['clang++']([...CXX_FLAGS, ...sources, '-o', 'program.wasm'], tree, { stdout: sink, stderr: sink })) ?? undefined;
  } catch (e) {
    throw new Error(`clang++ failed:\n${stderr}\n${String(e)}`);
  }
  const wasm = out?.['program.wasm'];
  if (!(wasm instanceof Uint8Array)) throw new Error(`clang++ produced no program:\n${stderr}`);
  const module = await WebAssembly.compile(wasm);
  const { WASI } = await import('node:wasi');
  return async (input) => {
    const dir = mkdtempSync(join(tmpdir(), 'odyssey-sd-cpp-'));
    writeFileSync(join(dir, 'in'), stringifyInput(input));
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
    const o: SdProgramOutcome = { stdout: readFileSync(join(dir, 'out'), 'utf8'), stderr: readFileSync(join(dir, 'err'), 'utf8'), exitCode, timedOut: false, fault };
    rmSync(dir, { recursive: true, force: true });
    return toSdRunResult(o);
  };
};

proveLanguage('cpp', 'SD C++ ports (@yowasp/clang, the browser flags, node:wasi)', yowasp === null, cppProgram, '// Planted bug: ');

// ---- Python, with the local CPython --------------------------------------------------------

const pythonExe = ((): string | null => {
  for (const e of ['python', 'python3']) {
    const r = spawnSync(e, ['--version'], { encoding: 'utf8' });
    if (r.status === 0 && /Python 3\.(1[0-9])/.test(`${r.stdout}${r.stderr}`)) return e;
  }
  return null;
})();

const pythonProgram = async (files: Record<string, string>): Promise<SdRunner> => {
  const dir = mkdtempSync(join(tmpdir(), 'odyssey-sd-py-'));
  for (const [name, content] of Object.entries({ ...harnessFiles('python'), ...files })) writeFileSync(join(dir, name), content);
  return (input): SdRunResult => toSdRunResult(outcomeOf(spawnSync(pythonExe ?? 'python', ['-E', '-s', '-X', 'utf8', SD_HARNESS.python.main], { cwd: dir, input: stringifyInput(input), encoding: 'utf8', timeout: 20_000 })));
};

proveLanguage('python', 'SD Python ports (local CPython 3.1x)', pythonExe === null, pythonProgram, '# Planted bug: ');

// ---- "Code it": the small tasks of the 18 design interviews ---------------------------------

/**
 * Their worked solutions live with the page that shows them (apps/web/src/studios/interview/code)
 * and are built and run here with the same harness, in all three languages. Each language's
 * starter must build too, and must not pass.
 */
const codeDir = join(here, '../../../../../apps/web/src/studios/interview/code');
interface CodeIt {
  readonly TASKS: ReadonlyArray<{ readonly id: string }>;
  readonly problemOf: (t: unknown) => { readonly problem: Parameters<typeof judgeSolve>[0]; readonly starters: Readonly<Record<Lang, string>> };
}
const codeIt = (await import(/* @vite-ignore */ join(codeDir, 'index.ts'))) as CodeIt;
const CODE_IT = [
  { lang: 'java', ext: 'java', skip: jdk === null, build: javaProgram },
  { lang: 'cpp', ext: 'cpp', skip: yowasp === null, build: cppProgram },
  { lang: 'python', ext: 'py', skip: pythonExe === null, build: pythonProgram },
] as const;
for (const { lang, ext, skip, build } of CODE_IT)
  describe.skipIf(skip)(`Code it, ${lang}`, () => {
    it.each(codeIt.TASKS.map((t) => [t.id, t] as const))('%s: the solution passes every case, the starter builds and does not', async (id, task) => {
      const { problem, starters } = codeIt.problemOf(task);
      const entry = SD_HARNESS[lang].entryFile;
      const report = await judgeSolve(problem, await build({ [entry]: readFileSync(join(codeDir, lang, `${id}.${ext}`), 'utf8') }));
      expect(failures(report)).toEqual([]);
      const untouched = await judgeSolve(problem, await build({ [entry]: starters[lang] }));
      expect(untouched.passed).toBe(0);
      expect(untouched.results.every((r) => r.status === 'wrong')).toBe(true);
    }, 240_000);
  });
