import { checkBinaryTreeShapes } from './algorithms/rest-a/trees/check-binary-tree-shapes.js';
import { updateAKeyInABst } from './algorithms/rest-a/bst/update-a-key-in-a-bst.js';
import { maximumSumCircularSubarray } from './algorithms/rest-a/arrays/maximum-sum-circular-subarray.js';
import { productOfArrayExceptSelf } from './algorithms/rest-a/arrays/product-of-array-except-self.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 91 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_91 = [
  checkBinaryTreeShapes,
  updateAKeyInABst,
  maximumSumCircularSubarray,
  productOfArrayExceptSelf,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
