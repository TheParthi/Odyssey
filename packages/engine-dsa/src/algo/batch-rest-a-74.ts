import { countUp } from './algorithms/rest-a/maths/count-up.js';
import { divisibleBy3And5 } from './algorithms/rest-a/maths/divisible-by-3-and-5.js';
import { gradeCalculator } from './algorithms/rest-a/maths/grade-calculator.js';
import { positiveNegativeOrZero } from './algorithms/rest-a/maths/positive-negative-or-zero.js';
import { simpleInterestCalculator } from './algorithms/rest-a/maths/simple-interest-calculator.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 74 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_74 = [
  positiveNegativeOrZero,
  divisibleBy3And5,
  simpleInterestCalculator,
  gradeCalculator,
  countUp,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
