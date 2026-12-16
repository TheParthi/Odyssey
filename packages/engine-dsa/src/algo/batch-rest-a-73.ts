import { timeBasedKeyValueStore } from './algorithms/rest-a/binary-search/time-based-key-value-store.js';
import { rangeModule } from './algorithms/rest-a/range/range-module.js';
import { kthSmallestElementInAnArray } from './algorithms/rest-a/heaps/kth-smallest-element-in-an-array.js';
import { simpleCalculator } from './algorithms/rest-a/maths/simple-calculator.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 73 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_73 = [
  timeBasedKeyValueStore,
  rangeModule,
  kthSmallestElementInAnArray,
  simpleCalculator,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
