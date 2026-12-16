import { comparePolynomialGrowth } from './algorithms/rest/arrays/compare-polynomial-growth.js';
import { findingEquilibriumIndexInAnArray } from './algorithms/rest/arrays/finding-equilibrium-index-in-an-array.js';
import { maximumProductOfThreeNumbers } from './algorithms/rest/arrays/maximum-product-of-three-numbers.js';
import { nearbyDuplicate } from './algorithms/rest/arrays/nearby-duplicate.js';
import { shortestWordDistance } from './algorithms/rest/arrays/shortest-word-distance.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 11 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_11 = [
  nearbyDuplicate,
  comparePolynomialGrowth,
  findingEquilibriumIndexInAnArray,
  maximumProductOfThreeNumbers,
  shortestWordDistance,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
