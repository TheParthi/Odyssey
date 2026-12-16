import { factorialGenerator } from './algorithms/rest-a/fundamentals/factorial-generator.js';
import { generateCircularArrayValues } from './algorithms/rest-a/fundamentals/generate-circular-array-values.js';
import { infiniteMethodObject } from './algorithms/rest-a/fundamentals/infinite-method-object.js';
import { understandRecursionByPrinting } from './algorithms/rest-a/recursion/understand-recursion-by-printing.js';
import { lexicographicallySmallestString } from './algorithms/rest-a/stack-queue/lexicographically-smallest-string.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 10 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_10 = [
  lexicographicallySmallestString,
  factorialGenerator,
  generateCircularArrayValues,
  understandRecursionByPrinting,
  infiniteMethodObject,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
