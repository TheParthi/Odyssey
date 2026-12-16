import { maximizeTotalTastinessOfPurchasedFruits } from './algorithms/rest/dp/maximize-total-tastiness-of-purchased-fruits.js';
import { numberOfGoodBinaryStrings } from './algorithms/rest/dp/number-of-good-binary-strings.js';
import { sentenceScreenFitting } from './algorithms/rest/dp/sentence-screen-fitting.js';
import { maximumAlternatingSubarraySum } from './algorithms/rest/dp/maximum-alternating-subarray-sum.js';
import { minimumNumberOfLinesToCoverPoints } from './algorithms/rest/dp/minimum-number-of-lines-to-cover-points.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 72 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_72 = [
  maximizeTotalTastinessOfPurchasedFruits,
  numberOfGoodBinaryStrings,
  sentenceScreenFitting,
  maximumAlternatingSubarraySum,
  minimumNumberOfLinesToCoverPoints,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
