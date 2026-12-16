import { campusBikes } from './algorithms/rest/greedy/campus-bikes.js';
import { maximumNumberOfPotholesThatCanBeFixed } from './algorithms/rest/greedy/maximum-number-of-potholes-that-can-be-fixed.js';
import { putBoxesIntoTheWarehouseIi } from './algorithms/rest/greedy/put-boxes-into-the-warehouse-ii.js';
import { shortestWayToFormString } from './algorithms/rest/greedy/shortest-way-to-form-string.js';
import { subsequenceOfSizeKWithTheLargestEvenSum } from './algorithms/rest/greedy/subsequence-of-size-k-with-the-largest-even-sum.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 82 (builder C): greedy problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_82 = [
  subsequenceOfSizeKWithTheLargestEvenSum,
  campusBikes,
  maximumNumberOfPotholesThatCanBeFixed,
  putBoxesIntoTheWarehouseIi,
  shortestWayToFormString,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
