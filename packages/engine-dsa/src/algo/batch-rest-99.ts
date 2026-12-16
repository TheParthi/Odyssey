import { subarraysWithXorAtleastK } from './algorithms/rest/tries/subarrays-with-xor-atleast-k.js';
import { findingTheNumberOfVisibleMountains } from './algorithms/rest/sorting/finding-the-number-of-visible-mountains.js';
import { findMaximalUncoveredRanges } from './algorithms/rest/sorting/find-maximal-uncovered-ranges.js';
import { rearrangeArrayInIncreasingDecreasingOrder } from './algorithms/rest/sorting/rearrange-array-in-increasing-decreasing-order.js';
import { findLongestSelfContainedSubstring } from './algorithms/rest/sorting/find-longest-self-contained-substring.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 99 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_99 = [
  subarraysWithXorAtleastK,
  findingTheNumberOfVisibleMountains,
  findMaximalUncoveredRanges,
  rearrangeArrayInIncreasingDecreasingOrder,
  findLongestSelfContainedSubstring,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
