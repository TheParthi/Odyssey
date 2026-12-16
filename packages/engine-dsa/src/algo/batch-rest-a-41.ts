import { defaultPower } from './algorithms/rest-a/fundamentals/default-power.js';
import { greetingWithoutReturn } from './algorithms/rest-a/fundamentals/greeting-without-return.js';
import { sumUsingReturnValue } from './algorithms/rest-a/fundamentals/sum-using-return-value.js';
import { longestPathInDag } from './algorithms/rest-a/graphs/longest-path-in-dag.js';
import { printMultiplicationTableI } from './algorithms/rest-a/maths/print-multiplication-table-i.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 41 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_41 = [
  printMultiplicationTableI,
  greetingWithoutReturn,
  sumUsingReturnValue,
  defaultPower,
  longestPathInDag,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
