import { numberOfSelfDivisiblePermutations } from './algorithms/rest/recursion/number-of-self-divisible-permutations.js';
import { outputContestMatches } from './algorithms/rest/recursion/output-contest-matches.js';
import { permutationsIii } from './algorithms/rest/recursion/permutations-iii.js';
import { steppingNumbers } from './algorithms/rest/recursion/stepping-numbers.js';
import { theKnightsTour } from './algorithms/rest/recursion/the-knights-tour.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 90 (builder C): recursion and backtracking problems from the owner's list that are
 * not on the Odyssey Sheet. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_90 = [numberOfSelfDivisiblePermutations, outputContestMatches, permutationsIii, steppingNumbers, theKnightsTour] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
