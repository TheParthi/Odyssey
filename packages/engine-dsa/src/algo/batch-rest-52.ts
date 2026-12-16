import { changeTheRootOfABinaryTree } from './algorithms/rest/trees/change-the-root-of-a-binary-tree.js';
import { checkIfTwoExpressionTreesAreEquivalent } from './algorithms/rest/trees/check-if-two-expression-trees-are-equivalent.js';
import { designAnExpressionTreeWithEvaluateFunction } from './algorithms/rest/trees/design-an-expression-tree-with-evaluate-function.js';
import { findTheLevelOfTreeWithMinimumSum } from './algorithms/rest/trees/find-the-level-of-tree-with-minimum-sum.js';
import { maximumAverageSubtree } from './algorithms/rest/trees/maximum-average-subtree.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 52 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_52 = [
  changeTheRootOfABinaryTree,
  checkIfTwoExpressionTreesAreEquivalent,
  designAnExpressionTreeWithEvaluateFunction,
  findTheLevelOfTreeWithMinimumSum,
  maximumAverageSubtree,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
