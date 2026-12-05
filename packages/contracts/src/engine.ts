import type { Provenance, Tagged } from './provenance.js';

/** One stage of execution the learner can inspect. */
export interface Step<TState> {
  readonly index: number;
  /** Learner-facing name for this stage, e.g. `FROM`, `WHERE`. */
  readonly label: string;
  readonly state: Tagged<TState>;
  /** Cardinality, where the domain has rows at all. Absent is meaningful, not zero. */
  readonly rowsOut?: Tagged<number>;
}

export interface Timeline<TState> {
  readonly steps: ReadonlyArray<Step<TState>>;
  /** Can the learner step BACKWARD? A streaming engine may say no. */
  readonly reversible: boolean;
}

/** A stage the product will not show, and the reason, in learner-readable prose. */
export interface Refusal {
  readonly step: number;
  readonly label: string;
  readonly reason: string;
}

export interface ExecutionResult<TState, TOut> {
  readonly output: Tagged<TOut>;
  readonly timeline: Timeline<TState>;
  /** The engine's own account of what it did, where it has one. */
  readonly enginePlan?: Tagged<unknown>;
  /** S4's refusal boundary, generalised. Empty array means nothing was refused. */
  readonly refusals: ReadonlyArray<Refusal>;
}

/**
 * The adapter boundary. v0.1 ships exactly one implementation, for SQL, and the engine
 * behind it is an open owner decision (D-1). Nothing above this interface knows which
 * engine answered.
 */
export interface Engine<TProgram, TState, TOut> {
  readonly id: string;
  readonly domain: string;
  prepare(program: TProgram): Promise<void>;
  execute(program: TProgram): Promise<ExecutionResult<TState, TOut>>;
  /** Which provenance values THIS engine is allowed to emit (ADR-0004 §6). */
  readonly ownedProvenance: ReadonlyArray<Provenance>;
}

/** Why an engine is not available. Distinct from "the query failed". */
export type EngineUnavailable =
  | { readonly kind: 'not-requested' }
  | { readonly kind: 'loading'; readonly bytesLoaded: number; readonly bytesTotal: number | null }
  | { readonly kind: 'cancelled' }
  | { readonly kind: 'failed'; readonly detail: string };

/** A fault the engine itself reported about the learner's program. Not a product error. */
export interface ProgramFault {
  readonly message: string;
  /** Engine-reported position, when it gives one. */
  readonly offset?: number;
  /** What the learner can do about it, when we can say honestly. */
  readonly remedy?: string;
}
