import { closestBinarySearchTreeValue } from './algorithms/rest/bst/closest-binary-search-tree-value.js';
import { inorderSuccessorInBstIi } from './algorithms/rest/bst/inorder-successor-in-bst-ii.js';
import { verifyPreorderSequenceInBinarySearchTree } from './algorithms/rest/bst/verify-preorder-sequence-in-binary-search-tree.js';
import { convertBinarySearchTreeToSortedDoublyLinkedList } from './algorithms/rest/bst/convert-binary-search-tree-to-sorted-doubly-linked-list.js';
import { largestBstSubtree } from './algorithms/rest/bst/largest-bst-subtree.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 55 (builder C): binary search tree problems from the owner's list that are not on
 * the Odyssey Sheet. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_55 = [
  closestBinarySearchTreeValue,
  inorderSuccessorInBstIi,
  verifyPreorderSequenceInBinarySearchTree,
  convertBinarySearchTreeToSortedDoublyLinkedList,
  largestBstSubtree,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
