import { findAllPalindromeNumbersInAGivenRange } from './algorithms/rest/maths/find-all-palindrome-numbers-in-a-given-range.js';
import { findSumOfApSeries } from './algorithms/rest/maths/find-sum-of-ap-series.js';
import { greatestOfTwoNumbers } from './algorithms/rest/maths/greatest-of-two-numbers.js';
import { sumOfFirstNNaturalNumbers } from './algorithms/rest/maths/sum-of-first-n-natural-numbers.js';
import { sumOfGpSeries } from './algorithms/rest/maths/sum-of-gp-series.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 111 (builder C): maths problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_111 = [
  findAllPalindromeNumbersInAGivenRange,
  findSumOfApSeries,
  greatestOfTwoNumbers,
  sumOfFirstNNaturalNumbers,
  sumOfGpSeries,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
