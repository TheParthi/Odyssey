import { countCollisions } from './algorithms/rest/arrays/count-collisions.js';
import { maxOddNumbersInKWindow } from './algorithms/rest/arrays/max-odd-numbers-in-k-window.js';
import { maximumConsecutiveGoodNumbers } from './algorithms/rest/arrays/maximum-consecutive-good-numbers.js';
import { maximumGoodSubarrayLength } from './algorithms/rest/arrays/maximum-good-subarray-length.js';
import { numberOfSubarraysWithOrLessThanK } from './algorithms/rest/arrays/number-of-subarrays-with-or-less-than-k.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 8 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_08 = [
  maxOddNumbersInKWindow,
  maximumGoodSubarrayLength,
  numberOfSubarraysWithOrLessThanK,
  countCollisions,
  maximumConsecutiveGoodNumbers,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
