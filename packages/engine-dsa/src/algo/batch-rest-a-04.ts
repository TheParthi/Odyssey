import { minimumOperationsToMakeSubarrayElementsEqual } from './algorithms/rest-a/ordered/minimum-operations-to-make-subarray-elements-equal.js';
import { guessTheNumberUsingBitwiseQuestionsII } from './algorithms/rest-a/bits/guess-the-number-using-bitwise-questions-ii.js';
import { rangeSumInBst } from './algorithms/rest-a/bst/range-sum-in-bst.js';
import { print1ToNUsingRecursion } from './algorithms/rest-a/recursion/print-1-to-n-using-recursion.js';
import { removeDuplicatesFromUnsortedArray } from './algorithms/rest-a/hashing/remove-duplicates-from-unsorted-array.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 04 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_04 = [
  minimumOperationsToMakeSubarrayElementsEqual,
  guessTheNumberUsingBitwiseQuestionsII,
  rangeSumInBst,
  print1ToNUsingRecursion,
  removeDuplicatesFromUnsortedArray,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
