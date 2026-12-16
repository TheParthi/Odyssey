import { discountedPrice } from './algorithms/rest-a/maths/discounted-price.js';
import { rectangleMeasurements } from './algorithms/rest-a/maths/rectangle-measurements.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 75 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_75 = [
  discountedPrice,
  rectangleMeasurements,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
