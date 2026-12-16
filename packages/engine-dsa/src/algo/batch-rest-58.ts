import { designA3dBinaryMatrixWithEfficientLayerTracking } from './algorithms/rest/heaps/design-a-3d-binary-matrix-with-efficient-layer-tracking.js';
import { findMedianOfAnUnsortedArray } from './algorithms/rest/heaps/find-median-of-an-unsorted-array.js';
import { implementPqUsingHeaps } from './algorithms/rest/heaps/implement-pq-using-heaps.js';
import { makeThePrefixSumNonNegative } from './algorithms/rest/heaps/make-the-prefix-sum-non-negative.js';
import { mergeKSortedArrays } from './algorithms/rest/heaps/merge-k-sorted-arrays.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 58 (builder C): heap problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_58 = [
  designA3dBinaryMatrixWithEfficientLayerTracking,
  makeThePrefixSumNonNegative,
  findMedianOfAnUnsortedArray,
  implementPqUsingHeaps,
  mergeKSortedArrays,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
