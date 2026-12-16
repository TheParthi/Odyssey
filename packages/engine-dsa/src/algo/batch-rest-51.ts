import { closestLeafInABinaryTree } from './algorithms/rest/trees/closest-leaf-in-a-binary-tree.js';
import { findDistanceInABinaryTree } from './algorithms/rest/trees/find-distance-in-a-binary-tree.js';
import { findNearestRightNodeInBinaryTree } from './algorithms/rest/trees/find-nearest-right-node-in-binary-tree.js';
import { numberOfNodesWithValueOne } from './algorithms/rest/trees/number-of-nodes-with-value-one.js';
import { pathSumIV } from './algorithms/rest/trees/path-sum-iv.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 51 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_51 = [
  closestLeafInABinaryTree,
  findNearestRightNodeInBinaryTree,
  findDistanceInABinaryTree,
  numberOfNodesWithValueOne,
  pathSumIV,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
