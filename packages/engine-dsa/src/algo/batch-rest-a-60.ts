import { countGoodSubarrays } from './algorithms/rest-a/bits/count-good-subarrays.js';
import { minimumGatesToConnectAllRegions } from './algorithms/rest-a/graphs/minimum-gates-to-connect-all-regions.js';
import { minimumAbsoluteDistanceBetweenMirrorPairs } from './algorithms/rest-a/hashing/minimum-absolute-distance-between-mirror-pairs.js';
import { minimumSubarrayLengthWithDistinctSumAtLeastK } from './algorithms/rest-a/hashing/minimum-subarray-length-with-distinct-sum-at-least-k.js';
import { mergeAdjacentEqualElements } from './algorithms/rest-a/stack-queue/merge-adjacent-equal-elements.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 60 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_60 = [
  minimumSubarrayLengthWithDistinctSumAtLeastK,
  countGoodSubarrays,
  minimumAbsoluteDistanceBetweenMirrorPairs,
  mergeAdjacentEqualElements,
  minimumGatesToConnectAllRegions,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
