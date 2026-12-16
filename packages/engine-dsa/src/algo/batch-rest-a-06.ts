import { minimumTimeForKVirusVariantsToSpread } from './algorithms/rest-a/binary-search/minimum-time-for-k-virus-variants-to-spread.js';
import { ifElseAdultTeenProblem } from './algorithms/rest-a/fundamentals/if-else-adult-teen-problem.js';
import { replaceAllZerosWithOnes } from './algorithms/rest-a/maths/replace-all-zeros-with-ones.js';
import { sumOfFibonacciNumbers } from './algorithms/rest-a/maths/sum-of-fibonacci-numbers.js';
import { removeBracketsFromAnAlgebraicExpression } from './algorithms/rest-a/stack-queue/remove-brackets-from-an-algebraic-expression.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 06 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_06 = [
  removeBracketsFromAnAlgebraicExpression,
  sumOfFibonacciNumbers,
  minimumTimeForKVirusVariantsToSpread,
  ifElseAdultTeenProblem,
  replaceAllZerosWithOnes,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
