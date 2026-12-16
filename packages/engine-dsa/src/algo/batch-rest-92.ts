import { deepMergeOfTwoObjects } from './algorithms/rest/recursion/deep-merge-of-two-objects.js';
import { differencesBetweenTwoObjects } from './algorithms/rest/recursion/differences-between-two-objects.js';
import { optimalAccountBalancing } from './algorithms/rest/recursion/optimal-account-balancing.js';
import { permutationSequence } from './algorithms/rest/recursion/permutation-sequence.js';
import { robotRoomCleaner } from './algorithms/rest/recursion/robot-room-cleaner.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 92 (builder C): recursion and backtracking problems from the owner's list that are
 * not on the Odyssey Sheet. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_92 = [deepMergeOfTwoObjects, differencesBetweenTwoObjects, permutationSequence, optimalAccountBalancing, robotRoomCleaner] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
