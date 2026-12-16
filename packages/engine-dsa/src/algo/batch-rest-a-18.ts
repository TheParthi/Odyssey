import { maximumTotalSumWithThresholdConstraints } from './algorithms/rest-a/greedy/maximum-total-sum-with-threshold-constraints.js';
import { minimumAlternatingPathCost } from './algorithms/rest-a/maths/minimum-alternating-path-cost.js';
import { evaluateValidExpressions } from './algorithms/rest-a/stack-queue/evaluate-valid-expressions.js';
import { convertNumberWordsToDigits } from './algorithms/rest-a/strings/convert-number-words-to-digits.js';
import { findKthCharacterInExpandedString } from './algorithms/rest-a/strings/find-kth-character-in-expanded-string.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 18 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_18 = [
  findKthCharacterInExpandedString,
  minimumAlternatingPathCost,
  evaluateValidExpressions,
  convertNumberWordsToDigits,
  maximumTotalSumWithThresholdConstraints,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
