/// <reference lib="webworker" />
import { loadPyodide } from 'pyodide';
import type { CompilerMessage, RunOutcome, RunnerProgress, SourceFile } from '../types.js';
import { createTape, readTyped, settleTyped } from '../typed.js';
import { PythonEngine, type PyodideLike, type PythonToolchainFileName } from './pythonCore.js';
import { fetchPythonToolchain, type PythonFetchStats, type PythonToolchainFiles, type PythonToolchainUrls } from './pythonToolchain.js';
// Pyodide's files, as URLs this build serves them at (hashed, under the configured base). Imported
// by path, as the C++ worker does, so Vite emits them unchanged from the pinned npm package.
import asmJsUrl from '../../../../../../node_modules/pyodide/pyodide.asm.mjs?url';
import asmWasmUrl from '../../../../../../node_modules/pyodide/pyodide.asm.wasm?url';
import stdlibUrl from '../../../../../../node_modules/pyodide/python_stdlib.zip?url';
import lockUrl from '../../../../../../node_modules/pyodide/pyodide-lock.json?url';

/**
 * Runs the learner's Python off the main thread (pythonCore.ts holds the interpreter logic,
 * pythonRunner.ts the page's side). A run is a synchronous call into WebAssembly, so a program that
 * never ends blocks this worker; the page's time limit terminates it and starts a fresh one.
 *
 * As in the C++ and Java workers, network and storage are switched off to make accidents loud. The
 * one exception is Pyodide's own files, read through `fetchPythonToolchain` (Cache Storage first)
 * from the URLs this build emitted. Pyodide then asks for them by name under a made-up base
 * (`VIRTUAL_BASE`, on the reserved .invalid domain, which never resolves); the worker's `fetch`
 * serves exactly those names from the bytes in memory and refuses everything else. So a learner's
 * `pyodide.http.pyfetch` or `js.fetch` reaches nothing. The runtime JS (pyodide.asm.mjs) is imported
 * from a Blob of its cached bytes, so a second visit needs no network at all.
 */

export type PythonRequest =
  | { readonly id: number; readonly op: 'run'; readonly files: ReadonlyArray<SourceFile>; readonly inputs: ReadonlyArray<string> }
  /** Run the same program again, from input `start` on (used after a time-limit restart). */
  | { readonly id: number; readonly op: 'exec'; readonly files: ReadonlyArray<SourceFile>; readonly inputs: ReadonlyArray<string>; readonly start: number };

export type PythonResponse =
  | { readonly id: number; readonly type: 'progress'; readonly progress: RunnerProgress }
  | { readonly id: number; readonly type: 'compiled'; readonly ok: boolean; readonly messages: CompilerMessage[]; readonly compileMs: number }
  | { readonly id: number; readonly type: 'run-start'; readonly index: number }
  | { readonly id: number; readonly type: 'run-done'; readonly index: number; readonly outcome: RunOutcome }
  | { readonly id: number; readonly type: 'done' }
  | { readonly id: number; readonly type: 'unavailable'; readonly reason: string };

const VIRTUAL_BASE = 'https://pyodide.odyssey.invalid/';

const scope = self as unknown as DedicatedWorkerGlobalScope & Record<string, unknown>;
/** Keeps the clock and random numbers of a program being typed into the same on every repeat. */
const tape = createTape();

const realFetch = scope.fetch.bind(scope);
const realCaches = typeof scope.caches === 'object' && scope.caches !== null ? (scope.caches as CacheStorage) : null;
const URLS: PythonToolchainUrls = {
  'pyodide.asm.mjs': new URL(asmJsUrl, scope.location.href).href,
  'pyodide.asm.wasm': new URL(asmWasmUrl, scope.location.href).href,
  'python_stdlib.zip': new URL(stdlibUrl, scope.location.href).href,
  'pyodide-lock.json': new URL(lockUrl, scope.location.href).href,
};

let served: PythonToolchainFiles | null = null;
const CONTENT_TYPE: Record<string, string> = { 'pyodide.asm.wasm': 'application/wasm', 'python_stdlib.zip': 'application/zip', 'pyodide-lock.json': 'application/json' };

