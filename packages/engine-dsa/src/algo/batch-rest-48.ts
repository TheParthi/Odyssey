import { boundaryOfBinaryTree } from './algorithms/rest/trees/boundary-of-binary-tree.js';
import { lowestCommonAncestorOfABinaryTreeIii } from './algorithms/rest/trees/lowest-common-ancestor-of-a-binary-tree-iii.js';
import { binaryTreeVerticalOrderTraversal } from './algorithms/rest/trees/binary-tree-vertical-order-traversal.js';
import { findLeavesOfBinaryTree } from './algorithms/rest/trees/find-leaves-of-binary-tree.js';
import { countUnivalueSubtrees } from './algorithms/rest/trees/count-univalue-subtrees.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 48 (builder C): binary-tree problems from the owner's list that are not on the
 * Odyssey Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts,
 * so its trace is its own listing running.
 */
export const BATCH_REST_48 = [
  boundaryOfBinaryTree,
  lowestCommonAncestorOfABinaryTreeIii,
  binaryTreeVerticalOrderTraversal,
  findLeavesOfBinaryTree,
  countUnivalueSubtrees,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
