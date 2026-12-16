import type { CompilerMessage, LanguageRunner, ProgramResult, RunOutcome, RunnerProgress, SourceFile } from '../types.js';
import type { CppRequest, CppResponse } from './cpp.worker.js';

/**
 * The page's side of the C++ runner: owns the worker, enforces the per-run time limit, and turns
 * the worker's messages into one `ProgramResult`.
 *
 * Time limit. A run is synchronous WebAssembly inside the worker, so the only way to stop one is
 * to terminate the worker. When a run passes `timeoutMs` the worker is terminated, that run is
 * reported `timedOut: true` (anything it printed is lost with the worker), and if inputs remain a
 * fresh worker runs them from the program already compiled — the compiler is not needed again for
 * that. The next `run()` then loads the toolchain into the fresh worker, from Cache Storage.
 */

export const CPP_LIMITS: ReadonlyArray<string> = [
  // Measured 2026-12-08 on one Windows laptop, headless Chromium, Vite preview server (gzip): 27.0 MB
  // transferred; then 0 bytes on the next visit (served from Cache Storage).
  'The first C++ run downloads the compiler: about 27 MB compressed (104 MB unpacked). It is kept in this browser afterwards, so later visits load it from disk in under a second.',
  // Same measurement: first compile in a fresh page 10.7–17.5 s; later <bits/stdc++.h> 6.9–8.2 s,
  // <iostream> 4.6–5.3 s, <cstdio> only 0.13–0.3 s; each run 1–15 ms.
  'Compiling takes about 5–8 seconds on a typical laptop (most of it is reading the standard headers; <bits/stdc++.h> is the slowest), and the first compile after opening the page can take 10–18 seconds. Running the result takes milliseconds.',
  'C++20 with the standard library (libc++, Clang 22), compiled with -O2.',
  'No exceptions: `try` and `throw` will not compile. Errors that would throw (such as vector::at out of range) stop the program instead.',
  "`#include <bits/stdc++.h>` works: Odyssey provides its own version of GCC's header.",
  'No threads, files, signals or setjmp. Very deep recursion (tens of thousands of calls) can hit the browser\'s stack limit and stop the program.',
  'Output beyond 1 MiB per stream is dropped. A run that passes the time limit is stopped and what it printed is lost.',
];

type Pending = {
  readonly id: number;
  readonly inputs: ReadonlyArray<string>;
  readonly timeoutMs: number;
  readonly onProgress: ((p: RunnerProgress) => void) | undefined;
  readonly resolve: (r: ProgramResult) => void;
  readonly outcomes: RunOutcome[];
  compileMs: number;
  messages: ReadonlyArray<CompilerMessage>;
  wasm: Uint8Array | null;
  timer: ReturnType<typeof setTimeout> | null;
  runStartedAt: number;
};

export interface CppRunnerOptions {
  /** For tests; the default starts `cpp.worker.ts` as a module worker. */
  readonly createWorker?: () => Worker;
}

function defaultWorker(): Worker {
  return new Worker(new URL('./cpp.worker.ts', import.meta.url), { type: 'module', name: 'odyssey-cpp' });
}

