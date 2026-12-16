import { graphValidTree } from './algorithms/rest/graphs/graph-valid-tree.js';
import { minimumKnightMoves } from './algorithms/rest/graphs/minimum-knight-moves.js';
import { numberOfConnectedComponentsInAnUndirectedGraph } from './algorithms/rest/graphs/number-of-connected-components-in-an-undirected-graph.js';
import { shortestPathToGetFood } from './algorithms/rest/graphs/shortest-path-to-get-food.js';
import { wallsAndGates } from './algorithms/rest/graphs/walls-and-gates.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 60 (builder C): graph problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_60 = [
  graphValidTree,
  numberOfConnectedComponentsInAnUndirectedGraph,
  shortestPathToGetFood,
  wallsAndGates,
  minimumKnightMoves,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
