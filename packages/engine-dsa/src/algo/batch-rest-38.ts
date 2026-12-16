import { arrayUpperBound } from './algorithms/rest/binary-search/array-upper-bound.js';
import { divideChocolate } from './algorithms/rest/binary-search/divide-chocolate.js';
import { fixedPoint } from './algorithms/rest/binary-search/fixed-point.js';
import { maximumAverageSubarrayII } from './algorithms/rest/binary-search/maximum-average-subarray-ii.js';
import { minimumOperationsToMakeNumbersNonPositive } from './algorithms/rest/binary-search/minimum-operations-to-make-numbers-non-positive.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 38 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_38 = [
  fixedPoint,
  arrayUpperBound,
  divideChocolate,
  maximumAverageSubarrayII,
  minimumOperationsToMakeNumbersNonPositive,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
