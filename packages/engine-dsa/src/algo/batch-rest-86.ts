import { buyFlowers } from './algorithms/rest/greedy/buy-flowers.js';
import { minimizeProductSumOfTwoArrays } from './algorithms/rest/greedy/minimize-product-sum-of-two-arrays.js';
import { minimumNumberOfKeypresses } from './algorithms/rest/greedy/minimum-number-of-keypresses.js';
import { positiveArrayFormation } from './algorithms/rest/greedy/positive-array-formation.js';
import { removeInterval } from './algorithms/rest/greedy/remove-interval.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 86 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_86 = [
  minimizeProductSumOfTwoArrays,
  minimumNumberOfKeypresses,
  removeInterval,
  positiveArrayFormation,
  buyFlowers,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
