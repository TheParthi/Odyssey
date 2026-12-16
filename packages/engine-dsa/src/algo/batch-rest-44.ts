import { buildingsWithAnOceanView } from './algorithms/rest/stack-queue/buildings-with-an-ocean-view.js';
import { firstUniqueNumber } from './algorithms/rest/stack-queue/first-unique-number.js';
import { maximumLengthOfSemiDecreasingSubarrays } from './algorithms/rest/stack-queue/maximum-length-of-semi-decreasing-subarrays.js';
import { maximumOfMinimumValuesInAllSubarrays } from './algorithms/rest/stack-queue/maximum-of-minimum-values-in-all-subarrays.js';
import { zigzagIterator } from './algorithms/rest/stack-queue/zigzag-iterator.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 44 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_44 = [
  buildingsWithAnOceanView,
  zigzagIterator,
  firstUniqueNumber,
  maximumLengthOfSemiDecreasingSubarrays,
  maximumOfMinimumValuesInAllSubarrays,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
