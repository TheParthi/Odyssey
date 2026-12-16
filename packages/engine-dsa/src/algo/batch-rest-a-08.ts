import { inputOutput } from './algorithms/rest-a/fundamentals/input-output.js';
import { findRootsOfAQuadraticEquation } from './algorithms/rest-a/maths/find-roots-of-a-quadratic-equation.js';
import { sortThreats } from './algorithms/rest-a/sorting/sort-threats.js';
import { printLastCharacterOfString } from './algorithms/rest-a/strings/print-last-character-of-string.js';
import { sumOfTheNumbersInAString } from './algorithms/rest-a/strings/sum-of-the-numbers-in-a-string.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 08 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_08 = [
  inputOutput,
  printLastCharacterOfString,
  sumOfTheNumbersInAString,
  findRootsOfAQuadraticEquation,
  sortThreats,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
