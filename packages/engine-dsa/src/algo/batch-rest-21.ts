import { findAllNonRepeatingElementsInArray } from './algorithms/rest/hashing/find-all-non-repeating-elements-in-array.js';
import { findAllRepeatingElementsInAnArray } from './algorithms/rest/hashing/find-all-repeating-elements-in-an-array.js';
import { findDistinctExpressions } from './algorithms/rest/hashing/find-distinct-expressions.js';
import { maximumNumberOfMatchingIndicesAfterRightShifts } from './algorithms/rest/hashing/maximum-number-of-matching-indices-after-right-shifts.js';
import { maximumOccurringCharacterInAString } from './algorithms/rest/hashing/maximum-occurring-character-in-a-string.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 21 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_21 = [
  findAllNonRepeatingElementsInArray,
  findAllRepeatingElementsInAnArray,
  findDistinctExpressions,
  maximumOccurringCharacterInAString,
  maximumNumberOfMatchingIndicesAfterRightShifts,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
