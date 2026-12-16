import { allPathsFromSourceLeadToDestination } from './algorithms/rest/graphs/all-paths-from-source-lead-to-destination.js';
import { determineSimpleGraph } from './algorithms/rest/graphs/determine-simple-graph.js';
import { numberOfUniqueCategories } from './algorithms/rest/graphs/number-of-unique-categories.js';
import { pathsInMazeThatLeadToSameRoom } from './algorithms/rest/graphs/paths-in-maze-that-lead-to-same-room.js';
import { sumOfRemotenessOfAllCells } from './algorithms/rest/graphs/sum-of-remoteness-of-all-cells.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 64 (builder C): graph problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_64 = [
  pathsInMazeThatLeadToSameRoom,
  sumOfRemotenessOfAllCells,
  allPathsFromSourceLeadToDestination,
  numberOfUniqueCategories,
  determineSimpleGraph,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
