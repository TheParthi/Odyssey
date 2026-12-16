import { criticalAndPseudoCriticalEdgesInMst } from './algorithms/rest-a/graphs/critical-and-pseudo-critical-edges-in-mst.js';
import { peopleLeavingQueries } from './algorithms/rest-a/graphs/people-leaving-queries.js';
import { treeCutting } from './algorithms/rest-a/binary-search/tree-cutting.js';
import { distanceInATree } from './algorithms/rest-a/nary/distance-in-a-tree.js';
import { maximizeTheRoot } from './algorithms/rest-a/nary/maximize-the-root.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 54 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_54 = [
  criticalAndPseudoCriticalEdgesInMst,
  distanceInATree,
  peopleLeavingQueries,
  treeCutting,
  maximizeTheRoot,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
