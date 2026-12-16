import { allocateMinimumNumberOfPages } from './algorithms/rest-a/binary-search/allocate-minimum-number-of-pages.js';
import { longestPalindromeInAString } from './algorithms/rest-a/strings/longest-palindrome-in-a-string.js';
import { palindromicSubstrings } from './algorithms/rest-a/strings/palindromic-substrings.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-14 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_14 = [
  allocateMinimumNumberOfPages,
  palindromicSubstrings,
  longestPalindromeInAString,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
