import { convexPolygon } from './algorithms/rest/maths/convex-polygon.js';
import { guessTheMajorityInAHiddenArray } from './algorithms/rest/maths/guess-the-majority-in-a-hidden-array.js';
import { numberOfDistinctBinaryStringsAfterApplyingOperations } from './algorithms/rest/maths/number-of-distinct-binary-strings-after-applying-operations.js';
import { similarRgbColor } from './algorithms/rest/maths/similar-rgb-color.js';
import { zScore } from './algorithms/rest/maths/z-score.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 106 (builder C): maths problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_106 = [
  numberOfDistinctBinaryStringsAfterApplyingOperations,
  similarRgbColor,
  convexPolygon,
  guessTheMajorityInAHiddenArray,
  zScore,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
