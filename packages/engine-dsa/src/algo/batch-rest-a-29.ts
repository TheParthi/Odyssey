import { countingTilings } from './algorithms/rest-a/dp/counting-tilings.js';
import { simpleHelloWorld } from './algorithms/rest-a/fundamentals/simple-hello-world.js';
import { flightDiscount } from './algorithms/rest-a/graphs/flight-discount.js';
import { treeDistancesII } from './algorithms/rest-a/nary/tree-distances-ii.js';
import { treeMatching } from './algorithms/rest-a/nary/tree-matching.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 29 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_29 = [
  flightDiscount,
  treeMatching,
  treeDistancesII,
  countingTilings,
  simpleHelloWorld,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
