import { constructingTwoIncreasingArrays } from './algorithms/rest/dp/constructing-two-increasing-arrays.js';
import { maximumNumberOfRemovalQueriesThatCanBeProcessedI } from './algorithms/rest/dp/maximum-number-of-removal-queries-that-can-be-processed-i.js';
import { maximumValueOfASubarray } from './algorithms/rest/dp/maximum-value-of-a-subarray.js';
import { sumOfConsecutiveSubsequences } from './algorithms/rest/dp/sum-of-consecutive-subsequences.js';
import { meetingRoomsIi } from './algorithms/rest/greedy/meeting-rooms-ii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 80 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_80 = [
  constructingTwoIncreasingArrays,
  maximumNumberOfRemovalQueriesThatCanBeProcessedI,
  maximumValueOfASubarray,
  sumOfConsecutiveSubsequences,
  meetingRoomsIi,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
