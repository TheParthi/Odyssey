import { COUNT_HOOK } from './count.js';
import { HeapRecorder, type HeapSnapshot } from './heap.js';
import { ENTER_HOOK, LEAVE_HOOK, STEP_HOOK } from './trace.js';

/**
 * The hooks instrumented code calls, and the record they keep.
 *
 * A snapshot is taken when the step happens and frozen, so stepping backwards shows the state
 * that existed at that step, not the state the learner's arrays are in now (the same guarantee
 * the DSA engine's `Tracer` gives the reference traces).
 */

/** A value as the step player shows it: plain data, cut at stated limits, never a live object. */
export type Shown =
  | { readonly kind: 'primitive'; readonly text: string }
  | { readonly kind: 'array'; readonly items: ReadonlyArray<Shown>; readonly more: number }
  | { readonly kind: 'object'; readonly className: string | null; readonly entries: ReadonlyArray<readonly [string, Shown]>; readonly more: number }
  | { readonly kind: 'seen'; readonly text: string };

export const SHOW_LIMITS = { depth: 4, items: 50 } as const;

export interface LearnerStep {
  readonly index: number;
  readonly line: number;
  readonly vars: ReadonlyArray<readonly [string, Shown]>;
  /** Linked-list and tree nodes at this step; absent until the program has held one. */
  readonly heap?: HeapSnapshot;
  /** The learner's live function calls, outermost first; only the innermost `FRAMES_SHOWN` are kept. */
  readonly frames?: ReadonlyArray<LearnerFrame>;
  /** How many calls are live, including any not kept in `frames`. */
  readonly depth?: number;
}

/** One live call: the function and the arguments it was called with (as they were on entry). */
export interface LearnerFrame {
  readonly fn: string;
  readonly args: ReadonlyArray<readonly [string, Shown]>;
}

export const FRAMES_SHOWN = 20;

export class BudgetExceeded extends Error {
  constructor(readonly what: 'steps' | 'trace', readonly budget: number) {
    super(what === 'steps' ? `stopped after ${String(budget)} counted steps` : `stopped after recording ${String(budget)} steps`);
    this.name = 'BudgetExceeded';
  }
}

function deepFreeze<T>(v: T): T {
  if (v !== null && typeof v === 'object') {
    for (const x of Object.values(v as Record<string, unknown>)) deepFreeze(x);
    Object.freeze(v);
  }
  return v;
}

function primitiveText(v: unknown): string {
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'bigint') return `${v.toString()}n`;
  if (typeof v === 'function') return `ƒ ${v.name === '' ? '(anonymous)' : v.name}`;
  if (typeof v === 'symbol') return v.toString();
  if (Object.is(v, -0)) return '-0';
  return String(v);
}

/** Copy a value into plain shown data: cycles marked, depth and length cut and counted. */
export function show(value: unknown, depth = 0, seen: Set<object> = new Set()): Shown {
  if (value === null || (typeof value !== 'object' && typeof value !== 'function')) return { kind: 'primitive', text: primitiveText(value) };
  if (typeof value === 'function') return { kind: 'primitive', text: primitiveText(value) };
  if (seen.has(value)) return { kind: 'seen', text: '↺ (already shown above)' };
  if (depth >= SHOW_LIMITS.depth) return { kind: 'seen', text: '… (nested deeper than shown)' };
  seen.add(value);
  try {
    if (Array.isArray(value) || ArrayBuffer.isView(value)) {
      const arr = Array.from(value as ArrayLike<unknown>);
      return { kind: 'array', items: arr.slice(0, SHOW_LIMITS.items).map((x) => show(x, depth + 1, seen)), more: Math.max(0, arr.length - SHOW_LIMITS.items) };
    }
    if (value instanceof Map) {
      const all = [...value.entries()];
      return {
        kind: 'object',
        className: 'Map',
        entries: all.slice(0, SHOW_LIMITS.items).map(([k, v]) => [typeof k === 'string' ? k : primitiveText(k), show(v, depth + 1, seen)] as const),
        more: Math.max(0, all.length - SHOW_LIMITS.items),
      };
    }
    if (value instanceof Set) {
      const all = [...value.values()];
      return { kind: 'object', className: 'Set', entries: all.slice(0, SHOW_LIMITS.items).map((v, i) => [String(i), show(v, depth + 1, seen)] as const), more: Math.max(0, all.length - SHOW_LIMITS.items) };
    }
    const proto = Object.getPrototypeOf(value) as { constructor?: { name?: string } } | null;
    const name = proto === null || proto === Object.prototype ? null : (proto.constructor?.name ?? null);
    const keys = Object.keys(value);
    return {
      kind: 'object',
      className: name,
      entries: keys.slice(0, SHOW_LIMITS.items).map((k) => [k, show((value as Record<string, unknown>)[k], depth + 1, seen)] as const),
      more: Math.max(0, keys.length - SHOW_LIMITS.items),
    };
  } finally {
    seen.delete(value);
  }
}

