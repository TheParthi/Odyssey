import { makingTwoBinaryStringsEqual } from './algorithms/rest-a/greedy/making-two-binary-strings-equal.js';
import { countCaesarCipherPairs } from './algorithms/rest-a/hashing/count-caesar-cipher-pairs.js';
import { maximumSubgraphScoreInATree } from './algorithms/rest-a/nary/maximum-subgraph-score-in-a-tree.js';
import { minimumEdgeTogglesOnATree } from './algorithms/rest-a/nary/minimum-edge-toggles-on-a-tree.js';
import { sumOfPerfectSquareAncestors } from './algorithms/rest-a/nary/sum-of-perfect-square-ancestors.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 66 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_66 = [
  makingTwoBinaryStringsEqual,
  countCaesarCipherPairs,
  maximumSubgraphScoreInATree,
  minimumEdgeTogglesOnATree,
  sumOfPerfectSquareAncestors,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
