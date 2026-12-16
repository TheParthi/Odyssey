import { constructStringWithMinimumCostEasy } from './algorithms/rest/dp/construct-string-with-minimum-cost-easy.js';
import { longestPalindromicSubsequenceIi } from './algorithms/rest/dp/longest-palindromic-subsequence-ii.js';
import { mexx } from './algorithms/rest/dp/mexx.js';
import { numberOfWaysToBuildHouseOfCards } from './algorithms/rest/dp/number-of-ways-to-build-house-of-cards.js';
import { theNumberOfWaysToMakeTheSum } from './algorithms/rest/dp/the-number-of-ways-to-make-the-sum.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 73 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_73 = [
  numberOfWaysToBuildHouseOfCards,
  mexx,
  longestPalindromicSubsequenceIi,
  theNumberOfWaysToMakeTheSum,
  constructStringWithMinimumCostEasy,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
