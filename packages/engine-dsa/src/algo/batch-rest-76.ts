import { maximumVacationDays } from './algorithms/rest/dp/maximum-vacation-days.js';
import { numberOfBeautifulIntegersInTheRange } from './algorithms/rest/dp/number-of-beautiful-integers-in-the-range.js';
import { shortestSuperstringII } from './algorithms/rest/dp/shortest-superstring-ii.js';
import { subtreeRemovalGameWithFibonacciTree } from './algorithms/rest/dp/subtree-removal-game-with-fibonacci-tree.js';
import { validPalindromeIII } from './algorithms/rest/dp/valid-palindrome-iii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 76 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_76 = [
  maximumVacationDays,
  shortestSuperstringII,
  numberOfBeautifulIntegersInTheRange,
  subtreeRemovalGameWithFibonacciTree,
  validPalindromeIII,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
