import { bitwiseAndAcrossARange } from './algorithms/rest-a/bits/bitwise-and-across-a-range.js';
import { sizeVsCapacityTracker } from './algorithms/rest-a/fundamentals/size-vs-capacity-tracker.js';
import { designingACustomAlphabet } from './algorithms/rest-a/graphs/designing-a-custom-alphabet.js';
import { graphDeletion } from './algorithms/rest-a/graphs/graph-deletion.js';
import { queensKingdom } from './algorithms/rest-a/nary/queens-kingdom.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 44 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_44 = [
  sizeVsCapacityTracker,
  queensKingdom,
  graphDeletion,
  designingACustomAlphabet,
  bitwiseAndAcrossARange,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
