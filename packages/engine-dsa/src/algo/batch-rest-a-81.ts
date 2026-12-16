import { countOccurrencesOfATargetIi } from './algorithms/rest-a/recursion/count-occurrences-of-a-target-ii.js';
import { printArrayInReverse } from './algorithms/rest-a/recursion/print-array-in-reverse.js';
import { reverseNumberIii } from './algorithms/rest-a/recursion/reverse-number-iii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 81 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_81 = [
  reverseNumberIii,
  printArrayInReverse,
  countOccurrencesOfATargetIi,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
