import { minimumNumberOfIncreasingSubsequenceToBeRemoved } from './algorithms/rest-a/binary-search/minimum-number-of-increasing-subsequence-to-be-removed.js';
import { maximumXorLength } from './algorithms/rest-a/bits/maximum-xor-length.js';
import { maximumNumberOfPeopleThatCanBeCaughtInTag } from './algorithms/rest-a/greedy/maximum-number-of-people-that-can-be-caught-in-tag.js';
import { minimizeMaximumValueInGrid } from './algorithms/rest-a/greedy/minimize-maximum-value-in-grid.js';
import { maximumAndMinimumDigitInANumber } from './algorithms/rest-a/maths/maximum-and-minimum-digit-in-a-number.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 02 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_02 = [
  maximumAndMinimumDigitInANumber,
  maximumXorLength,
  maximumNumberOfPeopleThatCanBeCaughtInTag,
  minimumNumberOfIncreasingSubsequenceToBeRemoved,
  minimizeMaximumValueInGrid,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
