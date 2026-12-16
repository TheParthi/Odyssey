import { kthSmallestElementInASortedMatrix } from './algorithms/rest-a/binary-search/kth-smallest-element-in-a-sorted-matrix.js';
import { maximumAverageSubarrayI } from './algorithms/rest-a/arrays/maximum-average-subarray-i.js';
import { verifyingAnAlienDictionary } from './algorithms/rest-a/strings/verifying-an-alien-dictionary.js';
import { findAllAnagramsInAString } from './algorithms/rest-a/strings/find-all-anagrams-in-a-string.js';
import { minimumIndexSumOfTwoLists } from './algorithms/rest-a/hashing/minimum-index-sum-of-two-lists.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 94 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_94 = [
  kthSmallestElementInASortedMatrix,
  maximumAverageSubarrayI,
  verifyingAnAlienDictionary,
  findAllAnagramsInAString,
  minimumIndexSumOfTwoLists,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
