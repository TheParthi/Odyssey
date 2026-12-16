import { checkIfGivenYearIsALeapYear } from './algorithms/rest-a/maths/check-if-given-year-is-a-leap-year.js';
import { printNTo1UsingRecursion } from './algorithms/rest-a/recursion/print-n-to-1-using-recursion.js';
import { sortCharactersInAString } from './algorithms/rest-a/sorting/sort-characters-in-a-string.js';
import { removeCharactersExceptAlphabets } from './algorithms/rest-a/strings/remove-characters-except-alphabets.js';
import { removeSpacesFromAString } from './algorithms/rest-a/strings/remove-spaces-from-a-string.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 05 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_05 = [
  checkIfGivenYearIsALeapYear,
  removeCharactersExceptAlphabets,
  printNTo1UsingRecursion,
  sortCharactersInAString,
  removeSpacesFromAString,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
