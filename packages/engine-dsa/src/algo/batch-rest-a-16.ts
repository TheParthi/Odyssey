import { maximumLoadOfTwoBags } from './algorithms/rest-a/dp/maximum-load-of-two-bags.js';
import { findOddCharactersOfNumber } from './algorithms/rest-a/hashing/find-odd-characters-of-number.js';
import { removeAbundantCharacters } from './algorithms/rest-a/hashing/remove-abundant-characters.js';
import { multiplyTwoPolynomials } from './algorithms/rest-a/maths/multiply-two-polynomials.js';
import { sortArrayByAbsoluteValue } from './algorithms/rest-a/sorting/sort-array-by-absolute-value.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 16 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_16 = [
  removeAbundantCharacters,
  findOddCharactersOfNumber,
  multiplyTwoPolynomials,
  sortArrayByAbsoluteValue,
  maximumLoadOfTwoBags,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
