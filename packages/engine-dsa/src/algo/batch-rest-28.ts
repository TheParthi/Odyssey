import { designCompressedStringIterator } from './algorithms/rest/strings/design-compressed-string-iterator.js';
import { findKLengthSubstringsWithNoRepeatedCharacters } from './algorithms/rest/strings/find-k-length-substrings-with-no-repeated-characters.js';
import { reverseWordsInAStringIi } from './algorithms/rest/strings/reverse-words-in-a-string-ii.js';
import { stringsDifferByOneCharacter } from './algorithms/rest/strings/strings-differ-by-one-character.js';
import { validPalindromeIv } from './algorithms/rest/strings/valid-palindrome-iv.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 28 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_28 = [
  reverseWordsInAStringIi,
  validPalindromeIv,
  stringsDifferByOneCharacter,
  designCompressedStringIterator,
  findKLengthSubstringsWithNoRepeatedCharacters,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
