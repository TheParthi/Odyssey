import type { DsaProgram } from './program.js';
import type { StructureId } from './types.js';

/**
 * The message shapes crossing the worker boundary, shared so neither side can drift.
 *
 * Marking travels over the same boundary as running, deliberately. Verification executes two
 * programs, and doing that on the main thread to save a message would quietly falsify the claim
 * that this studio does its work off it.
 *
 * Payloads cross as JSON strings rather than as objects: structured-cloning a `Map` or a class
 * instance would be a silent shape change on the far side, and this engine's results are plain
 * data by construction.
 */
export type WorkerRequest =
  | { readonly id: number; readonly kind: 'run'; readonly program: DsaProgram }
  | {
      readonly id: number;
      readonly kind: 'verify';
      readonly structure: StructureId;
      readonly learnerSource: string;
      readonly referenceOps: ReadonlyArray<string>;
    };

export interface WorkerFault {
  readonly message: string;
  readonly offset?: number;
  readonly remedy?: string;
}

export type WorkerReply =
  | { readonly id: number; readonly kind: 'run'; readonly ok: true; readonly payload: string }
  | { readonly id: number; readonly kind: 'run'; readonly ok: false; readonly fault: WorkerFault }
  /** `verdict` is a JSON-encoded `OpsVerdict`. */
  | { readonly id: number; readonly kind: 'verify'; readonly verdict: string };
