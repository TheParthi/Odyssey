import { findAProductById } from './algorithms/rest-a/arrays/find-a-product-by-id.js';
import { findTheTopStudent } from './algorithms/rest-a/arrays/find-the-top-student.js';
import { nextTrafficLight } from './algorithms/rest-a/maths/next-traffic-light.js';
import { trafficLight } from './algorithms/rest-a/strings/traffic-light.js';
import { updateAnEmployeesAddress } from './algorithms/rest-a/strings/update-an-employees-address.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 86 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_86 = [
  findAProductById,
  findTheTopStudent,
  updateAnEmployeesAddress,
  trafficLight,
  nextTrafficLight,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