export function createCppRunner(options: CppRunnerOptions = {}): LanguageRunner {
  const createWorker = options.createWorker ?? defaultWorker;
  let worker: Worker | null = null;
  let pending: Pending | null = null;
  let nextId = 1;
  /** The last program compiled, for a run `again`. */
  let compiled: Pick<Pending, 'wasm' | 'messages' | 'compileMs'> | null = null;

  const finish = (p: Pending, result: ProgramResult) => {
    if (p.timer !== null) clearTimeout(p.timer);
    p.timer = null;
    if (pending === p) pending = null;
    p.resolve(result);
  };

  const kill = () => {
    worker?.terminate();
    worker = null;
  };

  const spawn = (): Worker => {
    const w = createWorker();
    w.onmessage = (e: MessageEvent<CppResponse>) => {
      if (w === worker) onMessage(e.data);
    };
    w.onerror = (e: ErrorEvent) => {
      if (w !== worker) return;
      e.preventDefault?.();
      kill();
      const p = pending;
      if (p !== null) finish(p, { kind: 'unavailable', reason: `The C++ worker failed to start: ${e.message || 'unknown error'}.` });
    };
    worker = w;
    return w;
  };

  const send = (req: CppRequest, transfer: Transferable[] = []) => (worker ?? spawn()).postMessage(req, transfer);

  const onTimeout = (p: Pending, index: number) => {
    if (pending !== p) return;
    p.timer = null;
    kill();
    const ms = Math.round(performance.now() - p.runStartedAt);
    p.outcomes[index] = { stdout: '', stderr: '', exitCode: null, ms, timedOut: true, fault: null };
    const next = index + 1;
    if (next < p.inputs.length && p.wasm !== null) {
      const copy = p.wasm.slice();
      send({ id: p.id, op: 'exec', wasm: copy, inputs: p.inputs, start: next }, [copy.buffer]);
    } else {
      p.onProgress?.({ phase: 'running', done: p.inputs.length, total: p.inputs.length });
      finish(p, { kind: 'ran', messages: p.messages, compileMs: p.compileMs, runs: p.outcomes });
    }
  };

  const onMessage = (m: CppResponse) => {
    const p = pending;
    if (p === null || m.id !== p.id) return;
    switch (m.type) {
      case 'progress':
        p.onProgress?.(m.progress);
        return;
      case 'compiled':
        if (!m.ok) {
          finish(p, { kind: 'compile-error', messages: m.messages, compileMs: m.compileMs });
          return;
        }
        p.messages = m.messages;
        p.compileMs = m.compileMs;
        p.wasm = m.wasm;
        compiled = { wasm: m.wasm, messages: m.messages, compileMs: m.compileMs };
        return;
      case 'run-start':
        p.runStartedAt = performance.now();
        if (p.timer !== null) clearTimeout(p.timer);
        p.timer = setTimeout(() => onTimeout(p, m.index), p.timeoutMs);
        return;
      case 'run-done':
        if (p.timer !== null) clearTimeout(p.timer);
        p.timer = null;
        p.outcomes[m.index] = m.outcome;
        return;
      case 'done':
        finish(p, { kind: 'ran', messages: p.messages, compileMs: p.compileMs, runs: p.outcomes });
        return;
      case 'unavailable':
        finish(p, { kind: 'unavailable', reason: m.reason });
        return;
    }
  };

  return {
    language: 'cpp',
    limits: CPP_LIMITS,
    run(files: ReadonlyArray<SourceFile>, inputs: ReadonlyArray<string>, opts): Promise<ProgramResult> {
      if (typeof WebAssembly !== 'object' || typeof Worker !== 'function') {
        return Promise.resolve({ kind: 'unavailable', reason: 'This browser cannot run C++ here: it lacks WebAssembly or Web Workers.' });
      }
      if (pending !== null) {
        // One program at a time. The older run is stopped, with its worker.
        kill();
        finish(pending, { kind: 'unavailable', reason: 'Stopped: a newer run replaced this one.' });
      }
      return new Promise<ProgramResult>((resolve) => {
        const p: Pending = {
          id: nextId++,
          inputs: [...inputs],
          timeoutMs: Math.max(1, opts.timeoutMs),
          onProgress: opts.onProgress,
          resolve,
          outcomes: [],
          compileMs: 0,
          messages: [],
          wasm: null,
          timer: null,
          runStartedAt: 0,
        };
        pending = p;
        if (opts.again === true && compiled !== null && compiled.wasm !== null) {
          Object.assign(p, compiled);
          const copy = compiled.wasm.slice();
          send({ id: p.id, op: 'exec', wasm: copy, inputs: p.inputs, start: 0 }, [copy.buffer]);
          return;
        }
        compiled = null;
        send({ id: p.id, op: 'run', files: files.map((f) => ({ name: f.name, content: f.content })), inputs: p.inputs });
      });
    },
    cancel(): void {
      kill();
      const p = pending;
      if (p !== null) finish(p, { kind: 'unavailable', reason: 'Stopped.' });
    },
  };
}
