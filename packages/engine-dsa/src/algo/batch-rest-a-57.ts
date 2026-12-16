import { dungeonRuns } from './algorithms/rest-a/binary-search/dungeon-runs.js';
import { makingABinaryPalindrome } from './algorithms/rest-a/binary-search/making-a-binary-palindrome.js';
import { arithmeticOperation } from './algorithms/rest-a/fundamentals/arithmetic-operation.js';
import { relationalOperators } from './algorithms/rest-a/fundamentals/relational-operators.js';
import { sumOfKDigitNumbers } from './algorithms/rest-a/maths/sum-of-k-digit-numbers.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-57 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_57 = [
  makingABinaryPalindrome,
  dungeonRuns,
  sumOfKDigitNumbers,
  arithmeticOperation,
  relationalOperators,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
