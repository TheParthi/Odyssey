import { minimumCostToRepairEdgesToTraverseAGraph } from './algorithms/rest-a/binary-search/minimum-cost-to-repair-edges-to-traverse-a-graph.js';
import { rangeXorQueries } from './algorithms/rest-a/bits/range-xor-queries.js';
import { maximumNumberOfEqualLengthRuns } from './algorithms/rest-a/hashing/maximum-number-of-equal-length-runs.js';
import { sumOfIncreasingProductBlocks } from './algorithms/rest-a/maths/sum-of-increasing-product-blocks.js';
import { findDiameterEndpointsOfATree } from './algorithms/rest-a/nary/find-diameter-endpoints-of-a-tree.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-19 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_19 = [
  maximumNumberOfEqualLengthRuns,
  findDiameterEndpointsOfATree,
  sumOfIncreasingProductBlocks,
  minimumCostToRepairEdgesToTraverseAGraph,
  rangeXorQueries,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
