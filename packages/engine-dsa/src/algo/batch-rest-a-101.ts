import { topKFrequentWords } from './algorithms/rest-a/heaps/top-k-frequent-words.js';
import { countPairsWithXorInARange } from './algorithms/rest-a/tries/count-pairs-with-xor-in-a-range.js';
import { designAddAndSearchWordsDataStructure } from './algorithms/rest-a/tries/design-add-and-search-words-data-structure.js';
import { searchSuggestionsSystem } from './algorithms/rest-a/tries/search-suggestions-system.js';
import { wordSearchII } from './algorithms/rest-a/tries/word-search-ii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 101 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_101 = [
  searchSuggestionsSystem,
  wordSearchII,
  designAddAndSearchWordsDataStructure,
  countPairsWithXorInARange,
  topKFrequentWords,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
