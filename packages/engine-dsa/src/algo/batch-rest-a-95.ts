import { minimumSizeSubarraySum } from './algorithms/rest-a/arrays/minimum-size-subarray-sum.js';
import { designHashmap } from './algorithms/rest-a/hashing/design-hashmap.js';
import { designHashset } from './algorithms/rest-a/hashing/design-hashset.js';
import { insertDeleteGetrandomO1 } from './algorithms/rest-a/hashing/insert-delete-getrandom-o1.js';
import { designCircularQueue } from './algorithms/rest-a/stack-queue/design-circular-queue.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-a batch 95 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_95 = [
  designHashmap,
  designHashset,
  insertDeleteGetrandomO1,
  minimumSizeSubarraySum,
  designCircularQueue,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
