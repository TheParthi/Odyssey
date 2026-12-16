import type { TraceStep, Viz } from './types.js';

/** The budget a single trace may spend. Stated in the interface beside the inputs. */
export const MAX_STEPS = 4000;

/** Thrown inside `run` when the budget is spent; caught by `traceAlgorithm`, never shown raw. */
export class StepBudgetExceeded extends Error {
  constructor() {
    super(`stopped after ${String(MAX_STEPS)} steps`);
    this.name = 'StepBudgetExceeded';
  }
}

function freeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const v of Object.values(value as Record<string, unknown>)) freeze(v);
    Object.freeze(value);
  }
  return value;
}

/**
 * Records steps. The only way a state reaches the screen.
 *
 * `emit` deep-copies the state it is given (`structuredClone`) and freezes the copy, so an
 * algorithm that keeps mutating its own arrays after emitting cannot rewrite a step that was
 * already recorded. That is what makes stepping backwards trustworthy: step 12 is the state
 * that existed at step 12, not the state the arrays happen to be in now.
 */
export class Tracer {
  private readonly out: TraceStep[] = [];
  constructor(private readonly budget = MAX_STEPS) {}

  emit(
    op: string,
    line: number,
    explain: string,
    viz: Viz,
    vars: ReadonlyArray<readonly [string, unknown]> = [],
  ): void {
    if (this.out.length >= this.budget) throw new StepBudgetExceeded();
    this.out.push(
      freeze({
        index: this.out.length,
        op,
        line,
        explain,
        viz: structuredClone(viz),
        vars: vars.map(([k, v]) => [k, show(v)] as const),
      }),
    );
  }

  get steps(): ReadonlyArray<TraceStep> {
    return this.out;
  }
}

/** Print a variable the way the listing's language would. */
export function show(v: unknown): string {
  if (v === null) return 'null';
  if (v === undefined) return 'undefined';
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : v > 0 ? 'Infinity' : '-Infinity';
  if (Array.isArray(v)) return `[${v.map(show).join(', ')}]`;
  return String(v);
}
