import { validArrangementOfPairs } from './algorithms/rest-a/graphs/valid-arrangement-of-pairs.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 106 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_106 = [
  validArrangementOfPairs,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
