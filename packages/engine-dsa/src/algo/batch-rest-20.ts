import { altAndTabSimulation } from './algorithms/rest/hashing/alt-and-tab-simulation.js';
import { beforeAndAfterPuzzle } from './algorithms/rest/hashing/before-and-after-puzzle.js';
import { designOrderManagementSystem } from './algorithms/rest/hashing/design-order-management-system.js';
import { sortFeaturesByPopularity } from './algorithms/rest/hashing/sort-features-by-popularity.js';
import { widestPairOfIndicesWithEqualRangeSum } from './algorithms/rest/hashing/widest-pair-of-indices-with-equal-range-sum.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 20 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_20 = [
  sortFeaturesByPopularity,
  designOrderManagementSystem,
  widestPairOfIndicesWithEqualRangeSum,
  beforeAndAfterPuzzle,
  altAndTabSimulation,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
