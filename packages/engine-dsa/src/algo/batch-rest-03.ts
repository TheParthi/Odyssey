import { threeSumSmaller } from './algorithms/rest/arrays/3sum-smaller.js';
import { brightestPositionOnStreet } from './algorithms/rest/arrays/brightest-position-on-street.js';
import { flatten2dVector } from './algorithms/rest/arrays/flatten-2d-vector.js';
import { mergeOperationsToPalindrome } from './algorithms/rest/arrays/merge-operations-to-turn-array-into-a-palindrome.js';
import { sortTransformedArray } from './algorithms/rest/arrays/sort-transformed-array.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 3 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_03 = [threeSumSmaller, brightestPositionOnStreet, mergeOperationsToPalindrome, flatten2dVector, sortTransformedArray] as unknown as ReadonlyArray<
  AlgorithmDef<never, never>
>;
