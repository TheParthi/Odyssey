import { checkIfAnArrayIsConsecutive } from './algorithms/rest/hashing/check-if-an-array-is-consecutive.js';
import { largestUniqueNumber } from './algorithms/rest/hashing/largest-unique-number.js';
import { maximumStudentsOnASingleBench } from './algorithms/rest/hashing/maximum-students-on-a-single-bench.js';
import { sentenceSimilarity } from './algorithms/rest/hashing/sentence-similarity.js';
import { singleRowKeyboard } from './algorithms/rest/hashing/single-row-keyboard.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 24 (builder C): hashing problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_24 = [
  largestUniqueNumber,
  sentenceSimilarity,
  singleRowKeyboard,
  checkIfAnArrayIsConsecutive,
  maximumStudentsOnASingleBench,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
