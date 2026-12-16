import { disturbedPeople } from './algorithms/rest-a/greedy/disturbed-people.js';
import { magicNumberTransformation } from './algorithms/rest-a/greedy/magic-number-transformation.js';
import { maximumSumAfterReordering } from './algorithms/rest-a/greedy/maximum-sum-after-reordering.js';
import { sweetsEating } from './algorithms/rest-a/greedy/sweets-eating.js';
import { timeToEliminateBacteria } from './algorithms/rest-a/heaps/time-to-eliminate-bacteria.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 20 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_20 = [
  sweetsEating,
  maximumSumAfterReordering,
  timeToEliminateBacteria,
  magicNumberTransformation,
  disturbedPeople,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
