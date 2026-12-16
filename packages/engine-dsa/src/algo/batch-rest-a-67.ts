import { minimumStickersToFormTarget } from './algorithms/rest-a/dp/minimum-stickers-to-form-target.js';
import { minimumStepsToCutTreesInHeightOrder } from './algorithms/rest-a/graphs/minimum-steps-to-cut-trees-in-height-order.js';
import { lexicographicallySmallestQueueString } from './algorithms/rest-a/strings/lexicographically-smallest-queue-string.js';
import { prisonCellsStateAfterNDays } from './algorithms/rest-a/bits/prison-cells-state-after-n-days.js';
import { palindromicPathQueriesInATree } from './algorithms/rest-a/range/palindromic-path-queries-in-a-tree.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 67 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_67 = [
  minimumStepsToCutTreesInHeightOrder,
  minimumStickersToFormTarget,
  lexicographicallySmallestQueueString,
  prisonCellsStateAfterNDays,
  palindromicPathQueriesInATree,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
