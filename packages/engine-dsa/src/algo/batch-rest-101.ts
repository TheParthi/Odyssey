import { amountOfNewAreaPaintedEachDay } from './algorithms/rest/range/amount-of-new-area-painted-each-day.js';
import { countSubarraysWithMoreOnesThanZeros } from './algorithms/rest/range/count-subarrays-with-more-ones-than-zeros.js';
import { maximumProfitableTripletsWithIncreasingPricesI } from './algorithms/rest/range/maximum-profitable-triplets-with-increasing-prices-i.js';
import { minimumIntegerForInversionPairCounts } from './algorithms/rest/range/minimum-integer-for-inversion-pair-counts.js';
import { rangeSumQuery2dMutable } from './algorithms/rest/range/range-sum-query-2d-mutable.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 101 (builder C): range data structures from the owner's list that are not on the
 * Odyssey Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts,
 * so its trace is its own listing running.
 */
export const BATCH_REST_101 = [
  rangeSumQuery2dMutable,
  countSubarraysWithMoreOnesThanZeros,
  maximumProfitableTripletsWithIncreasingPricesI,
  minimumIntegerForInversionPairCounts,
  amountOfNewAreaPaintedEachDay,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
