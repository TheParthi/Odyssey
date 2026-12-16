import type { AlgorithmDef } from './types.js';
import { findDuplicate } from './algorithms/find-duplicate.js';
import { leaders } from './algorithms/leaders.js';
import { longestConsecutive } from './algorithms/longest-consecutive.js';
import { maxProductSubarray } from './algorithms/max-product-subarray.js';
import { nextPermutation } from './algorithms/next-permutation.js';
import { countSubarraysSumK, longestSubarraySumK } from './algorithms/prefix-sum-k.js';
import { rearrangeBySign } from './algorithms/rearrange-by-sign.js';
import { stockBuySell } from './algorithms/stock-buy-sell.js';
import { threeSum } from './algorithms/three-sum.js';

/** Problem-bank batch 2 (2026-12-07): core array and hashing problems from the A2Z sheet. */
export const BATCH_02: ReadonlyArray<AlgorithmDef<never, never>> = [
  leaders,
  rearrangeBySign,
  stockBuySell,
  maxProductSubarray,
  nextPermutation,
  findDuplicate,
  threeSum,
  longestConsecutive,
  countSubarraysSumK,
  longestSubarraySumK,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
