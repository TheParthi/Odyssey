import { labyrinth } from './algorithms/rest-a/graphs/labyrinth.js';
import { shortestRoutesII } from './algorithms/rest-a/graphs/shortest-routes-ii.js';
import { minimizingTheString } from './algorithms/rest-a/greedy/minimizing-the-string.js';
import { slidingWindowCost } from './algorithms/rest-a/ordered/sliding-window-cost.js';
import { slidingWindowMedian } from './algorithms/rest-a/ordered/sliding-window-median.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 21 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_21 = [
  minimizingTheString,
  slidingWindowMedian,
  slidingWindowCost,
  labyrinth,
  shortestRoutesII,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
