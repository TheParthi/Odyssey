import { fruitIntoBaskets, longestSubstringNoRepeat, maxPointsCards } from './algorithms/sliding-window/window-1.js';
import { binarySubarraysSum, charReplacement, longestSubstringKDistinct, minWindowSubsequence, minWindowSubstring, niceSubarrays, subarraysKDistinct, substringsAllThree } from './algorithms/sliding-window/window-2.js';
import type { AlgorithmDef } from './types.js';

/** Batch 15: Odyssey Sheet positions 268–279 (sliding window / two pointers), in sheet order. max-ones-k-flips (270) is upgraded in place. */
export const BATCH_15 = [
  maxPointsCards,
  longestSubstringNoRepeat,
  fruitIntoBaskets,
  longestSubstringKDistinct,
  charReplacement,
  minWindowSubstring,
  minWindowSubsequence,
  substringsAllThree,
  binarySubarraysSum,
  niceSubarrays,
  subarraysKDistinct,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
