import { sumOfSortableIntegers } from './algorithms/rest-a/arrays/sum-of-sortable-integers.js';
import { sortItemsByGroupsRespectingDependencies } from './algorithms/rest-a/graphs/sort-items-by-groups-respecting-dependencies.js';
import { minimumOperationsToReachTargetArray } from './algorithms/rest-a/hashing/minimum-operations-to-reach-target-array.js';
import { aSpruceTree } from './algorithms/rest-a/nary/a-spruce-tree.js';
import { cuttingEdgesOfATree } from './algorithms/rest-a/nary/cutting-edges-of-a-tree.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 55 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_55 = [
  sortItemsByGroupsRespectingDependencies,
  cuttingEdgesOfATree,
  aSpruceTree,
  sumOfSortableIntegers,
  minimumOperationsToReachTargetArray,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
