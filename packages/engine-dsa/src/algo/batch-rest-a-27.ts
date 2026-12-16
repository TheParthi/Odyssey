import { maximalArrayGame } from './algorithms/rest-a/dp/maximal-array-game.js';
import { mountainGliding } from './algorithms/rest-a/dp/mountain-gliding.js';
import { setsOfEqualSum } from './algorithms/rest-a/dp/sets-of-equal-sum.js';
import { primeSumWithAdjacentPrimes } from './algorithms/rest-a/maths/prime-sum-with-adjacent-primes.js';
import { nestedRangesCheck } from './algorithms/rest-a/sorting/nested-ranges-check.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 27 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_27 = [
  maximalArrayGame,
  nestedRangesCheck,
  primeSumWithAdjacentPrimes,
  setsOfEqualSum,
  mountainGliding,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
