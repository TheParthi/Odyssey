import { leftRotateOne, linearSearch } from './algorithms/arrays/fundamentals.js';
import { intersectionSorted, unionSorted } from './algorithms/arrays/two-arrays.js';
import { pascalTriangleI, pascalTriangleII, pascalTriangleIII, spiralMatrix } from './algorithms/arrays/matrix-pascal.js';
import { fourSum, rotateMatrix, setMatrixZeroes } from './algorithms/arrays/matrix-sums.js';
import type { AlgorithmDef } from './types.js';

/**
 * Batch 8: the A2Z sheet's array step (positions 91–114), in sheet order. Problems that already
 * existed (largest element, second largest, …) stay registered in registry.ts and were upgraded
 * in place; only the new ones are listed here.
 */
export const BATCH_08 = [
  linearSearch,
  leftRotateOne,
  unionSorted,
  intersectionSorted,
  spiralMatrix,
  pascalTriangleI,
  pascalTriangleII,
  pascalTriangleIII,
  rotateMatrix,
  setMatrixZeroes,
  fourSum,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
