import { minimumOperationsToSortAString } from './algorithms/rest-a/greedy/minimum-operations-to-sort-a-string.js';
import { maximumSubstringsWithDistinctStart } from './algorithms/rest-a/hashing/maximum-substrings-with-distinct-start.js';
import { largestPrimeFromConsecutivePrimeSum } from './algorithms/rest-a/maths/largest-prime-from-consecutive-prime-sum.js';
import { countSubarraysWithCostLessThanOrEqualToK } from './algorithms/rest-a/stack-queue/count-subarrays-with-cost-less-than-or-equal-to-k.js';
import { maximumWashablePrefix } from './algorithms/rest-a/stack-queue/maximum-washable-prefix.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 58 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_58 = [
  maximumSubstringsWithDistinctStart,
  minimumOperationsToSortAString,
  largestPrimeFromConsecutivePrimeSum,
  countSubarraysWithCostLessThanOrEqualToK,
  maximumWashablePrefix,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
