import { evenOddBitwiseOperations } from './algorithms/rest-a/bits/even-odd-bitwise-operations.js';
import { roundTrip } from './algorithms/rest-a/graphs/round-trip.js';
import { digitSum } from './algorithms/rest-a/maths/digit-sum.js';
import { largestOfThreeNumbers } from './algorithms/rest-a/maths/largest-of-three-numbers.js';
import { largestOfTwoNumbers } from './algorithms/rest-a/maths/largest-of-two-numbers.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 40 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_40 = [
  evenOddBitwiseOperations,
  largestOfTwoNumbers,
  roundTrip,
  largestOfThreeNumbers,
  digitSum,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
