import { continuousSubarraySum } from './algorithms/rest-a/hashing/continuous-subarray-sum.js';
import { intersectionOfTwoArrays } from './algorithms/rest-a/hashing/intersection-of-two-arrays.js';
import { validPalindrome } from './algorithms/rest-a/strings/valid-palindrome.js';
import { twoSumIiInputArrayIsSorted } from './algorithms/rest-a/arrays/two-sum-ii-input-array-is-sorted.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 92 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_92 = [
  continuousSubarraySum,
  intersectionOfTwoArrays,
  validPalindrome,
  twoSumIiInputArrayIsSorted,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
