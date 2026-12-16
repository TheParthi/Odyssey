import { arrayTransformation } from './algorithms/rest/arrays/array-transformation.js';
import { countHousesInACircularStreet } from './algorithms/rest/arrays/count-houses-in-a-circular-street.js';
import { intersectionOfThreeSortedArrays } from './algorithms/rest/arrays/intersection-of-three-sorted-arrays.js';
import { readNCharactersGivenRead4 } from './algorithms/rest/arrays/read-n-characters-given-read4.js';
import { validWordSquare } from './algorithms/rest/arrays/valid-word-square.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 12 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_12 = [
  readNCharactersGivenRead4,
  intersectionOfThreeSortedArrays,
  arrayTransformation,
  validWordSquare,
  countHousesInACircularStreet,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
