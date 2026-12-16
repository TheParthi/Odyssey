import { bombEnemy } from './algorithms/rest/dp/bomb-enemy.js';
import { findTheDerangementOfAnArray } from './algorithms/rest/dp/find-the-derangement-of-an-array.js';
import { maximumSubarraySumAfterOneOperation } from './algorithms/rest/dp/maximum-subarray-sum-after-one-operation.js';
import { minimizingArrayAfterReplacingPairsWithTheirProduct } from './algorithms/rest/dp/minimizing-array-after-replacing-pairs-with-their-product.js';
import { tossStrangeCoins } from './algorithms/rest/dp/toss-strange-coins.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 69 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_69 = [
  bombEnemy,
  minimizingArrayAfterReplacingPairsWithTheirProduct,
  findTheDerangementOfAnArray,
  maximumSubarraySumAfterOneOperation,
  tossStrangeCoins,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
