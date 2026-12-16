import { maximumSubtreeOfTheSameColor } from './algorithms/rest/nary/maximum-subtree-of-the-same-color.js';
import { cloneNAryTree } from './algorithms/rest/nary/clone-n-ary-tree.js';
import { deleteTreeNodes } from './algorithms/rest/nary/delete-tree-nodes.js';
import { minimumTravelCost } from './algorithms/rest/nary/minimum-travel-cost.js';
import { chooseEdgesToMaximizeScoreInATree } from './algorithms/rest/nary/choose-edges-to-maximize-score-in-a-tree.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 104 (builder C): general and n-ary tree problems from the owner's list that are not
 * on the Odyssey Sheet. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_104 = [
  maximumSubtreeOfTheSameColor,
  cloneNAryTree,
  deleteTreeNodes,
  minimumTravelCost,
  chooseEdgesToMaximizeScoreInATree,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
