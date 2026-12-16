import { beforeAll, describe, expect, it } from 'vitest';
import { SD_HARNESS, stringifyInput, toSdRunResult, sdBank } from '@odyssey/engine-sysdesign';
import { JavaCompiler, runJava, type TeaVMRuntime } from '../../ide/runners/java/javaCore.js';

/**
 * System-design Java ports, through the real TeaVM javac the browser uses — not the local JDK.
 *
 * Every SD Java port is proven by `javac --release 11` + the JVM in
 * packages/engine-sysdesign/src/bank/harness/compiled.integration.test.ts. That proves the Java is
 * valid and correct; it does not prove the browser's toolchain accepts it, which has its own class
 * library and its own idea of what a Java program may use. This file closes that gap with a
 * sample, judged by the same judge the studio uses: every reference must pass every case and
 * refuse every invalid input, and every planted bug must be caught.
 *
 * The sample is spread across the bank (first, middle, last) rather than picked for ease.
 * The TeaVM set-up — the self-hosted files and V8's Liftoff flag — is the one A's
 * ide/runners/java/java.node.test.ts documents; read that file for why --no-liftoff is needed.
 */
const SAMPLE = ['sd-001', 'sd-075', 'sd-150'] as const;
const SLOW = 300_000;
const DIR_URL = new URL('../../../public/toolchains/teavm-javac/', import.meta.url);
const nodeModule = (name: string) => import(/* @vite-ignore */ name) as Promise<Record<string, (...a: never[]) => unknown>>;

const REFS = import.meta.glob('../../../../../packages/engine-sysdesign/src/bank/java/sd-*/ref/*.java', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const BADS = import.meta.glob('../../../../../packages/engine-sysdesign/src/bank/java/sd-*/bad/*.java', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const filesOf = (glob: Record<string, string>, id: string, part: 'ref' | 'bad'): Record<string, string> =>
  Object.fromEntries(
    Object.entries(glob)
      .filter(([path]) => path.includes(`/java/${id}/${part}/`))
      .map(([path, content]) => [path.slice(path.lastIndexOf('/') + 1), content]),
  );

const harness = Object.fromEntries([...SD_HARNESS.java.provided, ...SD_HARNESS.java.hidden].map((f) => [f.name, f.content]));

let runtime: TeaVMRuntime;
let compiler: JavaCompiler;

/** Compiles once with TeaVM; each case is a fresh run of the same program, input as args[0]. */
async function teavmRunner(files: Record<string, string>): Promise<sdBank.SdRunner> {
  const c = await compiler.compile(Object.entries({ ...harness, ...files }).map(([name, content]) => ({ name, content })));
  if (!c.ok) throw new Error(`TeaVM refused to compile:\n${c.messages.map((m) => `${m.file ?? '?'}:${String(m.line ?? '?')} ${m.message}`).join('\n')}`);
  return async (input) => {
    const o = await runJava(runtime, c.wasm, stringifyInput(input));
    return toSdRunResult({ stdout: o.stdout, stderr: o.stderr, exitCode: o.exitCode, timedOut: o.timedOut, fault: o.fault });
  };
}

const failures = (report: sdBank.SdReport): string[] =>
  report.results.filter((r) => r.status !== 'pass').map((r) => `${r.name}: ${r.status} ${JSON.stringify(r.firstDiff ?? r.error ?? r.got ?? '')}`);

beforeAll(async () => {
  const v8 = (await nodeModule('node:v8')) as unknown as { setFlagsFromString(f: string): void };
  v8.setFlagsFromString('--no-liftoff');
  const fs = (await nodeModule('node:fs')) as unknown as { readFileSync(u: URL): Uint8Array };
  runtime = (await import(/* @vite-ignore */ new URL('compiler.wasm-runtime.js', DIR_URL).href)) as TeaVMRuntime;
  const read = (n: string) => new Uint8Array(fs.readFileSync(new URL(n, DIR_URL)));
  compiler = await JavaCompiler.create(runtime, {
    compilerWasm: read('compiler.wasm'),
    compileClasslib: read('compile-classlib-teavm.bin'),
    runtimeClasslib: read('runtime-classlib-teavm.bin'),
  });
}, SLOW);

describe('SD Java ports under the real TeaVM javac (sampled: first, middle, last)', () => {
  for (const id of SAMPLE) {
    describe(id, () => {
      const problem = sdBank.BANK.find((p) => p.id === id);
      const ref = filesOf(REFS, id, 'ref');
      const bad = filesOf(BADS, id, 'bad');

      it('the reference compiles under TeaVM, passes every case and refuses every invalid input', async () => {
        expect(problem, `${id} is not in the bank`).toBeDefined();
        expect(Object.keys(ref).length, `${id} has no Java reference`).toBeGreaterThan(0);
        if (problem === undefined) return;
        const report = await sdBank.judgeSolve(problem, await teavmRunner(ref));
        expect(failures(report)).toEqual([]);
        expect(report.passed).toBe(problem.cases.length + problem.invalid.length);
      }, SLOW);

      it('the planted bug is caught under TeaVM too', async () => {
        if (problem === undefined) return;
        expect(Object.keys(bad).length, `${id} has no bad/ file`).toBeGreaterThan(0);
        const report = await sdBank.judgeSolve(problem, await teavmRunner({ ...ref, ...bad }));
        expect(report.results.some((r) => r.status !== 'pass')).toBe(true);
      }, SLOW);
    });
  }
});
