import { analyzeUserWebsiteVisitPattern } from './algorithms/rest/hashing/analyze-user-website-visit-pattern.js';
import { countOfSubarraysWithSumDivisibleByK } from './algorithms/rest/hashing/count-of-subarrays-with-sum-divisible-by-k.js';
import { loggerRateLimiter } from './algorithms/rest/hashing/logger-rate-limiter.js';
import { numberOfDivisibleTripletSums } from './algorithms/rest/hashing/number-of-divisible-triplet-sums.js';
import { setDifferenceOfTwoArrays } from './algorithms/rest/hashing/set-difference-of-two-arrays.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 16 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_16 = [
  setDifferenceOfTwoArrays,
  numberOfDivisibleTripletSums,
  loggerRateLimiter,
  countOfSubarraysWithSumDivisibleByK,
  analyzeUserWebsiteVisitPattern,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
