import { findSmallestCommonElementInAllRows } from './algorithms/rest/hashing/find-smallest-common-element-in-all-rows.js';
import { groupShiftedStrings } from './algorithms/rest/hashing/group-shifted-strings.js';
import { lineReflection } from './algorithms/rest/hashing/line-reflection.js';
import { maximumSizeSubarraySumEqualsK } from './algorithms/rest/hashing/maximum-size-subarray-sum-equals-k.js';
import { numberOfDivisibleSubstrings } from './algorithms/rest/hashing/number-of-divisible-substrings.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 17 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_17 = [
  maximumSizeSubarraySumEqualsK,
  groupShiftedStrings,
  numberOfDivisibleSubstrings,
  findSmallestCommonElementInAllRows,
  lineReflection,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
