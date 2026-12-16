import { factorCombinations } from './algorithms/rest/recursion/factor-combinations.js';
import { generalizedAbbreviation } from './algorithms/rest/recursion/generalized-abbreviation.js';
import { nextClosestTime } from './algorithms/rest/recursion/next-closest-time.js';
import { strobogrammaticNumberII } from './algorithms/rest/recursion/strobogrammatic-number-ii.js';
import { synonymousSentences } from './algorithms/rest/recursion/synonymous-sentences.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 89 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_89 = [synonymousSentences, factorCombinations, strobogrammaticNumberII, generalizedAbbreviation, nextClosestTime] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
