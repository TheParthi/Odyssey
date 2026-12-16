import { checkIfThereIsAPathWithEqualNumberOf0sAnd1s } from './algorithms/rest/dp/check-if-there-is-a-path-with-equal-number-of-0s-and-1s.js';
import { countNumbersWithUniqueDigitsII } from './algorithms/rest/dp/count-numbers-with-unique-digits-ii.js';
import { countTheNumberOfKFreeSubsets } from './algorithms/rest/dp/count-the-number-of-k-free-subsets.js';
import { equalizeStringsByAddingOrRemovingCharactersAtEnds } from './algorithms/rest/dp/equalize-strings-by-adding-or-removing-characters-at-ends.js';
import { longestLineOfConsecutiveOneInMatrix } from './algorithms/rest/dp/longest-line-of-consecutive-one-in-matrix.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 71 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_71 = [
  equalizeStringsByAddingOrRemovingCharactersAtEnds,
  checkIfThereIsAPathWithEqualNumberOf0sAnd1s,
  countNumbersWithUniqueDigitsII,
  countTheNumberOfKFreeSubsets,
  longestLineOfConsecutiveOneInMatrix,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
