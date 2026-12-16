import { generateParentheses, powXN, powerSet } from './algorithms/recursion/recursion-medium-1.js';
import { countOneOddSubstrings, longestPalindromicSubstring, sumOfBeauty } from './algorithms/strings/strings-medium-2.js';
import { binaryStringsNo11, combinationSum, countGoodNumbers, countSubsequencesSumK, reverseStack, subsequenceSumKExists } from './algorithms/recursion/recursion-medium-2.js';
import { combinationSumII, combinationSumIII, letterCombinations, palindromePartitioning, subsetsII } from './algorithms/recursion/backtracking-1.js';
import { expressionAddOperators, mColoring, nQueens, ratInMaze, sudokuSolver, wordSearch } from './algorithms/recursion/backtracking-2.js';
import type { AlgorithmDef } from './types.js';

/** Batch 11: Odyssey Sheet positions 165–189 (medium strings, recursion, backtracking), in sheet order. */
export const BATCH_11 = [
  countOneOddSubstrings,
  longestPalindromicSubstring,
  sumOfBeauty,
  powXN,
  generateParentheses,
  powerSet,
  countGoodNumbers,
  reverseStack,
  subsequenceSumKExists,
  countSubsequencesSumK,
  binaryStringsNo11,
  combinationSum,
  combinationSumII,
  subsetsII,
  combinationSumIII,
  letterCombinations,
  palindromePartitioning,
  wordSearch,
  nQueens,
  ratInMaze,
  mColoring,
  sudokuSolver,
  expressionAddOperators,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
