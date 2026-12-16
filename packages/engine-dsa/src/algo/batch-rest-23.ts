import { countingElements } from './algorithms/rest/hashing/counting-elements.js';
import { findAnagramMappings } from './algorithms/rest/hashing/find-anagram-mappings.js';
import { findNonRepeatingCharactersInAString } from './algorithms/rest/hashing/find-non-repeating-characters-in-a-string.js';
import { findTheWordWithHighestNumberOfRepeatedLettersInAString } from './algorithms/rest/hashing/find-the-word-with-highest-number-of-repeated-letters-in-a-string.js';
import { palindromePermutation } from './algorithms/rest/hashing/palindrome-permutation.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 23 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_23 = [
  findNonRepeatingCharactersInAString,
  findTheWordWithHighestNumberOfRepeatedLettersInAString,
  palindromePermutation,
  countingElements,
  findAnagramMappings,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
