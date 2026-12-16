import { areaCalculator } from './algorithms/rest-a/fundamentals/area-calculator.js';
import { smartSum } from './algorithms/rest-a/fundamentals/smart-sum.js';
import { swapUsingPointers } from './algorithms/rest-a/fundamentals/swap-using-pointers.js';
import { swapUsingReference } from './algorithms/rest-a/fundamentals/swap-using-reference.js';
import { independentSet } from './algorithms/rest-a/nary/independent-set.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 42 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_42 = [
  independentSet,
  swapUsingPointers,
  swapUsingReference,
  areaCalculator,
  smartSum,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
