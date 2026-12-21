/// <reference lib="webworker" />
import type { CompilerMessage, RunOutcome, RunnerProgress, SourceFile } from '../types.js';
import { createTape, readTyped, settleTyped } from '../typed.js';
import { makeToolchainFetch, type FetchStats, type ToolchainAsset } from './toolchainFetch.js';
// The toolchain's files, as URLs this build serves them at (hashed, under the configured base).
// Imported by path because @yowasp/clang's package exports do not list them.
import coreUrl from '../../../../../../node_modules/@yowasp/clang/gen/llvm.core.wasm?url';
import core2Url from '../../../../../../node_modules/@yowasp/clang/gen/llvm.core2.wasm?url';
import core3Url from '../../../../../../node_modules/@yowasp/clang/gen/llvm.core3.wasm?url';
import core4Url from '../../../../../../node_modules/@yowasp/clang/gen/llvm.core4.wasm?url';
import resourcesUrl from '../../../../../../node_modules/@yowasp/clang/gen/llvm-resources.tar?url';

/**
 * Compiles and runs the learner's C++ off the main thread (see cppCore.ts for the toolchain and
 * cppRunner.ts for the page's side). Runs are synchronous WebAssembly, so a program that never
 * ends blocks this worker; the page's time limit terminates it and starts a fresh one.
 *
 * As in the judge and playground workers, network and storage are switched off to make accidents
 * loud. The one exception is the toolchain itself, fetched through `toolchainFetch` (Cache Storage
 * first). The learner's program cannot reach any of this anyway: it is a WASI executable whose
 * only imports are stdin, stdout, stderr, the clock and random numbers.
 */

export type CppRequest =
  | { readonly id: number; readonly op: 'run'; readonly files: ReadonlyArray<SourceFile>; readonly inputs: ReadonlyArray<string> }
  /** Run an already-compiled program, from input `start` on (used after a time-limit restart). */
  | { readonly id: number; readonly op: 'exec'; readonly wasm: Uint8Array; readonly inputs: ReadonlyArray<string>; readonly start: number };

export type CppResponse =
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

const ASSETS: ReadonlyArray<ToolchainAsset> = [
  // A production build serves these two in parts (each over Cloudflare Pages' 25 MiB limit); the dev server serves them whole.
  { name: 'llvm.core.wasm', url: coreUrl, parts: !import.meta.env.DEV },
  { name: 'llvm.core2.wasm', url: core2Url },
  { name: 'llvm.core3.wasm', url: core3Url },
  { name: 'llvm.core4.wasm', url: core4Url },
  { name: 'llvm-resources.tar', url: resourcesUrl, parts: !import.meta.env.DEV },
];

const stats: FetchStats = { hits: 0, misses: 0 };
const realFetch = scope.fetch.bind(scope);
const realCaches = typeof scope.caches === 'object' && scope.caches !== null ? (scope.caches as CacheStorage) : null;
const toolchainFetch = makeToolchainFetch({ assets: ASSETS, base: scope.location.href, realFetch, caches: realCaches, stats });

// Must happen before @yowasp/clang is imported: its bundle reads `globalThis.fetch` once, when it loads.
for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches']) {
  try {
    Object.defineProperty(scope, name, {
      configurable: false,
      get() {
        if (name === 'fetch') return toolchainFetch;
        throw new Error(`${name} is switched off in the C++ worker: it runs without network or storage access.`);
      },
    });
  } catch {
    // A property the platform will not let us redefine stays as it is; nothing claims otherwise.
  }
}

type Core = typeof import('./cppCore.js');
let corePromise: Promise<Core> | null = null;
const loadCore = () => (corePromise ??= import('./cppCore.js'));

function post(msg: CppResponse, transfer: Transferable[] = []) {
  scope.postMessage(msg, transfer);
}

async function execAll(id: number, core: Core, module: WebAssembly.Module, inputs: ReadonlyArray<string>, start: number, again: boolean) {
  for (let i = start; i < inputs.length; i++) {
    post({ id, type: 'progress', progress: { phase: 'running', done: i, total: inputs.length } });
    post({ id, type: 'run-start', index: i });
    const input = inputs[i] ?? '';
    const run = () => core.runProgram(module, input);
    const outcome = readTyped(input) === null ? run() : settleTyped(await tape.during(again || i > start, run));
    post({ id, type: 'run-done', index: i, outcome });
  }
  post({ id, type: 'progress', progress: { phase: 'running', done: inputs.length, total: inputs.length } });
  post({ id, type: 'done' });
}

function reasonOf(err: unknown): string {
  const text = err instanceof Error ? err.message : String(err);
  return `The C++ toolchain could not be used: ${text}`;
}

scope.onmessage = async (e: MessageEvent<CppRequest>) => {
  const req = e.data;
  try {
    const core = await loadCore();
    if (req.op === 'exec') {
      const module = await WebAssembly.compile(req.wasm as Uint8Array<ArrayBuffer>);
      await execAll(req.id, core, module, req.inputs, req.start, true);
      return;
    }

    let lastPost = 0;
    await core.loadToolchain(({ loadedBytes, totalBytes }) => {
      const now = performance.now();
      const finished = totalBytes !== null && loadedBytes >= totalBytes;
      if (!finished && now - lastPost < 100) return;
      lastPost = now;
      post({
        id: req.id,
        type: 'progress',
        progress: { phase: 'downloading', loadedBytes, totalBytes, fromCache: stats.hits > 0 && stats.misses === 0 },
      });
    });

    post({ id: req.id, type: 'progress', progress: { phase: 'compiling' } });
    const c = await core.compileCpp(req.files);
    if (!c.ok) {
      post({ id: req.id, type: 'compiled', ok: false, messages: c.messages, compileMs: c.compileMs });
      return;
    }
    const module = await WebAssembly.compile(c.wasm as Uint8Array<ArrayBuffer>);
    const copy = c.wasm.slice();
    post({ id: req.id, type: 'compiled', ok: true, messages: c.messages, compileMs: c.compileMs, wasm: copy }, [copy.buffer]);
    await execAll(req.id, core, module, req.inputs, 0, false);
  } catch (err) {
    post({ id: req.id, type: 'unavailable', reason: reasonOf(err) });
  }
};
