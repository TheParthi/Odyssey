import { coinPath } from './algorithms/rest/dp/coin-path.js';
import { countWaysToDistributeCandies } from './algorithms/rest/dp/count-ways-to-distribute-candies.js';
import { encodeStringWithShortestLength } from './algorithms/rest/dp/encode-string-with-shortest-length.js';
import { handshakesThatDontCross } from './algorithms/rest/dp/handshakes-that-dont-cross.js';
import { paintHouseIi } from './algorithms/rest/dp/paint-house-ii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 77 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_77 = [paintHouseIi, countWaysToDistributeCandies, coinPath, encodeStringWithShortestLength, handshakesThatDontCross] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
