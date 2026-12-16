import { instrumentCount } from './count.js';
import { instrumentTrace } from './trace.js';
import { BudgetExceeded, compileWith, createRuntime, type LearnerStep } from './runtime.js';

/**
 * One-call helpers: instrument, compile, run `entry` on `args`. They run on the current thread;
 * the web app calls them inside a worker it can terminate, which is what stops a hung program.
 */
export type CountedRun =
  | { readonly kind: 'ok'; readonly value: unknown; readonly steps: number }
  | { readonly kind: 'compile-error'; readonly message: string; readonly line?: number; readonly column?: number }
  | { readonly kind: 'error'; readonly message: string; readonly steps: number }
  | { readonly kind: 'budget'; readonly message: string; readonly steps: number };

export function runCounted(source: string, entry: string, args: ReadonlyArray<unknown>, countBudget?: number): CountedRun {
  const inst = instrumentCount(source);
  if (!inst.ok) return { kind: 'compile-error', message: inst.message, line: inst.line, column: inst.column };
  const rt = createRuntime(countBudget === undefined ? {} : { countBudget });
  const c = compileWith(inst.code, rt, entry);
  if (!c.ok) return { kind: 'compile-error', message: c.message };
  try {
    const value = c.fn(...args);
    return { kind: 'ok', value, steps: rt.count() };
  } catch (e) {
    if (e instanceof BudgetExceeded) return { kind: 'budget', message: e.message, steps: rt.count() };
    return { kind: 'error', message: e instanceof Error ? `${e.name}: ${e.message}` : String(e), steps: rt.count() };
  }
}

export type TracedRun =
  | { readonly kind: 'ok'; readonly value: unknown; readonly steps: ReadonlyArray<LearnerStep> }
  | { readonly kind: 'compile-error'; readonly message: string; readonly line?: number; readonly column?: number }
  | { readonly kind: 'error' | 'budget'; readonly message: string; readonly steps: ReadonlyArray<LearnerStep> };

export function runTraced(source: string, entry: string, args: ReadonlyArray<unknown>, traceBudget?: number): TracedRun {
  const inst = instrumentTrace(source);
  if (!inst.ok) return { kind: 'compile-error', message: inst.message, line: inst.line, column: inst.column };
  const rt = createRuntime(traceBudget === undefined ? {} : { traceBudget });
  const c = compileWith(inst.code, rt, entry);
  if (!c.ok) return { kind: 'compile-error', message: c.message };
  try {
    const value = c.fn(...args);
    return { kind: 'ok', value, steps: rt.steps() };
  } catch (e) {
    if (e instanceof BudgetExceeded) return { kind: 'budget', message: e.message, steps: rt.steps() };
    return { kind: 'error', message: e instanceof Error ? `${e.name}: ${e.message}` : String(e), steps: rt.steps() };
  }
}
