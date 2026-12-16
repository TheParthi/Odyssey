import { countVowelsConsonantsAndSpacesInAString } from './algorithms/rest/strings/count-vowels-consonants-and-spaces-in-a-string.js';
import { findPatternInInfiniteStreamII } from './algorithms/rest/strings/find-pattern-in-infinite-stream-ii.js';
import { findTheAsciiValueOfACharacter } from './algorithms/rest/strings/find-the-ascii-value-of-a-character.js';
import { findTheLargestWordInAString } from './algorithms/rest/strings/find-the-largest-word-in-a-string.js';
import { nextPalindromeUsingSameDigits } from './algorithms/rest/strings/next-palindrome-using-same-digits.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 33 (builder C): string problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_33 = [
  countVowelsConsonantsAndSpacesInAString,
  findTheAsciiValueOfACharacter,
  findTheLargestWordInAString,
  findPatternInInfiniteStreamII,
  nextPalindromeUsingSameDigits,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
