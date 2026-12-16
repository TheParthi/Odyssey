import { countPairsInTwoArrays } from './algorithms/rest/binary-search/count-pairs-in-two-arrays.js';
import { cuttingRibbons } from './algorithms/rest/binary-search/cutting-ribbons.js';
import { missingElementInSortedArray } from './algorithms/rest/binary-search/missing-element-in-sorted-array.js';
import { convertDigitsNumbersToWords } from './algorithms/rest/strings/convert-digits-numbers-to-words.js';
import { countSubstringsWithKFrequencyCharactersIi } from './algorithms/rest/strings/count-substrings-with-k-frequency-characters-ii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 34 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_34 = [
  countSubstringsWithKFrequencyCharactersIi,
  convertDigitsNumbersToWords,
  missingElementInSortedArray,
  countPairsInTwoArrays,
  cuttingRibbons,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
