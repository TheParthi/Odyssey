import { automorphicNumber } from './algorithms/rest/maths/automorphic-number.js';
import { checkIfALargeNumberIsDivisibleBy9 } from './algorithms/rest/maths/check-if-a-large-number-is-divisible-by-9.js';
import { checkIfANumberIsAHarshadNivenNumber } from './algorithms/rest/maths/check-if-a-number-is-a-harshad-niven-number.js';
import { checkIfANumberIsAStrongNumber } from './algorithms/rest/maths/check-if-a-number-is-a-strong-number.js';
import { sumOfNumbersInAGivenRange } from './algorithms/rest/maths/sum-of-numbers-in-a-given-range.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 112 (builder C): maths problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_112 = [
  sumOfNumbersInAGivenRange,
  checkIfALargeNumberIsDivisibleBy9,
  automorphicNumber,
  checkIfANumberIsAHarshadNivenNumber,
  checkIfANumberIsAStrongNumber,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
