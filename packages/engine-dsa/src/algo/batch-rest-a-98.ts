import { deleteAndEarn } from './algorithms/rest-a/dp/delete-and-earn.js';
import { dungeonGame } from './algorithms/rest-a/dp/dungeon-game.js';
import { minimumPathSum } from './algorithms/rest-a/dp/minimum-path-sum.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-98 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_98 = [
  deleteAndEarn,
  minimumPathSum,
  dungeonGame,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
