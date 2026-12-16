import type { CompilerMessage, LanguageRunner, ProgramResult, RunOutcome, RunnerProgress, SourceFile } from '../types.js';
import type { JavaRequest, JavaResponse } from './java.worker.js';

/**
 * The page's side of the Java runner ("Java (TeaVM subset)"): owns the worker, enforces the per-run
 * time limit, and turns the worker's messages into one `ProgramResult`. Same protocol and behaviour
 * as the C++ runner (cppRunner.ts).
 *
 * Input. TeaVM gives a program no standard input, so each input text is passed as `args[0]`;
 * Odyssey's DSA and LLD harnesses read it from there (`In.open(args)`).
 *
 * Time limit. A run is a synchronous call into WebAssembly inside the worker, so the only way to stop
 * one is to terminate the worker. When a run passes `timeoutMs` the worker is terminated, that run is
 * reported `timedOut: true` (anything it printed is lost with the worker), and if inputs remain a
 * fresh worker runs them from the program already compiled. The next `run()` then loads the compiler
 * into the fresh worker, from Cache Storage.
 */

export const JAVA_LIMITS: ReadonlyArray<string> = [
  // Measured 2026-12-08, one Windows laptop, headless Chromium 159, scratch static server (no
  // compression): 7,528,148 bytes on first use; 0 toolchain requests on the next visit (Cache Storage).
  'This is Java (TeaVM subset): a Java compiler that runs in your browser, not a full JVM. The first Java run downloads it, about 7.5 MB; it is kept in this browser afterwards.',
  // Same measurement: compile (javac + WebAssembly generation) 0.17–0.6 s for small programs and
  // DSA harness programs, 1.0–1.6 s for the first compile on a page or one using String.format;
  // each run 0–3 ms.
  'Compiling takes well under a second for a typical program (up to about 2 seconds the first time on a page). Running takes milliseconds.',
  'There is no standard input: Scanner and System.in do not work. Odyssey hands your program its input for you (in args[0]); the problem\'s starter code already reads it.',
  'Every file must be in the default package (no `package` line).',
  'Most of java.lang and java.util work (collections, streams, records, StringBuilder, String.format and printf). Some library classes and methods are missing; the compiler says which when you use one.',
  'Exceptions work, including NullPointerException and index errors, but their messages are shorter than the JVM\'s (often none). Very deep recursion stops the program, and StackOverflowError cannot be caught.',
  'Needs a browser with WebAssembly GC and exception handling: tested in Chromium (Chrome/Edge) only.',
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

export interface JavaRunnerOptions {
  /** For tests; the default starts `java.worker.ts` as a module worker. */
  readonly createWorker?: () => Worker;
  /**
   * Absolute URL of the folder holding TeaVM javac's files, ending in '/'. The default is the app's own
   * `toolchains/teavm-javac/` under Vite's base (`import.meta.env.BASE_URL`), resolved against the page.
   */
  readonly toolchainBase?: string;
  /** For tests; the default is `browserSupportsJava`. */
  readonly supported?: () => boolean;
}

function defaultWorker(): Worker {
  return new Worker(new URL('./java.worker.ts', import.meta.url), { type: 'module', name: 'odyssey-java' });
}

/** Where this build serves the toolchain: `<base>toolchains/teavm-javac/`, for '/', '/sub/' and './' bases alike. */
export function defaultToolchainBase(): string {
  const base = import.meta.env.BASE_URL;
  const page = typeof document === 'object' ? document.baseURI : String(globalThis.location?.href ?? 'http://localhost/');
  return new URL(`${base.endsWith('/') ? base : `${base}/`}toolchains/teavm-javac/`, page).href;
}

/** The message shown instead of running when the browser lacks what TeaVM's output needs. */
export const JAVA_BROWSER_UNSUPPORTED = 'Java here needs a browser with WebAssembly GC and exception handling (a current Chrome or Edge); this browser does not have them.';

// Smallest modules using each feature: a GC struct type, and an exception-handling tag.
const GC_PROBE = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 3, 1, 0x5f, 0]);
const EH_PROBE = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 0x60, 0, 0, 13, 3, 1, 0, 0]);

/** Whether this browser can validate WASM GC and exception-handling modules. Checked before any download. */
export function browserSupportsJava(): boolean {
  try {
    return typeof WebAssembly === 'object' && WebAssembly.validate(GC_PROBE) && WebAssembly.validate(EH_PROBE);
  } catch {
    return false;
  }
}

export function createJavaRunner(options: JavaRunnerOptions = {}): LanguageRunner {
  const createWorker = options.createWorker ?? defaultWorker;
  let toolchainBase = options.toolchainBase ?? null;
  const baseUrl = () => (toolchainBase ??= defaultToolchainBase());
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
    w.onmessage = (e: MessageEvent<JavaResponse>) => {
      if (w === worker) onMessage(e.data);
    };
    w.onerror = (e: ErrorEvent) => {
      if (w !== worker) return;
      e.preventDefault?.();
      kill();
      const p = pending;
      if (p !== null) finish(p, { kind: 'unavailable', reason: `The Java worker failed to start: ${e.message || 'unknown error'}.` });
    };
    worker = w;
    return w;
  };

  const send = (req: JavaRequest, transfer: Transferable[] = []) => (worker ?? spawn()).postMessage(req, transfer);

  const onTimeout = (p: Pending, index: number) => {
    if (pending !== p) return;
    p.timer = null;
    kill();
    const ms = Math.round(performance.now() - p.runStartedAt);
    p.outcomes[index] = { stdout: '', stderr: '', exitCode: null, ms, timedOut: true, fault: null };
    const next = index + 1;
    if (next < p.inputs.length && p.wasm !== null) {
      const copy = p.wasm.slice();
      send({ id: p.id, op: 'exec', toolchainBase: baseUrl(), wasm: copy, inputs: p.inputs, start: next }, [copy.buffer]);
    } else {
      p.onProgress?.({ phase: 'running', done: p.inputs.length, total: p.inputs.length });
      finish(p, { kind: 'ran', messages: p.messages, compileMs: p.compileMs, runs: p.outcomes });
    }
  };

  const onMessage = (m: JavaResponse) => {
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
    language: 'java',
    limits: JAVA_LIMITS,
    run(files: ReadonlyArray<SourceFile>, inputs: ReadonlyArray<string>, opts): Promise<ProgramResult> {
      if (typeof WebAssembly !== 'object' || typeof Worker !== 'function') {
        return Promise.resolve({ kind: 'unavailable', reason: 'This browser cannot run Java here: it lacks WebAssembly or Web Workers.' });
      }
      if (!(options.supported ?? browserSupportsJava)()) return Promise.resolve({ kind: 'unavailable', reason: JAVA_BROWSER_UNSUPPORTED });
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
          send({ id: p.id, op: 'exec', toolchainBase: baseUrl(), wasm: copy, inputs: p.inputs, start: 0 }, [copy.buffer]);
          return;
        }
        compiled = null;
        send({ id: p.id, op: 'run', toolchainBase: baseUrl(), files: files.map((f) => ({ name: f.name, content: f.content })), inputs: p.inputs });
      });
    },
    cancel(): void {
      kill();
      const p = pending;
      if (p !== null) finish(p, { kind: 'unavailable', reason: 'Stopped.' });
    },
  };
}
