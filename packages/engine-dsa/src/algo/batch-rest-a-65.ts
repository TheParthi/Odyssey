import { countDistinctBulbConfigurationsAfterExactPresses } from './algorithms/rest-a/bits/count-distinct-bulb-configurations-after-exact-presses.js';
import { countTripletsWithBitwiseAndZero } from './algorithms/rest-a/bits/count-triplets-with-bitwise-and-zero.js';
import { achievingTargetXor } from './algorithms/rest-a/dp/achieving-target-xor.js';
import { nonDecreasingArraysWithGivenDigitSums } from './algorithms/rest-a/dp/non-decreasing-arrays-with-given-digit-sums.js';
import { evaluateFractionExpression } from './algorithms/rest-a/maths/evaluate-fraction-expression.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 65 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_65 = [
  countDistinctBulbConfigurationsAfterExactPresses,
  evaluateFractionExpression,
  countTripletsWithBitwiseAndZero,
  nonDecreasingArraysWithGivenDigitSums,
  achievingTargetXor,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
