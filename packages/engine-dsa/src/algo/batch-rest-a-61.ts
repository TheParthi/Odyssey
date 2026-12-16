import { maximumBitwiseAndByIncrement } from './algorithms/rest-a/bits/maximum-bitwise-and-by-increment.js';
import { minimumBitwiseOr } from './algorithms/rest-a/bits/minimum-bitwise-or.js';
import { maximumBitwiseXorOfAString } from './algorithms/rest-a/greedy/maximum-bitwise-xor-of-a-string.js';
import { checkIfAnyPermutationFormsAFactorion } from './algorithms/rest-a/maths/check-if-any-permutation-forms-a-factorion.js';
import { countElementsHavingAtLeastKGreaterElements } from './algorithms/rest-a/sorting/count-elements-having-at-least-k-greater-elements.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-61 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_61 = [
  countElementsHavingAtLeastKGreaterElements,
  checkIfAnyPermutationFormsAFactorion,
  minimumBitwiseOr,
  maximumBitwiseXorOfAString,
  maximumBitwiseAndByIncrement,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
