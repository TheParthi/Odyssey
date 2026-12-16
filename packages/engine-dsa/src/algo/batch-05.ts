import { countOddArray, sumArray } from './algorithms/basics/arrays.js';
import { highestOccurring, secondHighestOccurring, sumHighLowFrequency } from './algorithms/basics/hashing.js';
import {
  isomorphicStrings,
  largestOddInString,
  longestCommonPrefix,
  palindromeCheck,
  reverseString,
  rotateString,
  sortCharsByFrequency,
  validAnagram,
} from './algorithms/basics/strings.js';
import type { AlgorithmDef } from './types.js';

/**
 * Batch 5: the A2Z sheet's basic arrays, hashing and strings (positions 57–71), in sheet order.
 * Positions 59 (check-sorted) and 60 (reverse-array) were built earlier and were upgraded in place
 * with brute approaches, so they are not listed here.
 */
export const BATCH_05 = [
  sumArray,
  countOddArray,
  highestOccurring,
  secondHighestOccurring,
  sumHighLowFrequency,
  reverseString,
  palindromeCheck,
  largestOddInString,
  longestCommonPrefix,
  isomorphicStrings,
  rotateString,
  validAnagram,
  sortCharsByFrequency,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
