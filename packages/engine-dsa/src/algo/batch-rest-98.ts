import { designInMemoryFileSystem } from './algorithms/rest/tries/design-in-memory-file-system.js';
import { indexPairsOfAString } from './algorithms/rest/tries/index-pairs-of-a-string.js';
import { maximumXorOfTwoNonOverlappingSubtrees } from './algorithms/rest/tries/maximum-xor-of-two-non-overlapping-subtrees.js';
import { phoneNumberPrefix } from './algorithms/rest/tries/phone-number-prefix.js';
import { wordAbbreviation } from './algorithms/rest/tries/word-abbreviation.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 98 (builder C): trie problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_98 = [indexPairsOfAString, phoneNumberPrefix, designInMemoryFileSystem, wordAbbreviation, maximumXorOfTwoNonOverlappingSubtrees] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
