import { minimumCostToMergeStones } from './algorithms/rest-a/dp/minimum-cost-to-merge-stones.js';
import { minimumObstacleRemovalToReachCorner } from './algorithms/rest-a/graphs/minimum-obstacle-removal-to-reach-corner.js';
import { redundantConnection } from './algorithms/rest-a/graphs/redundant-connection.js';
import { ipo } from './algorithms/rest-a/heaps/ipo.js';
import { minimumCostToHireKWorkers } from './algorithms/rest-a/heaps/minimum-cost-to-hire-k-workers.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 103 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_103 = [
  ipo,
  minimumCostToHireKWorkers,
  minimumObstacleRemovalToReachCorner,
  redundantConnection,
  minimumCostToMergeStones,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
