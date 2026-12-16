import { firstLastOccurrence, floorCeilSorted } from './algorithms/arrays/bs-basics.js';
import { countSubarraysXorK, largestSubarraySum0, mergeSortedNoExtra } from './algorithms/arrays/hashing-sums.js';
import { countInversions, majorityElementII, repeatingAndMissing, reversePairs } from './algorithms/arrays/hard-arrays.js';
import { countOccurrencesSorted, minRotated, rotationCount, searchRotatedI, searchRotatedII, singleElementSorted } from './algorithms/arrays/bs-rotated.js';
import type { AlgorithmDef } from './types.js';

/**
 * Batch 9: Odyssey Sheet positions 115–140 (the last array FAQs, hashing FAQs, binary search
 * basics). Upgraded legacy problems stay registered where they were; only new ones are listed.
 */
export const BATCH_09 = [
  majorityElementII,
  repeatingAndMissing,
  countInversions,
  reversePairs,
  mergeSortedNoExtra,
  largestSubarraySum0,
  countSubarraysXorK,
  floorCeilSorted,
  firstLastOccurrence,
  searchRotatedI,
  searchRotatedII,
  minRotated,
  rotationCount,
  singleElementSorted,
  countOccurrencesSorted,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
