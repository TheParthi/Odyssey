import { numberOfEqualNumbersBlock } from './algorithms/rest-a/binary-search/number-of-equal-numbers-block.js';
import { minimumMovesToGetAPeacefulBoard } from './algorithms/rest-a/greedy/minimum-moves-to-get-a-peaceful-board.js';
import { minimumUnlockedIndicesToSortNums } from './algorithms/rest-a/greedy/minimum-unlocked-indices-to-sort-nums.js';
import { longestFactorChain } from './algorithms/rest-a/heaps/longest-factor-chain.js';
import { calculateTheAreaOfACircle } from './algorithms/rest-a/maths/calculate-the-area-of-a-circle.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-03 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_03 = [
  minimumMovesToGetAPeacefulBoard,
  minimumUnlockedIndicesToSortNums,
  longestFactorChain,
  numberOfEqualNumbersBlock,
  calculateTheAreaOfACircle,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
