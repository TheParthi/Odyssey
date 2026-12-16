import { minimumAbsoluteDifferenceInBst } from './algorithms/rest-a/bst/minimum-absolute-difference-in-bst.js';
import { parallelCoursesIii } from './algorithms/rest-a/graphs/parallel-courses-iii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 99 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_99 = [
  minimumAbsoluteDifferenceInBst,
  parallelCoursesIii,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
