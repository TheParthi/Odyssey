/// <reference lib="webworker" />

/**
 * Runs the learner's JavaScript, off the main thread.
 *
 * **What this is and is not.** The code really runs — in this browser's own JavaScript engine,
 * in a dedicated worker. It is *not* a security sandbox: a worker shares the origin, and the
 * guards below only make accidents loud (a stray `fetch`, an `importScripts`). The protection
 * that matters is that the main thread can terminate this worker at any time, which is how an
 * infinite loop is stopped without freezing the page. The learner is running their own code
 * in their own browser; there is no server and nothing of anyone else's to reach.
 */

interface Request {
  readonly id: number;
  readonly code: string;
  readonly cases: ReadonlyArray<unknown>;
}

type CaseResult =
  | { readonly ok: true; readonly value: unknown; readonly logs: string[] }
  | { readonly ok: false; readonly error: string; readonly logs: string[] };

const scope = self as unknown as DedicatedWorkerGlobalScope & Record<string, unknown>;
for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB']) {
  try {
    Object.defineProperty(scope, name, {
      configurable: false,
      get() {
        throw new Error(`${name} is switched off in the playground: your code runs without network or storage access.`);
      },
    });
  } catch {
    // A property the platform will not let us redefine stays as it is; nothing claims otherwise.
  }
}

scope.onmessage = (e: MessageEvent<Request>) => {
  const { id, code, cases } = e.data;
  let solve: (input: unknown) => unknown;
  try {
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const made: unknown = new Function(`"use strict";\n${code}\n;return typeof solve === 'function' ? solve : undefined;`)();
    if (typeof made !== 'function') {
      scope.postMessage({ id, compileError: 'There is no function named solve. Keep the line `function solve(...) {` and write your answer inside it.' });
      return;
    }
    solve = made as (input: unknown) => unknown;
  } catch (err) {
    scope.postMessage({ id, compileError: describe(err) });
    return;
  }
  const results: CaseResult[] = [];
  for (const input of cases) {
    const logs: string[] = [];
    const original = console.log;
    console.log = (...args: unknown[]) => {
      if (logs.length < 200) logs.push(args.map((a) => (typeof a === 'string' ? a : safeJson(a))).join(' '));
    };
    try {
      const value = solve(structuredClone(input));
      results.push({ ok: true, value: structuredClone(value), logs });
    } catch (err) {
      results.push({ ok: false, error: describe(err), logs });
    } finally {
      console.log = original;
    }
  }
  scope.postMessage({ id, results });
};

function describe(err: unknown): string {
  if (err instanceof Error) return `${err.name}: ${err.message}`;
  return String(err);
}

function safeJson(v: unknown): string {
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}
