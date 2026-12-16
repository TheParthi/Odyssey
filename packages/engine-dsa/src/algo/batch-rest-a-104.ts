import { repeatedStringMatch } from './algorithms/rest-a/strings/repeated-string-match.js';
import { repeatedSubstringPattern } from './algorithms/rest-a/strings/repeated-substring-pattern.js';
import { binaryTreeCameras } from './algorithms/rest-a/trees/binary-tree-cameras.js';
import { houseRobberIii } from './algorithms/rest-a/trees/house-robber-iii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 104 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_104 = [
  houseRobberIii,
  binaryTreeCameras,
  repeatedSubstringPattern,
  repeatedStringMatch,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
