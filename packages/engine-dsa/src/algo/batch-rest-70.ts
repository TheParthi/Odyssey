import { campusBikesIi } from './algorithms/rest/dp/campus-bikes-ii.js';
import { maximumArrayHoppingScoreI } from './algorithms/rest/dp/maximum-array-hopping-score-i.js';
import { maximumCoinCollection } from './algorithms/rest/dp/maximum-coin-collection.js';
import { minimumCostToSeparateSentenceIntoRows } from './algorithms/rest/dp/minimum-cost-to-separate-sentence-into-rows.js';
import { minimumPrimes } from './algorithms/rest/dp/minimum-primes.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 70 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace is
 * its own listing running.
 */
export const BATCH_REST_70 = [
  maximumCoinCollection,
  minimumPrimes,
  campusBikesIi,
  minimumCostToSeparateSentenceIntoRows,
  maximumArrayHoppingScoreI,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
