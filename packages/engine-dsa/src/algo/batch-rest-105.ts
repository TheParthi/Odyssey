import { countTheNumberOfGoodSubsequences } from './algorithms/rest/maths/count-the-number-of-good-subsequences.js';
import { mostExpensiveItemThatCanNotBeBought } from './algorithms/rest/maths/most-expensive-item-that-can-not-be-bought.js';
import { closestNodeToPathInTree } from './algorithms/rest/nary/closest-node-to-path-in-tree.js';
import { findTheLastMarkedNodesInTree } from './algorithms/rest/nary/find-the-last-marked-nodes-in-tree.js';
import { moveSubTreeOfNAryTree } from './algorithms/rest/nary/move-sub-tree-of-n-ary-tree.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 105 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_105 = [
  closestNodeToPathInTree,
  findTheLastMarkedNodesInTree,
  moveSubTreeOfNAryTree,
  countTheNumberOfGoodSubsequences,
  mostExpensiveItemThatCanNotBeBought,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
