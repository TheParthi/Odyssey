import { twoDMatrixSum } from './algorithms/rest/arrays/2d-matrix-sum.js';
import { maximumDistanceBetweenUnequalWordsInArrayI } from './algorithms/rest/arrays/maximum-distance-between-unequal-words-in-array-i.js';
import { maximumElementInArray } from './algorithms/rest/arrays/maximum-element-in-array.js';
import { missingNumbersInTheRange } from './algorithms/rest/arrays/missing-numbers-in-the-range.js';
import { printArray } from './algorithms/rest/arrays/print-array.js';
import { reverseAnArrayI } from './algorithms/rest/arrays/reverse-an-array-i.js';
import { sumAndAverageOfAnArray } from './algorithms/rest/arrays/sum-and-average-of-an-array.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 14 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_14 = [
  maximumDistanceBetweenUnequalWordsInArrayI,
  missingNumbersInTheRange,
  maximumElementInArray,
  twoDMatrixSum,
  reverseAnArrayI,
  printArray,
  sumAndAverageOfAnArray,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
