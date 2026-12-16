import { countSubstringsWithoutRepeatingCharacters } from './algorithms/rest/strings/count-substrings-without-repeating-characters.js';
import { findPatternInInfiniteStreamI } from './algorithms/rest/strings/find-pattern-in-infinite-stream-i.js';
import { longestCommonPrefixAfterAtMostOneRemoval } from './algorithms/rest/strings/longest-common-prefix-after-at-most-one-removal.js';
import { numberOfEqualCountSubstrings } from './algorithms/rest/strings/number-of-equal-count-substrings.js';
import { uniqueSubstringsWithEqualDigitFrequency } from './algorithms/rest/strings/unique-substrings-with-equal-digit-frequency.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 29 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_29 = [
  uniqueSubstringsWithEqualDigitFrequency,
  findPatternInInfiniteStreamI,
  numberOfEqualCountSubstrings,
  countSubstringsWithoutRepeatingCharacters,
  longestCommonPrefixAfterAtMostOneRemoval,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
