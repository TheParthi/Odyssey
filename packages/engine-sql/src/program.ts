import type { Engine, Envelope, ExecutionResult } from '@odyssey/contracts';
import type { DatasetIntegrity } from './dataset.js';
import type { PlanNode } from './plan.js';

/** What the learner wrote, plus the dataset it runs against. */
export interface SqlProgram {
  readonly sql: string;
  readonly datasetId: string;
}

/** A row as the interface consumes it: ordered column names, ordered cell values. */
export interface SqlRelation {
  readonly columns: ReadonlyArray<string>;
  readonly rows: ReadonlyArray<ReadonlyArray<string | number | boolean | null>>;
}

/** Inspectable state at a pipeline stage. Rows at a stage may be unknown — see S4. */
export interface SqlStageState {
  readonly description: string;
  readonly sample?: SqlRelation;
}

/** Everything measured about one run. Measurements, never estimates. */
export interface SqlRunMetrics {
  /** Wall-clock milliseconds around the learner's query. */
  readonly queryMs: number;
  /** PostgreSQL's own `Execution Time` from the EXPLAIN ANALYZE run, when it ran. */
  readonly planExecutionMs: number | null;
  readonly planningMs: number | null;
  /**
   * True when the plan came from a SECOND execution of the same SQL. PostgreSQL cannot return
   * rows and an ANALYZE plan from one run, so the two timings describe two runs, and the
   * interface is required to say so rather than presenting them as one measurement.
   */
  readonly planFromSeparateRun: boolean;
}

/**
 * A SQL execution carries more than the domain-neutral contract knows about: the engine's own
 * plan nodes, what was measured, the reproducibility envelope, and — where the statement could
 * not be split into measurable stages — the limitation, stated instead of a guessed timeline.
 */
export interface SqlExecution extends ExecutionResult<SqlStageState, SqlRelation> {
  readonly metrics: SqlRunMetrics;
  readonly envelope: Envelope;
  readonly planNodes: ReadonlyArray<PlanNode>;
  readonly timelineLimitation: string | null;
}

/**
 * The SQL domain's engine contract. It narrows the platform's `Engine` rather than replacing
 * it, so the conformance suite `S18` built still applies.
 */
export interface SqlEngine extends Engine<SqlProgram, SqlStageState, SqlRelation> {
  execute(program: SqlProgram): Promise<SqlExecution>;
  /** What the engine counted after seeding, beside what the manifest documents. */
  readonly integrity: ReadonlyArray<DatasetIntegrity>;
  /** The engine's self-reported version string, or null before it has been asked. */
  readonly serverVersion: string | null;
  readonly disposed: boolean;
  dispose(): Promise<void>;
}
