import { captureSource } from '@odyssey/engine-lld/js';
import type { RunCall, RunEdge, RunResult } from '@odyssey/engine-lld';
import { BudgetExceeded, createRuntime, extractClasses, instrumentCount, observeGraph } from '@odyssey/learner-js';
// The judge's own equality, from its module: the package index also loads the whole problem bank,
// which this worker does not need.
import { sameValue } from '../../../../../../../packages/engine-lld/src/judge.js';

/**
 * Runs the learner's JavaScript LLD program on scenario scripts. Called inside `lld.worker.ts` (and
 * in-process by the unit tests, with the same code): nothing here is simulated.
 *
 * - The judged run: the program is counted with learner-js's step counter (one step per loop
 *   iteration and function call), compiled afresh for every script, as a compiled program is
 *   started afresh for every script, and `simulate(structuredClone(script))` is called. A program
 *   that passes the step budget is stopped and reported as such, never as a short output.
 * - One extra, separate run (engine-lld's `captureSource`) watches which of the learner's objects
 *   were made and which called which. Its findings are kept only when its outputs equal the judged
 *   run's on every script; otherwise watching changed the program, and nothing it saw is shown.
 */

export const STEP_BUDGET = 5_000_000;
/** Lines of the learner's own console output kept per script. */
export const PRINT_LIMIT = 200;

export type ScriptRun = RunResult & { readonly printed: ReadonlyArray<string> };

export type Observation =
  | {
      readonly status: 'shown';
      readonly edges: ReadonlyArray<RunEdge>;
      readonly calls: ReadonlyArray<RunCall>;
      /** False when the object walk stopped at its limit before visiting everything. */
      readonly complete: boolean;
      /** Classes the watching run could not wrap (declared with const, say). */
      readonly skipped: ReadonlyArray<string>;
    }
  | { readonly status: 'not-shown'; readonly reason: string };

export type JsJob =
  | { readonly kind: 'compile-error'; readonly message: string; readonly line: number | null }
  | { readonly kind: 'ran'; readonly runs: ReadonlyArray<ScriptRun>; readonly observation: Observation };

const HEAD = '"use strict";\n';

/** The first frame inside code made by `new Function`: Chromium/V8 and Firefox formats. */
function rawLine(e: unknown): number | null {
  const stack = e instanceof Error && typeof e.stack === 'string' ? e.stack : '';
  const m = /<anonymous>:(\d+):\d+/.exec(stack) ?? /> Function:(\d+):\d+/.exec(stack);
  return m === null ? null : Number(m[1]);
}

/** Where line 1 of the learner's code lands in a `new Function` stack, measured once, not assumed. */
let base: number | null | undefined;
function lineBase(): number | null {
  if (base !== undefined) return base;
  try {
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    (new Function('__ody_probe', `${HEAD}throw new Error('probe');`) as (x: unknown) => void)(0);
    base = null;
  } catch (e) {
    const l = rawLine(e);
    base = l === null ? null : l - 1;
  }
  return base;
}

/** The learner's line for an error thrown in their code, when the stack says so. */
function learnerLine(e: unknown): number | undefined {
  const l = rawLine(e);
  const b = lineBase();
  if (l === null || b === null) return undefined;
  const line = l - b;
  return line >= 1 ? line : undefined;
}

function message(e: unknown): string {
  if (e instanceof Error) return e.name === 'Error' ? e.message : `${e.name}: ${e.message}`;
  return String(e);
}

function text(v: unknown): string {
  if (typeof v === 'string') return v;
  try {
    return JSON.stringify(v) ?? String(v);
  } catch {
    return String(v);
  }
}

/** Runs `fn` with the console captured into `into` (at most PRINT_LIMIT lines). */
function withConsole<T>(into: string[] | null, fn: () => T): T {
  const c = console as unknown as Record<string, unknown>;
  const names = ['log', 'info', 'warn', 'error', 'debug'];
  const saved = names.map((n) => c[n]);
  for (const n of names) {
    c[n] = (...args: unknown[]) => {
      if (into !== null && into.length < PRINT_LIMIT) into.push(args.map(text).join(' '));
    };
  }
  try {
    return fn();
  } finally {
    names.forEach((n, i) => {
      c[n] = saved[i];
    });
  }
}

type Made = { readonly ok: true; readonly simulate: (s: unknown) => unknown; readonly extra: unknown } | { readonly ok: false; readonly message: string; readonly line: number | null };

