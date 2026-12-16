import { bitwiseOrOfAllSubsequenceSums } from './algorithms/rest/bits/bitwise-or-of-all-subsequence-sums.js';
import { countTripletsWithEvenXorSetBitsII } from './algorithms/rest/bits/count-triplets-with-even-xor-set-bits-ii.js';
import { ipToCidr } from './algorithms/rest/bits/ip-to-cidr.js';
import { arrayOfObjectsToMatrix } from './algorithms/rest/recursion/array-of-objects-to-matrix.js';
import { strobogrammaticNumberIII } from './algorithms/rest/recursion/strobogrammatic-number-iii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 94 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_94 = [
  strobogrammaticNumberIII,
  arrayOfObjectsToMatrix,
  ipToCidr,
  bitwiseOrOfAllSubsequenceSums,
  countTripletsWithEvenXorSetBitsII,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
