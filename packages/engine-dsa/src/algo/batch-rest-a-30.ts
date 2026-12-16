import { escapeSequence } from './algorithms/rest-a/fundamentals/escape-sequence.js';
import { fixedPrecisionOutput } from './algorithms/rest-a/fundamentals/fixed-precision-output.js';
import { multiLineOutput } from './algorithms/rest-a/fundamentals/multi-line-output.js';
import { highScore } from './algorithms/rest-a/graphs/high-score.js';
import { greatestCommonDivisorInARange } from './algorithms/rest-a/maths/greatest-common-divisor-in-a-range.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 30 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_30 = [
  highScore,
  multiLineOutput,
  escapeSequence,
  fixedPrecisionOutput,
  greatestCommonDivisorInARange,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
