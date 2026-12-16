import { onceOnceOnceTwice } from './algorithms/rest-a/bits/once-once-once-twice.js';
import { minimumIndexSumOfCommonElements } from './algorithms/rest-a/hashing/minimum-index-sum-of-common-elements.js';
import { sumOfWeightedModesInSubarrays } from './algorithms/rest-a/ordered/sum-of-weighted-modes-in-subarrays.js';
import { implementStrstr } from './algorithms/rest-a/strings/implement-strstr.js';
import { reverseWordsInAGivenString } from './algorithms/rest-a/strings/reverse-words-in-a-given-string.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 15 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_15 = [
  implementStrstr,
  reverseWordsInAGivenString,
  minimumIndexSumOfCommonElements,
  sumOfWeightedModesInSubarrays,
  onceOnceOnceTwice,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
