import { cloneGraph } from './algorithms/rest/graphs/clone-graph.js';
import { findMedianInAStream } from './algorithms/rest/heaps/find-median-in-a-stream.js';
import { makeArrayNonDecreasingOrNonIncreasing } from './algorithms/rest/heaps/make-array-non-decreasing-or-non-increasing.js';
import { minimumTimeToBuildBlocks } from './algorithms/rest/heaps/minimum-time-to-build-blocks.js';
import { rearrangeStringKDistanceApart } from './algorithms/rest/heaps/rearrange-string-k-distance-apart.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 59 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_59 = [
  findMedianInAStream,
  rearrangeStringKDistanceApart,
  makeArrayNonDecreasingOrNonIncreasing,
  minimumTimeToBuildBlocks,
  cloneGraph,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
