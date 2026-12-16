import { divideArrayIntoIncreasingSequences } from './algorithms/rest/greedy/divide-array-into-increasing-sequences.js';
import { furthestReachableMountain } from './algorithms/rest/greedy/furthest-reachable-mountain.js';
import { makeStringAntiPalindrome } from './algorithms/rest/greedy/make-string-anti-palindrome.js';
import { maximumNumberOfOnes } from './algorithms/rest/greedy/maximum-number-of-ones.js';
import { meetingRooms } from './algorithms/rest/greedy/meeting-rooms.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 87 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_87 = [furthestReachableMountain, meetingRooms, divideArrayIntoIncreasingSequences, makeStringAntiPalindrome, maximumNumberOfOnes] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
