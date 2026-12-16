import { countPairsOfEqualSubstringsWithMinimumDifference } from './algorithms/rest/hashing/count-pairs-of-equal-substrings-with-minimum-difference.js';
import { lonelyPixelII } from './algorithms/rest/hashing/lonely-pixel-ii.js';
import { maximumLinearStockScore } from './algorithms/rest/hashing/maximum-linear-stock-score.js';
import { numberOfSameEndSubstrings } from './algorithms/rest/hashing/number-of-same-end-substrings.js';
import { numberOfSubstringsWithFixedRatio } from './algorithms/rest/hashing/number-of-substrings-with-fixed-ratio.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 19 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_19 = [
  numberOfSameEndSubstrings,
  countPairsOfEqualSubstringsWithMinimumDifference,
  lonelyPixelII,
  maximumLinearStockScore,
  numberOfSubstringsWithFixedRatio,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
