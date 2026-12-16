import { braceExpansion } from './algorithms/rest/recursion/brace-expansion.js';
import { partitionToKEqualSumSubsets } from './algorithms/rest/recursion/partition-to-k-equal-sum-subsets.js';
import { permutationsOfAString } from './algorithms/rest/recursion/permutations-of-a-string.js';
import { wordPatternIi } from './algorithms/rest/recursion/word-pattern-ii.js';
import { theWordingGame } from './algorithms/rest/greedy/the-wording-game.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 88 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_88 = [theWordingGame, permutationsOfAString, partitionToKEqualSumSubsets, braceExpansion, wordPatternIi] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
