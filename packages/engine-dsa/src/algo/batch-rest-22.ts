import { checkIfArrayIsSubsetOfAnother } from './algorithms/rest/hashing/check-if-array-is-subset-of-another.js';
import { findAllSymmetricPairs } from './algorithms/rest/hashing/find-all-symmetric-pairs.js';
import { removeCharactersFromFirstStringPresentInSecond } from './algorithms/rest/hashing/remove-characters-from-first-string-present-in-the-second-string.js';
import { sortElementsOfAnArrayByFrequency } from './algorithms/rest/hashing/sort-elements-of-an-array-by-frequency.js';
import { substringsThatBeginAndEndWithTheSameLetter } from './algorithms/rest/hashing/substrings-that-begin-and-end-with-the-same-letter.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 22 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_22 = [
  removeCharactersFromFirstStringPresentInSecond,
  sortElementsOfAnArrayByFrequency,
  substringsThatBeginAndEndWithTheSameLetter,
  checkIfArrayIsSubsetOfAnother,
  findAllSymmetricPairs,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
