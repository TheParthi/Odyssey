import { reorderList } from './algorithms/rest-a/linked-list/reorder-list.js';
import { reverseLinkedListIi } from './algorithms/rest-a/linked-list/reverse-linked-list-ii.js';
import { swapNodesInPairs } from './algorithms/rest-a/linked-list/swap-nodes-in-pairs.js';
import { maximumSumBstInBinaryTree } from './algorithms/rest-a/trees/maximum-sum-bst-in-binary-tree.js';
import { replaceWords } from './algorithms/rest-a/tries/replace-words.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-100 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_100 = [
  maximumSumBstInBinaryTree,
  reverseLinkedListIi,
  reorderList,
  swapNodesInPairs,
  replaceWords,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
