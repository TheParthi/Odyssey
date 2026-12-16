import { numberOfAlternatingXors } from './algorithms/rest-a/dp/number-of-alternating-xors.js';
import { routesToClimbARectangularGrid } from './algorithms/rest-a/dp/routes-to-climb-a-rectangular-grid.js';
import { nearestPalindromicNumber } from './algorithms/rest-a/maths/nearest-palindromic-number.js';
import { detect132Pattern } from './algorithms/rest-a/stack-queue/detect-132-pattern.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 70 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_70 = [
  numberOfAlternatingXors,
  routesToClimbARectangularGrid,
  detect132Pattern,
  nearestPalindromicNumber,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
