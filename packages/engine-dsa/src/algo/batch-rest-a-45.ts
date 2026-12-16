import { countDistinctBitwiseOrValuesOfSubarrays } from './algorithms/rest-a/bits/count-distinct-bitwise-or-values-of-subarrays.js';
import { maximumProductOfLengthsOfTwoDisjointWords } from './algorithms/rest-a/bits/maximum-product-of-lengths-of-two-disjoint-words.js';
import { maximumMatrixScoreAfterFlips } from './algorithms/rest-a/greedy/maximum-matrix-score-after-flips.js';
import { minimumNumberOfKConsecutiveBitFlips } from './algorithms/rest-a/greedy/minimum-number-of-k-consecutive-bit-flips.js';
import { maximumLengthOfAUniqueConcatenation } from './algorithms/rest-a/recursion/maximum-length-of-a-unique-concatenation.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 45 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_45 = [
  maximumProductOfLengthsOfTwoDisjointWords,
  maximumMatrixScoreAfterFlips,
  countDistinctBitwiseOrValuesOfSubarrays,
  minimumNumberOfKConsecutiveBitFlips,
  maximumLengthOfAUniqueConcatenation,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
