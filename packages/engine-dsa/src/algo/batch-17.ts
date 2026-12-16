import { treeAllOrders, treeInorder, treeMaxDepth, treePostorder, treePreorder } from './algorithms/tree/traversals-1.js';
import { childrenSumProperty, treeBalanced, treeDiameter, treeIdentical, treeMaxPathSum, treeSymmetric } from './algorithms/tree/trees-2.js';
import { treeBottomView, treeBoundary, treeRightView, treeTopView, treeVerticalOrder, treeZigzag } from './algorithms/tree/trees-3.js';
import { treeBurnTime, treeCountComplete, treeDistanceK, treeLca, treeMaxWidth, treeRootLeafPaths } from './algorithms/tree/trees-4.js';
import { treeFlatten, treeFromPostIn, treeFromPreIn, treeMorrisInorder, treeMorrisPreorder, treeSerialize, treeUniqueRequirements } from './algorithms/tree/trees-5.js';
import { bstDelete, bstFloorCeil, bstInsert, bstKth, bstMinMax, bstSearch, isBst } from './algorithms/tree/bst-1.js';
import { bstFromPreorder, bstIterator, bstLca, bstRecover, bstSuccPred, bstTwoSum, largestBst } from './algorithms/tree/bst-2.js';
import type { AlgorithmDef } from './types.js';

/** Batch 17: Odyssey Sheet positions 312–357 (binary trees and binary search trees), in sheet order. level-order (315) is upgraded in place. */
export const BATCH_17 = [
  treeInorder,
  treePreorder,
  treePostorder,
  treeAllOrders,
  treeMaxDepth,
  treeIdentical,
  treeBalanced,
  treeDiameter,
  treeMaxPathSum,
  treeSymmetric,
  childrenSumProperty,
  treeZigzag,
  treeBoundary,
  treeVerticalOrder,
  treeTopView,
  treeBottomView,
  treeRightView,
  treeRootLeafPaths,
  treeLca,
  treeMaxWidth,
  treeDistanceK,
  treeBurnTime,
  treeCountComplete,
  treeFlatten,
  treeUniqueRequirements,
  treeFromPreIn,
  treeFromPostIn,
  treeSerialize,
  treeMorrisInorder,
  treeMorrisPreorder,
  bstSearch,
  bstFloorCeil,
  bstMinMax,
  bstInsert,
  bstDelete,
  bstKth,
  isBst,
  bstLca,
  bstFromPreorder,
  bstSuccPred,
  bstIterator,
  bstTwoSum,
  bstRecover,
  largestBst,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
