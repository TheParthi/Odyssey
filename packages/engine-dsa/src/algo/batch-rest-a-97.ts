import { minCostClimbingStairs } from './algorithms/rest-a/dp/min-cost-climbing-stairs.js';
import { pacificAtlanticWaterFlow } from './algorithms/rest-a/graphs/pacific-atlantic-water-flow.js';
import { shortestPathInBinaryMatrix } from './algorithms/rest-a/graphs/shortest-path-in-binary-matrix.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-97 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_97 = [
  pacificAtlanticWaterFlow,
  minCostClimbingStairs,
  shortestPathInBinaryMatrix,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
