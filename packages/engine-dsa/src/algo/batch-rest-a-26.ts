import { moneySums } from './algorithms/rest-a/dp/money-sums.js';
import { squareFormation } from './algorithms/rest-a/dp/square-formation.js';
import { lexicographicalPaths } from './algorithms/rest-a/greedy/lexicographical-paths.js';
import { distinctValuesSubarrays } from './algorithms/rest-a/hashing/distinct-values-subarrays.js';
import { treeDistancesI } from './algorithms/rest-a/nary/tree-distances-i.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 26 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_26 = [
  treeDistancesI,
  distinctValuesSubarrays,
  squareFormation,
  lexicographicalPaths,
  moneySums,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
