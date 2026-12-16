/// <reference lib="webworker" />
import type { CompilerMessage, RunOutcome, RunnerProgress, SourceFile } from '../types.js';
import { createTape, readTyped, settleTyped } from '../typed.js';
import { JavaCompiler, runJava, type TeaVMRuntime } from './javaCore.js';
import { fetchJavaToolchain, type JavaFetchStats } from './javaToolchain.js';

/**
 * Compiles and runs the learner's Java off the main thread (javaCore.ts holds the toolchain logic,
 * javaRunner.ts the page's side). A run is a synchronous call into WebAssembly, so a program that
 * never ends blocks this worker; the page's time limit terminates it and starts a fresh one.
 *
 * As in the C++ worker, network and storage are switched off to make accidents loud. The one
 * exception is the toolchain itself, read through `fetchJavaToolchain` (Cache Storage first) from
 * the base URL the page sends (the app's own `toolchains/teavm-javac/`, under its configured base).
 * TeaVM's JS runtime is imported from a Blob of its cached bytes, so a second visit needs no network.
 * The learner's program is a WASM GC module whose only imports are stdout, stderr, the clock and
 * date helpers.
 */

export type JavaRequest =
  | { readonly id: number; readonly op: 'run'; readonly toolchainBase: string; readonly files: ReadonlyArray<SourceFile>; readonly inputs: ReadonlyArray<string> }
  /** Run an already-compiled program, from input `start` on (used after a time-limit restart). */
  | { readonly id: number; readonly op: 'exec'; readonly toolchainBase: string; readonly wasm: Uint8Array; readonly inputs: ReadonlyArray<string>; readonly start: number };

export type JavaResponse =
  | { readonly id: number; readonly type: 'progress'; readonly progress: RunnerProgress }
  | { readonly id: number; readonly type: 'compiled'; readonly ok: false; readonly messages: CompilerMessage[]; readonly compileMs: number }
  | { readonly id: number; readonly type: 'compiled'; readonly ok: true; readonly messages: CompilerMessage[]; readonly compileMs: number; readonly wasm: Uint8Array }
  | { readonly id: number; readonly type: 'run-start'; readonly index: number }
  | { readonly id: number; readonly type: 'run-done'; readonly index: number; readonly outcome: RunOutcome }
  | { readonly id: number; readonly type: 'done' }
  | { readonly id: number; readonly type: 'unavailable'; readonly reason: string };

const scope = self as unknown as DedicatedWorkerGlobalScope & Record<string, unknown>;
/** Keeps the clock and random numbers of a program being typed into the same on every repeat. */
const tape = createTape();

const realFetch = scope.fetch.bind(scope);
const realCaches = typeof scope.caches === 'object' && scope.caches !== null ? (scope.caches as CacheStorage) : null;

for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches']) {
  try {
    Object.defineProperty(scope, name, {
      configurable: false,
      get() {
        throw new Error(`${name} is switched off in the Java worker: it runs without network or storage access.`);
      },
    });
  } catch {
    // A property the platform will not let us redefine stays as it is; nothing claims otherwise.
  }
}

function post(msg: JavaResponse, transfer: Transferable[] = []) {
  scope.postMessage(msg, transfer);
}

let runtimePromise: Promise<TeaVMRuntime> | null = null;
let compilerPromise: Promise<JavaCompiler> | null = null;

async function importRuntime(bytes: Uint8Array): Promise<TeaVMRuntime> {
  const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'text/javascript' }));
  try {
    return (await import(/* @vite-ignore */ url)) as TeaVMRuntime;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadRuntime(base: string): Promise<TeaVMRuntime> {
  runtimePromise ??= (async () => {
    const f = await fetchJavaToolchain({ base, realFetch, caches: realCaches, stats: { hits: 0, misses: 0 }, only: ['compiler.wasm-runtime.js'] });
    return importRuntime(f['compiler.wasm-runtime.js'] as Uint8Array);
  })();
  runtimePromise.catch(() => (runtimePromise = null));
  return runtimePromise;
}

function loadCompiler(id: number, base: string): Promise<JavaCompiler> {
  compilerPromise ??= (async () => {
    const stats: JavaFetchStats = { hits: 0, misses: 0 };
    let lastPost = 0;
    const files = await fetchJavaToolchain({
      base,
      realFetch,
      caches: realCaches,
      stats,
      onProgress: ({ loadedBytes, totalBytes, fromCache }) => {
        const now = performance.now();
        if (loadedBytes < totalBytes && now - lastPost < 100) return;
        lastPost = now;
        post({ id, type: 'progress', progress: { phase: 'downloading', loadedBytes, totalBytes, fromCache } });
      },
    });
    runtimePromise ??= importRuntime(files['compiler.wasm-runtime.js'] as Uint8Array);
    const runtime = await runtimePromise;
    return JavaCompiler.create(runtime, {
      compilerWasm: files['compiler.wasm'] as Uint8Array,
      compileClasslib: files['compile-classlib-teavm.bin'] as Uint8Array,
      runtimeClasslib: files['runtime-classlib-teavm.bin'] as Uint8Array,
    });
  })();
  compilerPromise.catch(() => (compilerPromise = null));
  return compilerPromise;
}

async function execAll(id: number, runtime: TeaVMRuntime, wasm: Uint8Array, inputs: ReadonlyArray<string>, start: number, again: boolean) {
  for (let i = start; i < inputs.length; i++) {
    post({ id, type: 'progress', progress: { phase: 'running', done: i, total: inputs.length } });
    post({ id, type: 'run-start', index: i });
    const input = inputs[i] ?? '';
    const run = () => runJava(runtime, wasm, input);
    const outcome = readTyped(input) === null ? await run() : settleTyped(await tape.during(again || i > start, run));
    post({ id, type: 'run-done', index: i, outcome });
  }
  post({ id, type: 'progress', progress: { phase: 'running', done: inputs.length, total: inputs.length } });
  post({ id, type: 'done' });
}

function reasonOf(err: unknown): string {
  const text = err instanceof Error ? err.message : String(err);
  const gc = /GC|struct|array\.new|ref\.|exnref|try_table|builtins|CompileError/i.test(text)
    ? ' This browser may lack WebAssembly GC or exception handling, which Java here needs (a current Chrome or Edge has both).'
    : '';
  return `The Java toolchain could not be used: ${text}${gc}`;
}

scope.onmessage = async (e: MessageEvent<JavaRequest>) => {
  const req = e.data;
  try {
    if (req.op === 'exec') {
      const runtime = await loadRuntime(req.toolchainBase);
      await execAll(req.id, runtime, req.wasm, req.inputs, req.start, true);
      return;
    }
    const compiler = await loadCompiler(req.id, req.toolchainBase);
    post({ id: req.id, type: 'progress', progress: { phase: 'compiling' } });
    let c;
    try {
      c = await compiler.compile(req.files);
    } catch (err) {
      // The compiler itself broke (not the learner's error): load a fresh one next time.
      compilerPromise = null;
      throw err;
    }
    if (!c.ok) {
      post({ id: req.id, type: 'compiled', ok: false, messages: c.messages, compileMs: c.compileMs });
      return;
    }
    const copy = c.wasm.slice();
    post({ id: req.id, type: 'compiled', ok: true, messages: c.messages, compileMs: c.compileMs, wasm: copy }, [copy.buffer]);
    await execAll(req.id, await (runtimePromise as Promise<TeaVMRuntime>), c.wasm, req.inputs, 0, false);
  } catch (err) {
    post({ id: req.id, type: 'unavailable', reason: reasonOf(err) });
  }
};
