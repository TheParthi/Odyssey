import { physicalExamination } from './algorithms/rest-a/dp/physical-examination.js';
import { pairValues } from './algorithms/rest-a/fundamentals/pair-values.js';
import { runtimeDisplayResolution } from './algorithms/rest-a/fundamentals/runtime-display-resolution.js';
import { mapStore } from './algorithms/rest-a/hashing/map-store.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 50 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_50 = [
  pairValues,
  mapStore,
  physicalExamination,
  runtimeDisplayResolution,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
