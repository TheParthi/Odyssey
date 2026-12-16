import { keepOnlyEvenNumbers } from './algorithms/rest-a/arrays/keep-only-even-numbers.js';
import { transposeOfMatrix } from './algorithms/rest-a/arrays/transpose-of-matrix.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 79 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_79 = [
  keepOnlyEvenNumbers,
  transposeOfMatrix,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
