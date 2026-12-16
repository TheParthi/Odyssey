import { smallestMissingPositiveNumber } from './algorithms/rest-a/arrays/smallest-missing-positive-number.js';
import { maximumSequencePoints } from './algorithms/rest-a/dp/maximum-sequence-points.js';
import { transformationFromAToB } from './algorithms/rest-a/greedy/transformation-from-a-to-b.js';
import { appleTree } from './algorithms/rest-a/nary/apple-tree.js';
import { caseSeparation } from './algorithms/rest-a/strings/case-separation.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-37 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_37 = [
  caseSeparation,
  maximumSequencePoints,
  transformationFromAToB,
  appleTree,
  smallestMissingPositiveNumber,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
