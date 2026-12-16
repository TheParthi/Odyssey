import { betterCompressionOfString } from './algorithms/rest/strings/better-compression-of-string.js';
import { longestRepeatingSubstring } from './algorithms/rest/strings/longest-repeating-substring.js';
import { longestSubstringWithAtMostTwoDistinctCharacters } from './algorithms/rest/strings/longest-substring-with-at-most-two-distinct-characters.js';
import { minimumRepetations } from './algorithms/rest/strings/minimum-repetations.js';
import { oneEditDistance } from './algorithms/rest/strings/one-edit-distance.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 27 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_27 = [
  oneEditDistance,
  minimumRepetations,
  longestSubstringWithAtMostTwoDistinctCharacters,
  longestRepeatingSubstring,
  betterCompressionOfString,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
