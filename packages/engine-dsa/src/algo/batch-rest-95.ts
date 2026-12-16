import { combinationXor } from './algorithms/rest/bits/combination-xor.js';
import { encodeNumber } from './algorithms/rest/bits/encode-number.js';
import { maximumNumberThatMakesResultOfBitwiseAndZero } from './algorithms/rest/bits/maximum-number-that-makes-result-of-bitwise-and-zero.js';
import { oddSubsets } from './algorithms/rest/bits/odd-subsets.js';
import { smallestGreaterMultipleMadeOfTwoDigits } from './algorithms/rest/bits/smallest-greater-multiple-made-of-two-digits.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 95 (builder C): bit-manipulation problems from the owner's list that are not on the
 * Odyssey Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts,
 * so its trace is its own listing running.
 */
export const BATCH_REST_95 = [
  maximumNumberThatMakesResultOfBitwiseAndZero,
  encodeNumber,
  smallestGreaterMultipleMadeOfTwoDigits,
  oddSubsets,
  combinationXor,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
