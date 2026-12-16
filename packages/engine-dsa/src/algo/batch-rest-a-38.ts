import { freelanceContracts } from './algorithms/rest-a/dp/freelance-contracts.js';
import { minimumRestDays } from './algorithms/rest-a/dp/minimum-rest-days.js';
import { optimalArrayGame } from './algorithms/rest-a/dp/optimal-array-game.js';
import { validPairings } from './algorithms/rest-a/dp/valid-pairings.js';
import { roomAllocation } from './algorithms/rest-a/heaps/room-allocation.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 38 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_38 = [
  freelanceContracts,
  roomAllocation,
  validPairings,
  optimalArrayGame,
  minimumRestDays,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
