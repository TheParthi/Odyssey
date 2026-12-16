import { maximumNestedBoxes } from './algorithms/rest/dp/maximum-nested-boxes.js';
import { minimumTimeToKillAllMonsters } from './algorithms/rest/dp/minimum-time-to-kill-all-monsters.js';
import { ninjaAndHisFriends } from './algorithms/rest/dp/ninja-and-his-friends.js';
import { numberOfWaysToReachDestinationInTheGrid } from './algorithms/rest/dp/number-of-ways-to-reach-destination-in-the-grid.js';
import { sumOfSpecialEvenlySpacedElementsInArray } from './algorithms/rest/dp/sum-of-special-evenly-spaced-elements-in-array.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 79 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_79 = [
  minimumTimeToKillAllMonsters,
  numberOfWaysToReachDestinationInTheGrid,
  sumOfSpecialEvenlySpacedElementsInArray,
  maximumNestedBoxes,
  ninjaAndHisFriends,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
