import { countTripletsWithEvenXorSetBitsI } from './algorithms/rest/bits/count-triplets-with-even-xor-set-bits-i.js';
import { minimumUniqueWordAbbreviation } from './algorithms/rest/bits/minimum-unique-word-abbreviation.js';
import { boldWordsInString } from './algorithms/rest/tries/bold-words-in-string.js';
import { countDistinctNonEmptySubstrings } from './algorithms/rest/tries/count-distinct-non-empty-substrings.js';
import { implementTrieIIPrefixTree } from './algorithms/rest/tries/implement-trie-ii-prefix-tree.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 97 (builder C): problems from the owner's list that are not on the Odyssey Sheet —
 * two bit-manipulation problems and three trie problems. Each is built with the
 * instrumented-listing engine in algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_97 = [
  countTripletsWithEvenXorSetBitsI,
  minimumUniqueWordAbbreviation,
  implementTrieIIPrefixTree,
  boldWordsInString,
  countDistinctNonEmptySubstrings,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
