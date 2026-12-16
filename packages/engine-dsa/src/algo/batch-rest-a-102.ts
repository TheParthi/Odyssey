import { findKPairsWithSmallestSums } from './algorithms/rest-a/heaps/find-k-pairs-with-smallest-sums.js';
import { lastStoneWeight } from './algorithms/rest-a/heaps/last-stone-weight.js';
import { singleThreadedCpu } from './algorithms/rest-a/heaps/single-threaded-cpu.js';
import { smallestRangeCoveringElementsFromKLists } from './algorithms/rest-a/heaps/smallest-range-covering-elements-from-k-lists.js';
import { reorganizeString } from './algorithms/rest-a/strings/reorganize-string.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 102 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_102 = [
  findKPairsWithSmallestSums,
  smallestRangeCoveringElementsFromKLists,
  lastStoneWeight,
  reorganizeString,
  singleThreadedCpu,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
