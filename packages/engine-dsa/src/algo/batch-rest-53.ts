import { checkIfAStringIsAValidSequenceFromRootToLeavesPathInABinaryTree } from './algorithms/rest/trees/check-if-a-string-is-a-valid-sequence-from-root-to-leaves-path-in-a-binary-tree.js';
import { extractKthCharacterFromTheRopeTree } from './algorithms/rest/trees/extract-kth-character-from-the-rope-tree.js';
import { findAllTheLonelyNodes } from './algorithms/rest/trees/find-all-the-lonely-nodes.js';
import { isArrayAPreorderOfSomeBinaryTree } from './algorithms/rest/trees/is-array-a-preorder-of-some-binary-tree.js';
import { treeGreatness } from './algorithms/rest/trees/tree-greatness.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 53 (builder C): binary-tree problems from the owner's list that are not on the
 * Odyssey Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts,
 * so its trace is its own listing running.
 */
export const BATCH_REST_53 = [
  isArrayAPreorderOfSomeBinaryTree,
  treeGreatness,
  checkIfAStringIsAValidSequenceFromRootToLeavesPathInABinaryTree,
  extractKthCharacterFromTheRopeTree,
  findAllTheLonelyNodes,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
