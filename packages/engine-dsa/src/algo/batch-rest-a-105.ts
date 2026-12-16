import { binaryTreePaths } from './algorithms/rest-a/trees/binary-tree-paths.js';
import { invertBinaryTree } from './algorithms/rest-a/trees/invert-binary-tree.js';
import { pathSumIi } from './algorithms/rest-a/trees/path-sum-ii.js';
import { pathSum } from './algorithms/rest-a/trees/path-sum.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 105 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_105 = [
  pathSum,
  pathSumIi,
  binaryTreePaths,
  invertBinaryTree,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
