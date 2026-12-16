import { lldBank } from '@odyssey/engine-lld';
import { loadPyodide } from 'pyodide';
import { beforeAll, describe, expect, it } from 'vitest';
import { JavaCompiler, runJava, type TeaVMRuntime } from '../ide/runners/java/javaCore.js';
import { PythonEngine, type PyodideLike } from '../ide/runners/python/pythonCore.js';
import type { ProgramResult, SourceFile } from '../ide/runners/types.js';
import { plainFiles, readObjects, watchedFiles, type ObjectsLanguage } from './objectsTrace.js';
import { objectsView } from './objectsView.js';

/** Learners' own designs in Java and Python, watched through the real in-browser toolchains. */
const SLOW = 150_000;
const DIR_URL = new URL('../../public/toolchains/teavm-javac/', import.meta.url);
const nodeModule = (name: string) => import(/* @vite-ignore */ name) as Promise<Record<string, (...a: never[]) => unknown>>;
const java = import.meta.glob('../../../../packages/engine-lld/src/bank/java/*/ref/*.java', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const python = import.meta.glob('../../../../packages/engine-lld/src/bank/python/*/ref/*.py', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
let runtime: TeaVMRuntime;
let compiler: JavaCompiler;
let engine: PythonEngine;

beforeAll(async () => {
  const v8 = (await nodeModule('node:v8')) as unknown as { setFlagsFromString(f: string): void };
  v8.setFlagsFromString('--no-liftoff');
  const fs = (await nodeModule('node:fs')) as unknown as { readFileSync(u: URL): Uint8Array };
  runtime = (await import(/* @vite-ignore */ new URL('compiler.wasm-runtime.js', DIR_URL).href)) as TeaVMRuntime;
  const read = (n: string) => new Uint8Array(fs.readFileSync(new URL(n, DIR_URL)));
  compiler = await JavaCompiler.create(runtime, { compilerWasm: read('compiler.wasm'), compileClasslib: read('compile-classlib-teavm.bin'), runtimeClasslib: read('runtime-classlib-teavm.bin') });
  const url = (await nodeModule('node:url')) as unknown as { fileURLToPath(u: URL): string };
  const dir = url.fileURLToPath(new URL('../../../../node_modules/pyodide/', import.meta.url)).replace(/\\/g, '/');
  engine = await PythonEngine.create(async () => (await loadPyodide({ indexURL: dir, jsglobals: {}, stdout: () => undefined, stderr: () => undefined })) as unknown as PyodideLike);
}, SLOW);

async function run(language: ObjectsLanguage, files: SourceFile[], script: unknown): Promise<ProgramResult> {
  const c = language === 'java' ? await compiler.compile(files) : engine.check(files);
  if (!c.ok) return { kind: 'compile-error', messages: c.messages, compileMs: 0 };
  const o = 'wasm' in c ? await runJava(runtime, c.wasm, JSON.stringify(script)) : engine.run(c.entry, JSON.stringify(script));
  return { kind: 'ran', messages: [], compileMs: 0, runs: [o] };
}
async function watch(language: ObjectsLanguage, files: SourceFile[], script: unknown) {
  const w = watchedFiles(language, files)!;
  const seen = await run(language, w.files, script);
  if (seen.kind === 'compile-error') throw new Error(JSON.stringify(seen.messages.slice(0, 2)));
  return readObjects(await run(language, plainFiles(language, files), script), seen, w.lines, script);
}
const filesOf = (all: Record<string, string>, n: number): SourceFile[] => Object.entries(all).filter(([k]) => k.includes(`/l${String(n).padStart(2, '0')}-`)).map(([k, content]) => ({ name: k.split('/').at(-1)!, content }));

describe('a learner’s own design, watched', () => {
  it.each([['java', java], ['python', python]] as const)('every worked %s design can be watched without changing its answer', async (language, all) => {
    const wrong: string[] = [];
    for (const p of lldBank.LLD_BANK) {
      const files = filesOf(all, Number(p.id.slice(-2)));
      if (files.length === 0) {
        wrong.push(`${p.id}: no files`);
        continue;
      }
      try {
        const r = await watch(language, files, p.sample);
        if (r.kind !== 'ok') wrong.push(`${p.id}: ${r.heading} ${r.message}`);
        else {
          const v = objectsView(r);
          const total = files.map((f) => f.content).join('\n').split('\n').length;
          if (v.frames.some((f) => f.caption.what === '' || /undefined|NaN/.test(f.caption.what))) wrong.push(`${p.id}: a step with no sentence`);
          if (r.steps.some((s) => s.line !== null && (s.line < 1 || s.line > total))) wrong.push(`${p.id}: a line outside the code`);
          if (!r.steps.some((s) => s.event.kind === 'call')) wrong.push(`${p.id}: no call`);
        }
      } catch (e) {
        wrong.push(`${p.id}: ${String(e).slice(0, 500)}`);
      }
    }
    expect(wrong).toEqual([]);
  }, 900_000);

  it('says the same things as the JavaScript watcher: who was made, asked and answered, and on which line', async () => {
    const src = `import java.util.*;
public class Simulation {
  public static List<String> simulate(List<Op> script) {
    Shop s = new Shop();
    List<String> out = new ArrayList<>();
    for (Op o : script) out.add("" + s.sell(o.num("k")));
    return out;
  }
}
class Box {
  private long n = 0, spare;
  long add(long k) { n += k; return n; }
}
class Shop {
  private final Box box = new Box();
  public <T extends Number> long sell(
      T k) {
    return box.add(k.longValue());
  }
}`;
    const r = await watch('java', [{ name: 'Simulation.java', content: src }], [{ op: 'sell', k: 2 }]);
    if (r.kind !== 'ok') throw new Error(`${r.heading} ${r.message}`);
    expect(r.steps.map((s) => s.event.kind)).toEqual(['new', 'new', 'op', 'call', 'call', 'return', 'return']);
    expect(r.steps[4]).toMatchObject({ line: 12, event: { kind: 'call', method: 'add', args: '2' } });
    expect(r.steps[5]?.changed[0]).toMatchObject({ cls: 'Box', fields: [['n', '2'], ['spare', '0']] });
    expect(r.steps[3]?.line).toBe(16);
  }, SLOW);
});
