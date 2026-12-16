import { longestIncreasingPathInAMatrix } from './algorithms/rest/dp/longest-increasing-path-in-a-matrix.js';
import { maximumProfitInJobScheduling } from './algorithms/rest/dp/maximum-profit-in-job-scheduling.js';
import { numberOfDigitOne } from './algorithms/rest/dp/number-of-digit-one.js';
import { sumOfConsecutiveSubarrays } from './algorithms/rest/dp/sum-of-consecutive-subarrays.js';
import { superEggDrop } from './algorithms/rest/dp/super-egg-drop.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 75 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_75 = [
  sumOfConsecutiveSubarrays,
  maximumProfitInJobScheduling,
  longestIncreasingPathInAMatrix,
  superEggDrop,
  numberOfDigitOne,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
