import { maximumAndMinimumOfAnArray } from './algorithms/rest-a/arrays/maximum-and-minimum-of-an-array.js';
import { print2dMatrix } from './algorithms/rest-a/arrays/print-2d-matrix.js';
import { sumOfEveryColumnIn2dMatrix } from './algorithms/rest-a/arrays/sum-of-every-column-in-2d-matrix.js';
import { sumOfEveryRowIn2dMatrix } from './algorithms/rest-a/arrays/sum-of-every-row-in-2d-matrix.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 77 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_77 = [
  maximumAndMinimumOfAnArray,
  print2dMatrix,
  sumOfEveryRowIn2dMatrix,
  sumOfEveryColumnIn2dMatrix,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
