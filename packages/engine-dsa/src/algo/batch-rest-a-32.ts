import { adjacentDigits } from './algorithms/rest-a/dp/adjacent-digits.js';
import { finalMexToZero } from './algorithms/rest-a/greedy/final-mex-to-zero.js';
import { minimumCostToBuyAllFigures } from './algorithms/rest-a/greedy/minimum-cost-to-buy-all-figures.js';
import { almostPrime } from './algorithms/rest-a/maths/almost-prime.js';
import { gcdOfPairwiseLcms } from './algorithms/rest-a/maths/gcd-of-pairwise-lcms.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-32 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_32 = [
  gcdOfPairwiseLcms,
  almostPrime,
  adjacentDigits,
  finalMexToZero,
  minimumCostToBuyAllFigures,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
