import { diameterOfNaryTree } from './algorithms/rest/nary/diameter-of-n-ary-tree.js';
import { findRootOfNaryTree } from './algorithms/rest/nary/find-root-of-n-ary-tree.js';
import { killProcess } from './algorithms/rest/nary/kill-process.js';
import { smallestCommonRegion } from './algorithms/rest/nary/smallest-common-region.js';
import { treeDiameterEdgeList } from './algorithms/rest/nary/tree-diameter-edge-list.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 103 (builder C): general and N-ary tree problems from the owner's list that are not on
 * the Odyssey Sheet. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_103 = [treeDiameterEdgeList, killProcess, diameterOfNaryTree, findRootOfNaryTree, smallestCommonRegion] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
