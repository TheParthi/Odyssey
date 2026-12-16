import { countPrefixAppearances } from './algorithms/rest/strings/count-prefix-appearances.js';
import { goodIndicesInADigitString } from './algorithms/rest/strings/good-indices-in-a-digit-string.js';
import { validWordAbbreviation } from './algorithms/rest/strings/valid-word-abbreviation.js';
import { strobogrammaticNumber } from './algorithms/rest/strings/strobogrammatic-number.js';
import { countSubstringsWithOnlyOneDistinctLetter } from './algorithms/rest/strings/count-substrings-with-only-one-distinct-letter.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 30 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_30 = [
  countPrefixAppearances,
  goodIndicesInADigitString,
  validWordAbbreviation,
  strobogrammaticNumber,
  countSubstringsWithOnlyOneDistinctLetter,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
