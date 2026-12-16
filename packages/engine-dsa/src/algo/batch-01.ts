import type { AlgorithmDef } from './types.js';
import { lowerBound, searchInsert, upperBound } from './algorithms/bounds.js';
import { checkSorted } from './algorithms/check-sorted.js';
import { countFrequencies } from './algorithms/count-frequencies.js';
import { largestElement } from './algorithms/largest-element.js';
import { leftRotateK } from './algorithms/left-rotate-k.js';
import { majorityElement } from './algorithms/majority-element.js';
import { maxConsecutiveOnes } from './algorithms/max-consecutive-ones.js';
import { missingNumber } from './algorithms/missing-number.js';
import { moveZeros } from './algorithms/move-zeros.js';
import { removeDuplicatesSorted } from './algorithms/remove-duplicates-sorted.js';
import { reverseArray } from './algorithms/reverse-array.js';
import { secondLargest } from './algorithms/second-largest.js';
import { sortColors } from './algorithms/sort-colors.js';

/**
 * Problem-bank batch 1 (2026-12-07): fifteen array, binary-search-bound and frequency-map
 * problems, built on the existing array and hash pictures.
 * Spread into `ALGORITHMS` in `registry.ts`; `batch.conformance.test.ts` adds the source-credit rule.
 */
export const BATCH_01: ReadonlyArray<AlgorithmDef<never, never>> = [
  largestElement,
  secondLargest,
  checkSorted,
  reverseArray,
  leftRotateK,
  moveZeros,
  removeDuplicatesSorted,
  maxConsecutiveOnes,
  missingNumber,
  majorityElement,
  sortColors,
  lowerBound,
  upperBound,
  searchInsert,
  countFrequencies,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
