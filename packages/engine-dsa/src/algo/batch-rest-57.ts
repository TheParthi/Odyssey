import { closestBinarySearchTreeValueIi } from './algorithms/rest/bst/closest-binary-search-tree-value-ii.js';
import { greatTree } from './algorithms/rest/bst/great-tree.js';
import { highFive } from './algorithms/rest/heaps/high-five.js';
import { kNearestIntegers } from './algorithms/rest/heaps/k-nearest-integers.js';
import { minimumOperationsToExceedTarget } from './algorithms/rest/heaps/minimum-operations-to-exceed-target.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 57 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_57 = [
  greatTree,
  closestBinarySearchTreeValueIi,
  kNearestIntegers,
  minimumOperationsToExceedTarget,
  highFive,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
