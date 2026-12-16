import { lonelyPixelI } from './algorithms/rest/hashing/lonely-pixel-i.js';
import { matchAlphanumericalPatternInMatrixI } from './algorithms/rest/hashing/match-alphanumerical-pattern-in-matrix-i.js';
import { shortestWordDistanceIi } from './algorithms/rest/hashing/shortest-word-distance-ii.js';
import { twoSumIiiDataStructureDesign } from './algorithms/rest/hashing/two-sum-iii-data-structure-design.js';
import { uniqueWordAbbreviation } from './algorithms/rest/hashing/unique-word-abbreviation.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 18 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_18 = [
  twoSumIiiDataStructureDesign,
  uniqueWordAbbreviation,
  matchAlphanumericalPatternInMatrixI,
  shortestWordDistanceIi,
  lonelyPixelI,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
