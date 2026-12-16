import { binarySearchableNumbers } from './algorithms/rest/arrays/binary-searchable-numbers-in-an-unsorted-array.js';
import { maxConsecutiveOnesII } from './algorithms/rest/arrays/max-consecutive-ones-ii.js';
import { minimumSwapsToGroupAllOnesTogether } from './algorithms/rest/arrays/minimum-swaps-to-group-all-1s-together.js';
import { rangeAddition } from './algorithms/rest/arrays/range-addition.js';
import { shortestWordDistanceIII } from './algorithms/rest/arrays/shortest-word-distance-iii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 4 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_04 = [maxConsecutiveOnesII, rangeAddition, minimumSwapsToGroupAllOnesTogether, shortestWordDistanceIII, binarySearchableNumbers] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
