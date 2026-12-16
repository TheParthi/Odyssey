import { findAllPossibleTasks } from './algorithms/rest-a/graphs/find-all-possible-tasks.js';
import { reachableNodesBeforeDestruction } from './algorithms/rest-a/graphs/reachable-nodes-before-destruction.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 12 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_12 = [
  findAllPossibleTasks,
  reachableNodesBeforeDestruction,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
