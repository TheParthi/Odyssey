import { countTheNumberOfKBigIndices } from './algorithms/rest/range/count-the-number-of-k-big-indices.js';
import { designMostRecentlyUsedQueue } from './algorithms/rest/range/design-most-recently-used-queue.js';
import { maximumGcdSumOfASubarray } from './algorithms/rest/range/maximum-gcd-sum-of-a-subarray.js';
import { maximumProfitableTripletsWithIncreasingPricesIi } from './algorithms/rest/range/maximum-profitable-triplets-with-increasing-prices-ii.js';
import { rangeXorQueriesWithSubarrayReversals } from './algorithms/rest/range/range-xor-queries-with-subarray-reversals.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 102 (builder C): range data-structure problems from the owner's list that are not
 * on the Odyssey Sheet. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_102 = [
  designMostRecentlyUsedQueue,
  countTheNumberOfKBigIndices,
  maximumGcdSumOfASubarray,
  maximumProfitableTripletsWithIncreasingPricesIi,
  rangeXorQueriesWithSubarrayReversals,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
