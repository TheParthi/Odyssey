import { biggestSquare } from './algorithms/rest-a/dp/biggest-square.js';
import { gridPaths } from './algorithms/rest-a/dp/grid-paths.js';
import { removingDigits } from './algorithms/rest-a/dp/removing-digits.js';
import { theBookSeller } from './algorithms/rest-a/dp/the-book-seller.js';
import { validRestaurantPaths } from './algorithms/rest-a/nary/valid-restaurant-paths.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 23 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_23 = [
  removingDigits,
  gridPaths,
  theBookSeller,
  validRestaurantPaths,
  biggestSquare,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
