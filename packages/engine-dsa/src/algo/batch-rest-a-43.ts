import { buildADynamicVector } from './algorithms/rest-a/fundamentals/build-a-dynamic-vector.js';
import { forLoop } from './algorithms/rest-a/fundamentals/for-loop.js';
import { passByRef } from './algorithms/rest-a/fundamentals/pass-by-ref.js';
import { whileLoop } from './algorithms/rest-a/fundamentals/while-loop.js';
import { labyrinthIi } from './algorithms/rest-a/graphs/labyrinth-ii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-43 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_43 = [
  labyrinthIi,
  forLoop,
  whileLoop,
  passByRef,
  buildADynamicVector,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
