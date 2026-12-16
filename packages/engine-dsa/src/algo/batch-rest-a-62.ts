import { countingFancyNumbers } from './algorithms/rest-a/dp/counting-fancy-numbers.js';
import { minimumXorPathInAGrid } from './algorithms/rest-a/dp/minimum-xor-path-in-a-grid.js';
import { sumOfMirrorFrequencyDifferences } from './algorithms/rest-a/hashing/sum-of-mirror-frequency-differences.js';
import { sumOfTwoCubes } from './algorithms/rest-a/maths/sum-of-two-cubes.js';
import { minimumCostToPartitionABinaryString } from './algorithms/rest-a/recursion/minimum-cost-to-partition-a-binary-string.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 62 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_62 = [
  sumOfMirrorFrequencyDifferences,
  sumOfTwoCubes,
  countingFancyNumbers,
  minimumCostToPartitionABinaryString,
  minimumXorPathInAGrid,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
