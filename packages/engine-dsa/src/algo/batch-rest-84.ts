import { maximumPriceToFillABag } from './algorithms/rest/greedy/maximum-price-to-fill-a-bag.js';
import { minimizeConnectedGroupsByInsertingInterval } from './algorithms/rest/greedy/minimize-connected-groups-by-inserting-interval.js';
import { minimizeRoundingErrorToMeetTarget } from './algorithms/rest/greedy/minimize-rounding-error-to-meet-target.js';
import { minimumAdjacentSwapsToMakeAValidArray } from './algorithms/rest/greedy/minimum-adjacent-swaps-to-make-a-valid-array.js';
import { minimumHealthToBeatGame } from './algorithms/rest/greedy/minimum-health-to-beat-game.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 84 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_84 = [
  maximumPriceToFillABag,
  minimizeConnectedGroupsByInsertingInterval,
  minimizeRoundingErrorToMeetTarget,
  minimumAdjacentSwapsToMakeAValidArray,
  minimumHealthToBeatGame,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
