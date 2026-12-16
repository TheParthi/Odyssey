import { stringTransformsIntoAnotherString } from './algorithms/rest/hashing/string-transforms-into-another-string.js';
import { subsequencesWithAUniqueMiddleModeII } from './algorithms/rest/hashing/subsequences-with-a-unique-middle-mode-ii.js';
import { compareVersionNumbers } from './algorithms/rest/strings/compare-version-numbers.js';
import { encodeAndDecodeStrings } from './algorithms/rest/strings/encode-and-decode-strings.js';
import { findThePositionOfASubstringWithinAString } from './algorithms/rest/strings/find-the-position-of-a-substring-within-a-string.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 26 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_26 = [
  stringTransformsIntoAnotherString,
  subsequencesWithAUniqueMiddleModeII,
  encodeAndDecodeStrings,
  compareVersionNumbers,
  findThePositionOfASubstringWithinAString,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
