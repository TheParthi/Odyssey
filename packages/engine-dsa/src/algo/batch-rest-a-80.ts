import { searchIn2dMatrix } from './algorithms/rest-a/arrays/search-in-2d-matrix.js';
import { digitCounterIii } from './algorithms/rest-a/recursion/digit-counter-iii.js';
import { powerOfANumber } from './algorithms/rest-a/recursion/power-of-a-number.js';
import { productOfDigitsIi } from './algorithms/rest-a/recursion/product-of-digits-ii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 80 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_80 = [
  powerOfANumber,
  searchIn2dMatrix,
  digitCounterIii,
  productOfDigitsIi,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
