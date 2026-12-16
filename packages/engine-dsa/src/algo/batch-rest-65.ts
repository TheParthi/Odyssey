import { checkForContradictionsInEquations } from './algorithms/rest/graphs/check-for-contradictions-in-equations.js';
import { distanceToACycleInUndirectedGraph } from './algorithms/rest/graphs/distance-to-a-cycle-in-undirected-graph.js';
import { findTheClosestMarkedNode } from './algorithms/rest/graphs/find-the-closest-marked-node.js';
import { numberOfDistinctIslandsII } from './algorithms/rest/graphs/number-of-distinct-islands-ii.js';
import { shortestDistanceFromAllBuildings } from './algorithms/rest/graphs/shortest-distance-from-all-buildings.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 65 (builder C): graph problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_65 = [
  findTheClosestMarkedNode,
  shortestDistanceFromAllBuildings,
  numberOfDistinctIslandsII,
  checkForContradictionsInEquations,
  distanceToACycleInUndirectedGraph,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
