import { almostPalindromicSubstring } from './algorithms/rest-a/dp/almost-palindromic-substring.js';
import { removeLetterToEqualizeFrequency } from './algorithms/rest-a/hashing/remove-letter-to-equalize-frequency.js';
import { possibleMediansAfterKDeletions } from './algorithms/rest-a/sorting/possible-medians-after-k-deletions.js';
import { makingArrayParityAlternating } from './algorithms/rest-a/greedy/making-array-parity-alternating.js';
import { minimumCostToMerge } from './algorithms/rest-a/dp/minimum-cost-to-merge.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 69 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_69 = [
  almostPalindromicSubstring,
  removeLetterToEqualizeFrequency,
  possibleMediansAfterKDeletions,
  makingArrayParityAlternating,
  minimumCostToMerge,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
