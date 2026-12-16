import { reverseNumberIi } from './algorithms/rest-a/maths/reverse-number-ii.js';
import { sumTillNI } from './algorithms/rest-a/maths/sum-till-n-i.js';
import { printArrayRecursive } from './algorithms/rest-a/recursion/print-array-recursive.js';
import { palindromeStringExact } from './algorithms/rest-a/strings/palindrome-string-exact.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 107 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_107 = [
  sumTillNI,
  reverseNumberIi,
  printArrayRecursive,
  palindromeStringExact,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
