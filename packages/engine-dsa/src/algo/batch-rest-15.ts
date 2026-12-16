import { countHousesInACircularStreetII } from './algorithms/rest/arrays/count-houses-in-a-circular-street-ii.js';
import { maximumFrequencyScoreOfASubarray } from './algorithms/rest/arrays/maximum-frequency-score-of-a-subarray.js';
import { maximumNumberOfIntersectionsOnTheChart } from './algorithms/rest/arrays/maximum-number-of-intersections-on-the-chart.js';
import { maximumTotalAreaOccupiedByPistons } from './algorithms/rest/arrays/maximum-total-area-occupied-by-pistons.js';
import { groupWordsByAnagrams } from './algorithms/rest/hashing/group-words-by-anagrams.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 15 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_15 = [
  maximumFrequencyScoreOfASubarray,
  maximumNumberOfIntersectionsOnTheChart,
  maximumTotalAreaOccupiedByPistons,
  countHousesInACircularStreetII,
  groupWordsByAnagrams,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
