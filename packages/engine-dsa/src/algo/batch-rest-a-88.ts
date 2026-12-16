import { ackermannQueries } from './algorithms/rest-a/recursion/ackermann-queries.js';
import { knowYourTree } from './algorithms/rest-a/trees/know-your-tree.js';
import { representTheNetwork } from './algorithms/rest-a/graphs/represent-the-network.js';
import { reachableCities } from './algorithms/rest-a/graphs/reachable-cities.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 88 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_88 = [
  ackermannQueries,
  knowYourTree,
  representTheNetwork,
  reachableCities,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
