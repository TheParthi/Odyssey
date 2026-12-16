import { findTheNumberOfKEvenArrays } from './algorithms/rest/dp/find-the-number-of-k-even-arrays.js';
import { minimumSplitIntoSubarraysWithGcdGreaterThanOne } from './algorithms/rest/dp/minimum-split-into-subarrays-with-gcd-greater-than-one.js';
import { minimumSubarraysInAValidSplit } from './algorithms/rest/dp/minimum-subarrays-in-a-valid-split.js';
import { numberOfSubarraysHavingEvenProduct } from './algorithms/rest/dp/number-of-subarrays-having-even-product.js';
import { numberOfSubsequencesWithOddSum } from './algorithms/rest/dp/number-of-subsequences-with-odd-sum.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 74 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_74 = [
  findTheNumberOfKEvenArrays,
  minimumSplitIntoSubarraysWithGcdGreaterThanOne,
  minimumSubarraysInAValidSplit,
  numberOfSubarraysHavingEvenProduct,
  numberOfSubsequencesWithOddSum,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
