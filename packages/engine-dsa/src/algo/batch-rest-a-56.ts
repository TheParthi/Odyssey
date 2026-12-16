import { minimumCostToEqualizeArraysUsingSwaps } from './algorithms/rest-a/greedy/minimum-cost-to-equalize-arrays-using-swaps.js';
import { firstElementWithUniqueFrequency } from './algorithms/rest-a/hashing/first-element-with-unique-frequency.js';
import { numberOfCenteredSubarrays } from './algorithms/rest-a/hashing/number-of-centered-subarrays.js';
import { squaredWords } from './algorithms/rest-a/recursion/squared-words.js';
import { mergeCloseCharacters } from './algorithms/rest-a/strings/merge-close-characters.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-56 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_56 = [
  minimumCostToEqualizeArraysUsingSwaps,
  firstElementWithUniqueFrequency,
  numberOfCenteredSubarrays,
  mergeCloseCharacters,
  squaredWords,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
