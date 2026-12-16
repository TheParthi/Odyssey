import { lowestCommonAncestorOfABinaryTreeII } from './algorithms/rest/trees/lowest-common-ancestor-of-a-binary-tree-ii.js';
import { binaryTreeLongestConsecutiveSequence } from './algorithms/rest/trees/binary-tree-longest-consecutive-sequence.js';
import { lowestCommonAncestorOfABinaryTreeIV } from './algorithms/rest/trees/lowest-common-ancestor-of-a-binary-tree-iv.js';
import { binaryTreeLongestConsecutiveSequenceII } from './algorithms/rest/trees/binary-tree-longest-consecutive-sequence-ii.js';
import { constructBinaryTreeFromString } from './algorithms/rest/trees/construct-binary-tree-from-string.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 49 (builder C): binary-tree problems from the owner's list that are not on the
 * Odyssey Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts,
 * so its trace is its own listing running.
 */
export const BATCH_REST_49 = [
  lowestCommonAncestorOfABinaryTreeII,
  binaryTreeLongestConsecutiveSequence,
  lowestCommonAncestorOfABinaryTreeIV,
  binaryTreeLongestConsecutiveSequenceII,
  constructBinaryTreeFromString,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
