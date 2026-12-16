import { tweetCountsPerFrequency } from './algorithms/rest-a/ordered/tweet-counts-per-frequency.js';
import { snapshotArray } from './algorithms/rest-a/binary-search/snapshot-array.js';
import { minimumOperationsToBuildNAs } from './algorithms/rest-a/maths/minimum-operations-to-build-n-as.js';
import { stockPriceFluctuation } from './algorithms/rest-a/ordered/stock-price-fluctuation.js';
import { smallestNumberInInfiniteSet } from './algorithms/rest-a/heaps/smallest-number-in-infinite-set.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 72 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_72 = [
  tweetCountsPerFrequency,
  snapshotArray,
  minimumOperationsToBuildNAs,
  stockPriceFluctuation,
  smallestNumberInInfiniteSet,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
