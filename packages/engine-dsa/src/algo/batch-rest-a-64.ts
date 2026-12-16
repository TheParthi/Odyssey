import { minimumIncrementsToEqualizeGrid } from './algorithms/rest-a/arrays/minimum-increments-to-equalize-grid.js';
import { smallestBaseWithAllOnes } from './algorithms/rest-a/binary-search/smallest-base-with-all-ones.js';
import { minimumIncrementsToMaximizePeakIndices } from './algorithms/rest-a/dp/minimum-increments-to-maximize-peak-indices.js';
import { countSpecialPointTriplets } from './algorithms/rest-a/hashing/count-special-point-triplets.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-64 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_64 = [
  minimumIncrementsToMaximizePeakIndices,
  minimumIncrementsToEqualizeGrid,
  countSpecialPointTriplets,
  smallestBaseWithAllOnes,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
