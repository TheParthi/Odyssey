import { minimumOperationsToMakeTheArrayBeautiful } from './algorithms/rest-a/dp/minimum-operations-to-make-the-array-beautiful.js';
import { maximumCaloriesBurntFromJumps } from './algorithms/rest-a/greedy/maximum-calories-burnt-from-jumps.js';
import { maximumTransactionsWithoutNegativeBalance } from './algorithms/rest-a/heaps/maximum-transactions-without-negative-balance.js';
import { sequentialPathInGrid } from './algorithms/rest-a/recursion/sequential-path-in-grid.js';
import { lexicographicallySmallestStringAfterReverseII } from './algorithms/rest-a/strings/lexicographically-smallest-string-after-reverse-ii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 17 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_17 = [
  maximumTransactionsWithoutNegativeBalance,
  sequentialPathInGrid,
  minimumOperationsToMakeTheArrayBeautiful,
  maximumCaloriesBurntFromJumps,
  lexicographicallySmallestStringAfterReverseII,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