/** Shown data as one line of text, for tests, logs and compact views. */
export function showText(s: Shown): string {
  switch (s.kind) {
    case 'primitive':
    case 'seen':
      return s.text;
    case 'array':
      return `[${[...s.items.map(showText), ...(s.more > 0 ? [`… ${String(s.more)} more`] : [])].join(', ')}]`;
    case 'object':
      return `${s.className === null ? '' : `${s.className} `}{${[...s.entries.map(([k, v]) => `${k}: ${showText(v)}`), ...(s.more > 0 ? [`… ${String(s.more)} more`] : [])].join(', ')}}`;
  }
}

export interface Runtime {
  /** Counted steps so far (the counting rule in count.ts). */
  readonly count: () => number;
  readonly steps: () => ReadonlyArray<LearnerStep>;
  readonly hooks: Readonly<Record<string, unknown>>;
}

/**
 * Hooks for one run. `countBudget` stops a runaway loop with a stated reason; `traceBudget`
 * caps how many steps are recorded (each one is a snapshot).
 */
export function createRuntime(opts: { countBudget?: number; traceBudget?: number } = {}): Runtime {
  const countBudget = opts.countBudget ?? 10_000_000;
  const traceBudget = opts.traceBudget ?? 5_000;
  let n = 0;
  const steps: LearnerStep[] = [];
  const count = (): void => {
    n++;
    if (n > countBudget) throw new BudgetExceeded('steps', countBudget);
  };
  type Getters = ReadonlyArray<readonly [string, () => unknown]>;
  const heap = new HeapRecorder();
  const stack: LearnerFrame[] = [];
  let top: ReadonlyArray<LearnerFrame> | null = null;
  const read = (getters: Getters): Array<readonly [string, unknown]> => {
    const out: Array<readonly [string, unknown]> = [];
    for (const [name, get] of getters) {
      try {
        out.push([name, get()]);
      } catch {
        continue; // Not readable yet at this point (its temporal dead zone): not shown, not faked.
      }
    }
    return out;
  };
  const step = (line: number, getters: Getters): void => {
    if (steps.length >= traceBudget) throw new BudgetExceeded('trace', traceBudget);
    const live = read(getters);
    const snapshot = heap.capture(live);
    const vars = live.map(([name, v]) => [name, show(v)] as const);
    top ??= deepFreeze(stack.slice(-FRAMES_SHOWN));
    steps.push(Object.freeze({ index: steps.length, line, vars: deepFreeze(vars), ...(snapshot === undefined ? {} : { heap: snapshot }), frames: top, depth: stack.length }));
  };
  const enter = (fn: string, getters: Getters): void => {
    // Past the step cap nothing is recorded, so nothing needs describing.
    const args = steps.length >= traceBudget ? [] : read(getters).map(([name, v]) => {
      const node = heap.label(v);
      return [name, node === null ? show(v, 2) : ({ kind: 'primitive', text: node } as const)] as const;
    });
    stack.push({ fn, args });
    top = null;
  };
  const leave = (): void => {
    stack.pop();
    top = null;
  };
  return { count: () => n, steps: () => steps, hooks: { [COUNT_HOOK]: count, [STEP_HOOK]: step, [ENTER_HOOK]: enter, [LEAVE_HOOK]: leave } };
}

/**
 * Compile instrumented code and return the function named `entry` from it, or a message.
 * The code is wrapped in strict mode; the hooks are parameters, not globals.
 */
export function compileWith(code: string, runtime: Runtime, entry: string): { ok: true; fn: (...args: unknown[]) => unknown } | { ok: false; message: string } {
  const names = Object.keys(runtime.hooks);
  try {
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const factory = new Function(...names, `"use strict";\n${code}\n;return typeof ${entry} === 'function' ? ${entry} : undefined;`) as (...hooks: unknown[]) => unknown;
    const fn = factory(...names.map((k) => runtime.hooks[k]));
    if (typeof fn !== 'function') return { ok: false, message: `There is no function named ${entry}.` };
    return { ok: true, fn: fn as (...args: unknown[]) => unknown };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? `${e.name}: ${e.message}` : String(e) };
  }
}
