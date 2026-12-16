import { longestContinuousSubarrayWithAbsoluteDiffLessThanOrEqualToLimit } from './algorithms/rest-a/arrays/longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit.js';
import { maximumRunningTimeOfNComputers } from './algorithms/rest-a/binary-search/maximum-running-time-of-n-computers.js';
import { minimumSpeedToArriveOnTime } from './algorithms/rest-a/binary-search/minimum-speed-to-arrive-on-time.js';
import { dailyTemperatures } from './algorithms/rest-a/stack-queue/daily-temperatures.js';
import { permutationInString } from './algorithms/rest-a/strings/permutation-in-string.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 96 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_96 = [
  dailyTemperatures,
  minimumSpeedToArriveOnTime,
  maximumRunningTimeOfNComputers,
  longestContinuousSubarrayWithAbsoluteDiffLessThanOrEqualToLimit,
  permutationInString,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
