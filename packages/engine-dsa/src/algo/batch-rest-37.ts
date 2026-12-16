import { checkMajorityInSortedArray } from './algorithms/rest/binary-search/check-if-a-number-is-a-majority-element-in-a-sorted-array.js';
import { cleaningWindows } from './algorithms/rest/binary-search/cleaning-windows.js';
import { maximumSizedArray } from './algorithms/rest/binary-search/maximum-sized-array.js';
import { missingNumberInArithmeticProgression } from './algorithms/rest/binary-search/missing-number-in-arithmetic-progression.js';
import { neighboursWithinKDistance } from './algorithms/rest/binary-search/neighbours-within-k-distance.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 37 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_37 = [
  cleaningWindows,
  neighboursWithinKDistance,
  checkMajorityInSortedArray,
  maximumSizedArray,
  missingNumberInArithmeticProgression,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
