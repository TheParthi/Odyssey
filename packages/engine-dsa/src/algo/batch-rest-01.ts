import { twoSumLessThanK } from './algorithms/rest/arrays/two-sum-less-than-k.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 1 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_01 = [twoSumLessThanK] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
