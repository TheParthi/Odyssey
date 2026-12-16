import { chooseNumbersFromTwoArraysInRange } from './algorithms/rest/dp/choose-numbers-from-two-arrays-in-range.js';
import { digitCountInRange } from './algorithms/rest/dp/digit-count-in-range.js';
import { minimumCostsUsingTheTrainLine } from './algorithms/rest/dp/minimum-costs-using-the-train-line.js';
import { palindromeRemoval } from './algorithms/rest/dp/palindrome-removal.js';
import { theMostSimilarPathInAGraph } from './algorithms/rest/dp/the-most-similar-path-in-a-graph.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 78 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_78 = [
  palindromeRemoval,
  theMostSimilarPathInAGraph,
  chooseNumbersFromTwoArraysInRange,
  digitCountInRange,
  minimumCostsUsingTheTrainLine,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
