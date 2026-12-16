import { countTripletsWithEqualXorSubarrays } from './algorithms/rest-a/bits/count-triplets-with-equal-xor-subarrays.js';
import { maximumXorAnswerAfterEachRemoval } from './algorithms/rest-a/bits/maximum-xor-answer-after-each-removal.js';
import { consecutiveSubsequence } from './algorithms/rest-a/dp/consecutive-subsequence.js';
import { theChainReaction } from './algorithms/rest-a/dp/the-chain-reaction.js';
import { convertLowercaseToUppercase } from './algorithms/rest-a/strings/convert-lowercase-to-uppercase.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 46 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_46 = [
  countTripletsWithEqualXorSubarrays,
  maximumXorAnswerAfterEachRemoval,
  theChainReaction,
  consecutiveSubsequence,
  convertLowercaseToUppercase,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
