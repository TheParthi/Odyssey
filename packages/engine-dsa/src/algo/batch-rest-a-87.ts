import { countTasksByStatus } from './algorithms/rest-a/arrays/count-tasks-by-status.js';
import { canAnOrderBeCancelled } from './algorithms/rest-a/fundamentals/can-an-order-be-cancelled.js';
import { readAndPrintACompleteLine } from './algorithms/rest-a/strings/read-and-print-a-complete-line.js';
import { countATargetCharacter } from './algorithms/rest-a/strings/count-a-target-character.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 87 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_87 = [
  countTasksByStatus,
  canAnOrderBeCancelled,
  readAndPrintACompleteLine,
  countATargetCharacter,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
