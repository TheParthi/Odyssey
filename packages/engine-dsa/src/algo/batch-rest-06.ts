import { averageHeightOfBuildingsInEachSegment } from './algorithms/rest/arrays/average-height-of-buildings-in-each-segment.js';
import { countStrictlyIncreasingSubarrays } from './algorithms/rest/arrays/count-strictly-increasing-subarrays.js';
import { dietPlanPerformance } from './algorithms/rest/arrays/diet-plan-performance.js';
import { longestCommonSubsequenceBetweenSortedArrays } from './algorithms/rest/arrays/longest-common-subsequence-between-sorted-arrays.js';
import { maximumSumScoreOfArray } from './algorithms/rest/arrays/maximum-sum-score-of-array.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 6 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_06 = [
  dietPlanPerformance,
  maximumSumScoreOfArray,
  countStrictlyIncreasingSubarrays,
  averageHeightOfBuildingsInEachSegment,
  longestCommonSubsequenceBetweenSortedArrays,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
