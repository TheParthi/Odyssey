import { largestValidPlusSignInAGrid } from './algorithms/rest-a/dp/largest-valid-plus-sign-in-a-grid.js';
import { splittingIntoOnes } from './algorithms/rest-a/maths/splitting-into-ones.js';
import { checkIfPointsLieOnAStraightLine } from './algorithms/rest-a/maths/check-if-points-lie-on-a-straight-line.js';
import { kPairsMultiplication } from './algorithms/rest-a/dp/k-pairs-multiplication.js';
import { coloredSecurity } from './algorithms/rest-a/dp/colored-security.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 68 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_68 = [
  largestValidPlusSignInAGrid,
  splittingIntoOnes,
  checkIfPointsLieOnAStraightLine,
  kPairsMultiplication,
  coloredSecurity,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
