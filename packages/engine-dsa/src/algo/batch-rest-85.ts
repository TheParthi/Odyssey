import { findMinimumTimeToFinishAllJobsII } from './algorithms/rest/greedy/find-minimum-time-to-finish-all-jobs-ii.js';
import { maximizeScoreAfterPairDeletions } from './algorithms/rest/greedy/maximize-score-after-pair-deletions.js';
import { smallestNumberWithGivenDigitProduct } from './algorithms/rest/greedy/smallest-number-with-given-digit-product.js';
import { splitConcatenatedStrings } from './algorithms/rest/greedy/split-concatenated-strings.js';
import { squirrelSimulation } from './algorithms/rest/greedy/squirrel-simulation.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 85 (builder C): greedy problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_85 = [
  smallestNumberWithGivenDigitProduct,
  squirrelSimulation,
  splitConcatenatedStrings,
  maximizeScoreAfterPairDeletions,
  findMinimumTimeToFinishAllJobsII,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
