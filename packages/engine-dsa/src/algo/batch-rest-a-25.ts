import { factoryMachines } from './algorithms/rest-a/binary-search/factory-machines.js';
import { tower } from './algorithms/rest-a/binary-search/tower.js';
import { countingTowers } from './algorithms/rest-a/dp/counting-towers.js';
import { dynamicArrayDescription } from './algorithms/rest-a/dp/dynamic-array-description.js';
import { maximumSubarraySumIi } from './algorithms/rest-a/stack-queue/maximum-subarray-sum-ii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 25 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_25 = [
  tower,
  dynamicArrayDescription,
  countingTowers,
  factoryMachines,
  maximumSubarraySumIi,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
