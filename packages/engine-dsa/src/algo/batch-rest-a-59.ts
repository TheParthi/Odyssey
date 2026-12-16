import { switchCaseIi } from './algorithms/rest-a/fundamentals/switch-case-ii.js';
import { logicalOperators } from './algorithms/rest-a/maths/logical-operators.js';
import { findAllMinimalFramedIntervals } from './algorithms/rest-a/stack-queue/find-all-minimal-framed-intervals.js';
import { minimumRoundsToRecreateA1dPainting } from './algorithms/rest-a/stack-queue/minimum-rounds-to-recreate-a-1d-painting.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 59 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_59 = [
  findAllMinimalFramedIntervals,
  minimumRoundsToRecreateA1dPainting,
  logicalOperators,
  switchCaseIi,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
