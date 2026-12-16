import { designArrayModifier } from './algorithms/rest/arrays/design-array-modifier.js';
import { forestQueries } from './algorithms/rest/arrays/forest-queries.js';
import { maximumDistanceBetweenUnequalWordsInArrayIi } from './algorithms/rest/arrays/maximum-distance-between-unequal-words-in-array-ii.js';
import { maximumSum } from './algorithms/rest/arrays/maximum-sum.js';
import { studentReplacements } from './algorithms/rest/arrays/student-replacements.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 9 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_09 = [
  designArrayModifier,
  maximumSum,
  studentReplacements,
  maximumDistanceBetweenUnequalWordsInArrayIi,
  forestQueries,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
