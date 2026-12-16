import { containerWithMostWater } from './algorithms/rest-a/arrays/container-with-most-water.js';
import { boatsToSavePeople } from './algorithms/rest-a/greedy/boats-to-save-people.js';
import { evaluateReversePolishNotation } from './algorithms/rest-a/stack-queue/evaluate-reverse-polish-notation.js';
import { decodeString } from './algorithms/rest-a/stack-queue/decode-string.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 93 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_93 = [
  containerWithMostWater,
  boatsToSavePeople,
  evaluateReversePolishNotation,
  decodeString,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