/** The only fetch this worker has: Pyodide's own files from memory, by name under VIRTUAL_BASE. */
async function pyodideFetch(input: RequestInfo | URL): Promise<Response> {
  const requested = input instanceof Request ? input.url : String(input);
  const name = requested.startsWith(VIRTUAL_BASE) ? requested.slice(VIRTUAL_BASE.length) : null;
  const bytes = name !== null && served !== null && name in served ? served[name as PythonToolchainFileName] : null;
  if (bytes === null) throw new Error(`Network access is switched off in the Python worker (asked for ${requested}).`);
  return new Response(bytes.slice(), { status: 200, headers: { 'content-type': CONTENT_TYPE[name as string] ?? 'application/octet-stream' } });
}

for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches']) {
  try {
    Object.defineProperty(scope, name, {
      configurable: false,
      get() {
        if (name === 'fetch') return pyodideFetch;
        throw new Error(`${name} is switched off in the Python worker: it runs without network or storage access.`);
      },
    });
  } catch {
    // A property the platform will not let us redefine stays as it is; nothing claims otherwise.
  }
}

function post(msg: PythonResponse, transfer: Transferable[] = []) {
  scope.postMessage(msg, transfer);
}

let enginePromise: Promise<PythonEngine> | null = null;

function loadEngine(id: number): Promise<PythonEngine> {
  enginePromise ??= (async () => {
    const stats: PythonFetchStats = { hits: 0, misses: 0 };
    let lastPost = 0;
    const files = await fetchPythonToolchain({
      urls: URLS,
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
    served = files;
    const moduleUrl = URL.createObjectURL(new Blob([files['pyodide.asm.mjs'] as Uint8Array<ArrayBuffer>], { type: 'text/javascript' }));
    let createPyodideModule: unknown;
    try {
      createPyodideModule = ((await import(/* @vite-ignore */ moduleUrl)) as { default: unknown }).default;
    } finally {
      URL.revokeObjectURL(moduleUrl);
    }
    return PythonEngine.create(
      async () =>
        (await loadPyodide({
          indexURL: VIRTUAL_BASE,
          lockFileContents: new TextDecoder().decode(files['pyodide-lock.json']),
          createPyodideModule: createPyodideModule as never,
          // The learner's `import js` sees an empty namespace rather than this worker's globals.
          jsglobals: {},
          stdout: () => undefined,
          stderr: () => undefined,
        })) as unknown as PyodideLike,
    );
  })();
  enginePromise.catch(() => (enginePromise = null));
  return enginePromise;
}

async function execAll(id: number, engine: PythonEngine, entry: string, inputs: ReadonlyArray<string>, start: number, again: boolean) {
  for (let i = start; i < inputs.length; i++) {
    post({ id, type: 'progress', progress: { phase: 'running', done: i, total: inputs.length } });
    post({ id, type: 'run-start', index: i });
    const input = inputs[i] ?? '';
    const run = () => engine.run(entry, input);
    const outcome = readTyped(input) === null ? run() : settleTyped(await tape.during(again || i > start, run));
    post({ id, type: 'run-done', index: i, outcome });
    if (engine.broken) enginePromise = null; // a JavaScript-level failure: load a fresh interpreter next time
  }
  post({ id, type: 'progress', progress: { phase: 'running', done: inputs.length, total: inputs.length } });
  post({ id, type: 'done' });
}

function reasonOf(err: unknown): string {
  const text = err instanceof Error ? err.message : String(err);
  return `The Python runtime (Pyodide) could not be used: ${text}`;
}

scope.onmessage = async (e: MessageEvent<PythonRequest>) => {
  const req = e.data;
  try {
    const engine = await loadEngine(req.id);
    if (req.op === 'run') post({ id: req.id, type: 'progress', progress: { phase: 'compiling' } });
    const c = engine.check(req.files);
    if (req.op === 'run') post({ id: req.id, type: 'compiled', ok: c.ok, messages: c.messages, compileMs: c.compileMs });
    if (!c.ok) {
      if (req.op === 'exec') post({ id: req.id, type: 'unavailable', reason: 'The program no longer compiles in the restarted worker.' });
      return;
    }
    await execAll(req.id, engine, c.entry, req.inputs, req.op === 'exec' ? req.start : 0, req.op === 'exec');
  } catch (err) {
    post({ id: req.id, type: 'unavailable', reason: reasonOf(err) });
  }
};
