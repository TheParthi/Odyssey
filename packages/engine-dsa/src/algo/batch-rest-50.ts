import { binaryTreeUpsideDown } from './algorithms/rest/trees/binary-tree-upside-down.js';
import { cloneBinaryTreeWithRandomPointer } from './algorithms/rest/trees/clone-binary-tree-with-random-pointer.js';
import { correctABinaryTree } from './algorithms/rest/trees/correct-a-binary-tree.js';
import { countNodesEqualToSumOfDescendants } from './algorithms/rest/trees/count-nodes-equal-to-sum-of-descendants.js';
import { equalTreePartition } from './algorithms/rest/trees/equal-tree-partition.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 50 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_50 = [
  binaryTreeUpsideDown,
  cloneBinaryTreeWithRandomPointer,
  correctABinaryTree,
  countNodesEqualToSumOfDescendants,
  equalTreePartition,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
