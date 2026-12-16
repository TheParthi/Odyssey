import { inorderSuccessorInBst } from './algorithms/rest/bst/inorder-successor-in-bst.js';
import { buildBinaryExpressionTreeFromInfixExpression } from './algorithms/rest/trees/build-binary-expression-tree-from-infix-expression.js';
import { countNodesThatAreGreatEnough } from './algorithms/rest/trees/count-nodes-that-are-great-enough.js';
import { maximumSubtreeSum } from './algorithms/rest/trees/maximum-subtree-sum.js';
import { minimumFlipsInBinaryTreeToGetResult } from './algorithms/rest/trees/minimum-flips-in-binary-tree-to-get-result.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 54 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_54 = [
  minimumFlipsInBinaryTreeToGetResult,
  buildBinaryExpressionTreeFromInfixExpression,
  countNodesThatAreGreatEnough,
  maximumSubtreeSum,
  inorderSuccessorInBst,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
