import type { AlgorithmDef } from './types.js';
import { binarySearch } from './algorithms/binary-search.js';
import { hotelQueries } from './algorithms/hotel-queries.js';
import { insertionSort } from './algorithms/insertion-sort.js';
import { climbingStairs } from './algorithms/climbing-stairs.js';
import { dsu } from './algorithms/dsu.js';
import { dijkstra } from './algorithms/dijkstra.js';
import { islands } from './algorithms/islands.js';
import { kadane } from './algorithms/kadane.js';
import { kmpLps } from './algorithms/kmp-lps.js';
import { lcs } from './algorithms/lcs.js';
import { levelOrder } from './algorithms/level-order.js';
import { meetings } from './algorithms/meetings.js';
import { minHeap } from './algorithms/min-heap.js';
import { maxOnesKFlips } from './algorithms/max-ones-k-flips.js';
import { nextGreater } from './algorithms/next-greater.js';
import { reverseList } from './algorithms/reverse-list.js';
import { sieve } from './algorithms/sieve.js';
import { singleNumber } from './algorithms/single-number.js';
import { subsets } from './algorithms/subsets.js';
import { trie } from './algorithms/trie.js';
import { twoSum } from './algorithms/two-sum.js';
import { ALL_BATCHES } from './batches.js';

/**
 * Every implemented algorithm. The interface reads this list and nothing else to decide which
 * catalogue problems have a working workspace, so a problem is never shown as implemented
 * unless an entry here — and therefore the conformance test — covers it.
 */
export const ALGORITHMS: ReadonlyArray<AlgorithmDef<never, never>> = [
  twoSum,
  kadane,
  binarySearch,
  insertionSort,
  maxOnesKFlips,
  reverseList,
  nextGreater,
  levelOrder,
  minHeap,
  dijkstra,
  islands,
  meetings,
  climbingStairs,
  lcs,
  singleNumber,
  subsets,
  trie,
  dsu,
  sieve,
  kmpLps,
  hotelQueries,
  ...ALL_BATCHES,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;

export const ALGORITHM_BY_ID: ReadonlyMap<string, AlgorithmDef<never, never>> = new Map(
  ALGORITHMS.map((a) => [a.id, a]),
);

/** catalogue id → algorithm id. */
export const ALGORITHM_FOR_PROBLEM: ReadonlyMap<string, string> = new Map(
  ALGORITHMS.flatMap((a) => a.catalogueIds.map((c) => [c, a.id] as const)),
);
