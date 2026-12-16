import { calculateThePowerOfANumberUsingBinaryExponentiation } from './algorithms/rest/recursion/calculate-the-power-of-a-number-using-binary-exponentiation.js';
import { closestFairInteger } from './algorithms/rest/recursion/closest-fair-integer.js';
import { convertObjectsToJsonString } from './algorithms/rest/recursion/convert-objects-to-json-string.js';
import { palindromePermutationIi } from './algorithms/rest/recursion/palindrome-permutation-ii.js';
import { undefinedToNull } from './algorithms/rest/recursion/undefined-to-null.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 91 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_91 = [
  closestFairInteger,
  palindromePermutationIi,
  undefinedToNull,
  convertObjectsToJsonString,
  calculateThePowerOfANumberUsingBinaryExponentiation,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
