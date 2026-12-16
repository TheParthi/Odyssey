import { frogJump, frogJumpK, houseRobberCircular, maxSumNonAdjacent, ninjaTraining } from './algorithms/dp/dp-1.js';
import { cherryPickupII, countSquareSubmatrices, minFallingPathSum, triangleMinPath, uniquePaths, uniquePathsObstacles } from './algorithms/dp/dp-grid.js';
import { stockCooldown, stockFee, stockII, stockIII, stockIV } from './algorithms/dp/dp-stocks.js';
import { countPartitionsDifference, countSubsetsSumK, knapsack01, minSubsetDifference, partitionEqualSubset, subsetSumTarget } from './algorithms/dp/dp-subsets.js';
import { coinChangeII, longestIncreasingSubsequence, minimumCoins, rodCutting, targetSum, unboundedKnapsack } from './algorithms/dp/dp-coins.js';
import { countLis, largestDivisibleSubset, longestBitonic, longestStringChain, printLis } from './algorithms/dp/dp-lis.js';
import { booleanExpressionWays, minCostCutStick, palindromePartitioningII, partitionArrayMaxSum } from './algorithms/dp/dp-hard-2.js';
import { distinctSubsequences, longestCommonSubstring, longestPalindromicSubsequence, minInsertDelete, minInsertionsPalindrome, shortestCommonSupersequence } from './algorithms/dp/dp-strings.js';
import { burstBalloons, countPalindromicSubsequences, editDistance, matrixChain, wildcardMatching, wordBreak } from './algorithms/dp/dp-hard-1.js';
import type { AlgorithmDef } from './types.js';

/** Batch 20: Odyssey Sheet positions 425–476 (dynamic programming), in sheet order. climbing-stairs (425) is upgraded in place. */
export const BATCH_20 = [
  frogJump,
  frogJumpK,
  maxSumNonAdjacent,
  houseRobberCircular,
  ninjaTraining,
  uniquePaths,
  uniquePathsObstacles,
  minFallingPathSum,
  triangleMinPath,
  cherryPickupII,
  countSquareSubmatrices,
  stockII,
  stockIII,
  stockIV,
  stockFee,
  stockCooldown,
  subsetSumTarget,
  partitionEqualSubset,
  minSubsetDifference,
  countSubsetsSumK,
  countPartitionsDifference,
  knapsack01,
  minimumCoins,
  targetSum,
  coinChangeII,
  unboundedKnapsack,
  rodCutting,
  longestIncreasingSubsequence,
  printLis,
  largestDivisibleSubset,
  longestStringChain,
  longestBitonic,
  countLis,
  // 460 is lcs (registry). 461–466:
  longestCommonSubstring,
  longestPalindromicSubsequence,
  minInsertionsPalindrome,
  minInsertDelete,
  shortestCommonSupersequence,
  distinctSubsequences,
  editDistance,
  wildcardMatching,
  wordBreak,
  countPalindromicSubsequences,
  matrixChain,
  burstBalloons,
  palindromePartitioningII,
  partitionArrayMaxSum,
  minCostCutStick,
  booleanExpressionWays,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
