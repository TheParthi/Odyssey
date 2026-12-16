import { maximumSumIncreasingSubsequence } from './algorithms/rest/dp/maximum-sum-increasing-subsequence.js';
import { numberOfWaysToBuildSturdyBrickWall } from './algorithms/rest/dp/number-of-ways-to-build-sturdy-brick-wall.js';
import { maximumHammingDistances } from './algorithms/rest/graphs/maximum-hamming-distances.js';
import { minimumRunesToAddToCastSpell } from './algorithms/rest/graphs/minimum-runes-to-add-to-cast-spell.js';
import { minimumTimeTakesToReachDestinationWithoutDrowning } from './algorithms/rest/graphs/minimum-time-takes-to-reach-destination-without-drowning.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 67 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace is
 * its own listing running.
 */
export const BATCH_REST_67 = [
  minimumRunesToAddToCastSpell,
  minimumTimeTakesToReachDestinationWithoutDrowning,
  maximumHammingDistances,
  maximumSumIncreasingSubsequence,
  numberOfWaysToBuildSturdyBrickWall,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
