import { balancedIndex } from './algorithms/rest/arrays/balanced-index.js';
import { findTheRepeatedNumbers } from './algorithms/rest/arrays/find-the-repeated-numbers.js';
import { maximumValueInAConstrainedSequence } from './algorithms/rest/arrays/maximum-value-in-a-constrained-sequence.js';
import { minimumTimeToVisitHouses } from './algorithms/rest/arrays/minimum-time-to-visit-houses.js';
import { skiResort } from './algorithms/rest/arrays/ski-resort.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 10 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_10 = [
  minimumTimeToVisitHouses,
  skiResort,
  findTheRepeatedNumbers,
  balancedIndex,
  maximumValueInAConstrainedSequence,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
