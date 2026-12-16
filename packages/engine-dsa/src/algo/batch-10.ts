import { kokoBananas, minDaysBouquets, nthRoot, shipCapacity, smallestDivisor, sqrtFloor } from './algorithms/arrays/bs-answers-1.js';
import { aggressiveCows, bookAllocation, findPeak, kthMissingPositive, medianTwoSorted, paintersPartition } from './algorithms/arrays/bs-answers-2.js';
import { kthOfTwoSorted, minMaxGasDistance, rowMaxOnes, search2dMatrix, search2dMatrixII, splitArrayLargestSum } from './algorithms/arrays/bs-answers-3.js';
import { findPeak2d, matrixMedian } from './algorithms/arrays/bs-2d.js';
import { maxParenDepth, removeOuterParens, romanToInteger, stringToInteger } from './algorithms/strings/strings-medium-1.js';
import type { AlgorithmDef } from './types.js';

/** Batch 10: Odyssey Sheet positions 141 onward (binary search on answers, 2D, …), in sheet order. */
export const BATCH_10 = [
  sqrtFloor,
  nthRoot,
  smallestDivisor,
  kokoBananas,
  minDaysBouquets,
  shipCapacity,
  kthMissingPositive,
  paintersPartition,
  aggressiveCows,
  bookAllocation,
  findPeak,
  medianTwoSorted,
  kthOfTwoSorted,
  minMaxGasDistance,
  splitArrayLargestSum,
  rowMaxOnes,
  search2dMatrix,
  search2dMatrixII,
  findPeak2d,
  matrixMedian,
  removeOuterParens,
  maxParenDepth,
  romanToInteger,
  stringToInteger,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
