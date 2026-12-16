import { maximumTotalRewardFromAContiguousTaskBlock } from './algorithms/rest-a/arrays/maximum-total-reward-from-a-contiguous-task-block.js';
import { alienArtifactSynthesis } from './algorithms/rest-a/dp/alien-artifact-synthesis.js';
import { rearrangeArrayToKeepEverySubarraySumBounded } from './algorithms/rest-a/greedy/rearrange-array-to-keep-every-subarray-sum-bounded.js';
import { checkIfTargetArrayCanBeFormed } from './algorithms/rest-a/hashing/check-if-target-array-can-be-formed.js';
import { mexOfEverySlidingWindow } from './algorithms/rest-a/ordered/mex-of-every-sliding-window.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 33 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_33 = [
  checkIfTargetArrayCanBeFormed,
  rearrangeArrayToKeepEverySubarraySumBounded,
  alienArtifactSynthesis,
  maximumTotalRewardFromAContiguousTaskBlock,
  mexOfEverySlidingWindow,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
