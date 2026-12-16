import { countPairsWithAndGreaterThanOrEqualToXor } from './algorithms/rest-a/bits/count-pairs-with-and-greater-than-or-equal-to-xor.js';
import { kTree } from './algorithms/rest-a/dp/k-tree.js';
import { longestFlightRoute } from './algorithms/rest-a/graphs/longest-flight-route.js';
import { roundTripIi } from './algorithms/rest-a/graphs/round-trip-ii.js';
import { whiteBlackBalancedSubtrees } from './algorithms/rest-a/nary/white-black-balanced-subtrees.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-52 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_52 = [
  roundTripIi,
  longestFlightRoute,
  kTree,
  countPairsWithAndGreaterThanOrEqualToXor,
  whiteBlackBalancedSubtrees,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
