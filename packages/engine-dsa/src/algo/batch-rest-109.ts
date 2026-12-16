import { checkWhetherAFloatingPointNumberIsEvenOrOdd } from './algorithms/rest/maths/check-whether-a-floating-point-number-is-even-or-odd.js';
import { expressNumberAsSumOfTwoPrimes } from './algorithms/rest/maths/express-number-as-sum-of-two-primes.js';
import { findTheKthLuckyNumber } from './algorithms/rest/maths/find-the-kth-lucky-number.js';
import { numberOfSingleDivisorTriplets } from './algorithms/rest/maths/number-of-single-divisor-triplets.js';
import { winOrLose } from './algorithms/rest/maths/win-or-lose.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 109 (builder C): maths problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_109 = [
  findTheKthLuckyNumber,
  numberOfSingleDivisorTriplets,
  winOrLose,
  expressNumberAsSumOfTwoPrimes,
  checkWhetherAFloatingPointNumberIsEvenOrOdd,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