/** Compiles `code` with these hook parameters and returns its `simulate` (and an extra binding). */
function make(code: string, hooks: Readonly<Record<string, unknown>>, extra: string | null, printed: string[] | null): Made {
  const names = Object.keys(hooks);
  try {
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const factory = new Function(...names, `${HEAD}${code}\n;return [typeof simulate === 'function' ? simulate : undefined, ${extra ?? 'undefined'}];`) as (...h: unknown[]) => [unknown, unknown];
    const [simulate, x] = withConsole(printed, () => factory(...names.map((k) => hooks[k])));
    if (typeof simulate !== 'function') return { ok: false, message: 'There is no function named simulate. Keep `function simulate(script) {` in simulation.js and write your design around it.', line: null };
    return { ok: true, simulate: simulate as (s: unknown) => unknown, extra: x };
  } catch (e) {
    return { ok: false, message: message(e), line: learnerLine(e) ?? null };
  }
}

/** Copies a value out as plain data, or says why it cannot be. */
function plain(v: unknown): { ok: true; value: unknown } | { ok: false; error: string } {
  try {
    return { ok: true, value: structuredClone(v) };
  } catch (e) {
    return { ok: false, error: `simulate returned a value that is not plain data, so it cannot be compared (${message(e)}). Return an array of strings.` };
  }
}

function judgedRun(code: string, script: unknown, countBudget: number): ScriptRun | { compileError: string; line: number | null } {
  const printed: string[] = [];
  const rt = createRuntime({ countBudget });
  const made = make(code, rt.hooks, null, printed);
  if (!made.ok) return { compileError: made.message, line: made.line };
  try {
    const out = withConsole(printed, () => made.simulate(structuredClone(script)));
    const p = plain(out);
    return p.ok ? { ok: true, output: p.value, printed } : { ok: false, error: p.error, printed };
  } catch (e) {
    if (e instanceof BudgetExceeded) return { ok: false, error: `Stopped after ${countBudget.toLocaleString('en')} counted steps (one per loop iteration and function call): look for a loop that never ends.`, budget: true, printed };
    const line = learnerLine(e);
    return { ok: false, error: message(e), ...(line === undefined ? {} : { line }), printed };
  }
}

const sameRun = (a: RunResult, b: RunResult): boolean => (a.ok && b.ok ? sameValue(a.output, b.output) : !a.ok && !b.ok ? a.error === b.error : false);

function observe(source: string, scripts: ReadonlyArray<unknown>, judged: ReadonlyArray<ScriptRun>): Observation {
  if (judged.some((r) => !r.ok && r.budget === true)) return { status: 'not-shown', reason: 'A scenario was stopped by the step budget, so the extra watching run was not made.' };
  const ex = extractClasses(source);
  if (!ex.ok) return { status: 'not-shown', reason: `Your classes could not be read: ${ex.message}` };
  const names = ex.classes.map((c) => c.name);
  if (names.length === 0) return { status: 'not-shown', reason: 'Your code declares no classes, so there are no objects to watch.' };
  const cap = captureSource(source, names);
  const made: unknown[] = [];
  const calls = new Map<string, RunCall>();
  const skipped = new Set<string>();
  for (let i = 0; i < scripts.length; i++) {
    const m = make(cap, {}, '__odysseyInstances', null);
    if (!m.ok) return { status: 'not-shown', reason: `The watching run did not start (${m.message}), so no run edges or calls are shown.` };
    let r: RunResult;
    try {
      const out = withConsole(null, () => m.simulate(structuredClone(scripts[i])));
      const p = plain(out);
      r = p.ok ? { ok: true, output: p.value } : { ok: false, error: p.error };
    } catch (e) {
      r = { ok: false, error: message(e) };
    }
    const j = judged[i];
    if (j === undefined || !sameRun(r, j)) {
      return { status: 'not-shown', reason: `The watching run's result for scenario ${String(i + 1)} differed from the judged run's, so watching changed what your code did. No run edges or calls are shown.` };
    }
    const seen = (m.extra as () => { made: unknown[]; skipped: string[]; calls: RunCall[] })();
    made.push(...seen.made);
    for (const s of seen.skipped) skipped.add(s);
    for (const c of seen.calls) {
      const key = `${c.from}|${c.to}|${c.method}`;
      const had = calls.get(key);
      calls.set(key, { ...c, count: (had?.count ?? 0) + c.count });
    }
  }
  const g = observeGraph(made, new Set(names));
  return { status: 'shown', edges: g.edges, calls: [...calls.values()], complete: g.complete, skipped: [...skipped].sort() };
}

/** Runs every script through the learner's program, then (if all finished) the watching run. */
export function runJs(source: string, scripts: ReadonlyArray<unknown>, countBudget: number = STEP_BUDGET): JsJob {
  const inst = instrumentCount(source);
  if (!inst.ok) return { kind: 'compile-error', message: inst.message, line: inst.line };
  const runs: ScriptRun[] = [];
  for (const s of scripts) {
    const r = judgedRun(inst.code, s, countBudget);
    if ('compileError' in r) return { kind: 'compile-error', message: r.compileError, line: r.line };
    runs.push(r);
  }
  return { kind: 'ran', runs, observation: observe(source, scripts, runs) };
}
