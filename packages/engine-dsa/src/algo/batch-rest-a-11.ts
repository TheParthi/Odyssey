import { nextDay } from './algorithms/rest-a/fundamentals/next-day.js';
import { trafficLightControlledIntersection } from './algorithms/rest-a/fundamentals/traffic-light-controlled-intersection.js';
import { returnAllDuplicateCharactersInAString } from './algorithms/rest-a/hashing/return-all-duplicate-characters-in-a-string.js';
import { minimumInitialRedTriangles } from './algorithms/rest-a/maths/minimum-initial-red-triangles.js';
import { jsonDeepEqual } from './algorithms/rest-a/recursion/json-deep-equal.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 11 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_11 = [
  jsonDeepEqual,
  returnAllDuplicateCharactersInAString,
  nextDay,
  minimumInitialRedTriangles,
  trafficLightControlledIntersection,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
