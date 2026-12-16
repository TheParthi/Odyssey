import { unPalindromicStrings } from './algorithms/rest-a/greedy/un-palindromic-strings.js';
import { segregateNodesInto3PartsInLl } from './algorithms/rest-a/linked-list/segregate-nodes-into-3-parts-in-ll.js';
import { permutationsInWhichNPeopleCanOccupyRSeats } from './algorithms/rest-a/maths/permutations-in-which-n-people-can-occupy-r-seats.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 13 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_13 = [
  segregateNodesInto3PartsInLl,
  unPalindromicStrings,
  permutationsInWhichNPeopleCanOccupyRSeats,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
