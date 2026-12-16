import { findPermutation } from './algorithms/rest/greedy/find-permutation.js';
import { howManyApplesCanYouPutIntoTheBasket } from './algorithms/rest/greedy/how-many-apples-can-you-put-into-the-basket.js';
import { largestSubarrayLengthK } from './algorithms/rest/greedy/largest-subarray-length-k.js';
import { maximumArrayHoppingScoreII } from './algorithms/rest/greedy/maximum-array-hopping-score-ii.js';
import { minimumFactorization } from './algorithms/rest/greedy/minimum-factorization.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 83 (builder C): greedy problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_83 = [
  findPermutation,
  minimumFactorization,
  howManyApplesCanYouPutIntoTheBasket,
  largestSubarrayLengthK,
  maximumArrayHoppingScoreII,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
