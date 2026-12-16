import { optimizeWaterDistributionInAVillage } from './algorithms/rest/graphs/optimize-water-distribution-in-a-village.js';
import { findShortestPathWithKHops } from './algorithms/rest/graphs/find-shortest-path-with-k-hops.js';
import { minimumOperationsToRemoveAdjacentOnesInMatrix } from './algorithms/rest/graphs/minimum-operations-to-remove-adjacent-ones-in-matrix.js';
import { minimumTimeToBreakLocksIi } from './algorithms/rest/graphs/minimum-time-to-break-locks-ii.js';
import { theMazeIII } from './algorithms/rest/graphs/the-maze-iii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 66 (builder C): graph problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_66 = [
  optimizeWaterDistributionInAVillage,
  findShortestPathWithKHops,
  minimumOperationsToRemoveAdjacentOnesInMatrix,
  minimumTimeToBreakLocksIi,
  theMazeIII,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
