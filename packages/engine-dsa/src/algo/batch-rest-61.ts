import { parallelCourses } from './algorithms/rest/graphs/parallel-courses.js';
import { pathWithMaximumMinimumValue } from './algorithms/rest/graphs/path-with-maximum-minimum-value.js';
import { sentenceSimilarityII } from './algorithms/rest/graphs/sentence-similarity-ii.js';
import { theMaze } from './algorithms/rest/graphs/the-maze.js';
import { theMazeII } from './algorithms/rest/graphs/the-maze-ii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 61 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_61 = [theMaze, parallelCourses, theMazeII, sentenceSimilarityII, pathWithMaximumMinimumValue] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
