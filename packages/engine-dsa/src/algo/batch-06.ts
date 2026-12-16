import {
  checkPrimeII,
  checkSortedII,
  digitalRoot,
  factorialII,
  fibonacci,
  reverseArrayII,
  reverseStringI,
  stringPalindrome,
  sumArrayII,
  sumFirstN,
} from './algorithms/recursion/basics.js';
import type { AlgorithmDef } from './types.js';

/** Batch 6: the A2Z sheet's recursion warm-ups (positions 74–83), in sheet order. */
export const BATCH_06 = [
  sumFirstN,
  factorialII,
  sumArrayII,
  reverseStringI,
  stringPalindrome,
  checkPrimeII,
  reverseArrayII,
  checkSortedII,
  digitalRoot,
  fibonacci,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
