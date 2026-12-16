import { heavyLiftingElevator } from './algorithms/rest-a/dp/heavy-lifting-elevator.js';
import { roadReparation } from './algorithms/rest-a/graphs/road-reparation.js';
import { apartments } from './algorithms/rest-a/greedy/apartments.js';
import { hierarchy } from './algorithms/rest-a/greedy/hierarchy.js';
import { tasksAndDeadlines } from './algorithms/rest-a/greedy/tasks-and-deadlines.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 28 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_28 = [
  tasksAndDeadlines,
  apartments,
  heavyLiftingElevator,
  hierarchy,
  roadReparation,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
