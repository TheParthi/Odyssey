import { androidUnlockPatterns } from './algorithms/rest/recursion/android-unlock-patterns.js';
import { confusingNumberII } from './algorithms/rest/recursion/confusing-number-ii.js';
import { findMinimumTimeToFinishAllJobs } from './algorithms/rest/recursion/find-minimum-time-to-finish-all-jobs.js';
import { numberOfShipsInARectangle } from './algorithms/rest/recursion/number-of-ships-in-a-rectangle.js';
import { wordSquares } from './algorithms/rest/recursion/word-squares.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 93 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_93 = [
  findMinimumTimeToFinishAllJobs,
  numberOfShipsInARectangle,
  androidUnlockPatterns,
  confusingNumberII,
  wordSquares,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
