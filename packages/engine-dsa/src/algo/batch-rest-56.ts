import { binarySearchTreeIteratorII } from './algorithms/rest/bst/binary-search-tree-iterator-ii.js';
import { depthOfBstGivenInsertionOrder } from './algorithms/rest/bst/depth-of-bst-given-insertion-order.js';
import { medianOfABinarySearchTreeLevel } from './algorithms/rest/bst/median-of-a-binary-search-tree-level.js';
import { splitBst } from './algorithms/rest/bst/split-bst.js';
import { twoSumBsts } from './algorithms/rest/bst/two-sum-bsts.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 56 (builder C): binary search tree problems from the owner's list that are not on
 * the Odyssey Sheet. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_56 = [splitBst, twoSumBsts, binarySearchTreeIteratorII, medianOfABinarySearchTreeLevel, depthOfBstGivenInsertionOrder] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
