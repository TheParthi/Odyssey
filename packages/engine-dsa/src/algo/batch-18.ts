import { buildHeap, heapSort, heapify, isMinHeap, maxHeap, minToMaxHeap } from './algorithms/heap/heap-1.js';
import { kthLargestArray, kthLargestStream, mergeKSortedLists, replaceByRank, sortKSorted, taskScheduler } from './algorithms/heap/heap-2.js';
import { connectSticks, designTwitter, handOfStraights, maxSumCombination, medianStream, topKFrequent } from './algorithms/heap/heap-3.js';
import type { AlgorithmDef } from './types.js';

/** Batch 18: Odyssey Sheet positions 359–377 (heaps), in sheet order. min-heap (361) is upgraded in place. */
export const BATCH_18 = [
  heapify,
  buildHeap,
  maxHeap,
  isMinHeap,
  minToMaxHeap,
  heapSort,
  kthLargestArray,
  kthLargestStream,
  sortKSorted,
  mergeKSortedLists,
  replaceByRank,
  taskScheduler,
  handOfStraights,
  designTwitter,
  connectSticks,
  maxSumCombination,
  medianStream,
  topKFrequent,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
