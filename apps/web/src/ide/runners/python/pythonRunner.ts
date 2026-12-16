import type { CompilerMessage, LanguageRunner, ProgramResult, RunOutcome, RunnerProgress, SourceFile } from '../types.js';
import type { PythonRequest, PythonResponse } from './python.worker.js';

/**
 * The page's side of the Python runner (CPython 3.14 via Pyodide): owns the worker, enforces the
 * per-run time limit, and turns the worker's messages into one `ProgramResult`. Same protocol and
 * behaviour as the C++ and Java runners.
 *
 * Input. Each input text is the program's standard input (`input()`, `sys.stdin`) and also
 * `sys.argv[1]`, so a harness written either way reads it.
 *
 * Time limit. A run is a synchronous call into WebAssembly inside the worker, so the only way to stop
 * one is to terminate the worker. When a run passes `timeoutMs` the worker is terminated, that run is
 * reported `timedOut: true` (anything it printed is lost with the worker), and if inputs remain a
 * fresh worker loads Python again (from Cache Storage) and runs them. The next `run()` also starts
 * from a fresh worker.
 */

export const PYTHON_LIMITS: ReadonlyArray<string> = [
  // Measured 2026-12-08, one Windows laptop, headless Chromium (Playwright), scratch static server
  // (vite preview, no compression): the four files are 13,512,778 bytes as served (pyodide@314.0.8's
  // own, byte-identical); gzip -9 of them is 6,331,413 bytes. 0 requests for them on the next visit.
  'This is real CPython 3.14 (Pyodide 314.0.8) running in your browser. The first Python run downloads it, about 13.5 MB (less if your host compresses it); it is kept in this browser afterwards.',
  // Same measurement: first page use 2.0-2.6 s (download from localhost + start), a fresh page from
  // Cache Storage 2.0 s, a run of a small program 0.1-3 ms, sum(range(10**6)) 70-80 ms.
  'Starting Python takes a few seconds the first time on a page (and again after a run is stopped at the time limit). Checking and running a small program then takes milliseconds.',
  'Only the standard library is available: no pip, and no packages from the internet (numpy, requests and the like will not import). Your program has no network access.',
  'Your input arrives as standard input (input(), sys.stdin) and also as sys.argv[1].',
  'Files must be named like modules (letters, digits, _ then .py), in one folder, with main.py as the file that runs when there is more than one. A file may not take the name of a standard-library module.',
  'The recursion limit is CPython\'s default, 1000 (sys.setrecursionlimit can raise it for one run).',
  'Output beyond 1 MiB per stream is dropped. A run that passes the time limit is stopped and what it printed is lost.',
];

type Pending = {
  readonly id: number;
  readonly files: ReadonlyArray<SourceFile>;
  readonly inputs: ReadonlyArray<string>;
  readonly timeoutMs: number;
  readonly onProgress: ((p: RunnerProgress) => void) | undefined;
  readonly resolve: (r: ProgramResult) => void;
  readonly outcomes: RunOutcome[];
  compileMs: number;
  messages: ReadonlyArray<CompilerMessage>;
  timer: ReturnType<typeof setTimeout> | null;
  runStartedAt: number;
};

export interface PythonRunnerOptions {
  /** For tests; the default starts `python.worker.ts` as a module worker. */
  readonly createWorker?: () => Worker;
}

function defaultWorker(): Worker {
  return new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module', name: 'odyssey-python' });
}

export function createPythonRunner(options: PythonRunnerOptions = {}): LanguageRunner {
  const createWorker = options.createWorker ?? defaultWorker;
  let worker: Worker | null = null;
  let pending: Pending | null = null;
  let nextId = 1;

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
    w.onmessage = (e: MessageEvent<PythonResponse>) => {
      if (w === worker) onMessage(e.data);
    };
    w.onerror = (e: ErrorEvent) => {
      if (w !== worker) return;
      e.preventDefault?.();
      kill();
      const p = pending;
      if (p !== null) finish(p, { kind: 'unavailable', reason: `The Python worker failed to start: ${e.message || 'unknown error'}.` });
    };
    worker = w;
    return w;
  };

  const send = (req: PythonRequest) => (worker ?? spawn()).postMessage(req);

  const onTimeout = (p: Pending, index: number) => {
    if (pending !== p) return;
    p.timer = null;
    kill();
    const ms = Math.round(performance.now() - p.runStartedAt);
    p.outcomes[index] = { stdout: '', stderr: '', exitCode: null, ms, timedOut: true, fault: null };
    const next = index + 1;
    if (next < p.inputs.length) {
      send({ id: p.id, op: 'exec', files: p.files, inputs: p.inputs, start: next });
    } else {
      p.onProgress?.({ phase: 'running', done: p.inputs.length, total: p.inputs.length });
      finish(p, { kind: 'ran', messages: p.messages, compileMs: p.compileMs, runs: p.outcomes });
    }
  };

  const onMessage = (m: PythonResponse) => {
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

  // A run that ended at the time limit leaves no worker; one that did not keeps its loaded Python.
  return {
    language: 'python',
    limits: PYTHON_LIMITS,
    run(files: ReadonlyArray<SourceFile>, inputs: ReadonlyArray<string>, opts): Promise<ProgramResult> {
      if (typeof WebAssembly !== 'object' || typeof Worker !== 'function') {
        return Promise.resolve({ kind: 'unavailable', reason: 'This browser cannot run Python here: it lacks WebAssembly or Web Workers.' });
      }
      if (pending !== null) {
        // One program at a time. The older run is stopped, with its worker.
        kill();
        finish(pending, { kind: 'unavailable', reason: 'Stopped: a newer run replaced this one.' });
      }
      return new Promise<ProgramResult>((resolve) => {
        const p: Pending = {
          id: nextId++,
          files: files.map((f) => ({ name: f.name, content: f.content })),
          inputs: [...inputs],
          timeoutMs: Math.max(1, opts.timeoutMs),
          onProgress: opts.onProgress,
          resolve,
          outcomes: [],
          compileMs: 0,
          messages: [],
          timer: null,
          runStartedAt: 0,
        };
        pending = p;
        send(opts.again === true ? { id: p.id, op: 'exec', files: p.files, inputs: p.inputs, start: 0 } : { id: p.id, op: 'run', files: p.files, inputs: p.inputs });
      });
    },
    cancel(): void {
      kill();
      const p = pending;
      if (p !== null) finish(p, { kind: 'unavailable', reason: 'Stopped.' });
    },
  };
}

