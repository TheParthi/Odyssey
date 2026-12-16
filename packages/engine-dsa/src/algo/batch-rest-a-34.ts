import { maximumItemProfit } from './algorithms/rest-a/dp/maximum-item-profit.js';
import { swapTwoNumbersUsingTemporaryVariable } from './algorithms/rest-a/fundamentals/swap-two-numbers-using-temporary-variable.js';
import { swapTwoNumbersWithoutExtraSpace } from './algorithms/rest-a/fundamentals/swap-two-numbers-without-extra-space.js';
import { flowersBeauty } from './algorithms/rest-a/hashing/flowers-beauty.js';
import { zeroOneGame } from './algorithms/rest-a/maths/01-game.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 34 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_34 = [
  maximumItemProfit,
  zeroOneGame,
  swapTwoNumbersUsingTemporaryVariable,
  flowersBeauty,
  swapTwoNumbersWithoutExtraSpace,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
