import { queueUsingArray, queueUsingList, queueUsingStack, stackUsingArray, stackUsingList, stackUsingQueue } from './algorithms/stack-queue/implement-1.js';
import { balancedParentheses, infixToPostfix, infixToPrefix, postfixToInfix, postfixToPrefix, prefixToInfix, prefixToPostfix } from './algorithms/stack-queue/expressions.js';
import { celebrity, countGreaterRight, lfuCache, lruCache } from './algorithms/stack-queue/hard-2.js';
import { largestRectangleHistogram, maximalRectangle, minStack, slidingWindowMax, stockSpan, trappingRainwater } from './algorithms/stack-queue/hard-1.js';
import { asteroidCollision, nextGreaterCircular, nextSmaller, removeKDigits, sumSubarrayMinimums, sumSubarrayRanges } from './algorithms/stack-queue/monotonic-1.js';
import type { AlgorithmDef } from './types.js';

/** Batch 16: Odyssey Sheet positions 281–310 (stacks and queues), in sheet order. next-greater (294) is upgraded in place. */
export const BATCH_16 = [
  stackUsingArray,
  queueUsingArray,
  stackUsingQueue,
  queueUsingStack,
  stackUsingList,
  queueUsingList,
  balancedParentheses,
  infixToPostfix,
  infixToPrefix,
  prefixToInfix,
  prefixToPostfix,
  postfixToInfix,
  postfixToPrefix,
  nextGreaterCircular,
  asteroidCollision,
  sumSubarrayMinimums,
  sumSubarrayRanges,
  removeKDigits,
  nextSmaller,
  minStack,
  slidingWindowMax,
  trappingRainwater,
  largestRectangleHistogram,
  maximalRectangle,
  stockSpan,
  celebrity,
  lruCache,
  lfuCache,
  countGreaterRight,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
