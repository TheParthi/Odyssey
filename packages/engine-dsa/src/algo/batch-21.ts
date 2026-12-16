import { longestHappyPrefix, shortestPalindrome } from './algorithms/strings/strings-adv-2.js';
import { countPrimesRange, primeFactorisation } from './algorithms/maths/primes-1.js';
import { distinctSubstrings, longestWordAllPrefixes, maxXorPair, maxXorQueries, trieCounts } from './algorithms/trie/tries-1.js';
import { countAndSay, minBracketReversals, rabinKarp, reverseWordsInString, zFunction } from './algorithms/strings/strings-adv-1.js';
import type { AlgorithmDef } from './types.js';

/** Batch 21: Odyssey Sheet positions 478–495 (tries, advanced strings, primes), in sheet order. */
export const BATCH_21 = [
  // 478 is trie (registry).
  trieCounts,
  longestWordAllPrefixes,
  distinctSubstrings,
  maxXorPair,
  maxXorQueries,
  reverseWordsInString,
  minBracketReversals,
  countAndSay,
  // 487 is a theory lesson.
  rabinKarp,
  zFunction,
  // 490 is kmp-lps (registry).
  shortestPalindrome,
  longestHappyPrefix,
  // 493 is sieve (registry).
  primeFactorisation,
  countPrimesRange,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
