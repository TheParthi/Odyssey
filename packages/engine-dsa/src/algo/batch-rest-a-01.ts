import { guessTheNumberUsingBitwiseQuestionsI } from './algorithms/rest-a/bits/guess-the-number-using-bitwise-questions-i.js';
import { lovelyPermutation } from './algorithms/rest-a/dp/lovely-permutation.js';
import { findTheIndexOfPermutation } from './algorithms/rest-a/range/find-the-index-of-permutation.js';
import { maximalRangeThatEachElementIsMaximalInIt } from './algorithms/rest-a/stack-queue/maximal-range-that-each-element-is-maximal-in-it.js';
import { findTheLexicographicallyLargestStringFromTheBoxIi } from './algorithms/rest-a/strings/find-the-lexicographically-largest-string-from-the-box-ii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 01 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_01 = [
  lovelyPermutation,
  findTheIndexOfPermutation,
  findTheLexicographicallyLargestStringFromTheBoxIi,
  guessTheNumberUsingBitwiseQuestionsI,
  maximalRangeThatEachElementIsMaximalInIt,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
