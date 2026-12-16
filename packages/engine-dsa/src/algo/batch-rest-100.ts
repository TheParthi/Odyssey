import { designALeaderboard } from './algorithms/rest/ordered/design-a-leaderboard.js';
import { designLogStorageSystem } from './algorithms/rest/ordered/design-log-storage-system.js';
import { maximumIncreasingTripletValue } from './algorithms/rest/ordered/maximum-increasing-triplet-value.js';
import { numberOfJumps } from './algorithms/rest/ordered/number-of-jumps.js';
import { sortArrayByMovingItemsToEmptySpace } from './algorithms/rest/sorting/sort-array-by-moving-items-to-empty-space.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 100 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_100 = [
  sortArrayByMovingItemsToEmptySpace,
  designALeaderboard,
  designLogStorageSystem,
  maximumIncreasingTripletValue,
  numberOfJumps,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
